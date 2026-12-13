import assert from 'node:assert/strict';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { test } from 'node:test';

import { createTrash } from '../lib/trash.js';

function setup(overrides = {}) {
  const root = mkdtempSync(path.join(tmpdir(), 'hub-trash-'));
  const trash = createTrash({
    dir: path.join(root, 'trash'),
    logger: { warn() {} },
    now: () => 1765660000000,
    ...overrides,
  });
  return { root, trash };
}

function skillFolder(root) {
  const dir = path.join(root, 'skills', 'apagar');
  mkdirSync(path.join(dir, 'references'), { recursive: true });
  writeFileSync(path.join(dir, 'SKILL.md'), '---\nname: apagar\ndescription: x\n---\n');
  writeFileSync(path.join(dir, 'references', 'nota.md'), 'conteúdo');
  return { dir, file: path.join(dir, 'SKILL.md') };
}

test('mover e restaurar uma skill de pasta devolve tudo como estava', async () => {
  const { root, trash } = setup();
  const skill = skillFolder(root);
  const before = readFileSync(skill.file, 'utf8');

  const meta = await trash.move({
    name: 'apagar',
    source: 'user-dsh',
    originalPath: skill.file,
    directory: skill.dir,
  });
  assert.equal(existsSync(skill.dir), false);
  assert.equal(existsSync(path.join(trash.dir, meta.id, 'skill', 'SKILL.md')), true);
  assert.equal(existsSync(path.join(trash.dir, meta.id, 'meta.json')), true);
  assert.equal(meta.movedDirectory, true);

  const list = await trash.list();
  assert.equal(list.entries.length, 1);
  assert.equal(list.entries[0].name, 'apagar');

  const restored = await trash.restore(meta.id);
  assert.equal(restored.path, skill.file);
  assert.equal(readFileSync(skill.file, 'utf8'), before);
  assert.equal(readFileSync(path.join(skill.dir, 'references', 'nota.md'), 'utf8'), 'conteúdo');
  assert.equal((await trash.list()).entries.length, 0);
});

test('restaurar com o destino ocupado recusa e mantém a entrada', async () => {
  const { root, trash } = setup();
  const skill = skillFolder(root);
  const meta = await trash.move({
    name: 'apagar',
    source: 'user-dsh',
    originalPath: skill.file,
    directory: skill.dir,
  });
  mkdirSync(skill.dir, { recursive: true });
  await assert.rejects(() => trash.restore(meta.id), /já existe/);
  assert.equal((await trash.list()).entries.length, 1);
});

test('skill de arquivo único movimenta só o arquivo', async () => {
  const { root, trash } = setup();
  const file = path.join(root, 'skills', 'solta.md');
  mkdirSync(path.dirname(file), { recursive: true });
  writeFileSync(file, '---\nname: solta\ndescription: x\n---\n');
  const meta = await trash.move({
    name: 'solta',
    source: 'project-dsh',
    originalPath: file,
  });
  assert.equal(meta.movedDirectory, false);
  assert.equal(existsSync(path.join(trash.dir, meta.id, 'SKILL.md')), true);
  await trash.restore(meta.id);
  assert.equal(existsSync(file), true);
});

test('expurgo apaga a entrada para sempre', async () => {
  const { root, trash } = setup();
  const skill = skillFolder(root);
  const meta = await trash.move({
    name: 'apagar',
    source: 'user-dsh',
    originalPath: skill.file,
    directory: skill.dir,
  });
  const result = await trash.purge(meta.id);
  assert.equal(result.purged, true);
  assert.equal(existsSync(path.join(trash.dir, meta.id)), false);
  await assert.rejects(() => trash.purge(meta.id), /não encontrada/);
});

test('identificador estranho não escapa da lixeira', async () => {
  const { trash } = setup();
  await assert.rejects(() => trash.restore('../../etc'), /inválido/);
});

test('EXDEV cai para cópia e remoção', async () => {
  const root = mkdtempSync(path.join(tmpdir(), 'hub-exdev-'));
  const { rename } = await import('node:fs/promises');
  let first = true;
  const trash = createTrash({
    dir: path.join(root, 'trash'),
    logger: { warn() {} },
    now: () => 1765660000000,
    ops: {
      rename: async (source, target) => {
        if (first) {
          first = false;
          const error = new Error('cross-device');
          error.code = 'EXDEV';
          throw error;
        }
        return rename(source, target);
      },
    },
  });
  const skill = skillFolder(root);
  const meta = await trash.move({
    name: 'apagar',
    source: 'user-dsh',
    originalPath: skill.file,
    directory: skill.dir,
  });
  assert.equal(existsSync(skill.dir), false);
  assert.equal(existsSync(path.join(trash.dir, meta.id, 'skill', 'SKILL.md')), true);
});

test('entrada com meta.json corrompido é ignorada na lista', async () => {
  const { trash } = setup();
  const broken = path.join(trash.dir, '1765660000000-abcdef');
  mkdirSync(broken, { recursive: true });
  writeFileSync(path.join(broken, 'meta.json'), '{ não é json');
  const list = await trash.list();
  assert.deepEqual(list.entries, []);
});
