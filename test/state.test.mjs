import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { test } from 'node:test';

import {
  applyStateOp,
  emptyState,
  normalizeState,
  openStateStore,
} from '../lib/state.js';

function store(overrides = {}) {
  const dir = mkdtempSync(path.join(tmpdir(), 'hub-state-'));
  const warnings = [];
  const instance = openStateStore({
    dir,
    logger: { warn: (message) => warnings.push(String(message)) },
    now: () => 1765660000000,
    ...overrides,
  });
  return { dir, store: instance, warnings };
}

test('sem arquivo, o estado é vazio', async () => {
  const { store: state } = store();
  assert.deepEqual(await state.read(), emptyState());
});

test('grava e lê de volta, sem deixar temporário', async () => {
  const { dir, store: state } = store();
  await state.update((draft) => applyStateOp(draft, { op: 'category.create', name: 'Estudo' }));
  const back = await state.read();
  assert.equal(back.categories.length, 1);
  assert.equal(back.categories[0].name, 'Estudo');
  const leftovers = readdirSync(dir).filter((name) => name.endsWith('.tmp'));
  assert.deepEqual(leftovers, []);
});

test('arquivo corrompido degrada para vazio com aviso', async () => {
  const { dir, store: state, warnings } = store();
  mkdirSync(dir, { recursive: true });
  writeFileSync(path.join(dir, 'state.json'), '{ quebrado');
  assert.deepEqual(await state.read(), emptyState());
  assert.ok(warnings.some((message) => message.includes('corrompido')));
});

test('arquivo grande demais degrada para vazio com aviso', async () => {
  const { dir, store: state, warnings } = store();
  mkdirSync(dir, { recursive: true });
  writeFileSync(path.join(dir, 'state.json'), 'x'.repeat(1024 * 1024 + 10));
  assert.deepEqual(await state.read(), emptyState());
  assert.ok(warnings.some((message) => message.includes('grande demais')));
});

test('criar, renomear, ordenar e apagar categorias', () => {
  let state = emptyState();
  state = applyStateOp(state, { op: 'category.create', name: 'Um' });
  state = applyStateOp(state, { op: 'category.create', name: 'Dois' });
  assert.deepEqual(state.categories.map((item) => item.name), ['Um', 'Dois']);

  const second = state.categories[1].id;
  state = applyStateOp(state, { op: 'category.rename', id: second, name: 'Dois renomeada' });
  assert.equal(state.categories[1].name, 'Dois renomeada');

  state = applyStateOp(state, { op: 'category.order', ids: [second, state.categories[0].id] });
  assert.equal(state.categories[0].id, second);
  assert.deepEqual(state.categories.map((item) => item.order), [0, 1]);

  state = applyStateOp(state, { op: 'category.delete', id: second });
  assert.equal(state.categories.length, 1);
});

test('apagar categoria mantém a nota e solta a skill', () => {
  let state = emptyState();
  state = applyStateOp(state, { op: 'category.create', name: 'Estudo' });
  const id = state.categories[0].id;
  state = applyStateOp(state, { op: 'assign', name: 'humanizar', categoryId: id, order: 0 });
  state = applyStateOp(state, { op: 'note', name: 'humanizar', note: 'revisar prosa' });
  state = applyStateOp(state, { op: 'category.delete', id });
  assert.equal(state.assignments.humanizar.category, undefined);
  assert.equal(state.assignments.humanizar.note, 'revisar prosa');
});

test('atribuir sem categoria e sem nota remove a entrada', () => {
  let state = emptyState();
  state = applyStateOp(state, { op: 'assign', name: 'x', categoryId: undefined });
  assert.deepEqual(state.assignments, {});
});

test('nota é limitada a 2000 caracteres', () => {
  let state = emptyState();
  state = applyStateOp(state, { op: 'note', name: 'x', note: 'a'.repeat(2500) });
  assert.equal(state.assignments.x.note.length, 2000);
});

test('operação desconhecida vira erro', () => {
  assert.throws(() => applyStateOp(emptyState(), { op: 'excluir-tudo' }), /desconhecida/);
});

test('atribuir a categoria inexistente vira erro', () => {
  assert.throws(
    () => applyStateOp(emptyState(), { op: 'assign', name: 'x', categoryId: 'nao-existe' }),
    /categoria não encontrada/,
  );
});

test('normaliza ids repetidos e campos inválidos', () => {
  const normalized = normalizeState({
    version: 99,
    categories: [
      { id: 'a', name: 'A', order: 5 },
      { id: 'a', name: 'A repetida', order: 6 },
      { id: '', name: 'vazia' },
      { id: 'b', name: 'B', order: 6 },
    ],
    assignments: {
      bom: { category: 'a', note: 'nota', order: 2 },
      vazio: {},
      invalido: 'texto',
    },
  });
  assert.deepEqual(normalized.categories.map((item) => item.id), ['a', 'b']);
  assert.deepEqual(normalized.categories.map((item) => item.order), [0, 1]);
  assert.deepEqual(Object.keys(normalized.assignments), ['bom']);
  assert.equal(normalized.version, 1);
});

test('duas atualizações simultâneas não perdem dados', async () => {
  const { store: state } = store();
  await Promise.all([
    state.update((draft) => applyStateOp(draft, { op: 'category.create', name: 'Um' })),
    state.update((draft) => applyStateOp(draft, { op: 'category.create', name: 'Dois' })),
  ]);
  const back = await state.read();
  assert.deepEqual(back.categories.map((item) => item.name).sort(), ['Dois', 'Um']);
});

test('o arquivo gravado é JSON válido e legível', async () => {
  const { dir, store: state } = store();
  await state.update((draft) => applyStateOp(draft, { op: 'category.create', name: 'Ler' }));
  const raw = readFileSync(path.join(dir, 'state.json'), 'utf8');
  const parsed = JSON.parse(raw);
  assert.equal(parsed.categories[0].name, 'Ler');
  assert.ok(raw.endsWith('\n'));
});

test('o idioma é validado, normalizado e removido quando inválido', () => {
  let state = emptyState();
  state = applyStateOp(state, { op: 'language', language: 'en' });
  assert.equal(state.language, 'en');
  assert.equal(normalizeState({ language: 'pt-BR' }).language, 'pt-BR');
  assert.equal(normalizeState({ language: 'es' }).language, undefined);
  assert.throws(() => applyStateOp(emptyState(), { op: 'language', language: 'es' }), /idioma inválido/);
});

test('a opção de pastas de outros agentes é validada e normalizada', () => {
  let state = emptyState();
  state = applyStateOp(state, { op: 'options', extraAgents: false });
  assert.equal(state.options.extraAgents, false);
  assert.equal(normalizeState({ options: { extraAgents: true } }).options.extraAgents, true);
  assert.equal(normalizeState({ options: { extraAgents: 'sim' } }).options.extraAgents, undefined);
  assert.throws(() => applyStateOp(emptyState(), { op: 'options', extraAgents: 'não' }), /booleano/);
});
