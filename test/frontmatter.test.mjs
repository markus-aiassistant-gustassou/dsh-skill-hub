import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  buildSkillFile,
  isSkillName,
  parseFrontmatter,
  rewriteFrontmatter,
} from '../lib/frontmatter.js';

const BLOCO = [
  '---',
  'name: humanizar',
  'description: |',
  '  Reescreve texto com cara de IA para soar como escrito por uma pessoa,',
  '  sem mudar o que ele diz.',
  'license: MIT',
  'metadata:',
  '  version: "1.0.0-ptbr"',
  'whenToUse: Use ao revisar prosa em português.',
  'disable-model-invocation: false',
  '---',
  '',
  '# Título',
  '',
  'Corpo com um separador no meio:',
  '---',
  'fim.',
  '',
].join('\n');

test('lê bloco literal multilinha e preserva o corpo', () => {
  const parsed = parseFrontmatter(BLOCO);
  assert.equal(parsed.valid, true);
  assert.equal(parsed.data.name, 'humanizar');
  assert.equal(
    parsed.data.description,
    'Reescreve texto com cara de IA para soar como escrito por uma pessoa,\nsem mudar o que ele diz.',
  );
  assert.equal(parsed.data.whenToUse, 'Use ao revisar prosa em português.');
  assert.equal(parsed.data.disableModelInvocation, false);
  assert.ok(parsed.body.startsWith('# Título'));
  assert.ok(parsed.body.includes('---\nfim.'));
});

test('lê escalar dobrado com chomp de corte', () => {
  const raw = ['---', 'name: dobrar', 'description: >-', '  linha um', '  linha dois', '---', 'corpo', ''].join('\n');
  const parsed = parseFrontmatter(raw);
  assert.equal(parsed.data.description, 'linha um linha dois');
});

test('lê escalar entre aspas com dois pontos no meio', () => {
  const raw = ['---', 'name: citar', 'description: "um: dois"', '---', ''].join('\n');
  assert.equal(parseFrontmatter(raw).data.description, 'um: dois');
});

test('lê escalar simples e descarta comentário', () => {
  const raw = ['---', 'name: simples', 'description: texto curto # comentário', '---', ''].join('\n');
  assert.equal(parseFrontmatter(raw).data.description, 'texto curto');
});

test('descarta chave aninhada como parte do bloco do pai', () => {
  const parsed = parseFrontmatter(BLOCO);
  const keys = parsed.entries.map((entry) => entry.key);
  assert.deepEqual(keys, [
    'name',
    'description',
    'license',
    'metadata',
    'whenToUse',
    'disable-model-invocation',
  ]);
});

test('recusa arquivo sem frontmatter', () => {
  const parsed = parseFrontmatter('# só corpo\n');
  assert.equal(parsed.valid, false);
  assert.equal(parsed.reason, 'no-frontmatter');
});

test('recusa frontmatter não fechado', () => {
  const parsed = parseFrontmatter('---\nname: solto\n');
  assert.equal(parsed.valid, false);
  assert.equal(parsed.reason, 'unterminated');
});

test('recusa nome fora do kebab-case', () => {
  const parsed = parseFrontmatter('---\nname: Nome Com Espaço\ndescription: x\n---\n');
  assert.equal(parsed.valid, false);
  assert.equal(parsed.reason, 'bad-name');
});

test('recusa descrição vazia', () => {
  const parsed = parseFrontmatter('---\nname: vazia\ndescription: ""\n---\n');
  assert.equal(parsed.valid, false);
  assert.equal(parsed.reason, 'no-description');
});

test('recusa valor de invocação fora da gramática booleana', () => {
  const parsed = parseFrontmatter('---\nname: ruim\ndescription: x\ndisable-model-invocation: talvez\n---\n');
  assert.equal(parsed.valid, false);
  assert.equal(parsed.reason, 'bad-invocation');
});

test('aceita as formas booleanas oficiais', () => {
  for (const valor of ['true', 'yes', 'on', '1', 'TRUE']) {
    const raw = `---\nname: forma\ndescription: x\ndisable-model-invocation: ${valor}\n---\n`;
    assert.equal(parseFrontmatter(raw).data.disableModelInvocation, true, valor);
  }
  for (const valor of ['false', 'no', 'off', '0']) {
    const raw = `---\nname: forma\ndescription: x\ndisable-model-invocation: ${valor}\n---\n`;
    assert.equal(parseFrontmatter(raw).data.disableModelInvocation, false, valor);
  }
});

test('desligar e religar devolve os bytes originais quando a chave não existia', () => {
  const raw = ['---', 'name: ciclo', 'description: texto', '---', '', 'corpo', ''].join('\n');
  const off = rewriteFrontmatter(raw, { disableModelInvocation: true });
  assert.match(off, /^---\nname: ciclo\ndisable-model-invocation: true\ndescription: texto\n---\n\ncorpo\n$/);
  const on = rewriteFrontmatter(off, { disableModelInvocation: false });
  assert.equal(on, raw);
  assert.equal(rewriteFrontmatter(on, { disableModelInvocation: false }), on);
});

test('editar descrição preserva licença, metadata e corpo', () => {
  const next = rewriteFrontmatter(BLOCO, {
    description: 'Nova descrição\ncom duas linhas',
    whenToUse: 'Use em revisão.',
  });
  const parsed = parseFrontmatter(next);
  assert.equal(parsed.valid, true);
  assert.equal(parsed.data.description, 'Nova descrição\ncom duas linhas');
  assert.equal(parsed.data.whenToUse, 'Use em revisão.');
  assert.equal(parsed.data.disableModelInvocation, false);
  assert.match(next, /license: MIT/);
  assert.match(next, /metadata:\n  version: "1.0.0-ptbr"/);
  assert.ok(parsed.body.startsWith('# Título'));
  assert.ok(parsed.body.includes('---\nfim.'));
});

test('descrição de uma linha é reescrita como escalar entre aspas', () => {
  const next = rewriteFrontmatter(BLOCO, { description: 'Curta: com dois pontos' });
  assert.match(next, /description: "Curta: com dois pontos"/);
  assert.equal(parseFrontmatter(next).data.description, 'Curta: com dois pontos');
});

test('remover whenToUse remove o bloco correspondente', () => {
  const next = rewriteFrontmatter(BLOCO, { whenToUse: undefined });
  assert.equal(next.includes('whenToUse'), false);
  assert.equal(parseFrontmatter(next).data.whenToUse, undefined);
});

test('reescrever sem mudanças é idempotente', () => {
  const once = rewriteFrontmatter(BLOCO, {});
  const twice = rewriteFrontmatter(once, {});
  assert.equal(once, twice);
});

test('buildSkillFile monta um arquivo que o parser lê de volta', () => {
  const file = buildSkillFile({
    name: 'nova-skill',
    description: 'Descrição longa\ncom quebra',
    whenToUse: 'Quando testar.',
    body: '# Passos\n\n1. Fazer.',
  });
  const parsed = parseFrontmatter(file);
  assert.equal(parsed.valid, true);
  assert.equal(parsed.data.name, 'nova-skill');
  assert.equal(parsed.data.description, 'Descrição longa\ncom quebra');
  assert.equal(parsed.data.whenToUse, 'Quando testar.');
  assert.equal(parsed.data.disableModelInvocation, undefined);
  assert.equal(parsed.body, '# Passos\n\n1. Fazer.\n');
});

test('buildSkillFile recusa nome inválido', () => {
  assert.throws(() => buildSkillFile({ name: 'Nome Ruim', description: 'x', body: '' }), /nome/);
});

test('isSkillName segue a gramática oficial', () => {
  for (const nome of ['a', 'a1', 'um-dois', 'x-1-y']) assert.equal(isSkillName(nome), true, nome);
  for (const nome of ['', 'A', 'um_dois', '-a', 'a-', 'a--b', 'com espaço']) {
    assert.equal(isSkillName(nome), false, nome);
  }
});

test('CRLF é lido e reescrito com CRLF', () => {
  const raw = '---\r\nname: crlf\r\ndescription: x\r\n---\r\n\r\ncorpo\r\n';
  const parsed = parseFrontmatter(raw);
  assert.equal(parsed.data.name, 'crlf');
  assert.equal(parsed.data.description, 'x');
  const next = rewriteFrontmatter(raw, { disableModelInvocation: true });
  assert.ok(next.includes('disable-model-invocation: true\r\n'));
  assert.equal(next.includes('\n\n\n'), false);
});

test('BOM no início não impede a leitura', () => {
  const raw = '\uFEFF---\nname: com-bom\ndescription: x\n---\n';
  assert.equal(parseFrontmatter(raw).data.name, 'com-bom');
});
