import React, { useState } from 'react';
import { Share, Text, View } from 'react-native';
import { encryptWithPassword, passwordStrength, sha256Hex } from '../crypto';
import { addHistory } from '../storage';
import { Button, C, Card, Field, Message, StrengthBar, copySecure, s } from '../ui';

export default function EncryptScreen({ onDataChanged }) {
  const [text, setText] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [label, setLabel] = useState('');
  const [result, setResult] = useState(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState(null);

  const strength = passwordStrength(password);

  async function onEncrypt() {
    setMsg(null);
    setResult(null);
    if (!text) return setMsg({ type: 'error', text: 'Escribe el texto que quieres cifrar.' });
    try {
      setBusy(true);
      if (password.length < 8) throw new Error('La contraseña debe tener al menos 8 caracteres.');
      if (password !== confirm) throw new Error('Las contraseñas no coinciden.');
      const pkg = await encryptWithPassword(text, password);
      setResult({ pkg, hash: sha256Hex(text) });
      setMsg({ type: 'ok', text: 'Texto cifrado con AES-256-GCM.' });
    } catch (e) {
      setMsg({ type: 'error', text: e.message });
    } finally {
      setBusy(false);
    }
  }

  async function onSave() {
    await addHistory({ label: label.trim() || 'Sin título', pkg: result.pkg, hash: result.hash });
    onDataChanged();
    setMsg({ type: 'ok', text: 'Guardado en el historial (solo se guarda el texto cifrado).' });
  }

  function clearAll() {
    setText('');
    setPassword('');
    setConfirm('');
    setResult(null);
    setMsg(null);
    setLabel('');
  }

  return (
    <View>
      <Card title="Cifrar información">
        <Field label="Texto a proteger" value={text} onChangeText={setText} multiline placeholder="Ej.: número de cuenta, nota privada..." />
        <Field label="Contraseña" secure value={password} onChangeText={setPassword} placeholder="Mínimo 8 caracteres" />
        <StrengthBar strength={strength} />
        <Field label="Repetir contraseña" secure value={confirm} onChangeText={setConfirm} />
        <Button label="Cifrar" onPress={onEncrypt} loading={busy} />
        <Message msg={msg} />
      </Card>

      {result ? (
        <Card title="Resultado cifrado">
          <Text selectable style={[s.mono, { backgroundColor: C.bg, padding: 10, borderRadius: 8 }]}>
            {result.pkg}
          </Text>
          <Text style={[s.small, { marginTop: 10 }]}>SHA-256 del texto original (para verificar integridad):</Text>
          <Text selectable style={[s.mono, { fontSize: 11 }]}>{result.hash}</Text>
          <View style={[s.row, { marginTop: 12 }]}>
            <Button small label="Copiar" kind="ghost" onPress={() => copySecure(result.pkg).then(() => setMsg({ type: 'info', text: 'Copiado. Se borrará del portapapeles en 60 s.' }))} />
            <Button small label="Compartir" kind="ghost" onPress={() => Share.share({ message: result.pkg }).catch(() => {})} />
            <Button small label="Limpiar" kind="ghost" onPress={clearAll} />
          </View>
          <View style={{ marginTop: 12 }}>
            <Field label="Título para el historial (opcional)" value={label} onChangeText={setLabel} placeholder="Ej.: Clave del banco" />
            <Button small label="Guardar en historial" onPress={onSave} />
          </View>
        </Card>
      ) : null}
    </View>
  );
}
