import React, { useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import { clearHistory, deleteHistory, listHistory } from '../storage';
import { Button, C, Card, Message, copySecure, s } from '../ui';

export default function HistoryScreen({ dataVersion, onDataChanged, onOpen }) {
  const [items, setItems] = useState([]);
  const [confirm, setConfirm] = useState(null);
  const [msg, setMsg] = useState(null);

  useEffect(() => {
    listHistory().then(setItems);
  }, [dataVersion]);

  async function onDelete(id) {
    if (confirm !== id) return setConfirm(id);
    await deleteHistory(id);
    setConfirm(null);
    onDataChanged();
  }

  async function onClearAll() {
    if (confirm !== 'all') return setConfirm('all');
    await clearHistory();
    setConfirm(null);
    onDataChanged();
  }

  async function onBackup() {
    const backup = JSON.stringify({ app: 'CryptoSegura', version: 1, exportedAt: new Date().toISOString(), items }, null, 2);
    await copySecure(backup);
    setMsg({ type: 'info', text: 'Respaldo copiado (contiene solo textos cifrados). Guárdalo en un lugar seguro.' });
  }

  return (
    <View>
      <Card title="Historial cifrado">
        <Text style={s.p}>
          Aquí solo se guarda el texto cifrado y su SHA-256, nunca el texto original ni la contraseña. Puedes hacer un
          respaldo para no perder la información (disponibilidad).
        </Text>
        <View style={s.row}>
          <Button small kind="ghost" label="Copiar respaldo" onPress={onBackup} disabled={!items.length} />
          <Button small kind="danger" label={confirm === 'all' ? '¿Borrar todo?' : 'Borrar todo'} onPress={onClearAll} disabled={!items.length} />
        </View>
        <Message msg={msg} />
      </Card>

      {items.length === 0 ? (
        <Text style={[s.small, { textAlign: 'center', marginTop: 20 }]}>No hay elementos guardados.</Text>
      ) : null}

      {items.map((h) => (
        <Card key={h.id}>
          <Text style={{ color: C.text, fontWeight: '700', fontSize: 15 }}>{h.label}</Text>
          <Text style={s.small}>
            {new Date(h.createdAt).toLocaleString()} · Contraseña
          </Text>
          <Text numberOfLines={2} style={[s.mono, { fontSize: 11, marginTop: 8, color: C.muted }]}>
            {h.pkg}
          </Text>
          <View style={[s.row, { marginTop: 10 }]}>
            <Button small label="Descifrar" onPress={() => onOpen(h)} />
            <Button small kind="ghost" label="Copiar" onPress={() => copySecure(h.pkg)} />
            <Button small kind="danger" label={confirm === h.id ? '¿Seguro?' : 'Borrar'} onPress={() => onDelete(h.id)} />
          </View>
        </Card>
      ))}
    </View>
  );
}
