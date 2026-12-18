/**
 * Superfície HTTP do painel.
 *
 * Todas as rotas ficam sob `/skill-hub` e passam pela barreira de loopback:
 * socket local, Host local e marcadores de mesma origem do navegador. Uma
 * requisição de outra origem recebe 403 antes de qualquer leitura de arquivo.
 *
 * Nenhuma rota aceita caminho arbitrário: a identidade é sempre o nome da
 * skill, e o caminho vem de uma nova resolução no registro oficial.
 *
 * @module dsh-skill-hub/routes
 */

import { CatalogError, collectCatalog, estimateTokens, readSkill } from './catalog.js';

/** Prefixo registrado no servidor web do host. */
export const PREFIX = '/skill-hub';

/** Predicado IPv4 127/8. */
function isIPv4Loopback(value) {
  const parts = value.split('.');
  return (
    parts.length === 4 &&
    parts[0] === '127' &&
    parts.every((part) => /^\d{1,3}$/.test(part) && Number(part) <= 255)
  );
}

/** @param {string|undefined} address */
function isLoopbackAddress(address) {
  if (typeof address !== 'string' || address === '') return false;
  const normalized = address.toLowerCase();
  if (normalized === '::1') return true;
  if (normalized.startsWith('::ffff:')) return isIPv4Loopback(normalized.slice(7));
  return isIPv4Loopback(normalized);
}

/** @param {string|undefined} hostname */
function isLoopbackHostname(hostname) {
  if (hostname === undefined) return false;
  if (hostname === 'localhost' || hostname === '[::1]') return true;
  return isIPv4Loopback(hostname);
}

/**
 * Se a requisição pode entrar em qualquer rota do painel.
 * @param {{ headers: Record<string, unknown>, socket?: { remoteAddress?: string } }} req
 * @returns {boolean}
 */
export function trusted(req) {
  const headers = req.headers ?? {};
  const site = headers['sec-fetch-site'];
  if (typeof site === 'string' && site.toLowerCase() === 'cross-site') return false;

  const remote = req.socket?.remoteAddress;
  if (typeof remote === 'string' && remote !== '' && !isLoopbackAddress(remote)) return false;

  const host = headers.host;
  if (typeof host === 'string' && host !== '') {
    try {
      if (!isLoopbackHostname(new URL(`http://${host}`).hostname)) return false;
    } catch {
      return false;
    }
  }

  const origin = headers.origin;
  if (typeof origin === 'string' && origin !== '') {
    let parsed;
    try {
      parsed = new URL(origin);
    } catch {
      return false;
    }
    if (!isLoopbackHostname(parsed.hostname)) return false;
    if (typeof host === 'string' && host !== '' && parsed.host !== host) return false;
  }

  return true;
}

/**
 * Responde JSON sem cache.
 * @param {import('node:http').ServerResponse} res
 * @param {number} status
 * @param {unknown} payload
 */
export function send(res, status, payload) {
  const body = JSON.stringify(payload);
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(body);
}

/**
 * Erro padronizado.
 * @param {import('node:http').ServerResponse} res
 * @param {number} status
 * @param {string} code
 * @param {string} message
 */
export function fail(res, status, code, message) {
  return send(res, status, { error: { code, message } });
}

/**
 * Confere o método e responde 405 quando não bate.
 * @returns {boolean} verdadeiro quando o método é o esperado
 */
export function requireMethod(req, res, method) {
  if (req.method === method) return true;
  res.setHeader('Allow', method);
  fail(res, 405, 'method-not-allowed', `use ${method}`);
  return false;
}

/** Lê um corpo JSON com limite. */
async function readJson(req, limit = 65536) {
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > limit) throw new CatalogError('too-large', 'corpo grande demais');
    chunks.push(chunk);
  }
  if (size === 0) return {};
  try {
    return JSON.parse(Buffer.concat(chunks).toString('utf8'));
  } catch {
    throw new CatalogError('bad-json', 'JSON inválido');
  }
}

/** @param {URL} url @param {string} name */
function queryOf(url, name) {
  const value = url.searchParams.get(name);
  return value === null || value.trim() === '' ? undefined : value;
}

/** Códigos que têm status HTTP próprio. */
const STATUS_BY_CODE = {
  'not-found': 404,
  'not-editable': 403,
  'not-deletable': 403,
  conflict: 409,
  exists: 409,
  duplicate: 409,
  limit: 409,
  'too-large': 413,
  unavailable: 503,
  'prompt-store-corrupt': 503,
};

/** Resposta de erro a partir de uma exceção conhecida. */
function failFromError(res, error, deps) {
  if (error instanceof CatalogError) {
    return fail(res, STATUS_BY_CODE[error.code] ?? 400, error.code, error.message);
  }
  deps.logger?.warn?.(`rota falhou: ${error?.message ?? error}`);
  return fail(res, 500, 'internal', 'falha interna do painel');
}

/**
 * Monta o handler HTTP.
 * @param {object} deps
 * @param {string} deps.version
 * @param {object} deps.config
 * @param {object} deps.skills
 * @param {object} deps.sessions
 * @param {(options: object) => Promise<object>} [deps.collect]
 * @param {(input: object) => Promise<object>} [deps.read]
 * @param {() => Set<string>} [deps.providerDisabled]
 */
export function createRoutes(deps) {
  const collect = deps.collect ?? ((options) => collectCatalog(deps, options));
  const read = deps.read ?? ((input) => readSkill(deps, input));
  const toggle = deps.toggle;
  const create = deps.create;
  const update = deps.update;
  const importSkills = deps.importSkills;
  const deleteSkill = deps.deleteSkill;
  const trashList = deps.trashList;
  const trashRestore = deps.trashRestore;
  const trashPurge = deps.trashPurge;
  const stateGet = deps.stateGet;
  const stateApply = deps.stateApply;
  const promptGet = deps.promptGet;
  const promptApply = deps.promptApply;

  return async function handler(req, res) {
    try {
      let url;
      try {
        url = new URL(req.url ?? '/', 'http://localhost');
      } catch {
        return fail(res, 400, 'bad-request', 'endereço inválido');
      }
      if (!url.pathname.startsWith(PREFIX)) {
        return fail(res, 404, 'not-found', 'rota desconhecida');
      }
      if (!trusted(req)) {
        return fail(res, 403, 'forbidden', 'somente loopback');
      }

      const route = url.pathname.slice(PREFIX.length) || '/';

      if (route === '/health') {
        if (!requireMethod(req, res, 'GET')) return;
        return send(res, 200, { ok: true, version: deps.version, loadedAt: deps.loadedAt ?? null });
      }

      if (route === '/list') {
        if (!requireMethod(req, res, 'GET')) return;
        const catalog = await collect({ cwd: queryOf(url, 'cwd') });
        return send(res, 200, {
          ...catalog,
          targets: Array.isArray(deps.config?.createTargets) ? deps.config.createTargets : [],
          language: deps.config?.language ?? 'pt-BR',
        });
      }

      if (route === '/toggle') {
        if (!requireMethod(req, res, 'POST')) return;
        if (typeof toggle !== 'function') return fail(res, 501, 'unavailable', 'interruptor indisponível');
        const body = await readJson(req);
        if (typeof body.name !== 'string' || body.name === '') {
          return fail(res, 400, 'bad-request', 'informe o nome da skill');
        }
        const result = await toggle({
          name: body.name,
          cwd: typeof body.cwd === 'string' ? body.cwd : undefined,
          enabled: body.enabled === true,
        });
        return send(res, 200, result);
      }

      if (route === '/create') {
        if (!requireMethod(req, res, 'POST')) return;
        if (typeof create !== 'function') return fail(res, 501, 'unavailable', 'criação indisponível');
        const body = await readJson(req, 131072);
        const result = await create({
          name: body.name,
          description: body.description,
          whenToUse: body.whenToUse,
          body: body.body,
          target: body.target,
          cwd: typeof body.cwd === 'string' ? body.cwd : undefined,
        });
        return send(res, 201, result);
      }

      if (route === '/update') {
        if (!requireMethod(req, res, 'POST')) return;
        if (typeof update !== 'function') return fail(res, 501, 'unavailable', 'edição indisponível');
        const body = await readJson(req, 131072);
        const result = await update({
          name: body.name,
          description: body.description,
          whenToUse: body.whenToUse,
          body: body.body,
          cwd: typeof body.cwd === 'string' ? body.cwd : undefined,
        });
        return send(res, 200, result);
      }

      if (route === '/import') {
        if (!requireMethod(req, res, 'POST')) return;
        if (typeof importSkills !== 'function') return fail(res, 501, 'unavailable', 'importação indisponível');
        const body = await readJson(req, 8 * 1024 * 1024);
        const result = await importSkills({
          mode: body.mode,
          dir: body.dir,
          archiveBase64: body.archiveBase64,
          target: body.target,
          cwd: typeof body.cwd === 'string' ? body.cwd : undefined,
        });
        return send(res, 200, result);
      }

      if (route === '/delete') {
        if (!requireMethod(req, res, 'POST')) return;
        if (typeof deleteSkill !== 'function') return fail(res, 501, 'unavailable', 'exclusão indisponível');
        const body = await readJson(req, 131072);
        const result = await deleteSkill({
          name: body.name,
          cwd: typeof body.cwd === 'string' ? body.cwd : undefined,
        });
        return send(res, 200, result);
      }

      if (route === '/trash') {
        if (!requireMethod(req, res, 'GET')) return;
        if (typeof trashList !== 'function') return fail(res, 501, 'unavailable', 'lixeira indisponível');
        return send(res, 200, await trashList());
      }

      if (route === '/trash/restore') {
        if (!requireMethod(req, res, 'POST')) return;
        if (typeof trashRestore !== 'function') return fail(res, 501, 'unavailable', 'lixeira indisponível');
        const body = await readJson(req, 65536);
        return send(res, 200, await trashRestore(body.id));
      }

      if (route === '/trash/purge') {
        if (!requireMethod(req, res, 'POST')) return;
        if (typeof trashPurge !== 'function') return fail(res, 501, 'unavailable', 'lixeira indisponível');
        const body = await readJson(req, 65536);
        return send(res, 200, await trashPurge(body.id));
      }

      if (route === '/config') {
        if (!requireMethod(req, res, 'GET')) return;
        const state = typeof stateGet === 'function' ? await stateGet() : {};
        return send(res, 200, {
          version: deps.version,
          dataDir: deps.dataDir ?? '',
          maxBodyBytes: deps.config?.maxBodyBytes ?? 65536,
          extraAgents:
            typeof state.options?.extraAgents === 'boolean'
              ? state.options.extraAgents
              : deps.config?.extraAgents !== false,
          language: state.language ?? deps.config?.language ?? 'pt-BR',
          createTargets: Array.isArray(deps.config?.createTargets) ? deps.config.createTargets : [],
        });
      }

      if (route === '/state') {
        if (req.method === 'GET') {
          if (typeof stateGet !== 'function') return fail(res, 501, 'unavailable', 'estado indisponível');
          return send(res, 200, await stateGet());
        }
        if (req.method === 'POST') {
          if (typeof stateApply !== 'function') return fail(res, 501, 'unavailable', 'estado indisponível');
          const body = await readJson(req, 131072);
          return send(res, 200, await stateApply(body));
        }
        res.setHeader('Allow', 'GET, POST');
        return fail(res, 405, 'method-not-allowed', 'use GET ou POST');
      }

      if (route === '/prompt-library') {
        if (req.method === 'GET') {
          if (typeof promptGet !== 'function') {
            return fail(res, 501, 'unavailable', 'biblioteca de prompts indisponível');
          }
          return send(res, 200, await promptGet());
        }
        if (req.method === 'POST') {
          if (typeof promptApply !== 'function') {
            return fail(res, 501, 'unavailable', 'biblioteca de prompts indisponível');
          }
          const body = await readJson(req, 4 * 1024 * 1024);
          return send(res, 200, await promptApply(body));
        }
        res.setHeader('Allow', 'GET, POST');
        return fail(res, 405, 'method-not-allowed', 'use GET ou POST');
      }

      if (route === '/read') {
        if (!requireMethod(req, res, 'GET')) return;
        const name = queryOf(url, 'name');
        if (name === undefined) return fail(res, 400, 'bad-request', 'informe o nome da skill');
        const skill = await read({ name, cwd: queryOf(url, 'cwd') });
        return send(res, 200, {
          ...skill,
          totalTokens: (skill.summaryTokens ?? 0) + estimateTokens(skill.body),
        });
      }

      return fail(res, 404, 'not-found', 'rota desconhecida');
    } catch (error) {
      return failFromError(res, error, deps);
    }
  };
}

export default createRoutes;
