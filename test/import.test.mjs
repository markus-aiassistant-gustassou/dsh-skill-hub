import assert from 'node:assert/strict';
import { deflateRawSync } from 'node:zlib';
import { mkdirSync, mkdtempSync, readFileSync, symlinkSync, writeFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { test } from 'node:test';

import { importSkills } from '../lib/import-skills.js';
import { readZip, isSafeEntryName, isSkillEntry } from '../lib/zip.js';
import { buildSkillFile } from '../lib/frontmatter.js';

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n += 1) {
    let c = n;
    for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c;
  }
  return table;
})();

function crc32(buffer) {
  let crc = 0xffffffff;
  for (const byte of buffer) crc = (crc >>> 8) ^ CRC_TABLE[(crc ^ byte) & 0xff];
  return (crc ^ 0xffffffff) >>> 0;
}

/** Monta um zip mínimo, suficiente para exercitar o leitor. */
function makeZip(files, options = {}) {
  const method = options.method ?? 8;
  const flags = options.encrypted === true ? 0x1 : 0;
  const chunks = [];
  const central = [];
  let offset = 0;
  const names = Object.keys(files);

  for (const name of names) {
    const raw = Buffer.from(files[name], 'utf8');
    const data = method === 8 ? deflateRawSync(raw) : raw;
    const nameBuf = Buffer.from(name, 'utf8');
    const crc = crc32(raw);

    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(20, 4);
    local.writeUInt16LE(flags, 6);
    local.writeUInt16LE(method, 8);
    local.writeUInt16LE(0, 10);
    local.writeUInt16LE(0, 12);
    local.writeUInt32LE(crc, 14);
    local.writeUInt32LE(data.length, 18);
    local.writeUInt32LE(raw.length, 22);
    local.writeUInt16LE(nameBuf.length, 26);
    local.writeUInt16LE(0, 28);

    chunks.push(local, nameBuf, data);

    const cd = Buffer.alloc(46);
    cd.writeUInt32LE(0x02014b50, 0);
    cd.writeUInt16LE(20, 4);
    cd.writeUInt16LE(20, 6);
    cd.writeUInt16LE(flags, 8);
    cd.writeUInt16LE(method, 10);
    cd.writeUInt16LE(0, 12);
    cd.writeUInt16LE(0, 14);
    cd.writeUInt32LE(crc, 16);
    cd.writeUInt32LE(data.length, 20);
    cd.writeUInt32LE(raw.length, 24);
    cd.writeUInt16LE(nameBuf.length, 28);
    cd.writeUInt16LE(0, 30);
    cd.writeUInt16LE(0, 32);
    cd.writeUInt16LE(0, 34);
    cd.writeUInt16LE(0, 36);
    cd.writeUInt32LE(0, 38);
    cd.writeUInt32LE(offset, 42);
    central.push(cd, nameBuf);

    offset += local.length + nameBuf.length + data.length;
  }

  const cdBuf = Buffer.concat(central);
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0);
  eocd.writeUInt16LE(0, 4);
  eocd.writeUInt16LE(0, 6);
  eocd.writeUInt16LE(names.length, 8);
  eocd.writeUInt16LE(names.length, 10);
  eocd.writeUInt32LE(cdBuf.length, 12);
  eocd.writeUInt32LE(offset, 16);
  eocd.writeUInt16LE(0, 20);

  const zip = Buffer.concat([...chunks, cdBuf, eocd]);
  if (options.zip64 === true) zip.writeUInt16LE(0xffff, zip.length - 22 + 10);
  return zip;
}

function skillText(name, description = `descrição de ${name}`) {
  return buildSkillFile({ name, description, body: `# ${name}\n` });
}

function importDeps(overrides = {}) {
  const root = mkdtempSync(path.join(tmpdir(), 'hub-import-'));
  return {
    deps: {
      skills: {
        async list() {
          return overrides.existing ?? [];
        },
      },
      sessions: { list: () => [] },
      config: { extraAgents: false, maxBodyBytes: 65536 },
      dshHome: path.join(root, '.dsh'),
      agentsHome: path.join(root, '.agents'),
      logger: { warn() {} },
      resolveTargets: () => ({ 'user-dsh': path.join(root, 'skills') }),
      ...overrides.deps,
    },
    root,
  };
}

test('lê zip com compressão deflate e com store', () => {
  for (const method of [8, 0]) {
    const zip = makeZip({ 'a/SKILL.md': skillText('alfa') }, { method });
    const entries = readZip(zip);
    assert.equal(entries.length, 1);
    assert.equal(entries[0].path, 'a/SKILL.md');
    assert.match(entries[0].data.toString('utf8'), /name: alfa/);
  }
});

test('ignora entrada que não é skill', () => {
  const zip = makeZip({
    'a/SKILL.md': skillText('alfa'),
    'a/references/nota.txt': 'texto',
    'b/README.md': '# leia-me',
  });
  const names = readZip(zip).map((entry) => entry.path);
  assert.deepEqual(names, ['a/SKILL.md']);
});

test('recusa zip64, entrada cifrada, caminho inseguro e limite de entradas', () => {
  assert.throws(() => readZip(makeZip({ 'a/SKILL.md': skillText('a') }, { zip64: true })), /zip64/);
  assert.throws(() => readZip(makeZip({ 'a/SKILL.md': skillText('a') }, { encrypted: true })), /cifrada/);
  assert.throws(() => readZip(makeZip({ '../fora/SKILL.md': skillText('a') })), /inseguro/);
  assert.throws(
    () => readZip(makeZip({ 'a/SKILL.md': skillText('a'), 'b/SKILL.md': skillText('b'), 'c/SKILL.md': skillText('c') }), { entries: 2 }),
    /limite/,
  );
});

test('recusa entrada maior que o limite de arquivo', () => {
  const huge = buildSkillFile({ name: 'grande', description: 'x'.repeat(2000), body: 'y'.repeat(2000) });
  assert.throws(() => readZip(makeZip({ 'a/SKILL.md': huge }), { fileBytes: 1024 }), /limite/);
});

test('nomes seguros e candidatos seguem as regras', () => {
  assert.equal(isSafeEntryName('a/SKILL.md'), true);
  for (const bad of ['/a/SKILL.md', '../a/SKILL.md', 'a\\b.md', 'a/../../x', 'C:/x.md', 'a//b.md']) {
    assert.equal(isSafeEntryName(bad), false, bad);
  }
  assert.equal(isSkillEntry('a/SKILL.md'), true);
  assert.equal(isSkillEntry('SKILL.md'), true);
  assert.equal(isSkillEntry('README.md'), false);
  assert.equal(isSkillEntry('a/b/nota.txt'), false);
});

test('importar zip cria as válidas e recusa a inválida', async () => {
  const { deps, root } = importDeps();
  const zip = makeZip({
    'uma/SKILL.md': skillText('uma'),
    'duas/SKILL.md': skillText('duas'),
    'ruim/SKILL.md': 'sem frontmatter\n',
  });
  const result = await importSkills(deps, {
    mode: 'zip',
    archiveBase64: zip.toString('base64'),
    target: 'user-dsh',
    cwd: root,
  });
  assert.deepEqual(result.created.map((item) => item.name).sort(), ['duas', 'uma']);
  assert.equal(result.refused.length, 1);
  assert.equal(result.refused[0].reason, 'no-frontmatter');
  assert.equal(existsSync(path.join(root, 'skills', 'uma', 'SKILL.md')), true);
  assert.equal(readFileSync(path.join(root, 'skills', 'uma', 'SKILL.md'), 'utf8'), skillText('uma'));
});

test('importar pasta lê um nível, aceita .md solto e ignora symlink', async () => {
  const { deps, root } = importDeps();
  const origem = path.join(root, 'origem');
  mkdirSync(path.join(origem, 'pasta'), { recursive: true });
  writeFileSync(path.join(origem, 'pasta', 'SKILL.md'), skillText('da-pasta'));
  writeFileSync(path.join(origem, 'solto.md'), skillText('solto'));
  writeFileSync(path.join(origem, 'quebrado.md'), 'sem frontmatter');
  const alvo = path.join(root, 'alvo');
  mkdirSync(alvo, { recursive: true });
  writeFileSync(path.join(alvo, 'SKILL.md'), skillText('do-link'));
  symlinkSync(alvo, path.join(origem, 'link'));

  const result = await importSkills(deps, { mode: 'dir', dir: origem, target: 'user-dsh', cwd: root });
  assert.deepEqual(result.created.map((item) => item.name).sort(), ['da-pasta', 'solto']);
  assert.equal(result.refused.length, 1);
  assert.equal(result.refused[0].reason, 'no-frontmatter');
});

test('skill que já existe no registro é pulada', async () => {
  const { deps, root } = importDeps();
  deps.skills = {
    async list() {
      return [
        {
          name: 'existente',
          description: 'já está aqui',
          invocation: { modelInvocable: true, userInvocable: true },
          source: 'user-dsh',
          provider: 'archify-plugin',
          path: path.join(root, 'skills', 'existente', 'SKILL.md'),
        },
      ];
    },
  };
  const zip = makeZip({ 'existente/SKILL.md': skillText('existente') });
  const result = await importSkills(deps, {
    mode: 'zip',
    archiveBase64: zip.toString('base64'),
    target: 'user-dsh',
    cwd: root,
  });
  assert.equal(result.created.length, 0);
  assert.deepEqual(result.skipped, [{ name: 'existente', reason: 'exists' }]);
});

test('arquivo já no destino é pulado sem sobrescrever', async () => {
  const { deps, root } = importDeps();
  const file = path.join(root, 'skills', 'colada', 'SKILL.md');
  mkdirSync(path.dirname(file), { recursive: true });
  writeFileSync(file, 'conteúdo antigo');
  const zip = makeZip({ 'colada/SKILL.md': skillText('colada') });
  const result = await importSkills(deps, {
    mode: 'zip',
    archiveBase64: zip.toString('base64'),
    target: 'user-dsh',
    cwd: root,
  });
  assert.equal(result.created.length, 0);
  assert.deepEqual(result.skipped, [{ name: 'colada', reason: 'exists' }]);
  assert.equal(readFileSync(file, 'utf8'), 'conteúdo antigo');
});

test('destino desconhecido é recusado', async () => {
  const { deps, root } = importDeps();
  await assert.rejects(
    () => importSkills(deps, { mode: 'dir', dir: root, target: 'marte', cwd: root }),
    /destino desconhecido/,
  );
});
