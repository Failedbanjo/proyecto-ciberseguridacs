// Pruebas del núcleo criptográfico. Ejecutar con: npm test
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash, pbkdf2Sync, createDecipheriv } from 'node:crypto';
import * as c from '../src/crypto.js';

const TEXT = 'Número de cuenta: 2200-1234 · clave ñandú 🔐';

test('cifrar y descifrar con contraseña', async () => {
  const pkg = await c.encryptWithPassword(TEXT, 'Correcta#Caballo-Bateria');
  assert.match(pkg, /^CS1\.150000\./);
  assert.equal(await c.decryptWithPassword(pkg, 'Correcta#Caballo-Bateria'), TEXT);
});

test('contraseña incorrecta falla', async () => {
  const pkg = await c.encryptWithPassword(TEXT, 'clave-buena-123');
  await assert.rejects(c.decryptWithPassword(pkg, 'clave-mala-123'), /contraseña incorrecta/);
});

test('mismo texto da resultados distintos (sal e IV aleatorios)', async () => {
  const a = await c.encryptWithPassword(TEXT, 'x12345678');
  const b = await c.encryptWithPassword(TEXT, 'x12345678');
  assert.notEqual(a, b);
});

test('alterar el cifrado o la cabecera se detecta (integridad GCM)', async () => {
  const pkg = await c.encryptWithPassword(TEXT, 'x12345678');
  const parts = pkg.split('.');
  const ct = c.fromBase64(parts[4]);
  ct[0] ^= 1;
  parts[4] = c.toBase64(ct);
  await assert.rejects(c.decryptWithPassword(parts.join('.'), 'x12345678'), /alterados/);
  // alterar la cabecera (protegida como AAD) también se detecta
  const p2 = pkg.split('.');
  const salt = c.fromBase64(p2[2]);
  salt[0] ^= 1;
  p2[2] = c.toBase64(salt);
  await assert.rejects(c.decryptWithPassword(p2.join('.'), 'x12345678'), /alterados/);
});

test('cambiar el número de iteraciones de la cabecera se detecta', async () => {
  const pkg = await c.encryptWithPassword(TEXT, 'x12345678');
  await assert.rejects(c.decryptWithPassword(pkg.replace('CS1.150000.', 'CS1.150001.'), 'x12345678'), /alterados/);
});

test('compatible con la implementación de Node (OpenSSL)', async () => {
  const pw = 'interoperable!';
  const pkg = await c.encryptWithPassword(TEXT, pw);
  const [v, it, salt, iv, ct] = pkg.split('.');
  const key = pbkdf2Sync(pw, Buffer.from(salt, 'base64'), Number(it), 32, 'sha256');
  const data = Buffer.from(ct, 'base64');
  const d = createDecipheriv('aes-256-gcm', key, Buffer.from(iv, 'base64'));
  d.setAAD(Buffer.from(`${v}.${it}.${salt}`));
  d.setAuthTag(data.subarray(-16));
  const out = Buffer.concat([d.update(data.subarray(0, -16)), d.final()]).toString('utf8');
  assert.equal(out, TEXT);
});

test('SHA-256 y Base64 correctos', () => {
  assert.equal(c.sha256Hex(TEXT), createHash('sha256').update(TEXT).digest('hex'));
  for (let n = 0; n < 40; n++) {
    const b = c.randomBytes(n);
    assert.equal(c.toBase64(b), Buffer.from(b).toString('base64'));
    assert.deepEqual(c.fromBase64(c.toBase64(b)), b);
  }
});

test('formato inválido y fortaleza de contraseña', () => {
  assert.throws(() => c.parsePackage('hola'), /formato/);
  assert.equal(c.passwordStrength('abc').label, 'Débil');
  assert.ok(c.passwordStrength('Una-frase-Larga-y-Segura-2026!').score >= 4);
});
