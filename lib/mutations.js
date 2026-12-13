/**
 * Mutações de skill: ligar, desligar, criar, editar e excluir.
 *
 * Toda mutação segue a mesma ordem: re-resolver a identidade pelo registro
 * oficial, gravar de forma atômica, confirmar o efeito e desfazer quando a
 * confirmação falha. Nenhuma rota aceita caminho de fora: o caminho vem do
 * registro que acabou de ser lido.
 *
 * @module dsh-skill-hub/mutations
 */

import { mkdir, open, readFile, rename, stat, unlink } from 'node:fs/promises';
import { basename, dirname, join } from 'node:path';

import { CatalogError, collectCatalog } from './catalog.js';
import { buildSkillFile, isSkillName, parseFrontmatter, rewriteFrontmatter } from './frontmatter.js';

/** Fila por arquivo: duas ações na mesma skill nunca se intercalam. */
const queues = new Map();

/**
 * Serializa tarefas que tocam a mesma chave.
 * @template T
 * @param {string} key
 * @param {() => Promise<T>} task
 * @returns {Promise<T>}
 */
export function serialize(key, task) {
  const previous = queues.get(key) ?? Promise.resolve();
  const run = previous.then(task, task);
  queues.set(
    key,
    run.then(
      () => undefined,
      () => undefined,
    ),
  );
  return run;
}

/** Espera curta para o provedor reprocessar o arquivo. */
function wait(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Re-resolve a skill pelo nome no catálogo oficial.
 * @param {object} deps
 * @param {{ name: string, cwd?: string }} input
 */
export async function resolveSkill(deps, input) {
  const catalog = await collectCatalog(deps, { cwd: input.cwd });
  const skill = catalog.skills.find((candidate) => candidate.name === input.name);
  if (skill === undefined) {
    throw new CatalogError('not-found', `skill não encontrada: ${input.name}`);
  }
  return skill;
}

/**
 * Grava o arquivo por troca atômica, preservando o modo.
 * @param {string} file
 * @param {string} text
 */
export async function writeAtomic(file, text) {
  const info = await stat(file);
  const temp = join(dirname(file), `.${basename(file)}.hub-${process.pid}-${Date.now()}.tmp`);
  const handle = await open(temp, 'w', info.mode);
  try {
    await handle.writeFile(text, 'utf8');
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
}

/**
 * Confirma no registro que a política mudou, tentando algumas vezes enquanto o
 * provedor reprocessa o arquivo.
 */
async function confirmInvocation(deps, input, expected) {
  const timing = deps.timing ?? {};
  const attempts = Number.isInteger(timing.attempts) ? timing.attempts : 10;
  const delayMs = Number.isInteger(timing.delayMs) ? timing.delayMs : 150;
  let last;
  for (let attempt = 0; attempt < Math.max(1, attempts); attempt += 1) {
    last = await resolveSkill(deps, input);
    if (last.modelInvocable === expected) return { confirmed: true, skill: last };
    if (delayMs > 0) await wait(delayMs);
  }
  return { confirmed: false, skill: last };
}

/**
 * Liga ou desliga a invocação pelo modelo.
 * @param {object} deps
 * @param {{ name: string, cwd?: string, enabled: boolean }} input
 */
export async function setModelInvocable(deps, input) {
  const skill = await resolveSkill(deps, input);
  if (skill.fileState !== 'editable') {
    throw new CatalogError(
      'not-editable',
      `a skill ${skill.name} não tem arquivo editável (${skill.fileState}); o DSH não obedece a um interruptor do painel`,
    );
  }
  if (skill.modelInvocable === input.enabled) {
    return { name: skill.name, modelInvocable: input.enabled, path: skill.path, unchanged: true };
  }

  return serialize(skill.path, async () => {
    const fresh = await resolveSkill(deps, input);
    if (fresh.path !== skill.path) {
      throw new CatalogError('conflict', 'a skill mudou de lugar; atualize a lista antes de tentar de novo');
    }
    if (fresh.modelInvocable === input.enabled) {
      return { name: fresh.name, modelInvocable: input.enabled, path: fresh.path, unchanged: true };
    }

    const original = await readFile(fresh.path, 'utf8');
    const next = rewriteFrontmatter(original, { disableModelInvocation: input.enabled ? false : true });
    if (next === original) {
      throw new CatalogError('no-change', 'nada mudou no arquivo; verifique o frontmatter da skill');
    }

    await writeAtomic(fresh.path, next);
    const result = await confirmInvocation(deps, input, input.enabled);
    if (result.confirmed === false) {
      await writeAtomic(fresh.path, original);
      throw new CatalogError(
        'not-effective',
        'o DSH não confirmou a mudança de invocação; o arquivo foi restaurado',
      );
    }
    return { name: fresh.name, modelInvocable: input.enabled, path: fresh.path, unchanged: false };
  });
}

/** Troca o corpo preservando o fim de linha do arquivo. */
function replaceBody(text, body) {
  const eol = text.includes('\r\n') ? '\r\n' : '\n';
  const marker = `${eol}---`;
  const start = text.indexOf(marker, 3);
  if (start === -1) throw new CatalogError('invalid-frontmatter', 'frontmatter sem fechamento');
  const head = text.slice(0, start + marker.length);
  return `${head}${eol}${eol}${body}${eol}`;
}

/** Diretório da skill: a pasta que contém o SKILL.md, ou a pasta do .md solto. */
function skillDirectory(skill) {
  return basename(skill.path) === 'SKILL.md' ? dirname(skill.path) : undefined;
}

/**
 * Garante que o destino está livre e que a raiz existe.
 * @param {string} dir
 */
async function ensureDirectory(dir) {
  await mkdir(dir, { recursive: true });
}

/**
 * Move uma skill para a lixeira central.
 * @param {object} deps
 * @param {{ name: string, cwd?: string }} input
 */
export async function removeSkill(deps, input) {
  const skill = await resolveSkill(deps, input);
  if (skill.fileState !== 'editable') {
    throw new CatalogError('not-editable', `a skill ${skill.name} não pode ser excluída daqui`);
  }
  if (skill.linked) {
    throw new CatalogError('not-deletable', 'skill ligada por symlink não é excluída para não mover o alvo');
  }
  if (deps.trash === undefined) {
    throw new CatalogError('unavailable', 'a lixeira não está disponível');
  }

  return serialize(skill.path, async () => {
    const fresh = await resolveSkill(deps, input);
    if (fresh.path !== skill.path) {
      throw new CatalogError('conflict', 'a skill mudou de lugar; atualize a lista');
    }
    const entry = await deps.trash.move({
      name: fresh.name,
      source: fresh.source,
      originalPath: fresh.path,
      directory: skillDirectory(fresh),
    });
    return { id: entry.id, name: entry.name, originalPath: entry.originalPath };
  });
}

/**
 * Cria uma skill nova em uma das raízes permitidas.
 * @param {object} deps
 * @param {{ name: string, description: string, whenToUse?: string, body: string, target: string, cwd?: string }} input
 */
export async function createSkill(deps, input) {
  if (!isSkillName(input.name)) {
    throw new CatalogError('bad-name', 'o nome precisa ser kebab-case: minúsculas, números e hífen');
  }
  const content = buildSkillFile({
    name: input.name,
    description: input.description ?? '',
    whenToUse: input.whenToUse,
    body: input.body ?? '',
  });
  const limit = deps.config?.maxBodyBytes ?? 65536;
  if (Buffer.byteLength(content, 'utf8') > limit) {
    throw new CatalogError('too-large', `o arquivo passa do limite de ${limit} bytes`);
  }

  const targets = deps.resolveTargets?.({ cwd: input.cwd }) ?? {};
  const root = targets[input.target];
  if (typeof root !== 'string') {
    throw new CatalogError('bad-target', `destino desconhecido: ${input.target}`);
  }

  const conflict = await resolveSkillOrUndefined(deps, { name: input.name, cwd: input.cwd });
  if (conflict !== undefined) {
    throw new CatalogError('exists', `já existe uma skill chamada ${input.name}`);
  }

  const directory = join(root, input.name);
  const file = join(directory, 'SKILL.md');
  await ensureDirectory(directory);
  try {
    const handle = await open(file, 'wx', 0o644);
    try {
      await handle.writeFile(content, 'utf8');
    } finally {
      await handle.close();
    }
  } catch (error) {
    if (error?.code === 'EEXIST') {
      throw new CatalogError('exists', `já existe um arquivo em ${file}`);
    }
    throw error;
  }

  return { name: input.name, path: file, target: input.target };
}

/** Re-resolve sem lançar quando a skill não existe. */
async function resolveSkillOrUndefined(deps, input) {
  try {
    return await resolveSkill(deps, input);
  } catch (error) {
    if (error instanceof CatalogError && error.code === 'not-found') return undefined;
    throw error;
  }
}

/**
 * Edita descrição, whenToUse e corpo de uma skill, preservando nome, local e
 * o estado de invocação.
 * @param {object} deps
 * @param {{ name: string, description: string, whenToUse?: string, body: string, cwd?: string }} input
 */
export async function updateSkill(deps, input) {
  const skill = await resolveSkill(deps, input);
  if (skill.fileState !== 'editable') {
    throw new CatalogError('not-editable', `a skill ${skill.name} não tem arquivo editável`);
  }
  const limit = deps.config?.maxBodyBytes ?? 65536;
  if (Buffer.byteLength(String(input.body ?? ''), 'utf8') > limit) {
    throw new CatalogError('too-large', `o corpo passa do limite de ${limit} bytes`);
  }
  if (typeof input.description !== 'string' || input.description.trim() === '') {
    throw new CatalogError('bad-request', 'a descrição é obrigatória');
  }

  return serialize(skill.path, async () => {
    const fresh = await resolveSkill(deps, input);
    if (fresh.path !== skill.path) {
      throw new CatalogError('conflict', 'a skill mudou de lugar; atualize a lista');
    }
    const original = await readFile(fresh.path, 'utf8');
    const parsed = parseFrontmatter(original);
    if (!parsed.valid) {
      throw new CatalogError('invalid-frontmatter', `frontmatter inválido: ${parsed.reason}`);
    }

    const withHeader = rewriteFrontmatter(original, {
      description: input.description,
      whenToUse: input.whenToUse,
    });
    const nextHeader = parseFrontmatter(withHeader);
    const body = String(input.body ?? '').replace(/\r\n/g, '\n').replace(/^\n+/, '').replace(/\s+$/, '');
    const rebuilt = replaceBody(withHeader, body);
    if (Buffer.byteLength(rebuilt, 'utf8') > limit) {
      throw new CatalogError('too-large', `o arquivo passa do limite de ${limit} bytes`);
    }
    if (nextHeader.data.description !== input.description) {
      throw new CatalogError('bad-request', 'a descrição não pôde ser gravada como texto');
    }

    await writeAtomic(fresh.path, rebuilt);
    try {
      const check = await readFile(fresh.path, 'utf8');
      const reparsed = parseFrontmatter(check);
      if (!reparsed.valid || reparsed.data.description !== input.description) {
        throw new Error('releitura não confere');
      }
    } catch (error) {
      await writeAtomic(fresh.path, original);
      throw new CatalogError('not-effective', `a edição não foi confirmada: ${error?.message ?? error}`);
    }
    return { name: fresh.name, path: fresh.path };
  });
}

export default {
  serialize,
  resolveSkill,
  setModelInvocable,
  removeSkill,
  createSkill,
  updateSkill,
  writeAtomic,
};
