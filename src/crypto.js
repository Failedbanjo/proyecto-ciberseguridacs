/**
 * Núcleo criptográfico de CryptoSegura.
 *
 * - Cifrado simétrico autenticado: AES-256-GCM (confidencialidad + integridad).
 * - Derivación de clave desde contraseña: PBKDF2-HMAC-SHA256 con sal aleatoria.
 * - Huella de integridad: SHA-256.
 *
 * Formato de salida (texto, para poder copiarlo y compartirlo):
 *   CS1.<iteraciones>.<sal b64>.<iv b64>.<cifrado+tag b64>
 *
 * La cabecera del paquete (versión, iteraciones y sal) se pasa como
 * AAD (datos asociados) a GCM: si alguien la modifica, el descifrado falla.
 */
import { gcm } from '@noble/ciphers/aes.js';
import { pbkdf2Async } from '@noble/hashes/pbkdf2.js';
import { sha256 } from '@noble/hashes/sha2.js';
import { bytesToHex, hexToBytes, utf8ToBytes } from '@noble/hashes/utils.js';

export const PBKDF2_ITERATIONS = 150000;
const SALT_LEN = 16; // 128 bits
const IV_LEN = 12; // 96 bits, recomendado por NIST para GCM
const KEY_LEN = 32; // 256 bits

// ---------- Aleatoriedad ----------
// En el móvil se reemplaza por expo-crypto (generador seguro del sistema).
let randomSource = (n) => {
  const out = new Uint8Array(n);
  globalThis.crypto.getRandomValues(out);
  return out;
};
export function setRandomSource(fn) {
  randomSource = fn;
}
export function randomBytes(n) {
  const b = randomSource(n);
  if (!(b instanceof Uint8Array) || b.length !== n) throw new Error('Fuente aleatoria inválida');
  return b;
}

// ---------- Utilidades ----------
const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
export function toBase64(bytes) {
  let out = '';
  let i = 0;
  for (; i + 2 < bytes.length; i += 3) {
    const n = (bytes[i] << 16) | (bytes[i + 1] << 8) | bytes[i + 2];
    out += B64[(n >> 18) & 63] + B64[(n >> 12) & 63] + B64[(n >> 6) & 63] + B64[n & 63];
  }
  const rest = bytes.length - i;
  if (rest === 1) {
    const n = bytes[i] << 16;
    out += B64[(n >> 18) & 63] + B64[(n >> 12) & 63] + '==';
  } else if (rest === 2) {
    const n = (bytes[i] << 16) | (bytes[i + 1] << 8);
    out += B64[(n >> 18) & 63] + B64[(n >> 12) & 63] + B64[(n >> 6) & 63] + '=';
  }
  return out;
}
export function fromBase64(str) {
  const clean = str.replace(/[^A-Za-z0-9+/]/g, '');
  const out = new Uint8Array(Math.floor((clean.length * 3) / 4));
  let buf = 0;
  let bits = 0;
  let j = 0;
  for (const ch of clean) {
    buf = (buf << 6) | B64.indexOf(ch);
    bits += 6;
    if (bits >= 8) {
      bits -= 8;
      out[j++] = (buf >> bits) & 255;
    }
  }
  return out.slice(0, j);
}
// Decodificador UTF-8 estricto (no depende de TextDecoder, que no siempre existe en Hermes).
export function bytesToUtf8(bytes) {
  let s = '';
  for (let i = 0; i < bytes.length; ) {
    const b = bytes[i++];
    let cp;
    if (b < 0x80) cp = b;
    else if (b >= 0xc0 && b < 0xe0) cp = ((b & 0x1f) << 6) | (bytes[i++] & 0x3f);
    else if (b >= 0xe0 && b < 0xf0) cp = ((b & 0x0f) << 12) | ((bytes[i++] & 0x3f) << 6) | (bytes[i++] & 0x3f);
    else cp = ((b & 0x07) << 18) | ((bytes[i++] & 0x3f) << 12) | ((bytes[i++] & 0x3f) << 6) | (bytes[i++] & 0x3f);
    s += String.fromCodePoint(cp);
  }
  return s;
}
export { bytesToHex, hexToBytes, utf8ToBytes };

// ---------- Hash / integridad ----------
export function sha256Hex(text) {
  return bytesToHex(sha256(utf8ToBytes(text)));
}
// ---------- Derivación de clave ----------
// La clave AES nunca se guarda: se deriva de la contraseña en cada operación.
export function deriveKey(password, salt, iterations = PBKDF2_ITERATIONS) {
  if (!password) throw new Error('La contraseña está vacía');
  return pbkdf2Async(sha256, utf8ToBytes(password), salt, { c: iterations, dkLen: KEY_LEN, asyncTick: 20 });
}

// ---------- Cifrado con contraseña ----------
export async function encryptWithPassword(plaintext, password) {
  const salt = randomBytes(SALT_LEN);
  const iv = randomBytes(IV_LEN);
  const header = `CS1.${PBKDF2_ITERATIONS}.${toBase64(salt)}`;
  const key = await deriveKey(password, salt, PBKDF2_ITERATIONS);
  const ct = gcm(key, iv, utf8ToBytes(header)).encrypt(utf8ToBytes(plaintext));
  key.fill(0);
  return `${header}.${toBase64(iv)}.${toBase64(ct)}`;
}

export async function decryptWithPassword(pkg, password) {
  const p = parsePackage(pkg);
  const key = await deriveKey(password, p.salt, p.iterations);
  try {
    return bytesToUtf8(gcm(key, p.iv, utf8ToBytes(p.header)).decrypt(p.ct));
  } catch {
    throw new Error('No se pudo descifrar: contraseña incorrecta o datos alterados.');
  } finally {
    key.fill(0);
  }
}

// ---------- Lectura del paquete ----------
export function parsePackage(pkg) {
  const parts = String(pkg).trim().split('.');
  if (parts[0] === 'CS1' && parts.length === 5) {
    const iterations = Number(parts[1]);
    if (!Number.isInteger(iterations) || iterations < 10000 || iterations > 5000000)
      throw new Error('Número de iteraciones inválido');
    return {
      type: 'password',
      header: parts.slice(0, 3).join('.'),
      iterations,
      salt: fromBase64(parts[2]),
      iv: fromBase64(parts[3]),
      ct: fromBase64(parts[4]),
    };
  }
  throw new Error('El texto no tiene el formato de CryptoSegura (CS1).');
}

// ---------- Fortaleza de contraseña ----------
export function passwordStrength(pw) {
  if (!pw) return { score: 0, label: 'Vacía' };
  let pool = 0;
  if (/[a-z]/.test(pw)) pool += 26;
  if (/[A-Z]/.test(pw)) pool += 26;
  if (/[0-9]/.test(pw)) pool += 10;
  if (/[^A-Za-z0-9]/.test(pw)) pool += 33;
  const entropy = Math.round(pw.length * Math.log2(Math.max(pool, 1)));
  const score = entropy < 40 ? 1 : entropy < 60 ? 2 : entropy < 80 ? 3 : 4;
  const label = ['Vacía', 'Débil', 'Aceptable', 'Fuerte', 'Muy fuerte'][score];
  return { score, label, entropy };
}
