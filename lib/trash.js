/**
 * Lixeira central: o que sai do painel primeiro vai para cá.
 *
 * A lixeira fica em `$DSH_HOME/dsh-skill-hub/trash/<id>/`, com um `meta.json`
 * por entrada. Mover uma skill de pasta move a pasta inteira, para não deixar
 * recursos órfãos; mover uma skill de arquivo único move só o `.md`. Restaurar
 * recusa destino ocupado e nunca sobrescreve.
 *
 * @module dsh-skill-hub/trash
 */

import { randomBytes } from 'node:crypto';
import { existsSync } from 'node:fs';
import { cp, mkdir, open, readFile, readdir, rename, rm, stat } from 'node:fs/promises';
import { dirname, join } from 'node:path';

import { CatalogError } from './catalog.js';

/** Operações de arquivo injetáveis, para teste. */
const DEFAULT_OPS = { cp, mkdir, open, readFile, readdir, rename, rm, stat, existsSync };

/**
 * Move respeitando o sistema de arquivos; em `EXDEV`, copia e remove.
 * @param {object} ops
 * @param {string} source
 * @param {string} target
 */
async function movePath(ops, source, target) {
  try {
    await ops.rename(source, target);
    return;
  } catch (error) {
    if (error?.code !== 'EXDEV') throw error;
  }
  await ops.cp(source, target, { recursive: true, errorOnExist: true, force: false });
  await ops.rm(source, { recursive: true, force: true });
}

/** Tamanho aproximado de um arquivo ou pasta. */
async function sizeOf(ops, target) {
  try {
    const info = await ops.stat(target);
    if (info.isFile()) return info.size;
    if (!info.isDirectory()) return 0;
    let total = 0;
    for (const entry of await ops.readdir(target, { withFileTypes: true })) {
      total += await sizeOf(ops, join(target, entry.name));
    }
    return total;
  } catch {
    return 0;
  }
}

/**
 * Abre a lixeira.
 * @param {{ dir: string, logger?: object, ops?: object, now?: () => number }} options
 */
export function createTrash(options) {
  const ops = { ...DEFAULT_OPS, ...(options.ops ?? {}) };
  const now = options.now ?? Date.now;
  const logger = options.logger;
  const dir = options.dir;

  /** @param {string} id */
  function entryDir(id) {
    return join(dir, id);
  }

  /** Valida o identificador para não sair da pasta da lixeira. */
  function assertId(id) {
    if (typeof id !== 'string' || !/^[0-9]+-[0-9a-f]{6}$/.test(id)) {
      throw new CatalogError('bad-request', 'identificador de lixeira inválido');
    }
  }

  /** @param {string} id */
  async function readMeta(id) {
    assertId(id);
    try {
      const raw = await ops.readFile(join(entryDir(id), 'meta.json'), 'utf8');
      const meta = JSON.parse(raw);
      if (meta === null || typeof meta !== 'object' || meta.id !== id) {
        throw new Error('meta.json não confere');
      }
      return meta;
    } catch (error) {
      if (error instanceof CatalogError) throw error;
      throw new CatalogError('not-found', `entrada de lixeira não encontrada: ${id}`);
    }
  }

  async function ensure() {
    await ops.mkdir(dir, { recursive: true });
  }

  /** Lista as entradas mais recentes primeiro. */
  async function list() {
    await ensure();
    let names;
    try {
      names = await ops.readdir(dir, { withFileTypes: true });
    } catch (error) {
      logger?.warn?.(`lixeira ilegível: ${error?.message ?? error}`);
      return { entries: [] };
    }
    const entries = [];
    for (const name of names) {
      if (!name.isDirectory()) continue;
      try {
        const meta = await readMeta(name.name);
        entries.push({
          id: meta.id,
          name: meta.name,
          source: meta.source,
          originalPath: meta.originalPath,
          trashedAt: meta.trashedAt,
          sizeBytes: meta.sizeBytes ?? 0,
          movedDirectory: meta.movedDirectory === true,
        });
      } catch (error) {
        logger?.warn?.(`entrada de lixeira ignorada (${name.name}): ${error?.message ?? error}`);
      }
    }
    entries.sort((left, right) => String(right.trashedAt).localeCompare(String(left.trashedAt)));
    return { entries };
  }

  /**
   * Move uma skill para a lixeira.
   * @param {{ name: string, source: string, originalPath: string, directory?: string }} input
   */
  async function move(input) {
    await ensure();
    const id = `${now()}-${randomBytes(3).toString('hex')}`;
    const target = entryDir(id);
    await ops.mkdir(target, { recursive: true });

    const movedDirectory = typeof input.directory === 'string' && input.directory !== '';
    const source = movedDirectory ? input.directory : input.originalPath;
    const movedPath = join(target, movedDirectory ? 'skill' : 'SKILL.md');
    await movePath(ops, source, movedPath);

    const meta = {
      id,
      name: input.name,
      source: input.source,
      originalPath: input.originalPath,
      movedPath,
      movedDirectory,
      trashedAt: new Date(now()).toISOString(),
      sizeBytes: await sizeOf(ops, movedPath),
    };

    const temp = join(target, 'meta.json.tmp');
    const handle = await ops.open(temp, 'w', 0o644);
    try {
      await handle.writeFile(`${JSON.stringify(meta, null, 2)}\n`, 'utf8');
      await handle.sync();
    } finally {
      await handle.close();
    }
    await ops.rename(temp, join(target, 'meta.json'));
    return meta;
  }

  /**
   * Devolve a skill ao caminho original; recusa destino ocupado.
   * @param {string} id
   */
  async function restore(id) {
    const meta = await readMeta(id);
    const destination = meta.originalPath;
    if (typeof destination !== 'string' || destination === '') {
      throw new CatalogError('not-found', 'a entrada não guarda o caminho original');
    }
    const destinationDir = meta.movedDirectory === true ? dirname(destination) : destination;
    if (ops.existsSync(destinationDir)) {
      throw new CatalogError('conflict', `o destino já existe: ${destinationDir}`);
    }
    await ops.mkdir(dirname(destination), { recursive: true });
    if (meta.movedDirectory === true) {
      await movePath(ops, meta.movedPath, dirname(destination));
    } else {
      await movePath(ops, meta.movedPath, destination);
    }
    await ops.rm(entryDir(id), { recursive: true, force: true });
    return { id, name: meta.name, path: destination };
  }

  /**
   * Apaga uma entrada para sempre.
   * @param {string} id
   */
  async function purge(id) {
    await readMeta(id);
    await ops.rm(entryDir(id), { recursive: true, force: true });
    return { id, purged: true };
  }

  return { dir, list, move, restore, purge };
}

export default createTrash;
