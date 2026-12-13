import assert from 'node:assert/strict';
import { test } from 'node:test';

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
  return createRoutes({ version: '0.1.0' });
}

async function call(handler, req) {
  const res = makeRes();
  await handler(req, res);
  return { status: res.statusCode, headers: res.headers, body: JSON.parse(res.body) };
}

test('GET /skill-hub/health responde ok com a versão', async () => {
  const result = await call(setup(), makeReq('GET', `${PREFIX}/health`));
  assert.equal(result.status, 200);
  assert.deepEqual(result.body, { ok: true, version: '0.1.0' });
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
