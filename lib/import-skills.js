/**
 * Importação de skills de uma pasta do host ou de um arquivo zip.

 * A importação só cria: uma skill existente nunca é sobrescrita. Cada
 * candidato passa pelo mesmo parser do resto do painel, e o resultado reporta
 * o que foi criado, o que foi pulado por já existir e o que foi recusado, com
 * o motivo por arquivo.
 *
 * @module dsh-skill-hub/import-skills
 */

import { existsSync } from 'node:fs';
import { lstat, mkdir, open, readdir, readFile } from 'node:fs/promises';
import { isAbsolute, join } from 'node:path';

import { CatalogError, collectCatalog } from './catalog.js';
import { parseFrontmatter } from './frontmatter.js';
import { readZip } from './zip.js';

/**
 * Lê uma pasta um nível abaixo, aceitando `<nome>/SKILL.md` e `<nome>.md`.
 * Symlinks e entradas com ponto são ignorados.
 * @param {string} dir
 * @param {number} maxBytes
 */
async function scanDirectory(dir, maxBytes) {
  if (typeof dir !== 'string' || dir.trim() === '') {
    throw new CatalogError('bad-request', 'informe a pasta de origem');
  }
  if (!isAbsolute(dir)) {
    throw new CatalogError('bad-request', 'a pasta de origem precisa ser um caminho absoluto');
  }

  let entries;
  try {
    entries = await readdir(dir, { withFileTypes: true });
  } catch (error) {
    throw new CatalogError('bad-directory', `não foi possível ler a pasta ${dir}: ${error?.message ?? error}`);
  }

  const out = [];
  for (const entry of entries) {
    if (entry.name.startsWith('.')) continue;
    if (entry.isSymbolicLink()) continue;

    let file;
    if (entry.isDirectory()) file = join(dir, entry.name, 'SKILL.md');
    else if (entry.isFile() && entry.name.endsWith('.md')) file = join(dir, entry.name);
    else continue;

    try {
      const info = await lstat(file);
      if (!info.isFile()) continue;
      if (info.size > maxBytes) {
        out.push({ source: file, raw: undefined, reason: 'too-large' });
        continue;
      }
      out.push({ source: file, raw: await readFile(file, 'utf8') });
    } catch {
      continue;
    }
  }
  return out;
}

/** @param {string} base64 */
function decodeArchive(base64) {
  if (typeof base64 !== 'string' || base64.trim() === '') {
    throw new CatalogError('bad-request', 'envie o conteúdo do arquivo zip');
  }
  let buffer;
  try {
    buffer = Buffer.from(base64, 'base64');
  } catch {
    throw new CatalogError('bad-request', 'conteúdo base64 inválido');
  }
  if (buffer.length === 0) throw new CatalogError('bad-request', 'arquivo vazio');
  return buffer;
}

/**
 * Importa skills para uma das raízes de criação.
 * @param {object} deps
 * @param {{ mode: 'dir'|'zip', dir?: string, archiveBase64?: string, target: string, cwd?: string }} input
 */
export async function importSkills(deps, input) {
  const targets = deps.resolveTargets?.({ cwd: input.cwd }) ?? {};
  const root = targets[input.target];
  if (typeof root !== 'string') {
    throw new CatalogError('bad-target', `destino desconhecido: ${input.target}`);
  }
  const maxBytes = deps.config?.maxBodyBytes ?? 65536;

  let candidates;
  if (input.mode === 'dir') {
    candidates = await scanDirectory(input.dir, maxBytes);
  } else if (input.mode === 'zip') {
    const buffer = decodeArchive(input.archiveBase64);
    let entries;
    try {
      entries = readZip(buffer);
    } catch (error) {
      if (error?.name === 'ZipError') {
        throw new CatalogError(error.code, error.message);
      }
      throw error;
    }
    candidates = entries.map((entry) => ({ source: entry.path, raw: entry.data.toString('utf8') }));
  } else {
    throw new CatalogError('bad-request', 'modo de importação desconhecido');
  }

  const catalog = await collectCatalog(deps, { cwd: input.cwd });
  const existing = new Set(catalog.skills.map((skill) => skill.name));
  const seen = new Set();
  const result = { created: [], skipped: [], refused: [] };

  for (const candidate of candidates) {
    if (candidate.reason === 'too-large') {
      result.refused.push({ source: candidate.source, reason: 'too-large' });
      continue;
    }
    if (typeof candidate.raw !== 'string') continue;

    if (Buffer.byteLength(candidate.raw, 'utf8') > maxBytes) {
      result.refused.push({ source: candidate.source, reason: 'too-large' });
      continue;
    }

    const parsed = parseFrontmatter(candidate.raw);
    if (!parsed.valid) {
      result.refused.push({ source: candidate.source, reason: parsed.reason ?? 'invalid-frontmatter' });
      continue;
    }

    const name = parsed.data.name;
    if (seen.has(name)) {
      result.refused.push({ source: candidate.source, name, reason: 'duplicate' });
      continue;
    }
    seen.add(name);

    if (existing.has(name)) {
      result.skipped.push({ name, reason: 'exists' });
      continue;
    }

    const directory = join(root, name);
    const file = join(directory, 'SKILL.md');
    if (existsSync(file)) {
      result.skipped.push({ name, reason: 'exists' });
      continue;
    }

    await mkdir(directory, { recursive: true });
    try {
      const handle = await open(file, 'wx', 0o644);
      try {
        await handle.writeFile(candidate.raw, 'utf8');
      } finally {
        await handle.close();
      }
    } catch (error) {
      if (error?.code === 'EEXIST') {
        result.skipped.push({ name, reason: 'exists' });
        continue;
      }
      throw error;
    }
    result.created.push({ name, path: file });
  }

  return result;
}

export default { importSkills };
