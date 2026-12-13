import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { test } from 'node:test';

import {
  collectCatalog,
  estimateTokens,
  findProjectRoot,
  readSkill,
  resolveTargets,
} from '../lib/catalog.js';

function entry(overrides = {}) {
  return {
    name: 'exemplo',
    description: 'descrição curta',
    invocation: { modelInvocable: true, userInvocable: true },
    source: 'project-dsh',
    provider: 'filesystem',
    path: '/obra/a/.dsh/skills/exemplo/SKILL.md',
    ...overrides,
  };
}

function setup(byCwd, extra = {}) {
  const calls = [];
  const skills = {
    async list(options) {
      calls.push(options.cwd);
      const factory = byCwd[options.cwd];
      if (factory === undefined) throw new Error('registro indisponível');
      return typeof factory === 'function' ? factory() : factory;
    },
    async get(name, options) {
      return { name, content: `corpo de ${name} em ${options.cwd}`, invocation: { modelInvocable: true, userInvocable: true } };
    },
  };
  const sessions = {
    list: () => [{ header: { cwd: '/obra/a' } }, { header: { cwd: '/obra/b' } }],
  };
  const deps = {
    skills,
    sessions,
    dshHome: '/raiz/.dsh',
    agentsHome: '/raiz/.agents',
    config: { extraAgents: true, extraAgentDirs: [] },
    logger: { warn() {} },
    ...extra,
  };
  return { deps, calls };
}

test('o workspace ativo vem primeiro e diretórios repetidos são fundidos', async () => {
  const { deps, calls } = setup({ '/obra/a': [entry()], '/obra/b': [] });
  const catalog = await collectCatalog(deps, { cwd: '/obra/a' });
  assert.equal(catalog.workspaces[0].root, '/obra/a');
  assert.equal(catalog.workspaces.length, 2);
  assert.deepEqual(calls, ['/obra/a', '/obra/b']);
  assert.equal(catalog.complete, true);
});

test('nome duplicado entre workspaces do mesmo rank fica com o workspace ativo', async () => {
  const { deps } = setup({
    '/obra/a': [entry({ path: '/obra/a/.dsh/skills/dup/SKILL.md', name: 'dup' })],
    '/obra/b': [entry({ path: '/obra/b/.dsh/skills/dup/SKILL.md', name: 'dup' })],
  });
  const catalog = await collectCatalog(deps, { cwd: '/obra/a' });
  const dup = catalog.skills.filter((skill) => skill.name === 'dup');
  assert.equal(dup.length, 1);
  assert.equal(dup[0].path, '/obra/a/.dsh/skills/dup/SKILL.md');
});

test('o rank oficial decide entre origens diferentes', async () => {
  const { deps } = setup({
    '/obra/a': [
      entry({ name: 'igual', source: 'user-dsh', path: '/raiz/.dsh/skills/igual/SKILL.md' }),
      entry({ name: 'igual', source: 'project-dsh', path: '/obra/a/.dsh/skills/igual/SKILL.md' }),
    ],
    '/obra/b': [],
  });
  const catalog = await collectCatalog(deps, { cwd: '/obra/a' });
  const igual = catalog.skills.find((skill) => skill.name === 'igual');
  assert.equal(igual.source, 'project-dsh');
});

test('skill desligada continua na lista, marcada', async () => {
  const { deps } = setup({
    '/obra/a': [entry({ invocation: { modelInvocable: false, userInvocable: true } })],
    '/obra/b': [],
  });
  const catalog = await collectCatalog(deps, { cwd: '/obra/a' });
  assert.equal(catalog.skills[0].modelInvocable, false);
});

test('sem caminho é virtual; provider diferente é arquivo de plugin; bundled não é editável', async () => {
  const { deps } = setup({
    '/obra/a': [
      entry({ name: 'sem-arquivo', path: undefined, provider: 'plugin-x' }),
      entry({ name: 'de-plugin', provider: 'plugin-x', source: 'runtime', path: '/fora/SKILL.md' }),
      entry({ name: 'embutida', source: 'bundled', path: '/instalado/SKILL.md' }),
      entry({ name: 'editavel' }),
      entry({ name: 'arquivo-local', source: 'user-dsh', provider: 'archify-plugin', path: '/raiz/.dsh/skills/arquivo-local/SKILL.md' }),
    ],
    '/obra/b': [],
  });
  const catalog = await collectCatalog(deps, { cwd: '/obra/a' });
  const byName = Object.fromEntries(catalog.skills.map((skill) => [skill.name, skill]));
  assert.equal(byName['sem-arquivo'].fileState, 'virtual');
  assert.equal(byName['de-plugin'].fileState, 'provider-file');
  assert.equal(byName['embutida'].fileState, 'provider-file');
  assert.equal(byName.editavel.fileState, 'editable');
  assert.equal(byName['arquivo-local'].fileState, 'editable');
});

test('symlink no caminho é marcado como ligado', async () => {
  const dir = mkdtempSync(path.join(tmpdir(), 'hub-link-'));
  const target = path.join(dir, 'real');
  mkdirSync(target);
  writeFileSync(path.join(target, 'SKILL.md'), '---\nname: ligada\ndescription: x\n---\n');
  const link = path.join(dir, 'ligada');
  symlinkSync(target, link);
  const { deps } = setup({
    '/obra/a': [entry({ name: 'ligada', path: path.join(link, 'SKILL.md') })],
    '/obra/b': [],
  });
  const catalog = await collectCatalog(deps, { cwd: '/obra/a' });
  const ligada = catalog.skills.find((skill) => skill.name === 'ligada');
  assert.equal(ligada.linked, true);
});

test('pasta de outro agente entra somente leitura e ignora arquivo inválido', async () => {
  const dir = mkdtempSync(path.join(tmpdir(), 'hub-extra-'));
  mkdirSync(path.join(dir, 'boa'));
  writeFileSync(
    path.join(dir, 'boa', 'SKILL.md'),
    '---\nname: boa\ndescription: veio do Claude\n---\n\n# Boa\n',
  );
  mkdirSync(path.join(dir, 'ruim'));
  writeFileSync(path.join(dir, 'ruim', 'SKILL.md'), 'sem frontmatter\n');
  const { deps } = setup(
    { '/obra/a': [], '/obra/b': [] },
    { config: { extraAgents: true, extraAgentDirs: [{ id: 'claude', label: 'Claude', path: dir }] } },
  );
  const catalog = await collectCatalog(deps, { cwd: '/obra/a' });
  const extra = catalog.skills.filter((skill) => skill.extraAgent === 'claude');
  assert.equal(extra.length, 1);
  assert.equal(extra[0].name, 'boa');
  assert.equal(extra[0].fileState, 'readonly');
  assert.equal(extra[0].modelInvocable, false);
});

test('pasta de outro agente inexistente não quebra a lista', async () => {
  const { deps } = setup(
    { '/obra/a': [], '/obra/b': [] },
    { config: { extraAgents: true, extraAgentDirs: [{ id: 'codex', label: 'Codex', path: '/nao/existe' }] } },
  );
  const catalog = await collectCatalog(deps, { cwd: '/obra/a' });
  assert.deepEqual(catalog.skills, []);
  assert.equal(catalog.complete, true);
});

test('uma origem que falha deixa a lista incompleta, mas não vazia', async () => {
  const { deps } = setup({
    '/obra/a': [entry({ name: 'visivel' })],
    // /obra/b não está no mapa e lança
  });
  const catalog = await collectCatalog(deps, { cwd: '/obra/a' });
  assert.equal(catalog.complete, false);
  assert.equal(catalog.skills.length, 1);
});

test('os grupos saem ordenados pelo rank e contam as skills', async () => {
  const { deps } = setup({
    '/obra/a': [
      entry({ name: 'u', source: 'user-dsh' }),
      entry({ name: 'p', source: 'project-dsh' }),
      entry({ name: 'c', source: 'custom' }),
    ],
    '/obra/b': [],
  });
  const catalog = await collectCatalog(deps, { cwd: '/obra/a' });
  assert.deepEqual(
    catalog.groups.map((group) => group.id),
    ['project-dsh', 'custom', 'user-dsh'],
  );
  assert.equal(catalog.groups[0].count, 1);
});

test('tokens são estimados por quatro caracteres', () => {
  assert.equal(estimateTokens(''), 0);
  assert.equal(estimateTokens('abcd'), 1);
  assert.equal(estimateTokens('abcde'), 2);
  assert.equal(estimateTokens(undefined), 0);
});

test('readSkill devolve o corpo do registro', async () => {
  const { deps } = setup({ '/obra/a': [entry({ name: 'ler' })], '/obra/b': [] });
  const found = await readSkill(deps, { name: 'ler', cwd: '/obra/a' });
  assert.equal(found.name, 'ler');
  assert.equal(found.body, 'corpo de ler em /obra/a');
  assert.equal(found.fileState, 'editable');
});

test('readSkill recusa nome que não está na lista', async () => {
  const { deps } = setup({ '/obra/a': [], '/obra/b': [] });
  await assert.rejects(() => readSkill(deps, { name: 'fantasma', cwd: '/obra/a' }), /não encontrada/);
});

test('resolveTargets aponta para as três raízes de criação', () => {
  const targets = resolveTargets(
    { dshHome: '/raiz/.dsh', agentsHome: '/raiz/.agents' },
    { cwd: '/obra/a' },
  );
  assert.equal(targets['user-dsh'], '/raiz/.dsh/skills');
  assert.equal(targets['user-agents'], '/raiz/.agents/skills');
  assert.equal(targets['project-dsh'], '/obra/a/.dsh/skills');
});

test('findProjectRoot sobe até o ancestral com .git', () => {
  const dir = mkdtempSync(path.join(tmpdir(), 'hub-root-'));
  const project = path.join(dir, 'projeto');
  const nested = path.join(project, 'a', 'b');
  mkdirSync(path.join(project, '.git'), { recursive: true });
  mkdirSync(nested, { recursive: true });
  assert.equal(findProjectRoot(nested), project);
  assert.equal(findProjectRoot(project), project);
  const solto = path.join(dir, 'solto');
  mkdirSync(solto);
  assert.equal(findProjectRoot(solto), solto);
});

test('o override do painel desliga as pastas de outros agentes', async () => {
  const dir = mkdtempSync(path.join(tmpdir(), 'hub-extra-off-'));
  mkdirSync(path.join(dir, 'boa'));
  writeFileSync(
    path.join(dir, 'boa', 'SKILL.md'),
    '---\nname: boa\ndescription: veio do Claude\n---\n',
  );
  const { deps } = setup(
    { '/obra/a': [], '/obra/b': [] },
    {
      config: { extraAgents: true, extraAgentDirs: [{ id: 'claude', label: 'Claude', path: dir }] },
      overrides: () => ({ extraAgents: false }),
    },
  );
  const catalog = await collectCatalog(deps, { cwd: '/obra/a' });
  assert.equal(catalog.skills.filter((skill) => skill.extraAgent === 'claude').length, 0);
});
