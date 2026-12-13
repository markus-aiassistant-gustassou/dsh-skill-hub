import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CLIENT = fs.readFileSync(path.join(ROOT, 'client.js'), 'utf8');

/** Extrai um literal `const nome = { ... };` do cliente e o avalia. */
function dictionary(name) {
  const marker = `const ${name} = {`;
  const start = CLIENT.indexOf(marker);
  assert.notEqual(start, -1, `dicionário ${name} não encontrado`);
  const open = start + marker.length - 1;
  let depth = 0;
  for (let index = open; index < CLIENT.length; index += 1) {
    const char = CLIENT[index];
    if (char === '{') depth += 1;
    else if (char === '}') {
      depth -= 1;
      if (depth === 0) return Function(`return ${CLIENT.slice(open, index + 1)}`)();
    }
  }
  throw new Error(`dicionário ${name} não fecha`);
}

test('o cliente não usa cor fixa: só tokens de tema', () => {
  const literals = CLIENT.match(/#[0-9a-fA-F]{3,8}\b/g) ?? [];
  assert.deepEqual(literals, [], `cores fixas encontradas: ${literals.join(', ')}`);
});

test('todo texto visível usa chave presente nos dois dicionários', () => {
  const en = dictionary('en');
  const ptBR = dictionary('ptBR');
  const used = new Set();
  for (const match of CLIENT.matchAll(/\bt\('([A-Za-z0-9_]+)'\)/g)) used.add(match[1]);
  assert.ok(used.size >= 4, 'poucas chaves de tradução encontradas no cliente');

  const missing = [];
  for (const key of used) {
    if (!(key in en)) missing.push(`en:${key}`);
    if (!(key in ptBR)) missing.push(`pt-BR:${key}`);
  }
  assert.deepEqual(missing, [], `chaves ausentes: ${missing.join(', ')}`);
});

test('o módulo se registra com o nome do pacote e os dois slots', () => {
  assert.match(CLIENT, /id:\s*'dsh-skill-hub'/);
  assert.match(CLIENT, /slots\.inject\('sidebar\.panellist'/);
  assert.match(CLIENT, /slots\.inject\('main'/);
  assert.match(CLIENT, /return \{ inject: \['slots', 'locale'\], apply \};/);
});

test('o cliente não manda nada para fora da máquina', () => {
  for (const needle of ['telemetry', 'dsh-market', "fetch('http", 'fetch("http']) {
    assert.equal(CLIENT.includes(needle), false, `cliente contém ${needle}`);
  }
});

test('o cliente não injeta HTML e expõe o interruptor acessível', () => {
  assert.equal(CLIENT.includes('dangerouslySetInnerHTML'), false);
  assert.match(CLIENT, /role: 'switch'/);
  assert.match(CLIENT, /'aria-checked': skill\.modelInvocable/);
  assert.match(CLIENT, /aria-modal/);
});

test('o painel tem seletor de idioma e botão de configurações', () => {
  assert.match(CLIENT, /data-skill-hub-language/);
  assert.match(CLIENT, /'Português'/);
  assert.match(CLIENT, /openBundle/);
  assert.match(CLIENT, /const PACKAGE_NAME = 'dsh-skill-hub'/);
  assert.match(CLIENT, /op: 'language'/);
});

test('a página do bundle registra a seção de configurações', () => {
  assert.match(CLIENT, /plugins\.bundle\.config/);
  assert.match(CLIENT, /data-skill-hub-settings/);
  assert.match(CLIENT, /data-skill-hub-setting': 'language'/);
  assert.match(CLIENT, /op: 'options', extraAgents/);
});
