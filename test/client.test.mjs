import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CLIENT = fs.readFileSync(path.join(ROOT, 'client.js'), 'utf8');
const PACKAGE = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));

/** Extrai um literal `const nome = { ... };` do cliente e o avalia. */
function dictionary(name) {
  const marker = `const ${name} = {`;
  const start = CLIENT.indexOf(marker);
  assert.notEqual(start, -1, `dicionário ${name} não encontrado`);
  const open = start + marker.length - 1;
  const end = matchingBrace(CLIENT, open);
  return Function(`return ${CLIENT.slice(open, end + 1)}`)();
}

/** Remove um literal de objeto do cliente para conferir uso das chaves fora dele. */
function stripObject(marker) {
  const start = CLIENT.indexOf(marker);
  assert.notEqual(start, -1, `${marker} não encontrado`);
  const open = CLIENT.indexOf('{', start);
  const end = matchingBrace(CLIENT, open);
  return CLIENT.slice(0, start) + CLIENT.slice(end + 1);
}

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

/** Extrai o texto de uma função nomeada do cliente para teste direto. */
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

const en = dictionary('en');
const pt = dictionary('pt');
const es = dictionary('es');
const zh = dictionary('zh');
const DICTS = { en, pt, es, zh };

test('o cliente não usa cor fixa: só tokens de tema', () => {
  const literals = CLIENT.match(/#[0-9a-fA-F]{3,8}\b/g) ?? [];
  assert.deepEqual(literals, [], `cores fixas encontradas: ${literals.join(', ')}`);
});

test('os quatro dicionários têm as mesmas chaves e os mesmos placeholders', () => {
  const keys = Object.keys(en).sort();
  assert.ok(keys.length >= 100, 'poucas chaves nos dicionários');
  const placeholders = (value) => [...String(value).matchAll(/\{(\w+)\}/g)].map((match) => match[1]).sort();
  for (const [id, dict] of Object.entries(DICTS)) {
    assert.deepEqual(Object.keys(dict).sort(), keys, `chaves divergentes em ${id}`);
    for (const key of keys) {
      assert.equal(typeof dict[key], 'string', `${id}:${key} não é texto`);
      assert.ok(dict[key].trim() !== '', `${id}:${key} está vazio`);
      assert.deepEqual(placeholders(dict[key]), placeholders(en[key]), `placeholder divergente em ${id}:${key}`);
    }
  }
});

test('as chaves usadas na interface existem nos quatro dicionários e nenhuma sobra', () => {
  const used = new Set();
  for (const match of CLIENT.matchAll(/\bt\('([A-Za-z0-9_]+)'/g)) used.add(match[1]);
  assert.ok(used.size >= 80, 'poucas chaves de tradução encontradas no cliente');

  const missing = [];
  for (const key of used) {
    for (const [id, dict] of Object.entries(DICTS)) {
      if (!(key in dict)) missing.push(`${id}:${key}`);
    }
  }
  assert.deepEqual(missing, [], `chaves ausentes: ${missing.join(', ')}`);

  let source = CLIENT;
  for (const name of Object.keys(DICTS)) {
    source = stripObject(`const ${name} = {`);
  }
  const unused = Object.keys(en).filter((key) => !source.includes(`'${key}'`));
  assert.deepEqual(unused, [], `chaves sem uso no cliente: ${unused.join(', ')}`);
});

test('registra os ids exatos do DSH e não tem seletor de idioma de interface', () => {
  assert.match(CLIENT, /const NS = 'skill-hub'/);
  assert.match(CLIENT, /ctx\.locale\.register\(NS, \{ en, pt, es, zh \}\)/);
  assert.doesNotMatch(CLIENT, /locale\.register\([^)]*'pt-BR'/);
  assert.doesNotMatch(CLIENT, /'zh-CN'\s*:/);
  assert.equal(CLIENT.includes('data-skill-hub-language'), false);
  assert.equal(CLIENT.includes('dsh-skill-hub:language'), false);
  assert.equal(CLIENT.includes("op: 'language'"), false);
  assert.equal(CLIENT.includes("'Português'"), false);
  assert.equal(CLIENT.includes("'English'"), false);
  assert.equal(CLIENT.includes('function storedLanguage'), false);
});

test('o módulo se registra com o nome do pacote e os quatro slots', () => {
  assert.match(CLIENT, /id: 'dsh-skill-hub'/);
  assert.match(CLIENT, /slots\.inject\('sidebar\.panellist'/);
  assert.match(CLIENT, /slots\.inject\('main'/);
  assert.match(CLIENT, /slots\.inject\('plugins\.bundle\.config'/);
  assert.match(CLIENT, /slots\.inject\('conversation\.input\.left'/);
  assert.match(CLIENT, /return \{ inject: \['slots', 'locale'\], apply \};/);
});

test('o cliente não manda nada para fora da máquina', () => {
  for (const needle of ['telemetry', 'dsh-market', "fetch('http", 'fetch("http']) {
    assert.equal(CLIENT.includes(needle), false, `cliente contém ${needle}`);
  }
});

test('o cliente não injeta HTML', () => {
  assert.equal(CLIENT.includes('dangerouslySetInnerHTML'), false);
});

test('reutiliza os átomos nativos nos controles principais', () => {
  assert.match(CLIENT, /require\('@deepseek-ai\/dsh-client-ui-primitives\/client'\)/);
  for (const name of [
    'Button',
    'Tooltip',
    'Switch',
    'Checkbox',
    'Input',
    'Menu',
    'SegmentedTabs',
    'SegmentedControl',
    'Modal',
    'IconSettingsOutlineRegular',
  ]) {
    assert.match(CLIENT, new RegExp(`\\b${name}\\b`), `átomo ${name} não usado`);
  }
  for (const usage of [
    /\bh\(\s*Button,/,
    /\bh\(\s*Tooltip,/,
    /\bh\(\s*Switch,/,
    /\bh\(\s*Checkbox,/,
    /\bh\(\s*Input,/,
    /\bh\(\s*Modal,/,
    /\bh\(\s*SegmentedTabs,/,
    /\bh\(\s*SegmentedControl,/,
  ]) {
    assert.match(CLIENT, usage, `uso nativo ausente: ${usage}`);
  }
});

test('não há select nativo nem checkbox/switch próprio', () => {
  assert.doesNotMatch(CLIENT, /\bh\(\s*['"]select['"]/);
  assert.doesNotMatch(CLIENT, /\bh\(\s*['"]option['"]/);
  assert.doesNotMatch(CLIENT, /type:\s*'checkbox'/);
  assert.doesNotMatch(CLIENT, /type:\s*'radio'/);
  assert.doesNotMatch(CLIENT, /role:\s*'switch'/);
  assert.doesNotMatch(CLIENT, /function Modal\s*\(/);
  assert.doesNotMatch(CLIENT, /function GearIcon\s*\(/);
});

test('selects e visualizador de log são os componentes locais do padrão', () => {
  assert.match(CLIENT, /'data-searchable-select': true/);
  assert.match(CLIENT, /'data-searchable-multi-select': true/);
  assert.match(CLIENT, /'data-resizable-log': true/);
  assert.match(CLIENT, /resize: 'vertical'/);
  assert.match(CLIENT, /growLabel/);
  assert.match(CLIENT, /shrinkLabel/);
  assert.match(CLIENT, /function filterOptions\(options, query\)/);
  assert.match(CLIENT, /search: \{/);
  assert.match(CLIENT, /\bh\(\s*SearchableSelect,/);
  assert.match(CLIENT, /\bh\(\s*SearchableMultiSelect,/);
  assert.match(CLIENT, /\bh\(\s*ResizableLog,/);
});

test('o filtro de opções ignora acentos e maiúsculas', () => {
  const source = [
    extractFunction('normalizeOptionText'),
    extractFunction('filterOptions'),
    'return filterOptions;',
  ].join('\n');
  const filter = Function(source)();
  const options = [
    { value: 'a', label: 'Ação' },
    { value: 'b', label: 'Opções' },
    { value: 'c', label: 'Settings' },
  ];
  assert.deepEqual(filter(options, '').map((option) => option.value), ['a', 'b', 'c']);
  assert.deepEqual(filter(options, 'acao').map((option) => option.value), ['a']);
  assert.deepEqual(filter(options, 'OPCOES').map((option) => option.value), ['b']);
  assert.deepEqual(filter(options, 'zzz'), []);
});

test('a página do bundle registra raiz própria, abas nativas e Switch', () => {
  assert.match(CLIENT, /'data-plugin-settings': true/);
  assert.match(CLIENT, /plugins\.bundle\.config/);
  assert.match(CLIENT, /key: PACKAGE_NAME/);
  assert.match(CLIENT, /h\(SegmentedTabs, \{/);
  assert.match(CLIENT, /role: 'tabpanel'/);
  assert.match(CLIENT, /'aria-labelledby': 'skill-hub-settings-tab-general'/);
  assert.match(CLIENT, /'aria-labelledby': 'skill-hub-settings-tab-about'/);
  assert.match(CLIENT, /panelId: 'skill-hub-settings-panel-general'/);
  assert.match(CLIENT, /panelId: 'skill-hub-settings-panel-about'/);
  assert.match(CLIENT, /'data-skill-hub-setting': 'extraAgents'/);
  assert.match(CLIENT, /h\(Switch, \{/);
  assert.match(CLIENT, /request\('\/config'\)/);
  assert.match(CLIENT, /op: 'options', extraAgents: next/);
  assert.match(CLIENT, /ctx\.slots\.register\(\s*\{ name: 'plugins\.bundle\.config', key: PACKAGE_NAME, locale: NS \}/);
});

test('a página da barra lateral tem o atalho de engrenagem como último controle', () => {
  assert.match(CLIENT, /'data-plugin-settings-shortcut': true/);
  assert.match(CLIENT, /'aria-label': t\('openSettings'\)/);
  assert.match(CLIENT, /icon: h\(IconSettingsOutlineRegular, \{ size: 18 \}\)/);
  assert.match(CLIENT, /h\(\s*Tooltip,\s*\{ label: t\('openSettings'\), side: 'bottom' \}/);
  assert.match(CLIENT, /openPluginSettings\(appCtx, PACKAGE_NAME\)/);
  assert.match(CLIENT, /ctx\.get\('pluginNavigation'\)/);
  assert.match(CLIENT, /if \(!openPluginSettings\(appCtx, PACKAGE_NAME\)\) setNotice\(t\('settingsMissing'\)\)/);

  const positions = ['create', 'import', 'trash', 'refresh', 'settings'].map((action) =>
    CLIENT.indexOf(`'data-skill-hub-action': '${action}'`),
  );
  assert.ok(positions.every((position) => position >= 0), 'faltam ações no cabeçalho');
  assert.equal(Math.max(...positions), positions[positions.length - 1], 'a engrenagem não é o último controle');
});

test('o atalho de configurações não lança quando pluginNavigation falta', () => {
  const source = [
    extractFunction('openPluginSettings'),
    extractFunction('scrollToSettings'),
    'return openPluginSettings;',
  ].join('\n');
  const open = Function(source)();
  assert.equal(open({ get: () => undefined }, 'dsh-skill-hub'), false);
  assert.equal(open(null, 'dsh-skill-hub'), false);
  assert.equal(open({ get: () => ({}) }, 'dsh-skill-hub'), false);
  assert.equal(open({ get: () => ({ openBundle: () => false }) }, 'dsh-skill-hub'), false);
  assert.equal(
    open(
      {
        get: () => ({
          openBundle() {
            throw new Error('recusado');
          },
        }),
      },
      'dsh-skill-hub',
    ),
    false,
  );
});

test('o factory registra slots, dicionários e o rótulo localizado da barra lateral', () => {
  let definition;
  const sandbox = {
    window: {
      __ModuleLoader__: {
        load(config) {
          definition = config;
        },
      },
    },
  };
  vm.runInNewContext(CLIENT, sandbox);
  assert.equal(definition.id, 'dsh-skill-hub');
  assert.equal(typeof definition.factory, 'function');

  const stub = () => () => null;
  const reactStub = {
    createElement: () => null,
    useState: (value) => [value, () => undefined],
    useRef: (value) => ({ current: value }),
    useEffect: () => undefined,
    useCallback: (callback) => callback,
  };
  const atoms = {
    Button: stub(),
    Tooltip: stub(),
    Switch: stub(),
    Checkbox: stub(),
    Input: stub(),
    Menu: stub(),
    SegmentedTabs: stub(),
    SegmentedControl: stub(),
    Modal: stub(),
    Toast: stub(),
    IconSettingsOutlineRegular: stub(),
    IconListPenOutlineRegular: stub(),
    IconPlusOutlineRegular: stub(),
    IconTrashOutlineRegular: stub(),
    IconSkillOutlineRegular: stub(),
    IconChevronLeftOutlineRegular: stub(),
    IconWarningOutlineRegular: stub(),
  };
  const plugin = definition.factory((specifier) => {
    if (specifier === 'react') return reactStub;
    if (specifier === '@deepseek-ai/dsh-client-ui-primitives/client') return atoms;
    throw new Error(`specifier inesperado: ${specifier}`);
  });
  assert.deepEqual(Array.from(plugin.inject), ['slots', 'locale']);
  assert.equal(typeof plugin.apply, 'function');

  const registeredLocales = [];
  const slots = [];
  let label;
  const ctx = {
    locale: {
      register(namespace, dicts) {
        registeredLocales.push({ namespace, dicts });
        return () => undefined;
      },
      bind(namespace) {
        return (key) => dictsByLocale[namespace]?.[key] ?? key;
      },
    },
    effect(fn) {
      const dispose = fn();
      assert.equal(typeof dispose, 'function');
    },
    slots: {
      inject(slot, register) {
        register();
      },
      register(options, component) {
        slots.push({ options, component });
        if (typeof options.label === 'function') label = options.label();
        return () => undefined;
      },
    },
  };
  const dictsByLocale = { 'skill-hub': en };
  plugin.apply(ctx);

  assert.equal(registeredLocales.length, 1);
  assert.equal(registeredLocales[0].namespace, 'skill-hub');
  assert.deepEqual(Object.keys(registeredLocales[0].dicts), ['en', 'pt', 'es', 'zh']);
  assert.deepEqual(
    slots.map((entry) => entry.options.name),
    ['sidebar.panellist', 'main', 'plugins.bundle.config', 'conversation.input.left'],
  );
  assert.equal(slots[0].options.id, 'skill-hub');
  assert.equal(slots[1].options.key, 'skill-hub');
  assert.equal(slots[2].options.key, 'dsh-skill-hub');
  assert.equal(slots[3].options.id, 'prompt-library');
  assert.equal(slots[3].options.order, 10);
  assert.equal(label, en.panel);
});

test('metadados localizáveis cobrem en, pt, es e zh', () => {
  let keys;
  for (const id of ['en', 'pt', 'es', 'zh']) {
    const file = path.join(ROOT, 'locale', `${id}.json`);
    assert.ok(fs.existsSync(file), `falta locale/${id}.json`);
    const data = JSON.parse(fs.readFileSync(file, 'utf8'));
    assert.equal(typeof data.meta?.title, 'string', `${id}: meta.title`);
    assert.equal(typeof data.meta?.description, 'string', `${id}: meta.description`);
    assert.ok(data.meta.title.trim() !== '', `${id}: meta.title vazio`);
    assert.ok(data.meta.description.trim() !== '', `${id}: meta.description vazio`);
    const current = Object.keys(data.meta).sort();
    if (keys === undefined) keys = current;
    else assert.deepEqual(current, keys, `campos divergentes em ${id}`);
  }
  assert.equal(PACKAGE.exports['./locale/*.json'], './locale/*.json');
  assert.ok(PACKAGE.files.includes('locale/*.json'));
});

test('a descrição da skill aparece inteira na lista', () => {
  const start = CLIENT.indexOf('rowDescription: {');
  assert.notEqual(start, -1, 'estilo rowDescription não encontrado');
  const open = CLIENT.indexOf('{', start);
  const block = CLIENT.slice(open, matchingBrace(CLIENT, open) + 1);
  assert.doesNotMatch(block, /WebkitLineClamp/, 'a descrição não pode ser limitada em linhas');
  assert.doesNotMatch(block, /WebkitBoxOrient/, 'a descrição não pode usar caixa de linha');
  assert.doesNotMatch(block, /display:\s*['"]-webkit-box['"]/, 'a descrição deve fluir como texto normal');
  assert.doesNotMatch(block, /overflow:\s*['"]hidden['"]/, 'a descrição não pode esconder o excesso');
  assert.match(block, /overflowWrap:\s*['"]anywhere['"]/, 'palavras longas devem quebrar dentro da coluna');
  assert.match(CLIENT, /h\('p', \{ style: styles\.rowDescription \}, skill\.description\)/);

  const rowStart = CLIENT.indexOf('row: {');
  assert.notEqual(rowStart, -1, 'estilo row não encontrado');
  const rowOpen = CLIENT.indexOf('{', rowStart);
  const rowBlock = CLIENT.slice(rowOpen, matchingBrace(CLIENT, rowOpen) + 1);
  assert.match(rowBlock, /flexWrap:\s*['"]wrap['"]/, 'a linha precisa quebrar em telas estreitas');
  assert.match(CLIENT, /rowMain:\s*\{\s*flex:\s*['"]1 1 220px['"]/, 'o texto precisa de largura mínima própria');
  assert.match(CLIENT, /rowActions:\s*\{[^}]*flexWrap:\s*['"]wrap['"]/, 'os botões precisam quebrar linha quando faltar espaço');
});
