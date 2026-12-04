import {xchacha20poly1305} from './vendor/noble-xchacha20poly1305.js';

const encoder = new TextEncoder();
const decoder = new TextDecoder('utf-8', {fatal: true});
const magic = encoder.encode('MOTOSAVE');
const version = 1;
const channels = {nyc: 1, classic: 2};
const headerSize = magic.length + 2;
const nonceSize = 24;
const tagSize = 16;
export const saveFileOverhead = headerSize + nonceSize + tagSize;

// A portable offline format must use the same key on every installation.
// This detects edits to exported bytes, not changes to the running game.
const fileKey = Uint8Array.of(166, 101, 238, 211, 132, 77, 115, 171, 77, 135, 52, 145, 58, 10, 3, 75, 14, 142, 3, 239, 149, 135, 64, 119, 204, 238, 145, 202, 215, 106, 131, 221);

export class SaveFileError extends Error {}

export function sealSaveFile(text, channel, limit) {
  if (!Object.hasOwn(channels, channel)) throw new Error('Unknown save channel');
  const plain = encoder.encode(text);
  if (plain.length > limit) throw new SaveFileError('进度文件过大。');
  const bytes = new Uint8Array(saveFileOverhead + plain.length);
  bytes.set(magic);
  bytes[magic.length] = version;
  bytes[magic.length + 1] = channels[channel];
  const header = bytes.subarray(0, headerSize);
  const nonce = bytes.subarray(headerSize, headerSize + nonceSize);
  crypto.getRandomValues(nonce);
  bytes.set(xchacha20poly1305(fileKey, nonce, header).encrypt(plain), headerSize + nonceSize);
  return bytes;
}

export function openSaveFile(bytes, channel, limit, filename) {
  if (!Object.hasOwn(channels, channel)) throw new Error('Unknown save channel');
  if (bytes.length > limit + saveFileOverhead) throw new SaveFileError('进度文件过大。');
  if (!magic.every((byte, i) => bytes[i] === byte)) {
    // Only the original JSON export can opt into legacy migration. Damaged
    // encrypted files never fall back to an unauthenticated parser.
    if (/\.json$/i.test(filename) && bytes.length <= limit) {
      try {
        const text = decoder.decode(bytes);
        if (text.trimStart().startsWith('{')) return {text, legacy: true};
      } catch {}
    }
    throw new SaveFileError('无法识别进度文件，文件可能已损坏。');
  }
  if (bytes[magic.length] !== version) throw new SaveFileError('此存档版本暂不支持。');
  if (bytes[magic.length + 1] !== channels[channel]) throw new SaveFileError('请选择当前游戏模式的存档。');
  if (bytes.length < saveFileOverhead) throw new SaveFileError('进度文件不完整。');
  const header = bytes.subarray(0, headerSize);
  const nonce = bytes.subarray(headerSize, headerSize + nonceSize);
  try {
    const plain = xchacha20poly1305(fileKey, nonce, header).decrypt(bytes.subarray(headerSize + nonceSize));
    return {text: decoder.decode(plain), legacy: false};
  } catch {
    throw new SaveFileError('存档校验失败，文件可能已被修改或损坏。');
  }
}
