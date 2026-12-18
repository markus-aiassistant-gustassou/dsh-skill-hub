import assert from 'node:assert/strict';
import { test } from 'node:test';

import { CatalogError } from '../lib/catalog.js';
import { PREFIX, createRoutes } from '../lib/routes.js';

function makeRes() {
  return {
    statusCode: 200,
    headers: {},
    body: '',
    setHeader(key, value) {
      this.headers[key] = value;
    },
    end(data) {
      this.body = data;
    },
  };
}

function makeReq(method, pathname, headers = {}) {
  return { method, url: pathname, headers, socket: { remoteAddress: '127.0.0.1' } };
}

function setup() {
  return createRoutes({ version: '0.1.0', loadedAt: '2026-12-13T00:00:00.000Z' });
}

async function call(handler, req) {
  const res = makeRes();
  await handler(req, res);
  return { status: res.statusCode, headers: res.headers, body: JSON.parse(res.body) };
}

test('GET /skill-hub/health responde ok com a versão', async () => {
  const result = await call(setup(), makeReq('GET', `${PREFIX}/health`));
  assert.equal(result.status, 200);
  assert.equal(result.body.ok, true);
  assert.equal(result.body.version, '0.1.0');
  assert.equal(result.body.loadedAt, '2026-12-13T00:00:00.000Z');
  assert.equal(result.headers['Cache-Control'], 'no-store');
});

test('a barreira recusa origem cruzada', async () => {
  const result = await call(
    setup(),
    makeReq('GET', `${PREFIX}/health`, { 'sec-fetch-site': 'cross-site' }),
  );
  assert.equal(result.status, 403);
  assert.equal(result.body.error.code, 'forbidden');
});

test('a barreira recusa Origin com host diferente do Host', async () => {
  const result = await call(
    setup(),
    makeReq('GET', `${PREFIX}/health`, { origin: 'http://evil.example', host: '127.0.0.1:3079' }),
  );
  assert.equal(result.status, 403);
});

test('a barreira aceita a mesma origem', async () => {
  const result = await call(
    setup(),
    makeReq('GET', `${PREFIX}/health`, { origin: 'http://127.0.0.1:3079', host: '127.0.0.1:3079' }),
  );
  assert.equal(result.status, 200);
});

test('a barreira recusa socket que não é loopback', async () => {
  const req = makeReq('GET', `${PREFIX}/health`);
  req.socket = { remoteAddress: '203.0.113.7' };
  const result = await call(setup(), req);
  assert.equal(result.status, 403);
});

test('rota desconhecida responde 404', async () => {
  const result = await call(setup(), makeReq('GET', `${PREFIX}/nao-existe`));
  assert.equal(result.status, 404);
  assert.equal(result.body.error.code, 'not-found');
});

test('método errado responde 405', async () => {
  const result = await call(setup(), makeReq('POST', `${PREFIX}/health`));
  assert.equal(result.status, 405);
  assert.equal(result.body.error.code, 'method-not-allowed');
});

function catalogDeps(overrides = {}) {
  const skills = {
    async list({ cwd }) {
      return [
        {
          name: 'demo',
          description: 'uma demo',
          whenToUse: 'para testar',
          invocation: { modelInvocable: true, userInvocable: true },
          source: 'user-dsh',
          provider: 'filesystem',
          path: '/raiz/.dsh/skills/demo/SKILL.md',
        },
      ];
    },
    async get(name) {
      return { name, content: 'corpo da demo' };
    },
  };
  const sessions = { list: () => [{ header: { cwd: '/obra' } }] };
  return {
    version: '0.1.0',
    config: { extraAgents: false, extraAgentDirs: [] },
    dshHome: '/raiz/.dsh',
    agentsHome: '/raiz/.agents',
    dataDir: '/raiz/.dsh/dsh-skill-hub',
    logger: { warn() {} },
    skills,
    sessions,
    providerDisabled: () => new Set(),
    ...overrides,
  };
}

test('GET /skill-hub/list devolve workspaces, grupos e skills', async () => {
  const handler = createRoutes(catalogDeps());
  const result = await call(handler, makeReq('GET', `${PREFIX}/list?cwd=/obra`));
  assert.equal(result.status, 200);
  assert.equal(result.body.complete, true);
  assert.equal(result.body.workspaces[0].root, '/obra');
  assert.equal(result.body.groups[0].id, 'user-dsh');
  assert.equal(result.body.skills[0].name, 'demo');
  assert.equal(result.body.skills[0].summaryTokens, 5);
});

test('GET /skill-hub/list responde 200 e incompleto quando o registro falha', async () => {
  const deps = catalogDeps({
    skills: {
      async list() {
        throw new Error('registro fora');
      },
    },
  });
  const handler = createRoutes(deps);
  const result = await call(handler, makeReq('GET', `${PREFIX}/list`));
  assert.equal(result.status, 200);
  assert.equal(result.body.complete, false);
  assert.deepEqual(result.body.skills, []);
});

test('GET /skill-hub/read devolve o corpo da skill', async () => {
  const handler = createRoutes(catalogDeps());
  const result = await call(handler, makeReq('GET', `${PREFIX}/read?name=demo&cwd=/obra`));
  assert.equal(result.status, 200);
  assert.equal(result.body.name, 'demo');
  assert.equal(result.body.body, 'corpo da demo');
  assert.equal(result.body.totalTokens, 5 + 4);
});

test('GET /skill-hub/read sem nome responde 400', async () => {
  const handler = createRoutes(catalogDeps());
  const result = await call(handler, makeReq('GET', `${PREFIX}/read`));
  assert.equal(result.status, 400);
  assert.equal(result.body.error.code, 'bad-request');
});

test('GET /skill-hub/read de skill inexistente responde 404', async () => {
  const handler = createRoutes(catalogDeps());
  const result = await call(handler, makeReq('GET', `${PREFIX}/read?name=fantasma`));
  assert.equal(result.status, 404);
});

test('POST /skill-hub/toggle repassa nome, workspace e estado', async () => {
  const calls = [];
  const deps = catalogDeps({
    toggle: async (input) => {
      calls.push(input);
      return { name: input.name, modelInvocable: input.enabled, path: '/raiz/.dsh/skills/demo/SKILL.md' };
    },
  });
  const handler = createRoutes(deps);
  const req = makeReq('POST', `${PREFIX}/toggle`, { 'content-type': 'application/json' });
  req[Symbol.asyncIterator] = async function* iterator() {
    yield Buffer.from(JSON.stringify({ name: 'demo', cwd: '/obra', enabled: false }));
  };
  const result = await call(handler, req);
  assert.equal(result.status, 200);
  assert.equal(result.body.modelInvocable, false);
  assert.deepEqual(calls, [{ name: 'demo', cwd: '/obra', enabled: false }]);
});

test('POST /skill-hub/toggle sem nome responde 400', async () => {
  const handler = createRoutes(catalogDeps({ toggle: async () => ({}) }));
  const req = makeReq('POST', `${PREFIX}/toggle`);
  req[Symbol.asyncIterator] = async function* iterator() {
    yield Buffer.from('{}');
  };
  const result = await call(handler, req);
  assert.equal(result.status, 400);
});

test('GET /skill-hub/toggle responde 405', async () => {
  const handler = createRoutes(catalogDeps({ toggle: async () => ({}) }));
  const result = await call(handler, makeReq('GET', `${PREFIX}/toggle`));
  assert.equal(result.status, 405);
});

test('GET /skill-hub/state devolve categorias e notas', async () => {
  const deps = catalogDeps({ stateGet: async () => ({ version: 1, categories: [], assignments: {} }) });
  const handler = createRoutes(deps);
  const result = await call(handler, makeReq('GET', `${PREFIX}/state`));
  assert.equal(result.status, 200);
  assert.deepEqual(result.body, { version: 1, categories: [], assignments: {} });
});

test('POST /skill-hub/state aplica uma operação', async () => {
  const seen = [];
  const deps = catalogDeps({
    stateApply: async (body) => {
      seen.push(body);
      return { version: 1, categories: [{ id: 'c1', name: body.name }], assignments: {} };
    },
  });
  const handler = createRoutes(deps);
  const req = makeReq('POST', `${PREFIX}/state`, { 'content-type': 'application/json' });
  req[Symbol.asyncIterator] = async function* iterator() {
    yield Buffer.from(JSON.stringify({ op: 'category.create', name: 'Estudo' }));
  };
  const result = await call(handler, req);
  assert.equal(result.status, 200);
  assert.equal(result.body.categories[0].name, 'Estudo');
  assert.deepEqual(seen, [{ op: 'category.create', name: 'Estudo' }]);
});

test('método não aceito no estado responde 405', async () => {
  const handler = createRoutes(catalogDeps({ stateGet: async () => ({}), stateApply: async () => ({}) }));
  const result = await call(handler, makeReq('DELETE', `${PREFIX}/state`));
  assert.equal(result.status, 405);
});

test('GET /skill-hub/config devolve o resumo editável', async () => {
  const deps = catalogDeps({
    stateGet: async () => ({ language: 'en', options: { extraAgents: false } }),
  });
  const handler = createRoutes(deps);
  const result = await call(handler, makeReq('GET', `${PREFIX}/config`));
  assert.equal(result.status, 200);
  assert.equal(result.body.version, '0.1.0');
  assert.equal(result.body.language, 'en');
  assert.equal(result.body.extraAgents, false);
  assert.equal(result.body.maxBodyBytes, 65536);
  assert.deepEqual(result.body.createTargets, []);
});

test('GET /skill-hub/prompt-library devolve a biblioteca', async () => {
  const library = { version: 1, initialized: true, nextId: 2, prompts: [], skills: ['demo'] };
  const handler = createRoutes(catalogDeps({ promptGet: async () => library }));
  const result = await call(handler, makeReq('GET', `${PREFIX}/prompt-library`));
  assert.equal(result.status, 200);
  assert.deepEqual(result.body, library);
  assert.equal(result.headers['Cache-Control'], 'no-store');
});

test('POST /skill-hub/prompt-library aplica a operação e devolve o estado', async () => {
  const seen = [];
  const deps = catalogDeps({
    promptApply: async (body) => {
      seen.push(body);
      return { version: 1, initialized: true, nextId: 2, prompts: [{ id: '1', name: body.name, text: body.text }], skills: [] };
    },
  });
  const handler = createRoutes(deps);
  const req = makeReq('POST', `${PREFIX}/prompt-library`);
  req[Symbol.asyncIterator] = async function* iterator() {
    yield Buffer.from(JSON.stringify({ op: 'add', name: 'Revisar', text: 'Leia o código' }));
  };
  const result = await call(handler, req);
  assert.equal(result.status, 200);
  assert.equal(result.body.prompts[0].name, 'Revisar');
  assert.deepEqual(seen, [{ op: 'add', name: 'Revisar', text: 'Leia o código' }]);
});

test('erros da biblioteca de prompts usam status próprios', async () => {
  const corrupt = createRoutes(
    catalogDeps({
      promptApply: async () => {
        throw new CatalogError('prompt-store-corrupt', 'arquivo quebrado');
      },
    }),
  );
  const req = makeReq('POST', `${PREFIX}/prompt-library`);
  req[Symbol.asyncIterator] = async function* iterator() {
    yield Buffer.from('{}');
  };
  const first = await call(corrupt, req);
  assert.equal(first.status, 503);
  assert.equal(first.body.error.code, 'prompt-store-corrupt');

  const duplicate = createRoutes(
    catalogDeps({
      promptApply: async () => {
        throw new CatalogError('duplicate', 'nome repetido');
      },
    }),
  );
  const duplicateReq = makeReq('POST', `${PREFIX}/prompt-library`);
  duplicateReq[Symbol.asyncIterator] = async function* iterator() {
    yield Buffer.from('{}');
  };
  const second = await call(duplicate, duplicateReq);
  assert.equal(second.status, 409);
  assert.equal(second.body.error.code, 'duplicate');
});

test('prompt-library recusa método não permitido e rota indisponível', async () => {
  const handler = createRoutes(catalogDeps({ promptGet: async () => ({}), promptApply: async () => ({}) }));
  const wrongMethod = await call(handler, makeReq('DELETE', `${PREFIX}/prompt-library`));
  assert.equal(wrongMethod.status, 405);
  assert.equal(wrongMethod.headers.Allow, 'GET, POST');

  const missing = createRoutes(catalogDeps());
  const get = await call(missing, makeReq('GET', `${PREFIX}/prompt-library`));
  assert.equal(get.status, 501);
});
