/**
 * Catálogo de skills do painel.
 *
 * A fonte de verdade é o registro oficial (`ctx.skills`), o mesmo que alimenta
 * o modelo. Ele já aplica o rank das origens, resolve nomes duplicados, valida
 * o frontmatter e informa o caminho do arquivo. O painel não reescreve essas
 * regras: só as apresenta, acrescenta as pastas de outros agentes (somente
 * leitura) e calcula o custo estimado em tokens.
 *
 * @module dsh-skill-hub/catalog
 */

import { existsSync, lstatSync, readdirSync, readFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { basename, dirname, join, resolve } from 'node:path';

import { isSkillName, parseFrontmatter } from './frontmatter.js';

/** Origens cujo arquivo mora numa raiz local que o painel pode editar. */
export const LOCAL_SOURCES = new Set([
  'project-dsh',
  'project-agents',
  'custom',
  'user-dsh',
  'user-agents',
]);

/** Rank oficial de cada origem. */
export const SOURCE_RANKS = {
  'project-dsh': 100,
  'project-agents': 200,
  runtime: 250,
  custom: 300,
  'user-dsh': 400,
  'user-agents': 500,
  bundled: 600,
};

/** Pastas de skills de outros agentes, só para leitura. */
export const EXTRA_AGENTS = [
  { id: 'claude', label: 'Claude Code', env: 'CLAUDE_HOME', folder: '.claude' },
  { id: 'codex', label: 'Codex', env: 'CODEX_HOME', folder: '.codex' },
  { id: 'copilot', label: 'GitHub Copilot', env: 'COPILOT_HOME', folder: '.copilot' },
  { id: 'cursor', label: 'Cursor', env: 'CURSOR_HOME', folder: '.cursor' },
  { id: 'gemini', label: 'Google Antigravity', env: 'GEMINI_HOME', folder: '.gemini' },
  { id: 'windsurf', label: 'Windsurf', env: 'WINDSURF_HOME', folder: '.windsurf' },
  { id: 'qoder', label: 'Qoder', env: 'QODER_HOME', folder: '.qoder' },
  { id: 'trae', label: 'Trae', env: 'TRAE_HOME', folder: '.trae' },
];

/** Erro de catálogo com código estável para a rota traduzir. */
export class CatalogError extends Error {
  constructor(code, message) {
    super(message);
    this.name = 'CatalogError';
    this.code = code;
  }
}

/** @param {unknown} value */
function isText(value) {
  return typeof value === 'string' && value.trim() !== '';
}

/** @param {string} source */
export function rankOf(source) {
  return SOURCE_RANKS[source] ?? 700;
}

/**
 * Identificador do grupo mostrado no painel.
 * @param {string} source
 */
export function groupIdOf(source) {
  if (isText(source) && (source in SOURCE_RANKS || source === 'custom')) return source;
  if (source.startsWith('extra:')) return source;
  return `other:${source === '' ? 'unknown' : source}`;
}

/**
 * Estimativa de tokens por caracteres. Serve para ordem de grandeza, não para
 * cobrança.
 * @param {unknown} text
 */
export function estimateTokens(text) {
  if (typeof text !== 'string' || text === '') return 0;
  return Math.ceil(text.length / 4);
}

/**
 * Raiz do projeto: o ancestral mais próximo com `.git`; sem ele, o próprio
 * caminho.
 * @param {string} cwd
 */
export function findProjectRoot(cwd) {
  const start = resolve(cwd);
  let current = start;
  for (;;) {
    if (existsSync(join(current, '.git'))) return current;
    const parent = dirname(current);
    if (parent === current) return start;
    current = parent;
  }
}

/** @param {object} sessions */
function sessionCwds(sessions) {
  try {
    const list = sessions?.list?.();
    if (!Array.isArray(list)) return [];
    return list.map((session) => session?.header?.cwd).filter(isText);
  } catch {
    return [];
  }
}

/** Um link no arquivo ou na pasta que o contém conta como skill ligada. */
function isLinked(file) {
  try {
    if (lstatSync(file).isSymbolicLink()) return true;
  } catch {
    return false;
  }
  try {
    return lstatSync(dirname(file)).isSymbolicLink();
  } catch {
    return false;
  }
}

/** @param {string} value */
function expandHome(value) {
  if (value === '~') return homedir();
  if (value.startsWith('~/')) return join(homedir(), value.slice(2));
  return value;
}

/**
 * Uma entrada do registro vira a linha do painel.
 * @param {object} item
 * @param {string} root workspace que produziu a entrada
 */
function normalizeEntry(item, root) {
  const name = typeof item?.name === 'string' ? item.name : '';
  if (!isSkillName(name)) return undefined;
  if (!isText(item.description)) return undefined;

  const source = typeof item.source === 'string' && item.source !== '' ? item.source : 'unknown';
  const provider = typeof item.provider === 'string' ? item.provider : '';
  const file = typeof item.path === 'string' && item.path !== '' ? item.path : undefined;
  const invocation = item.invocation ?? {};

  // O nome do provedor varia por instalação (aqui o provedor de arquivos se
  // chama `archify-plugin`), então a editabilidade vem da origem: só uma raiz
  // local é editável. `bundled`, plugin e runtime são de leitura ou usam o
  // interruptor guardado no próprio painel.
  let fileState;
  if (file === undefined) fileState = 'virtual';
  else if (LOCAL_SOURCES.has(source)) fileState = 'editable';
  else fileState = 'provider-file';

  const whenToUse = isText(item.whenToUse) ? item.whenToUse : undefined;
  return {
    name,
    description: item.description,
    whenToUse,
    path: file,
    provider,
    source,
    level: groupIdOf(source),
    modelInvocable: invocation.modelInvocable !== false,
    userInvocable: invocation.userInvocable !== false,
    fileState,
    linked: file !== undefined && isLinked(file),
    summaryTokens: estimateTokens(item.description) + estimateTokens(whenToUse),
    workspaceRoot: root,
  };
}

/** Lê as skills de uma pasta de outro agente, sem seguir symlink. */
function scanExtraRoot(id, root, byName, groups) {
  let entries;
  try {
    entries = readdirSync(root, { withFileTypes: true });
  } catch {
    return;
  }
  for (const entry of entries) {
    if (entry.name.startsWith('.')) continue;
    let file;
    if (entry.isDirectory()) file = join(root, entry.name, 'SKILL.md');
    else if (entry.isFile() && entry.name.endsWith('.md')) file = join(root, entry.name);
    else continue;

    let raw;
    try {
      raw = readFileSync(file, 'utf8');
    } catch {
      continue;
    }
    const parsed = parseFrontmatter(raw);
    if (!parsed.valid) continue;
    const name = parsed.data.name;
    if (byName.has(name)) continue;
    const whenToUse = parsed.data.whenToUse;
    byName.set(name, {
      name,
      description: parsed.data.description,
      whenToUse: isText(whenToUse) ? whenToUse : undefined,
      path: file,
      provider: 'extra',
      source: `extra:${id}`,
      level: `extra:${id}`,
      modelInvocable: false,
      userInvocable: false,
      fileState: 'readonly',
      linked: isLinked(file),
      summaryTokens: estimateTokens(parsed.data.description) + estimateTokens(whenToUse),
      extraAgent: id,
      workspaceRoot: root,
    });
    groups.set(`extra:${id}`, 650 + groups.size);
  }
}

/**
 * Monta o catálogo do painel.
 * @param {object} deps
 * @param {{ cwd?: string }} options
 */
export async function collectCatalog(deps, options = {}) {
  const cwd = isText(options.cwd) ? options.cwd : process.cwd();
  const activeRoot = findProjectRoot(cwd);
  const roots = [];
  for (const root of [activeRoot, ...sessionCwds(deps.sessions).map(findProjectRoot)]) {
    if (!roots.includes(root)) roots.push(root);
  }
  const workspaces = roots.map((root) => ({ root, name: basename(root) || root }));

  const byName = new Map();
  const groupOrder = new Map();
  let complete = true;

  for (const root of roots) {
    let entries;
    try {
      entries = await deps.skills?.list?.({ cwd: root });
      if (!Array.isArray(entries)) entries = [];
    } catch (error) {
      complete = false;
      deps.logger?.warn?.(`catálogo: origem falhou para ${root}: ${error?.message ?? error}`);
      continue;
    }
    for (const item of entries) {
      const normalized = normalizeEntry(item, root);
      if (normalized === undefined) continue;
      const previous = byName.get(normalized.name);
      if (previous !== undefined && rankOf(previous.source) <= rankOf(normalized.source)) continue;
      byName.set(normalized.name, normalized);
      if (!groupOrder.has(normalized.level)) groupOrder.set(normalized.level, rankOf(normalized.source));
    }
  }

  const extraGroups = new Map();
  const config = deps.config ?? {};
  if (config.extraAgents !== false) {
    const seen = new Set();
    const declared = Array.isArray(config.extraAgentDirs) ? config.extraAgentDirs : [];
    const sources = [];
    for (const agent of EXTRA_AGENTS) {
      const base = isText(process.env[agent.env]) ? expandHome(process.env[agent.env]) : join(homedir(), agent.folder);
      sources.push({ id: agent.id, label: agent.label, path: join(base, 'skills') });
    }
    for (const declaredRoot of declared) {
      if (isText(declaredRoot.path)) {
        sources.push({ id: declaredRoot.id, label: declaredRoot.label, path: expandHome(declaredRoot.path) });
      }
    }
    for (const source of sources) {
      if (seen.has(source.path)) continue;
      seen.add(source.path);
      if (!existsSync(source.path)) continue;
      scanExtraRoot(source.id, source.path, byName, extraGroups);
    }
  }

  let extraIndex = 0;
  for (const id of extraGroups.keys()) {
    if (!groupOrder.has(id)) groupOrder.set(id, 650 + extraIndex);
    extraIndex += 1;
  }

  const disabled = deps.providerDisabled?.() ?? new Set();
  const skills = [...byName.values()];
  for (const skill of skills) {
    if (skill.fileState === 'editable') continue;
    if (disabled.has(`${skill.provider}|${skill.name}`)) skill.modelInvocable = false;
  }

  skills.sort((left, right) => {
    const rank = rankOf(left.source) - rankOf(right.source);
    if (rank !== 0) return rank;
    return left.name.localeCompare(right.name, 'pt-BR');
  });

  const counts = new Map();
  for (const skill of skills) {
    const id = skill.fileState === 'readonly' ? skill.level : groupIdOf(skill.source);
    counts.set(id, (counts.get(id) ?? 0) + 1);
  }
  const groups = [...groupOrder.entries()]
    .map(([id, order]) => ({ id, order, count: counts.get(id) ?? 0 }))
    .filter((group) => group.count > 0)
    .sort((left, right) => left.order - right.order);

  return { complete, workspaces, groups, skills };
}

/**
 * Lê a definição de uma skill já exibida no painel.
 * @param {object} deps
 * @param {{ name: string, cwd?: string }} input
 */
export async function readSkill(deps, input) {
  const catalog = await collectCatalog(deps, { cwd: input.cwd });
  const skill = catalog.skills.find((candidate) => candidate.name === input.name);
  if (skill === undefined) {
    throw new CatalogError('not-found', `skill não encontrada: ${input.name}`);
  }

  if (skill.provider !== 'extra' && skill.path !== undefined) {
    try {
      const definition = await deps.skills?.get?.(input.name, { cwd: skill.workspaceRoot });
      if (definition !== undefined && typeof definition.content === 'string') {
        return { ...skill, body: definition.content };
      }
    } catch (error) {
      deps.logger?.warn?.(`catálogo: corpo de ${input.name} indisponível: ${error?.message ?? error}`);
    }
  }

  if (skill.path === undefined) return { ...skill, body: '' };
  try {
    const raw = readFileSync(skill.path, 'utf8');
    const parsed = parseFrontmatter(raw);
    return { ...skill, body: parsed.valid || parsed.reason === 'unterminated' ? parsed.body : '' };
  } catch (error) {
    deps.logger?.warn?.(`catálogo: arquivo de ${input.name} ilegível: ${error?.message ?? error}`);
    return { ...skill, body: '' };
  }
}

/**
 * Raízes onde o painel pode criar uma skill.
 * @param {{ dshHome: string, agentsHome: string }} deps
 * @param {{ cwd?: string }} options
 */
export function resolveTargets(deps, options = {}) {
  const cwd = isText(options.cwd) ? options.cwd : process.cwd();
  return {
    'user-dsh': join(deps.dshHome, 'skills'),
    'user-agents': join(deps.agentsHome, 'skills'),
    'project-dsh': join(findProjectRoot(cwd), '.dsh', 'skills'),
  };
}

export default { collectCatalog, readSkill, resolveTargets, estimateTokens };
