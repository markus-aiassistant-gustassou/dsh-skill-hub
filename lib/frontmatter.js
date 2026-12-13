/**
 * Frontmatter das skills: leitura tolerante e reescrita que preserva o resto.
 *
 * O registro oficial (`ctx.skills`) decide o que é uma skill válida e entrega
 * nome, descrição e política de invocação já interpretados. Este módulo cuida
 * do outro lado: ler o arquivo para a tela de detalhe e reescrever somente as
 * chaves que o painel gerencia, sem tocar em licença, metadata, comentários ou
 * no corpo.
 *
 * A gramática segue a do provedor oficial: nome kebab-case, descrição
 * obrigatória e `disable-model-invocation` aceitando booleano YAML mais as
 * formas `true/false`, `yes/no`, `on/off` e `1/0`, sem diferenciar maiúsculas.
 * Um valor fora dessa gramática invalida a skill inteira, igual ao provedor.
 *
 * @module dsh-skill-hub/frontmatter
 */

/** Gramática oficial do nome de skill. */
const SKILL_NAME = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/** Chave de topo do frontmatter, na coluna zero. */
const TOP_KEY = /^([A-Za-z0-9_.-]+):(.*)$/;

const TRUE_FORMS = new Set(['true', 'yes', 'on', '1']);
const FALSE_FORMS = new Set(['false', 'no', 'off', '0']);

/** @param {unknown} name */
export function isSkillName(name) {
  return typeof name === 'string' && SKILL_NAME.test(name);
}

/** @param {unknown} value */
function isText(value) {
  return typeof value === 'string' && value.trim() !== '';
}

/** @param {string} value */
function stripComment(value) {
  return value.replace(/\s+#.*$/, '').trim();
}

/**
 * Interpreta a chave de invocação com a gramática estrita do provedor.
 * @param {string|undefined} raw
 * @returns {{ ok: boolean, value: boolean|undefined }}
 */
export function parseInvocation(raw) {
  if (raw === undefined) return { ok: true, value: undefined };
  const form = raw.trim().toLowerCase();
  if (TRUE_FORMS.has(form)) return { ok: true, value: true };
  if (FALSE_FORMS.has(form)) return { ok: true, value: false };
  return { ok: false, value: undefined };
}

/**
 * Lê um escalar de bloco (`|`, `>`) a partir da linha seguinte à chave.
 * @param {number} start índice da linha da chave
 * @param {number} end limite exclusivo do bloco
 * @param {string[]} lines
 * @param {string} header
 */
function readBlockScalar(start, end, lines, header) {
  const spec = header.split(/\s+#/)[0].trim();
  const style = spec[0] === '>' ? 'folded' : 'literal';
  const chomp = spec.includes('-') ? 'strip' : spec.includes('+') ? 'keep' : 'clip';
  const body = [];
  let indent = null;
  for (let index = start + 1; index < end; index += 1) {
    const line = lines[index];
    if (line.trim() === '') {
      body.push('');
      continue;
    }
    const lead = line.length - line.trimStart().length;
    if (lead === 0) break;
    if (indent === null) indent = lead;
    if (lead < indent) break;
    body.push(line.slice(indent));
  }
  let trailing = 0;
  while (body.length > 0 && body[body.length - 1] === '') {
    body.pop();
    trailing += 1;
  }
  const text =
    style === 'literal'
      ? body.join('\n')
      : body
          .join('\n')
          .replace(/(\S)\n(?=\S)/g, '$1 ')
          .replace(/\n{2,}/g, '\n\n');
  if (chomp === 'strip') return text;
  if (text === '') return chomp === 'keep' ? '\n'.repeat(trailing) : '';
  return text;
}

/**
 * Lê um escalar entre aspas, mesmo que ele ocupe mais de uma linha.
 * @param {number} start @param {number} end @param {string[]} lines @param {string} header
 */
function readQuoted(start, end, lines, header) {
  const quote = header[0];
  let text = header;
  const closed = () => {
    const body = text.slice(1);
    for (let index = 0; index < body.length; index += 1) {
      if (body[index] === quote) {
        if (quote === "'" && body[index + 1] === "'") {
          index += 1;
          continue;
        }
        if (quote === '"' && body[index - 1] === '\\') continue;
        return true;
      }
    }
    return false;
  };
  for (let index = start + 1; index < end && !closed(); index += 1) {
    text += ` ${lines[index].trim()}`;
  }
  const body = text.slice(1);
  let value = body;
  let last = -1;
  for (let index = 0; index < body.length; index += 1) {
    if (body[index] !== quote) continue;
    if (quote === "'" && body[index + 1] === "'") {
      index += 1;
      continue;
    }
    if (quote === '"' && body[index - 1] === '\\') continue;
    last = index;
    break;
  }
  if (last >= 0) value = body.slice(0, last);
  if (quote === "'") return value.replace(/''/g, "'");
  try {
    return JSON.parse(`"${value}"`);
  } catch {
    return value.replace(/\\"/g, '"').replace(/\\n/g, '\n');
  }
}

/**
 * Índice das chaves de topo e o intervalo de linhas de cada uma.
 * @param {string[]} lines
 */
function parseEntries(lines) {
  const entries = [];
  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index];
    if (line.startsWith(' ') || line.startsWith('\t')) continue;
    if (line.startsWith('#') || line.trim() === '') continue;
    const match = TOP_KEY.exec(line);
    if (match === null) continue;
    entries.push({ key: match[1], start: index, end: lines.length, header: match[2], value: undefined });
  }
  for (let index = 0; index < entries.length; index += 1) {
    entries[index].end = index + 1 < entries.length ? entries[index + 1].start : lines.length;
    const { start, end, header } = entries[index];
    const trimmed = header.trim();
    if (trimmed.startsWith('|') || trimmed.startsWith('>')) {
      entries[index].value = readBlockScalar(start, end, lines, trimmed);
    } else if (trimmed.startsWith('"') || trimmed.startsWith("'")) {
      entries[index].value = readQuoted(start, end, lines, trimmed);
    } else {
      const parts = [];
      const first = stripComment(trimmed);
      if (first !== '') parts.push(first);
      for (let cursor = start + 1; cursor < end; cursor += 1) {
        const line = lines[cursor];
        if (line.trim() === '') continue;
        if (!/^\s/.test(line)) break;
        const part = stripComment(line.trim());
        if (part !== '') parts.push(part);
      }
      entries[index].value = parts.join(' ').trim();
    }
  }
  return entries;
}

/** @param {string} text */
function closingIndex(lines) {
  for (let index = 1; index < lines.length; index += 1) {
    if (/^---[ \t]*$/.test(lines[index])) return index;
  }
  return -1;
}

/**
 * Lê o arquivo inteiro.
 * @param {string} raw
 * @returns {{
 *   valid: boolean,
 *   reason: string|undefined,
 *   data: { name?: string, description?: string, whenToUse?: string, disableModelInvocation?: boolean },
 *   body: string,
 *   entries: Array<{ key: string, start: number, end: number, value: string|undefined }>,
 *   eol: string,
 * }}
 */
export function parseFrontmatter(raw) {
  const source = typeof raw === 'string' ? raw : '';
  const text = source.startsWith('\uFEFF') ? source.slice(1) : source;
  const eol = text.includes('\r\n') ? '\r\n' : '\n';
  const normalized = text.replace(/\r\n/g, '\n');
  const lines = normalized.split('\n');
  const base = { data: {}, body: '', entries: [], eol };

  if (lines.length === 0 || !/^---[ \t]*$/.test(lines[0])) {
    return { ...base, valid: false, reason: 'no-frontmatter', body: normalized };
  }
  const close = closingIndex(lines);
  if (close === -1) {
    return { ...base, valid: false, reason: 'unterminated' };
  }

  const frontmatterLines = lines.slice(1, close);
  const entries = parseEntries(frontmatterLines);
  const read = (key) => {
    const entry = entries.find((candidate) => candidate.key === key);
    return entry === undefined ? undefined : entry.value;
  };

  const name = read('name');
  const description = read('description');
  const whenToUse = read('whenToUse') ?? read('when-to-use');
  const invocation = parseInvocation(read('disable-model-invocation'));
  const body = lines
    .slice(close + 1)
    .join('\n')
    .replace(/^\n+/, '');

  const data = {
    name: typeof name === 'string' ? name.trim() : undefined,
    description: typeof description === 'string' ? description : undefined,
    whenToUse: typeof whenToUse === 'string' ? whenToUse : undefined,
    disableModelInvocation: invocation.value,
  };

  let valid = true;
  let reason;
  if (!isSkillName(data.name)) {
    valid = false;
    reason = 'bad-name';
  } else if (!isText(data.description)) {
    valid = false;
    reason = 'no-description';
  } else if (!invocation.ok) {
    valid = false;
    reason = 'bad-invocation';
  }

  return { valid, reason, data, body, entries, eol };
}

/** @param {string} key @param {string} value */
function renderValue(key, value) {
  const text = String(value).replace(/\r\n/g, '\n');
  if (!text.includes('\n')) return [`${key}: ${JSON.stringify(text)}`];
  const lines = text.replace(/\n+$/, '').split('\n');
  const chomp = text.endsWith('\n') ? '|' : '|-';
  return [`${key}: ${chomp}`, ...lines.map((line) => (line === '' ? '' : `  ${line}`))];
}

/** Linhas canônicas das chaves que o painel gerencia. */
function renderManaged(updates) {
  const out = [];
  if ('description' in updates && isText(updates.description)) {
    out.push(...renderValue('description', updates.description));
  }
  if ('whenToUse' in updates && isText(updates.whenToUse)) {
    out.push(...renderValue('whenToUse', updates.whenToUse));
  }
  if ('disableModelInvocation' in updates && updates.disableModelInvocation === true) {
    out.push('disable-model-invocation: true');
  }
  return out;
}

/**
 * Reescreve somente as chaves informadas; o resto do arquivo fica igual.
 *
 * `disableModelInvocation: false` remove a chave, porque a ausência é a forma
 * canônica de "ligada" no provedor oficial.
 *
 * @param {string} raw
 * @param {{ description?: string, whenToUse?: string|undefined, disableModelInvocation?: boolean }} updates
 * @returns {string}
 */
export function rewriteFrontmatter(raw, updates = {}) {
  const parsed = parseFrontmatter(raw);
  if (parsed.reason === 'no-frontmatter' || parsed.reason === 'unterminated') {
    throw new Error(`frontmatter inválido: ${parsed.reason}`);
  }

  const text = (raw.startsWith('\uFEFF') ? raw.slice(1) : raw).replace(/\r\n/g, '\n');
  const lines = text.split('\n');
  const close = closingIndex(lines);
  if (close === -1) throw new Error('frontmatter inválido: unterminated');
  const frontmatterLines = lines.slice(1, close);

  /** @type {Array<{ kind: string, key?: string, lines: string[] }>} */
  const chunks = [];
  if (parsed.entries.length === 0) {
    chunks.push({ kind: 'raw', lines: frontmatterLines });
  } else {
    let cursor = 0;
    for (const entry of parsed.entries) {
      if (entry.start > cursor) {
        chunks.push({ kind: 'raw', lines: frontmatterLines.slice(cursor, entry.start) });
      }
      chunks.push({ kind: 'key', key: entry.key, lines: frontmatterLines.slice(entry.start, entry.end) });
      cursor = entry.end;
    }
    if (cursor < frontmatterLines.length) {
      chunks.push({ kind: 'raw', lines: frontmatterLines.slice(cursor) });
    }
  }

  const remove = new Set();
  if ('description' in updates) remove.add('description');
  if ('whenToUse' in updates) {
    remove.add('whenToUse');
    remove.add('when-to-use');
  }
  if ('disableModelInvocation' in updates) remove.add('disable-model-invocation');

  const kept = chunks.filter((chunk) => chunk.kind === 'raw' || !remove.has(chunk.key));
  const managed = renderManaged(updates);
  const nameIndex = kept.findIndex((chunk) => chunk.kind === 'key' && chunk.key === 'name');

  const out = [];
  if (nameIndex === -1) out.push(...managed);
  kept.forEach((chunk, index) => {
    out.push(...chunk.lines);
    if (index === nameIndex) out.push(...managed);
  });

  while (out.length > 0 && out[0].trim() === '') out.shift();
  while (out.length > 0 && out[out.length - 1].trim() === '') out.pop();

  const hasNewlineAfterClose = close + 1 < lines.length;
  const after = hasNewlineAfterClose ? lines.slice(close + 1).join('\n') : '';
  let result = `---\n${out.join('\n')}\n---`;
  if (hasNewlineAfterClose) result += `\n${after}`;
  if (parsed.eol === '\r\n') result = result.replace(/\n/g, '\r\n');
  return result;
}

/**
 * Monta um SKILL.md novo e canônico.
 * @param {{ name: string, description: string, whenToUse?: string, body: string }} input
 * @returns {string}
 */
export function buildSkillFile(input) {
  if (!isSkillName(input.name)) throw new Error('nome de skill inválido');
  if (!isText(input.description)) throw new Error('descrição obrigatória');
  const body = String(input.body ?? '')
    .replace(/\r\n/g, '\n')
    .replace(/^\n+/, '')
    .replace(/\s+$/, '');
  const lines = ['---', `name: ${input.name}`];
  lines.push(...renderValue('description', input.description));
  if (isText(input.whenToUse)) lines.push(...renderValue('whenToUse', input.whenToUse));
  lines.push('---', '', body, '');
  return lines.join('\n');
}

export default { parseFrontmatter, rewriteFrontmatter, buildSkillFile, isSkillName, parseInvocation };
