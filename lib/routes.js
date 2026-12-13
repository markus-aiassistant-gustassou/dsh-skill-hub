/**
 * Superfície HTTP do painel.
 *
 * Todas as rotas ficam sob `/skill-hub` e passam pela barreira de loopback:
 * socket local, Host local e marcadores de mesma origem do navegador. Uma
 * requisição de outra origem recebe 403 antes de qualquer leitura de arquivo.
 *
 * @module dsh-skill-hub/routes
 */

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
    let hostname;
    try {
      hostname = new URL(origin).hostname;
    } catch {
      return false;
    }
    if (!isLoopbackHostname(hostname)) return false;
    if (typeof host === 'string' && host !== '') {
      try {
        if (new URL(origin).host !== host) return false;
      } catch {
        return false;
      }
    }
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

/**
 * Monta o handler HTTP.
 * @param {object} deps
 * @param {string} deps.version
 * @returns {(req: import('node:http').IncomingMessage, res: import('node:http').ServerResponse) => Promise<void>}
 */
export function createRoutes(deps) {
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
        return send(res, 200, { ok: true, version: deps.version });
      }

      return fail(res, 404, 'not-found', 'rota desconhecida');
    } catch (error) {
      deps.logger?.warn?.(`rota falhou: ${error?.message ?? error}`);
      return fail(res, 500, 'internal', 'falha interna do painel');
    }
  };
}

export default createRoutes;
