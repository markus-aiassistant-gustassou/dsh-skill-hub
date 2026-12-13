/**
 * Configuração do plugin Central de Skills.
 *
 * Todo padrão mora aqui, para o formulário, as rotas e o patch nunca
 * discordarem. O schema é validado pelo Schemastery na subida do plugin;
 * `resolveConfig` normaliza o que chega já montado.
 *
 * @module dsh-skill-hub/config
 */

import z from '@deepseek-ai/schemastery';

/** Destinos oferecidos ao criar uma skill, na ordem em que aparecem. */
export const DEFAULT_CREATE_TARGETS = ['user-dsh', 'user-agents', 'project-dsh'];

export const Config = z.object({
  language: z
    .string()
    .default('pt-BR')
    .description('Idioma preferido da interface. A interface sempre oferece português e inglês.'),
  dataDir: z
    .string()
    .default('')
    .description('Diretório do estado e da lixeira. Vazio usa $DSH_HOME/dsh-skill-hub.'),
  extraAgents: z
    .boolean()
    .default(true)
    .description('Lista as pastas de skills de outros agentes (Claude, Codex e afins), somente leitura.'),
  extraAgentDirs: z
    .array(
      z.object({
        id: z.string().description('Identificador curto, em ASCII.'),
        label: z.string().description('Nome mostrado no painel.'),
        path: z.string().description('Caminho absoluto da pasta de skills.'),
      }),
    )
    .default([])
    .description('Raízes extras de outros agentes, além das conhecidas.'),
  createTargets: z
    .array(z.string())
    .default(DEFAULT_CREATE_TARGETS)
    .description('Destinos que o formulário de criação oferece.'),
  maxBodyBytes: z
    .number()
    .min(1)
    .default(65536)
    .description('Limite do corpo de uma skill, em bytes.'),
  trashKeepDays: z
    .number()
    .min(0)
    .default(0)
    .description('Dias sugeridos antes de expurgar a lixeira. Zero mantém para sempre.'),
});

/** @param {unknown} value @returns {boolean} */
function isText(value) {
  return typeof value === 'string' && value.trim() !== '';
}

/** @param {unknown} value @returns {boolean} */
function isDirEntry(value) {
  return (
    value !== null &&
    typeof value === 'object' &&
    isText(value.id) &&
    isText(value.label) &&
    isText(value.path)
  );
}

/**
 * Normaliza a configuração já validada.
 * @param {object|undefined} applied
 */
export function resolveConfig(applied) {
  const raw = applied ?? {};
  const targets = Array.isArray(raw.createTargets)
    ? raw.createTargets.filter(isText)
    : [];
  const extra = Array.isArray(raw.extraAgentDirs) ? raw.extraAgentDirs.filter(isDirEntry) : [];
  return {
    language: isText(raw.language) ? raw.language : 'pt-BR',
    dataDir: typeof raw.dataDir === 'string' ? raw.dataDir : '',
    extraAgents: raw.extraAgents !== false,
    extraAgentDirs: extra.map((entry) => ({ id: entry.id, label: entry.label, path: entry.path })),
    createTargets: targets.length > 0 ? targets : DEFAULT_CREATE_TARGETS,
    maxBodyBytes:
      Number.isFinite(raw.maxBodyBytes) && raw.maxBodyBytes > 0
        ? Math.floor(raw.maxBodyBytes)
        : 65536,
    trashKeepDays:
      Number.isFinite(raw.trashKeepDays) && raw.trashKeepDays >= 0
        ? Math.floor(raw.trashKeepDays)
        : 0,
  };
}

export default Config;
