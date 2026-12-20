import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CLIENT = fs.readFileSync(path.join(ROOT, 'client.js'), 'utf8');

function matchingBrace(source, open) {
  let depth = 0;
  for (let index = open; index < source.length; index += 1) {
    const char = source[index];
    if (char === '{') depth += 1;
    else if (char === '}') {
      depth -= 1;
      if (depth === 0) return index;
    }
  }
  throw new Error('literal não fecha');
}

function extractFunction(name) {
  const marker = `function ${name}(`;
  const start = CLIENT.indexOf(marker);
  assert.notEqual(start, -1, `função ${name} não encontrada`);
  const lineEnd = CLIENT.indexOf('\n', start);
  const closeParen = CLIENT.lastIndexOf(')', lineEnd);
  const open = CLIENT.indexOf('{', closeParen);
  const end = matchingBrace(CLIENT, open);
  return CLIENT.slice(start, end + 1);
}

test('a biblioteca de prompts usa a API oficial do compositor e referências de skill', () => {
  assert.match(CLIENT, /id: PROMPT_MENU_ID/);
  assert.match(CLIENT, /inputActions\.captureInsertion\(\)/);
  assert.match(CLIENT, /inputActions\.insertText\(text, span\)/);
  assert.match(CLIENT, /insertText\(`\/\$\{name\} `\)/);
  assert.match(CLIENT, /request\('\/prompt-library'/);
  assert.match(CLIENT, /op: 'seed'/);
  assert.match(CLIENT, /op: 'setSkills'/);
  assert.match(CLIENT, /op: 'update'/);
  assert.match(CLIENT, /id: 'action:edit'/);
  assert.match(CLIENT, /`edit:\$\{prompt\.id\}`/);
  assert.match(CLIENT, /pane === 'edit'/);
  assert.match(CLIENT, /t\('promptEdit'\)/);
  assert.match(CLIENT, /onMouseDownCapture/);
  assert.match(CLIENT, /data-composer-input/);
  for (const forbidden of ['execCommand', 'promptLibrarySelect', '__dshPrompts', 'insertLineBreak']) {
    assert.equal(CLIENT.includes(forbidden), false, `cliente ainda contém ${forbidden}`);
  }
});

test('os prompts iniciais usam os textos do dicionário ativo', () => {
  const source = [
    extractFunction('promptSeedEntries'),
    'return promptSeedEntries;',
  ].join('\n');
  const seed = Function(source)();
  const entries = seed((key) => `valor:${key}`);
  assert.deepEqual(entries, [
    { name: 'Prompt 1', text: 'valor:promptSeed1' },
    { name: 'Prompt 2', text: 'valor:promptSeed2' },
    { name: 'Prompt 3', text: 'valor:promptSeed3' },
  ]);
});
