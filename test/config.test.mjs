import assert from 'node:assert/strict';
import { test } from 'node:test';

import { Config, DEFAULT_CREATE_TARGETS, resolveConfig } from '../lib/config.js';

test('resolveConfig aplica todos os padrões quando a config vem vazia', () => {
  const config = resolveConfig(undefined);
  assert.equal(config.language, 'pt-BR');
  assert.equal(config.dataDir, '');
  assert.equal(config.extraAgents, true);
  assert.deepEqual(config.extraAgentDirs, []);
  assert.deepEqual(config.createTargets, DEFAULT_CREATE_TARGETS);
  assert.equal(config.maxBodyBytes, 65536);
  assert.equal(config.trashKeepDays, 0);
});

test('resolveConfig respeita os valores informados', () => {
  const config = resolveConfig({
    language: 'en',
    dataDir: '/tmp/hub',
    extraAgents: false,
    extraAgentDirs: [
      { id: 'claude', label: 'Claude', path: '/root/.claude/skills' },
      { id: '', label: 'inválida', path: '' },
    ],
    createTargets: ['user-dsh'],
    maxBodyBytes: 4096,
    trashKeepDays: 30,
  });
  assert.equal(config.language, 'en');
  assert.equal(config.dataDir, '/tmp/hub');
  assert.equal(config.extraAgents, false);
  assert.deepEqual(config.extraAgentDirs, [
    { id: 'claude', label: 'Claude', path: '/root/.claude/skills' },
  ]);
  assert.deepEqual(config.createTargets, ['user-dsh']);
  assert.equal(config.maxBodyBytes, 4096);
  assert.equal(config.trashKeepDays, 30);
});

test('resolveConfig recusa números inválidos e volta ao padrão', () => {
  const config = resolveConfig({ maxBodyBytes: -1, trashKeepDays: Number.NaN, createTargets: [] });
  assert.equal(config.maxBodyBytes, 65536);
  assert.equal(config.trashKeepDays, 0);
  assert.deepEqual(config.createTargets, DEFAULT_CREATE_TARGETS);
});

test('o schema declara os campos que o patch usa', () => {
  const described = Config({});
  for (const key of [
    'language',
    'dataDir',
    'extraAgents',
    'extraAgentDirs',
    'createTargets',
    'maxBodyBytes',
    'trashKeepDays',
  ]) {
    assert.ok(key in described, `campo ausente no schema: ${key}`);
  }
});
