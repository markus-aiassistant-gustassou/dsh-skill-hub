/**
 * Leitor de zip para a importação de skills.
 *
 * Só o necessário, sem dependência: descompacta entradas `SKILL.md` (e
 * arquivos `.md` soltos na raiz) com limites de tamanho e de quantidade.
 * Recusa zip64, entradas cifradas, método de compressão desconhecido e
 * qualquer nome que tente escapar da pasta de destino.
 *
 * @module dsh-skill-hub/zip
 */

import { inflateRawSync } from 'node:zlib';

const EOCD_SIGNATURE = 0x06054b50;
const CENTRAL_SIGNATURE = 0x02014b50;
const LOCAL_SIGNATURE = 0x04034b50;

/** Limites padrão da importação. */
export const ZIP_LIMITS = {
  archiveBytes: 4 * 1024 * 1024,
  entries: 512,
  fileBytes: 64 * 1024,
  expandedBytes: 4 * 1024 * 1024,
};

/** Erro de arquivo com código estável. */
export class ZipError extends Error {
  constructor(code, message, detail = {}) {
    super(message);
    this.name = 'ZipError';
    this.code = code;
    this.detail = detail;
  }
}

/**
 * Um nome de entrada seguro: relativo, sem `..`, sem barra invertida e sem NUL.
 * @param {string} name
 */
export function isSafeEntryName(name) {
  if (typeof name !== 'string' || name === '') return false;
  if (name.includes('\u0000') || name.includes('\\')) return false;
  if (name.startsWith('/') || /^[A-Za-z]:/.test(name)) return false;
  const parts = name.split('/');
  return parts.every((part) => part !== '' && part !== '.' && part !== '..');
}

/**
 * Uma entrada é candidata a skill quando o arquivo se chama `SKILL.md`, em
 * qualquer nível. Um `.md` solto no zip é ignorado: skill feito de arquivo
 * único entra pela importação de pasta.
 * @param {string} name
 */
export function isSkillEntry(name) {
  if (!name.endsWith('/SKILL.md') && name !== 'SKILL.md') return false;
  return true;
}

/** Encontra o fim do diretório central. */
function findEndOfCentralDirectory(buffer) {
  const min = Math.max(0, buffer.length - 65557);
  for (let offset = buffer.length - 22; offset >= min; offset -= 1) {
    if (buffer.readUInt32LE(offset) === EOCD_SIGNATURE) return offset;
  }
  return -1;
}

/**
 * Extrai as entradas de skill de um zip.
 * @param {Buffer} buffer
 * @param {Partial<typeof ZIP_LIMITS>} limits
 * @returns {Array<{ path: string, data: Buffer }>}
 */
export function readZip(buffer, limits = {}) {
  const rules = { ...ZIP_LIMITS, ...limits };
  if (!Buffer.isBuffer(buffer) || buffer.length === 0) {
    throw new ZipError('empty', 'arquivo vazio');
  }
  if (buffer.length > rules.archiveBytes) {
    throw new ZipError('too-large', `o arquivo passa do limite de ${rules.archiveBytes} bytes`);
  }

  const eocd = findEndOfCentralDirectory(buffer);
  if (eocd === -1) throw new ZipError('bad-archive', 'não é um arquivo zip');

  const count = buffer.readUInt16LE(eocd + 10);
  const cdSize = buffer.readUInt32LE(eocd + 12);
  const cdOffset = buffer.readUInt32LE(eocd + 16);
  if (count === 0xffff || cdOffset === 0xffffffff || cdSize === 0xffffffff) {
    throw new ZipError('zip64', 'zip64 não é suportado');
  }
  if (count > rules.entries) {
    throw new ZipError('too-many', `o arquivo tem ${count} entradas; o limite é ${rules.entries}`);
  }
  if (cdOffset + cdSize > buffer.length) {
    throw new ZipError('bad-archive', 'diretório central fora do arquivo');
  }

  const out = [];
  let expanded = 0;
  let cursor = cdOffset;
  for (let index = 0; index < count; index += 1) {
    if (cursor + 46 > buffer.length || buffer.readUInt32LE(cursor) !== CENTRAL_SIGNATURE) {
      throw new ZipError('bad-archive', 'entrada central inválida');
    }
    const flags = buffer.readUInt16LE(cursor + 8);
    const method = buffer.readUInt16LE(cursor + 10);
    const compressedSize = buffer.readUInt32LE(cursor + 20);
    const nameLength = buffer.readUInt16LE(cursor + 28);
    const extraLength = buffer.readUInt16LE(cursor + 30);
    const commentLength = buffer.readUInt16LE(cursor + 32);
    const localOffset = buffer.readUInt32LE(cursor + 42);
    const name = buffer.toString('utf8', cursor + 46, cursor + 46 + nameLength);

    if (!isSafeEntryName(name)) {
      throw new ZipError('unsafe-path', `entrada com caminho inseguro: ${name}`, { entry: name });
    }
    if ((flags & 0x1) !== 0) {
      throw new ZipError('encrypted', `entrada cifrada: ${name}`, { entry: name });
    }

    const candidate = name.endsWith('/') === false && isSkillEntry(name);
    if (candidate) {
      if (method !== 0 && method !== 8) {
        throw new ZipError('unsupported-method', `método de compressão não suportado em ${name}`, { entry: name });
      }
      if (localOffset + 30 > buffer.length || buffer.readUInt32LE(localOffset) !== LOCAL_SIGNATURE) {
        throw new ZipError('bad-archive', `cabeçalho local inválido em ${name}`, { entry: name });
      }
      const localNameLength = buffer.readUInt16LE(localOffset + 26);
      const localExtraLength = buffer.readUInt16LE(localOffset + 28);
      const dataStart = localOffset + 30 + localNameLength + localExtraLength;
      const dataEnd = dataStart + compressedSize;
      if (dataEnd > buffer.length) {
        throw new ZipError('bad-archive', `dados truncados em ${name}`, { entry: name });
      }
      const raw = buffer.subarray(dataStart, dataEnd);
      let data;
      if (method === 0) {
        data = Buffer.from(raw);
      } else {
        try {
          data = inflateRawSync(raw, { maxOutputLength: rules.fileBytes + 1 });
        } catch (error) {
          if (error?.code === 'ERR_BUFFER_TOO_LARGE') {
            throw new ZipError('too-large', `entrada passa do limite de ${rules.fileBytes} bytes: ${name}`, {
              entry: name,
            });
          }
          throw new ZipError('bad-archive', `entrada corrompida: ${name}`, { entry: name });
        }
      }
      if (data.length > rules.fileBytes) {
        throw new ZipError('too-large', `entrada passa do limite de ${rules.fileBytes} bytes: ${name}`, {
          entry: name,
        });
      }
      expanded += data.length;
      if (expanded > rules.expandedBytes) {
        throw new ZipError('too-large', `o conteúdo expandido passa do limite de ${rules.expandedBytes} bytes`);
      }
      out.push({ path: name, data });
    }

    cursor += 46 + nameLength + extraLength + commentLength;
  }
  return out;
}

export default { readZip, ZIP_LIMITS, ZipError, isSafeEntryName, isSkillEntry };
