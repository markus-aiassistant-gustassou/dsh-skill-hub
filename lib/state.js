/**
 * Estado do painel: categorias, ordem e notas por skill.
 *
 * O arquivo fica em `$DSH_HOME/dsh-skill-hub/state.json` e é gravado por troca
 * atômica (temporário + fsync + rename). Um documento corrompido, estrangeiro
 * ou grande demais degrada para o estado vazio com aviso no log: o painel abre,
 * nunca cai.
 *
 * @module dsh-skill-hub/state
 */

import { mkdir, open, readFile, rename, unlink } from 'node:fs/promises';
import { join } from 'node:path';

import { CatalogError } from './catalog.js';

const MAX_STATE_BYTES = 1024 * 1024;

/** Idiomas aceitos pelo campo legado `language` do estado. */
export const LANGUAGES = ['pt-BR', 'en'];

/** Estado vazio. */
export function emptyState() {
  return { version: 1, categories: [], assignments: {}, options: {} };
}

/** @param {unknown} value */
function isText(value) {
  return typeof value === 'string' && value.trim() !== '';
}

/** Normaliza qualquer objeto para o formato conhecido. */
export function normalizeState(raw) {
  const state = emptyState();
  if (raw === null || typeof raw !== 'object') return state;

  if (Array.isArray(raw.categories)) {
    const seen = new Set();
    for (const item of raw.categories) {
      if (item === null || typeof item !== 'object') continue;
      if (!isText(item.id) || !isText(item.name) || seen.has(item.id)) continue;
      seen.add(item.id);
      state.categories.push({
        id: item.id,
        name: item.name.trim().slice(0, 60),
        order: Number.isFinite(item.order) ? item.order : state.categories.length,
      });
    }
    state.categories.sort((left, right) => left.order - right.order);
    state.categories.forEach((category, index) => {
      category.order = index;
    });
  }

  if (raw.language === 'pt-BR' || raw.language === 'en') {
    state.language = raw.language;
  }

  if (raw.options !== null && typeof raw.options === 'object') {
    if (typeof raw.options.extraAgents === 'boolean') {
      state.options.extraAgents = raw.options.extraAgents;
    }
  }

  if (raw.assignments !== null && typeof raw.assignments === 'object') {
    for (const [name, value] of Object.entries(raw.assignments)) {
      if (!isText(name) || value === null || typeof value !== 'object') continue;
      const category = isText(value.category) ? value.category : undefined;
      const note = typeof value.note === 'string' ? value.note.slice(0, 2000) : undefined;
      const order = Number.isFinite(value.order) ? value.order : undefined;
      if (category === undefined && note === undefined && order === undefined) continue;
      state.assignments[name] = { category, note, order };
    }
  }

  return state;
}

/**
 * Abre o store do estado.
 * @param {{ dir: string, logger?: object, now?: () => number }} options
 */
export function openStateStore(options) {
  const dir = options.dir;
  const now = options.now ?? Date.now;
  const logger = options.logger;
  const file = join(dir, 'state.json');

  async function ensure() {
    await mkdir(dir, { recursive: true });
  }

  async function read() {
    let raw;
    try {
      raw = await readFile(file, 'utf8');
    } catch (error) {
      if (error?.code === 'ENOENT') return emptyState();
      logger?.warn?.(`estado ilegível (${file}): ${error?.message ?? error}`);
      return emptyState();
    }
    if (raw.length > MAX_STATE_BYTES) {
      logger?.warn?.(`estado grande demais (${raw.length} bytes); usando estado vazio`);
      return emptyState();
    }
    try {
      return normalizeState(JSON.parse(raw));
    } catch (error) {
      logger?.warn?.(`estado corrompido (${file}): ${error?.message ?? error}`);
      return emptyState();
    }
  }

  async function write(state) {
    await ensure();
    const normalized = normalizeState(state);
    const temp = join(dir, `.state.${process.pid}.${now()}.tmp`);
    const handle = await open(temp, 'w', 0o600);
    try {
      await handle.writeFile(`${JSON.stringify(normalized, null, 2)}\n`, 'utf8');
      await handle.sync();
    } finally {
      await handle.close();
    }
    try {
      await rename(temp, file);
    } catch (error) {
      await unlink(temp).catch(() => undefined);
      throw error;
    }
    return normalized;
  }

  let chain = Promise.resolve();

  /**
   * Aplica uma mudança sobre uma cópia do estado atual e grava.
   * @param {(draft: object) => object|Promise<object>} mutator
   */
  function update(mutator) {
    const run = chain.then(async () => {
      const current = await read();
      const draft = structuredClone(current);
      const next = (await mutator(draft)) ?? draft;
      return write(next);
    });
    chain = run.then(
      () => undefined,
      () => undefined,
    );
    return run;
  }

  return { dir, file, read, write, update };
}

/** Identificador curto de categoria. */
export function newCategoryId(now = Date.now) {
  return `c${now().toString(36)}${Math.floor(Math.random() * 0x1000).toString(16)}`;
}

/**
 * Aplica uma operação de estado e devolve o estado novo.
 * @param {object} state
 * @param {{ op: string, [key: string]: unknown }} input
 */
export function applyStateOp(state, input) {
  const op = input.op;

  if (op === 'options') {
    if (typeof input.extraAgents !== 'boolean') {
      throw new CatalogError('bad-request', 'informe extraAgents como booleano');
    }
    state.options = { ...(state.options ?? {}), extraAgents: input.extraAgents };
    return state;
  }

  if (op === 'language') {
    if (input.language !== 'pt-BR' && input.language !== 'en') {
      throw new CatalogError('bad-request', 'idioma inválido; use pt-BR ou en');
    }
    state.language = input.language;
    return state;
  }

  if (op === 'category.create') {
    if (!isText(input.name)) throw new CatalogError('bad-request', 'informe o nome da categoria');
    const id = newCategoryId();
    state.categories.push({ id, name: input.name.trim().slice(0, 60), order: state.categories.length });
    return state;
  }

  if (op === 'category.rename') {
    const category = state.categories.find((item) => item.id === input.id);
    if (category === undefined) throw new CatalogError('not-found', 'categoria não encontrada');
    if (!isText(input.name)) throw new CatalogError('bad-request', 'informe o nome da categoria');
    category.name = input.name.trim().slice(0, 60);
    return state;
  }

  if (op === 'category.delete') {
    if (!state.categories.some((item) => item.id === input.id)) {
      throw new CatalogError('not-found', 'categoria não encontrada');
    }
    state.categories = state.categories.filter((item) => item.id !== input.id);
    state.categories.forEach((category, index) => {
      category.order = index;
    });
    for (const assignment of Object.values(state.assignments)) {
      if (assignment.category === input.id) delete assignment.category;
    }
    return state;
  }

  if (op === 'category.order') {
    if (!Array.isArray(input.ids)) throw new CatalogError('bad-request', 'informe a ordem das categorias');
    const position = new Map(input.ids.map((id, index) => [id, index]));
    state.categories.sort(
      (left, right) => (position.get(left.id) ?? Number.MAX_SAFE_INTEGER) - (position.get(right.id) ?? Number.MAX_SAFE_INTEGER),
    );
    state.categories.forEach((category, index) => {
      category.order = index;
    });
    return state;
  }

  if (op === 'assign') {
    if (!isText(input.name)) throw new CatalogError('bad-request', 'informe o nome da skill');
    const category = isText(input.categoryId) ? input.categoryId : undefined;
    if (category !== undefined && !state.categories.some((item) => item.id === category)) {
      throw new CatalogError('not-found', 'categoria não encontrada');
    }
    const current = state.assignments[input.name] ?? {};
    const next = { ...current };
    if (category === undefined) delete next.category;
    else next.category = category;
    if (Number.isFinite(input.order)) next.order = input.order;
    if (next.category === undefined && next.note === undefined && next.order === undefined) {
      delete state.assignments[input.name];
    } else {
      state.assignments[input.name] = next;
    }
    return state;
  }

  if (op === 'note') {
    if (!isText(input.name)) throw new CatalogError('bad-request', 'informe o nome da skill');
    const current = state.assignments[input.name] ?? {};
    const note = typeof input.note === 'string' ? input.note.trim().slice(0, 2000) : '';
    if (note === '') {
      if (current.category === undefined && current.order === undefined) delete state.assignments[input.name];
      else state.assignments[input.name] = { ...current, note: undefined };
    } else {
      state.assignments[input.name] = { ...current, note };
    }
    if (state.assignments[input.name] !== undefined) {
      const value = state.assignments[input.name];
      if (value.note === undefined) delete value.note;
    }
    return state;
  }

  throw new CatalogError('bad-request', `operação desconhecida: ${String(op)}`);
}

export default { openStateStore, applyStateOp, normalizeState, emptyState };
