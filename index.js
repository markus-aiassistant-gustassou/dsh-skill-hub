/**
 * Central de Skills: painel único para as skills do DSH.
 *
 * O host publica as rotas sob `/skill-hub`, resolve o catálogo pelo registro
 * oficial (`ctx.skills`) e grava o estado do painel em JSON atômico. O cliente
 * fica em `client.js` e é registrado pelos slots da interface.
 *
 * @module dsh-skill-hub
 */

import { readFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';

import { Config, resolveConfig } from './lib/config.js';
import { createRoutes, PREFIX } from './lib/routes.js';
import { resolveTargets } from './lib/catalog.js';
import { createSkill, removeSkill, setModelInvocable, updateSkill } from './lib/mutations.js';
import { createTrash } from './lib/trash.js';
import { applyStateOp, openStateStore } from './lib/state.js';
import { importSkills } from './lib/import-skills.js';
import { applyPromptOp, openPromptLibraryStore } from './lib/prompt-library.js';

/** Lê a versão a cada montagem, para refletir o pacote em disco. */
function readVersion() {
  try {
    return JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8')).version;
  } catch {
    return 'desconhecida';
  }
}

export { Config };

/** Nome estável do plugin no cordis. */
export const name = 'skill-hub';

/** Serviços que precisam existir antes das rotas subirem. */
export const inject = ['webServer', 'sessions'];

/**
 * Monta as rotas do painel.
 * @param {import('@deepseek-ai/cordis').Context} ctx
 * @param {object} applied configuração já validada pelo Schemastery
 */
export function apply(ctx, applied) {
  const config = resolveConfig(applied);
  const logger = ctx.logger?.('skill-hub') ?? console;
  const dshHome = process.env.DSH_HOME ?? join(homedir(), '.dsh');
  const agentsHome = process.env.DSH_AGENTS_HOME ?? join(homedir(), '.agents');
  const dataDir = config.dataDir !== '' ? config.dataDir : join(dshHome, 'dsh-skill-hub');
  const promptLibrary = openPromptLibraryStore({ dir: dataDir });

  const deps = {
    version: readVersion(),
    loadedAt: new Date().toISOString(),
    config,
    dshHome,
    agentsHome,
    dataDir,
    logger,
    ctx,
    get skills() {
      return ctx.get?.('skills', false) ?? ctx.skills;
    },
    get sessions() {
      return ctx.sessions;
    },
    resolveTargets: (options) => resolveTargets(deps, options),
    overrides: () => overrides,
    toggle: (input) => setModelInvocable(deps, input),
    create: (input) => createSkill(deps, input),
    update: (input) => updateSkill(deps, input),
    importSkills: (input) => importSkills(deps, input),
    deleteSkill: (input) => removeSkill({ ...deps, trash }, input),
    trashList: () => trash.list(),
    trashRestore: (id) => trash.restore(id),
    trashPurge: (id) => trash.purge(id),
    stateGet: () => state.read(),
    stateApply: async (body) => {
      const next = await state.update((draft) => applyStateOp(draft, body));
      overrides = next.options ?? {};
      return next;
    },
    promptGet: () => promptLibrary.read(),
    promptApply: async (body) =>
      promptLibrary.update((draft) => applyPromptOp(draft, body)),
  };

  const trash = createTrash({ dir: join(dataDir, 'trash'), logger });
  const state = openStateStore({ dir: dataDir, logger });
  /** Overrides do painel (estado) que o catálogo consulta de forma síncrona. */
  let overrides = {};
  const refreshOverrides = () => {
    state
      .read()
      .then((current) => {
        overrides = current.options ?? {};
      })
      .catch(() => undefined);
  };
  refreshOverrides();

  const handler = createRoutes(deps);

  ctx.effect(() => {
    const dispose = ctx.webServer.register({ kind: 'prefix', path: PREFIX, handler });
    return () => {
      if (typeof dispose === 'function') dispose();
    };
  }, 'skill-hub: rotas');
}
