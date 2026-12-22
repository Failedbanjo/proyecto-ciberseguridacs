import React, { useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { decryptWithPassword, parsePackage, sha256Hex } from '../crypto';
import { Button, C, Card, Field, Message, copySecure, s } from '../ui';

export default function DecryptScreen({ incoming }) {
  const [pkg, setPkg] = useState('');
  const [password, setPassword] = useState('');
  const [expectedHash, setExpectedHash] = useState('');
  const [plain, setPlain] = useState(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState(null);

  useEffect(() => {
    if (incoming) {
      setPkg(incoming.pkg);
      setExpectedHash(incoming.hash || '');
      setPlain(null);
      setMsg(null);
    }
  }, [incoming]);

  let info = null;
  try {
    info = pkg.trim() ? parsePackage(pkg) : null;
  } catch {
    info = { invalid: true };
  }

  async function onDecrypt() {
    setMsg(null);
    setPlain(null);
    try {
      setBusy(true);
      if (info?.invalid || !info) throw new Error('Pega un texto cifrado válido (empieza con CS1.).');
      const text = await decryptWithPassword(pkg, password);
      setPlain(text);
      const hash = sha256Hex(text);
      const exp = expectedHash.trim().toLowerCase();
      if (exp && exp !== hash) {
        setMsg({ type: 'warn', text: 'Descifrado, pero el SHA-256 no coincide con el esperado: el texto no es el original.' });
      } else {
        setMsg({
          type: 'ok',
          text: exp
            ? 'Descifrado. Etiqueta GCM válida y SHA-256 coincide: integridad verificada.'
            : 'Descifrado. Etiqueta GCM válida: los datos no fueron alterados.',
        });
      }
    } catch (e) {
      setMsg({ type: 'error', text: e.message });
    } finally {
      setBusy(false);
    }
  }

  async function paste() {
    const t = await Clipboard.getStringAsync();
    if (t) {
      setPkg(t.trim());
      setPlain(null);
      setMsg(null);
      setExpectedHash('');
    }
  }

  return (
    <View>
      <Card title="Descifrar información">
        <Field label="Texto cifrado" value={pkg} onChangeText={(t) => { setPkg(t); setPlain(null); setMsg(null); setExpectedHash(''); }} multiline placeholder="CS1.150000...." style={s.mono} />
        <View style={[s.row, { marginTop: -4, marginBottom: 12 }]}>
          <Button small kind="ghost" label="Pegar" onPress={paste} />
          <Button small kind="ghost" label="Limpiar" onPress={() => { setPkg(''); setPassword(''); setExpectedHash(''); setPlain(null); setMsg(null); }} />
        </View>

        {info && !info.invalid ? (
          <Text style={[s.small, { marginBottom: 12 }]}>
            {`Cifrado con contraseña · PBKDF2-SHA256 (${info.iterations.toLocaleString()} iteraciones) · AES-256-GCM`}
          </Text>
        ) : info?.invalid ? (
          <Text style={[s.small, { color: C.error, marginBottom: 12 }]}>Formato no reconocido.</Text>
        ) : null}

        <Field label="Contraseña" secure value={password} onChangeText={setPassword} />
        <Field
          label="SHA-256 esperado (opcional)"
          value={expectedHash}
          onChangeText={setExpectedHash}
          placeholder="Para verificar que el texto es el original"
          style={[s.mono, { fontSize: 11 }]}
        />
        <Button label="Descifrar" onPress={onDecrypt} loading={busy} disabled={!pkg.trim()} />
        <Message msg={msg} />
      </Card>

      {plain !== null ? (
        <Card title="Texto original">
          <Text selectable style={[s.p, { backgroundColor: C.bg, padding: 10, borderRadius: 8 }]}>{plain}</Text>
          <View style={s.row}>
            <Button small kind="ghost" label="Copiar" onPress={() => copySecure(plain).then(() => setMsg({ type: 'info', text: 'Copiado. Se borrará del portapapeles en 60 s.' }))} />
            <Button small kind="ghost" label="Ocultar" onPress={() => setPlain(null)} />
          </View>
        </Card>
      ) : null}
    </View>
  );
}
