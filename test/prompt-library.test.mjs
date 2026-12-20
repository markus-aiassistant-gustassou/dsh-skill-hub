import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { test } from 'node:test';

import {
  MAX_PROMPTS,
  applyPromptOp,
  emptyPromptLibrary,
  normalizePromptLibrary,
  openPromptLibraryStore,
  validatePrompt,
} from '../lib/prompt-library.js';

function store(overrides = {}) {
  const dir = mkdtempSync(path.join(tmpdir(), 'hub-prompts-'));
  return {
    dir,
    store: openPromptLibraryStore({
      dir,
      now: () => 1765660000000,
      ...overrides,
    }),
  };
}

function expectCode(fn, code) {
  assert.throws(fn, (error) => error?.code === code);
}

const seeds = [
  { name: 'Prompt 1', text: 'Rode os testes e corrija' },
  { name: 'Prompt 2', text: 'Resuma o diff' },
  { name: 'Prompt 3', text: 'Explique antes de mudar' },
];

test('sem arquivo, a biblioteca existe vazia e não inicializada', async () => {
  const { store: library } = store();
  assert.deepEqual(await library.read(), emptyPromptLibrary());
});

test('a primeira inicialização grava os três prompts e não se repete', async () => {
  const { store: library } = store();
  const seeded = await library.update((draft) => applyPromptOp(draft, { op: 'seed', prompts: seeds }));
  assert.equal(seeded.initialized, true);
  assert.deepEqual(seeded.prompts.map((prompt) => prompt.name), ['Prompt 1', 'Prompt 2', 'Prompt 3']);
  assert.deepEqual(seeded.prompts.map((prompt) => prompt.id), ['1', '2', '3']);

  const again = await library.update((draft) =>
    applyPromptOp(draft, { op: 'seed', prompts: [{ name: 'Outro', text: 'Não deve entrar' }] }),
  );
  assert.equal(again.prompts.length, 3);
  assert.equal(again.initialized, true);
});

test('remover todos não recria os padrões no próximo uso', async () => {
  const { store: library } = store();
  await library.write({
    ...emptyPromptLibrary(),
    initialized: true,
    nextId: 1,
    prompts: [],
  });
  const read = await library.read();
  assert.equal(read.initialized, true);
  assert.deepEqual(read.prompts, []);
  const again = await library.update((draft) =>
    applyPromptOp(draft, { op: 'seed', prompts: seeds }),
  );
  assert.deepEqual(again.prompts, []);
  assert.equal(again.initialized, true);
});

test('nomes repetidos são comparados sem acento, caixa e espaços extras', () => {
  const existing = [{ name: 'Ação   Rápida', text: 'texto' }];
  expectCode(() => validatePrompt('  acao rapida ', 'outro', existing), 'duplicate');
  assert.deepEqual(validatePrompt('  Novo  ', '\n linha 1 \n linha 2 \n', existing), {
    name: 'Novo',
    text: 'linha 1 \n linha 2',
  });
});

test('validação recusa vazio, tamanho excessivo e limite', () => {
  expectCode(() => validatePrompt('', 'texto', []), 'name-empty');
  expectCode(() => validatePrompt('a'.repeat(61), 'texto', []), 'name-too-long');
  expectCode(() => validatePrompt('nome', '', []), 'text-empty');
  expectCode(() => validatePrompt('nome', 'a'.repeat(10001), []), 'text-too-long');
  const full = Array.from({ length: MAX_PROMPTS }, (_, index) => ({ name: `p${index}` }));
  expectCode(() => validatePrompt('novo', 'texto', full), 'limit');
});

test('adicionar e remover mantém ids e ordem de criação', async () => {
  const { store: library } = store();
  await library.update((draft) =>
    applyPromptOp(draft, { op: 'seed', prompts: seeds }),
  );
  const added = await library.update((draft) =>
    applyPromptOp(draft, { op: 'add', name: 'Revisar', text: 'Leia e revise\ncom calma' }),
  );
  assert.equal(added.prompts.at(-1).id, '4');
  assert.equal(added.prompts.at(-1).text, 'Leia e revise\ncom calma');

  const removed = await library.update((draft) =>
    applyPromptOp(draft, { op: 'remove', id: '2' }),
  );
  assert.deepEqual(removed.prompts.map((prompt) => prompt.id), ['1', '3', '4']);
  expectCode(
    () => applyPromptOp(removed, { op: 'remove', id: '2' }),
    'not-found',
  );
});

test('editar mantém id e posição, aceita o mesmo nome e troca nome e texto', async () => {
  const { store: library } = store();
  await library.update((draft) => applyPromptOp(draft, { op: 'seed', prompts: seeds }));

  const sameName = await library.update((draft) =>
    applyPromptOp(draft, { op: 'update', id: '2', name: 'Prompt 2', text: 'Texto novo do prompt 2' }),
  );
  assert.deepEqual(sameName.prompts.map((prompt) => prompt.id), ['1', '2', '3']);
  assert.equal(sameName.prompts[1].text, 'Texto novo do prompt 2');

  const renamed = await library.update((draft) =>
    applyPromptOp(draft, { op: 'update', id: '2', name: '  Revisar diff ', text: 'Leia e revise' }),
  );
  assert.deepEqual(renamed.prompts.map((prompt) => prompt.name), ['Prompt 1', 'Revisar diff', 'Prompt 3']);
  assert.equal(renamed.prompts[1].id, '2');
  assert.equal(renamed.nextId, 4);
});

test('editar recusa nome de outro prompt, id desconhecido e id vazio sem alterar a lista', async () => {
  const { store: library } = store();
  const seeded = await library.update((draft) => applyPromptOp(draft, { op: 'seed', prompts: seeds }));
  expectCode(
    () => applyPromptOp(structuredClone(seeded), { op: 'update', id: '2', name: 'prompt 1', text: 'x' }),
    'duplicate',
  );
  expectCode(
    () => applyPromptOp(structuredClone(seeded), { op: 'update', id: '99', name: 'Novo', text: 'x' }),
    'not-found',
  );
  expectCode(
    () => applyPromptOp(structuredClone(seeded), { op: 'update', id: '', name: 'Novo', text: 'x' }),
    'bad-request',
  );
  expectCode(
    () => applyPromptOp(structuredClone(seeded), { op: 'update', id: '2', name: 'Prompt 2', text: '' }),
    'text-empty',
  );
  assert.deepEqual((await library.read()).prompts, seeded.prompts);
});

test('importar pula repetidos, inválidos e respeita o limite', () => {
  const state = emptyPromptLibrary();
  state.prompts.push({ id: '1', name: 'Existente', text: 'texto' });
  state.nextId = 2;
  const imported = applyPromptOp(state, {
    op: 'import',
    prompts: [
      { name: 'existente', text: 'repetido' },
      { name: '', text: 'sem nome' },
      { name: 'Novo', text: 'texto novo' },
      null,
    ],
  });
  assert.deepEqual(imported.prompts.map((prompt) => prompt.name), ['Existente', 'Novo']);
  assert.equal(imported.prompts[1].id, '2');
  assert.equal(imported.initialized, false);

  const seeded = applyPromptOp(imported, { op: 'seed', prompts: seeds });
  assert.deepEqual(
    seeded.prompts.map((prompt) => prompt.name),
    ['Existente', 'Novo', 'Prompt 1', 'Prompt 2', 'Prompt 3'],
  );
});

test('a escolha de skills valida nomes, remove repetidos e aceita lista vazia', () => {
  const state = emptyPromptLibrary();
  const withSkills = applyPromptOp(state, {
    op: 'setSkills',
    skills: ['humanizar', 'writing-skills', 'humanizar'],
  });
  assert.deepEqual(withSkills.skills, ['humanizar', 'writing-skills']);
  expectCode(
    () => applyPromptOp(withSkills, { op: 'setSkills', skills: ['Nome Inválido'] }),
    'bad-request',
  );
  assert.deepEqual(applyPromptOp(withSkills, { op: 'setSkills', skills: [] }).skills, []);
});

test('grava JSON válido, sem temporário, e mantém leitura após reabrir', async () => {
  const { dir, store: library } = store();
  await library.update((draft) => applyPromptOp(draft, { op: 'add', name: 'Um', text: 'texto' }));
  const raw = readFileSync(path.join(dir, 'prompts.json'), 'utf8');
  assert.equal(JSON.parse(raw).prompts[0].name, 'Um');
  assert.ok(raw.endsWith('\n'));
  assert.deepEqual(
    readdirSync(dir).filter((name) => name.endsWith('.tmp')),
    [],
  );
  const reopened = openPromptLibraryStore({ dir });
  assert.equal((await reopened.read()).prompts.length, 1);
});

test('duas atualizações simultâneas não perdem prompts', async () => {
  const { store: library } = store();
  await Promise.all([
    library.update((draft) => applyPromptOp(draft, { op: 'add', name: 'Um', text: 'a' })),
    library.update((draft) => applyPromptOp(draft, { op: 'add', name: 'Dois', text: 'b' })),
  ]);
  const back = await library.read();
  assert.deepEqual(back.prompts.map((prompt) => prompt.name).sort(), ['Dois', 'Um']);
});

test('arquivo corrompido gera erro e não é sobrescrito', async () => {
  const { dir, store: library } = store();
  mkdirSync(dir, { recursive: true });
  const file = path.join(dir, 'prompts.json');
  writeFileSync(file, '{ quebrado');
  await assert.rejects(library.read(), (error) => error?.code === 'prompt-store-corrupt');
  await assert.rejects(
    library.update((draft) => applyPromptOp(draft, { op: 'seed', prompts: seeds })),
    (error) => error?.code === 'prompt-store-corrupt',
  );
  assert.equal(readFileSync(file, 'utf8'), '{ quebrado');
});

test('normalização recusa estruturas desconhecidas ou inválidas', () => {
  expectCode(() => normalizePromptLibrary({ version: 2 }), 'prompt-store-corrupt');
  expectCode(
    () =>
      normalizePromptLibrary({
        version: 1,
        initialized: true,
        nextId: 1,
        prompts: [{ id: '1', name: 'A', text: 'x' }, { id: '1', name: 'B', text: 'y' }],
        skills: [],
      }),
    'prompt-store-corrupt',
  );
  const normalized = normalizePromptLibrary({
    version: 1,
    initialized: true,
    nextId: 1,
    prompts: [{ id: '7', name: 'A', text: 'x' }],
    skills: ['humanizar'],
  });
  assert.equal(normalized.nextId, 8);
});
