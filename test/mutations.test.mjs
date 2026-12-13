import assert from 'node:assert/strict';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { test } from 'node:test';

import { buildSkillFile, parseFrontmatter, rewriteFrontmatter } from '../lib/frontmatter.js';
import {
  createSkill,
  removeSkill,
  resolveSkill,
  setModelInvocable,
  updateSkill,
} from '../lib/mutations.js';

function novaSkill(options = {}) {
  const root = mkdtempSync(path.join(tmpdir(), 'hub-mut-'));
  const name = options.name ?? 'teste';
  const file = path.join(root, name, 'SKILL.md');
  mkdirSync(path.dirname(file), { recursive: true });
  let content = buildSkillFile({
    name,
    description: options.description ?? 'descrição de teste',
    whenToUse: options.whenToUse,
    body: options.body ?? '# Corpo\n',
  });
  if (options.disabled === true) {
    content = rewriteFrontmatter(content, { disableModelInvocation: true });
  }
  if (options.raw !== undefined) content = options.raw;
  writeFileSync(file, content, 'utf8');
  return { root, file, name, content };
}

function registry(file, options = {}) {
  return {
    async list() {
      const raw = readFileSync(file, 'utf8');
      const parsed = parseFrontmatter(raw);
      if (!parsed.valid) return [];
      return [
        {
          name: parsed.data.name,
          description: parsed.data.description,
          whenToUse: parsed.data.whenToUse,
          invocation: { modelInvocable: !parsed.data.disableModelInvocation, userInvocable: true },
          source: options.source ?? 'user-dsh',
          provider: 'archify-plugin',
          path: options.path ?? file,
        },
      ];
    },
    async get(name) {
      return { name, content: parseFrontmatter(readFileSync(file, 'utf8')).body };
    },
  };
}

function deps(skill, overrides = {}) {
  return {
    skills: registry(skill.file),
    sessions: { list: () => [] },
    config: { extraAgents: false, maxBodyBytes: 65536 },
    dshHome: path.join(skill.root, '.dsh'),
    agentsHome: path.join(skill.root, '.agents'),
    logger: { warn() {} },
    timing: { attempts: 1, delayMs: 0 },
    resolveTargets: () => ({
      'user-dsh': path.join(skill.root, '.dsh', 'skills'),
      'user-agents': path.join(skill.root, '.agents', 'skills'),
      'project-dsh': path.join(skill.root, 'projeto', '.dsh', 'skills'),
    }),
    ...overrides,
  };
}

test('desligar escreve a chave e confirma pelo registro', async () => {
  const skill = novaSkill();
  const result = await setModelInvocable(deps(skill), { name: skill.name, cwd: skill.root, enabled: false });
  assert.equal(result.modelInvocable, false);
  assert.equal(result.unchanged, false);
  const parsed = parseFrontmatter(readFileSync(skill.file, 'utf8'));
  assert.equal(parsed.data.disableModelInvocation, true);
});

test('religar devolve os bytes originais', async () => {
  const skill = novaSkill();
  await setModelInvocable(deps(skill), { name: skill.name, cwd: skill.root, enabled: false });
  await setModelInvocable(deps(skill), { name: skill.name, cwd: skill.root, enabled: true });
  assert.equal(readFileSync(skill.file, 'utf8'), skill.content);
});

test('pedir o estado que já está valendo não toca no arquivo', async () => {
  const skill = novaSkill();
  const before = readFileSync(skill.file, 'utf8');
  const result = await setModelInvocable(deps(skill), { name: skill.name, cwd: skill.root, enabled: true });
  assert.equal(result.unchanged, true);
  assert.equal(readFileSync(skill.file, 'utf8'), before);
});

test('skill embutida ou de plugin recusa o interruptor', async () => {
  const skill = novaSkill();
  await assert.rejects(
    () =>
      setModelInvocable(deps(skill, { skills: registry(skill.file, { source: 'bundled' }) }), {
        name: skill.name,
        cwd: skill.root,
        enabled: false,
      }),
    /não tem arquivo editável/,
  );
});

test('caminho que mudou no meio do caminho vira conflito', async () => {
  const skill = novaSkill();
  let calls = 0;
  const base = registry(skill.file);
  const changing = {
    async list(options) {
      calls += 1;
      const entries = await base.list(options);
      if (calls > 1) entries[0].path = path.join(skill.root, 'outro', 'SKILL.md');
      return entries;
    },
    get: base.get,
  };
  await assert.rejects(
    () => setModelInvocable(deps(skill, { skills: changing }), { name: skill.name, cwd: skill.root, enabled: false }),
    /mudou de lugar/,
  );
});

test('registro que ignora o arquivo provoca rollback', async () => {
  const skill = novaSkill();
  const stuck = {
    async list() {
      return [
        {
          name: skill.name,
          description: 'descrição de teste',
          invocation: { modelInvocable: true, userInvitable: true, userInvocable: true },
          source: 'user-dsh',
          provider: 'archify-plugin',
          path: skill.file,
        },
      ];
    },
    async get() {
      return { name: skill.name, content: '' };
    },
  };
  await assert.rejects(
    () => setModelInvocable(deps(skill, { skills: stuck }), { name: skill.name, cwd: skill.root, enabled: false }),
    /não confirmou/,
  );
  assert.equal(readFileSync(skill.file, 'utf8'), skill.content);
});

test('duas ações simultâneas não intercalam a escrita', async () => {
  const skill = novaSkill();
  const shared = deps(skill);
  const results = await Promise.all([
    setModelInvocable(shared, { name: skill.name, cwd: skill.root, enabled: false }),
    setModelInvocable(shared, { name: skill.name, cwd: skill.root, enabled: false }),
  ]);
  assert.equal(results.every((result) => result.modelInvocable === false), true);
  const parsed = parseFrontmatter(readFileSync(skill.file, 'utf8'));
  assert.equal(parsed.data.disableModelInvocation, true);
  const fresh = await resolveSkill(shared, { name: skill.name, cwd: skill.root });
  assert.equal(fresh.modelInvocable, false);
});

test('criar grava no destino e recusa duplicado', async () => {
  const skill = novaSkill();
  const shared = deps(skill);
  const created = await createSkill(shared, {
    name: 'nova',
    description: 'uma nova skill',
    whenToUse: 'quando precisar',
    body: '# Passos',
    target: 'user-dsh',
    cwd: skill.root,
  });
  assert.equal(created.path, path.join(skill.root, '.dsh', 'skills', 'nova', 'SKILL.md'));
  assert.equal(existsSync(created.path), true);
  const parsed = parseFrontmatter(readFileSync(created.path, 'utf8'));
  assert.equal(parsed.valid, true);
  assert.equal(parsed.data.name, 'nova');

  // A skill criada passa a existir para o registro falso, que lê este arquivo.
  await assert.rejects(
    () =>
      createSkill(deps(skill, { skills: registry(created.path) }), {
        name: 'nova',
        description: 'duplicada',
        body: '',
        target: 'user-dsh',
        cwd: skill.root,
      }),
    /já existe/,
  );
});

test('criar recusa nome inválido e destino desconhecido', async () => {
  const skill = novaSkill();
  await assert.rejects(
    () => createSkill(deps(skill), { name: 'Nome Ruim', description: 'x', body: '', target: 'user-dsh' }),
    /kebab-case/,
  );
  await assert.rejects(
    () => createSkill(deps(skill), { name: 'ok', description: 'x', body: '', target: 'lua' }),
    /destino desconhecido/,
  );
});

test('editar troca descrição e corpo, mas preserva nome e invocação', async () => {
  const skill = novaSkill({ disabled: true, whenToUse: 'antes' });
  const result = await updateSkill(deps(skill), {
    name: skill.name,
    description: 'descrição nova',
    whenToUse: 'depois',
    body: '# Novo corpo\n\nlinha',
    cwd: skill.root,
  });
  assert.equal(result.name, skill.name);
  const raw = readFileSync(skill.file, 'utf8');
  const parsed = parseFrontmatter(raw);
  assert.equal(parsed.valid, true);
  assert.equal(parsed.data.name, skill.name);
  assert.equal(parsed.data.description, 'descrição nova');
  assert.equal(parsed.data.whenToUse, 'depois');
  assert.equal(parsed.data.disableModelInvocation, true);
  assert.equal(parsed.body, '# Novo corpo\n\nlinha\n');
});

test('editar exige descrição', async () => {
  const skill = novaSkill();
  await assert.rejects(
    () => updateSkill(deps(skill), { name: skill.name, description: '  ', body: 'x', cwd: skill.root }),
    /descrição é obrigatória/,
  );
});

test('excluir recusa symlink e skill sem arquivo editável', async () => {
  const skill = novaSkill();
  const trash = { async move() { throw new Error('não deveria mover'); } };
  await assert.rejects(
    () =>
      removeSkill(deps(skill, { trash, skills: registry(skill.file, { source: 'bundled' }) }), {
        name: skill.name,
        cwd: skill.root,
      }),
    /não pode ser excluída/,
  );
});

test('excluir entrega a skill para a lixeira', async () => {
  const skill = novaSkill();
  const moved = [];
  const trash = {
    async move(input) {
      moved.push(input);
      return { id: 'abc', name: input.name, originalPath: input.originalPath };
    },
  };
  const result = await removeSkill(deps(skill, { trash }), { name: skill.name, cwd: skill.root });
  assert.equal(result.id, 'abc');
  assert.equal(moved.length, 1);
  assert.equal(moved[0].originalPath, skill.file);
  assert.equal(moved[0].directory, path.dirname(skill.file));
});

test('excluir recusa skill ligada por symlink', async () => {
  const skill = novaSkill();
  const link = path.join(skill.root, 'ligada');
  const { symlinkSync } = await import('node:fs');
  symlinkSync(path.dirname(skill.file), link);
  const linkedFile = path.join(link, 'SKILL.md');
  const trash = { async move() { throw new Error('não deveria mover'); } };
  await assert.rejects(
    () => removeSkill(deps(skill, { trash, skills: registry(linkedFile) }), { name: skill.name, cwd: skill.root }),
    /symlink/,
  );
});
