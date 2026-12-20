/**
 * Biblioteca de prompts do menu do compositor.
 *
 * O arquivo fica separado do estado do painel, em
 * `$DSH_HOME/dsh-skill-hub/prompts.json`, e é gravado por troca atômica. Um
 * arquivo existente mas corrompido gera erro em vez de vazio: assim a
 * inicialização automática nunca sobrescreve prompts do usuário.
 *
 * @module dsh-skill-hub/prompt-library
 */

import { mkdir, open, readFile, rename, unlink } from 'node:fs/promises';
import { join } from 'node:path';

import { CatalogError } from './catalog.js';
import { isSkillName } from './frontmatter.js';

export const MAX_PROMPTS = 50;
export const MAX_NAME_LENGTH = 60;
export const MAX_TEXT_LENGTH = 10000;
export const MAX_SKILLS = 200;

/** Tamanho máximo do arquivo e de um corpo de importação, em bytes. */
export const MAX_PROMPT_LIBRARY_BYTES = 4 * 1024 * 1024;

/** Biblioteca ainda não inicializada. */
export function emptyPromptLibrary() {
  return { version: 1, initialized: false, nextId: 1, prompts: [], skills: [] };
}

/** @param {unknown} raw @returns {string} */
export function normalizePromptName(raw) {
  return typeof raw === 'string' ? raw.trim() : '';
}

/** @param {unknown} raw @returns {string} */
export function normalizePromptText(raw) {
  return typeof raw === 'string' ? raw.trim() : '';
}

/** Chave de comparação de nomes, sem acentos, caixa alta ou espaços extras. */
export function promptNameKey(raw) {
  const name = normalizePromptName(raw);
  if (name === '') return '';
  return name
    .normalize('NFD')
    .replace(/\p{M}+/gu, '')
    .toLowerCase()
    .replace(/\s+/g, ' ');
}

/** @param {{ name: string }[]} prompts @param {string} rawName */
export function hasPromptName(prompts, rawName) {
  const wanted = promptNameKey(rawName);
  return wanted !== '' && prompts.some((prompt) => promptNameKey(prompt.name) === wanted);
}

/**
 * Valida um prompt novo e devolve nome e texto já sem espaços nas pontas.
 * @param {unknown} rawName
 * @param {unknown} rawText
 * @param {{ name: string }[]} existing
 */
export function validatePrompt(rawName, rawText, existing) {
  const name = normalizePromptName(rawName);
  const text = normalizePromptText(rawText);
  if (name === '') throw new CatalogError('name-empty', 'informe o nome do prompt');
  if (name.length > MAX_NAME_LENGTH) {
    throw new CatalogError('name-too-long', 'nome do prompt longo demais');
  }
  if (text === '') throw new CatalogError('text-empty', 'informe o texto do prompt');
  if (text.length > MAX_TEXT_LENGTH) {
    throw new CatalogError('text-too-long', 'texto do prompt longo demais');
  }
  if (hasPromptName(existing, name)) {
    throw new CatalogError('duplicate', 'já existe um prompt com este nome');
  }
  if (existing.length >= MAX_PROMPTS) {
    throw new CatalogError('limit', 'limite de prompts atingido');
  }
  return { name, text };
}

/** @param {unknown} raw */
function parseSkills(raw) {
  if (!Array.isArray(raw)) throw new CatalogError('bad-request', 'informe skills como lista');
  if (raw.length > MAX_SKILLS) throw new CatalogError('limit', 'limite de skills atingido');
  const seen = new Set();
  const skills = [];
  for (const value of raw) {
    if (!isSkillName(value)) {
      throw new CatalogError('bad-request', 'nome de skill inválido');
    }
    if (seen.has(value)) continue;
    seen.add(value);
    skills.push(value);
  }
  return skills;
}

/** @param {unknown} raw */
function normalizeStoredPrompt(raw) {
  if (raw === null || typeof raw !== 'object' || Array.isArray(raw)) {
    throw new CatalogError('prompt-store-corrupt', 'entrada de prompt inválida');
  }
  if (typeof raw.id !== 'string' || !/^[1-9]\d*$/.test(raw.id)) {
    throw new CatalogError('prompt-store-corrupt', 'identificador de prompt inválido');
  }
  if (
    typeof raw.name !== 'string' ||
    raw.name === '' ||
    raw.name !== raw.name.trim() ||
    raw.name.length > MAX_NAME_LENGTH ||
    typeof raw.text !== 'string' ||
    raw.text === '' ||
    raw.text !== raw.text.trim() ||
    raw.text.length > MAX_TEXT_LENGTH
  ) {
    throw new CatalogError('prompt-store-corrupt', 'conteúdo de prompt inválido');
  }
  return { id: raw.id, name: raw.name, text: raw.text };
}

/**
 * Lê o formato gravado e recusa qualquer documento que não seja exatamente o
 * esperado. Não descarta entradas em silêncio.
 * @param {unknown} raw
 */
export function normalizePromptLibrary(raw) {
  if (raw === null || typeof raw !== 'object' || Array.isArray(raw)) {
    throw new CatalogError('prompt-store-corrupt', 'biblioteca de prompts inválida');
  }
  if (raw.version !== 1) {
    throw new CatalogError('prompt-store-corrupt', 'versão da biblioteca desconhecida');
  }
  if (typeof raw.initialized !== 'boolean') {
    throw new CatalogError('prompt-store-corrupt', 'estado de inicialização inválido');
  }
  if (!Array.isArray(raw.prompts) || raw.prompts.length > MAX_PROMPTS) {
    throw new CatalogError('prompt-store-corrupt', 'lista de prompts inválida');
  }
  const prompts = raw.prompts.map(normalizeStoredPrompt);
  const ids = new Set();
  const names = new Set();
  let highest = 0;
  for (const prompt of prompts) {
    if (ids.has(prompt.id)) {
      throw new CatalogError('prompt-store-corrupt', 'identificador de prompt repetido');
    }
    const key = promptNameKey(prompt.name);
    if (names.has(key)) {
      throw new CatalogError('prompt-store-corrupt', 'nome de prompt repetido');
    }
    ids.add(prompt.id);
    names.add(key);
    highest = Math.max(highest, Number(prompt.id));
  }
  const nextId =
    Number.isInteger(raw.nextId) && raw.nextId > 0 ? Math.max(raw.nextId, highest + 1) : highest + 1;
  let skills;
  try {
    skills = parseSkills(raw.skills);
  } catch {
    throw new CatalogError('prompt-store-corrupt', 'lista de skills inválida');
  }
  return {
    version: 1,
    initialized: raw.initialized,
    nextId,
    prompts,
    skills,
  };
}

/**
 * Aplica uma operação à biblioteca.
 * @param {object} state
 * @param {{ op: string, [key: string]: unknown }} input
 */
export function applyPromptOp(state, input) {
  const op = input?.op;

  if (op === 'seed') {
    if (state.initialized) return state;
    if (!Array.isArray(input.prompts)) {
      throw new CatalogError('bad-request', 'informe prompts como lista');
    }
    const pending = [];
    for (const item of input.prompts) {
      if (item === null || typeof item !== 'object') {
        throw new CatalogError('bad-request', 'prompt inválido');
      }
      const valid = validatePrompt(item.name, item.text, state.prompts.concat(pending));
      pending.push({ id: String(state.nextId + pending.length), ...valid });
    }
    state.prompts.push(...pending);
    state.nextId += pending.length;
    state.initialized = true;
    return state;
  }

  if (op === 'add') {
    const valid = validatePrompt(input.name, input.text, state.prompts);
    const prompt = { id: String(state.nextId), ...valid };
    state.prompts.push(prompt);
    state.nextId += 1;
    state.initialized = true;
    return state;
  }

  if (op === 'update') {
    const id = typeof input.id === 'number' ? String(input.id) : input.id;
    if (typeof id !== 'string' || id === '') {
      throw new CatalogError('bad-request', 'informe o id do prompt');
    }
    const index = state.prompts.findIndex((prompt) => prompt.id === id);
    if (index === -1) throw new CatalogError('not-found', 'prompt não encontrado');
    const valid = validatePrompt(
      input.name,
      input.text,
      state.prompts.filter((prompt) => prompt.id !== id),
    );
    state.prompts[index] = { id, ...valid };
    state.initialized = true;
    return state;
  }

  if (op === 'remove') {
    const id = typeof input.id === 'number' ? String(input.id) : input.id;
    if (typeof id !== 'string' || id === '') {
      throw new CatalogError('bad-request', 'informe o id do prompt');
    }
    const index = state.prompts.findIndex((prompt) => prompt.id === id);
    if (index === -1) throw new CatalogError('not-found', 'prompt não encontrado');
    state.prompts.splice(index, 1);
    return state;
  }

  if (op === 'import') {
    if (!Array.isArray(input.prompts)) {
      throw new CatalogError('bad-request', 'informe prompts como lista');
    }
    for (const item of input.prompts) {
      if (state.prompts.length >= MAX_PROMPTS) break;
      if (item === null || typeof item !== 'object') continue;
      let valid;
      try {
        valid = validatePrompt(item.name, item.text, state.prompts);
      } catch (error) {
        if (error instanceof CatalogError) continue;
        throw error;
      }
      state.prompts.push({ id: String(state.nextId), ...valid });
      state.nextId += 1;
    }
    return state;
  }

  if (op === 'setSkills') {
    state.skills = parseSkills(input.skills);
    return state;
  }

  throw new CatalogError('bad-request', `operação desconhecida: ${String(op)}`);
}

/**
 * Abre o armazenamento da biblioteca.
 * @param {{ dir: string, now?: () => number }} options
 */
export function openPromptLibraryStore(options) {
  const dir = options.dir;
  const now = options.now ?? Date.now;
  const file = join(dir, 'prompts.json');

  async function read() {
    let raw;
    try {
      raw = await readFile(file, 'utf8');
    } catch (error) {
      if (error?.code === 'ENOENT') return emptyPromptLibrary();
      throw error;
    }
    if (raw.length > MAX_PROMPT_LIBRARY_BYTES) {
      throw new CatalogError('prompt-store-corrupt', 'arquivo de prompts grande demais');
    }
    let parsed;
    try {
      parsed = JSON.parse(raw);
    } catch {
      throw new CatalogError('prompt-store-corrupt', 'arquivo de prompts corrompido');
    }
    return normalizePromptLibrary(parsed);
  }

  async function write(state) {
    const body = `${JSON.stringify(state, null, 2)}\n`;
    if (Buffer.byteLength(body, 'utf8') > MAX_PROMPT_LIBRARY_BYTES) {
      throw new CatalogError('too-large', 'biblioteca de prompts grande demais');
    }
    await mkdir(dir, { recursive: true });
    const temp = join(dir, `.prompts.${process.pid}.${now()}.tmp`);
    const handle = await open(temp, 'w', 0o600);
    try {
      await handle.writeFile(body, 'utf8');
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
    return state;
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

export default {
  applyPromptOp,
  emptyPromptLibrary,
  normalizePromptLibrary,
  openPromptLibraryStore,
};
