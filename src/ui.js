import React, { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import * as Clipboard from 'expo-clipboard';

export const C = {
  bg: '#140708',
  card: '#22100F',
  border: '#4A1D1F',
  text: '#F5E6E6',
  muted: '#C4A1A1',
  primary: '#E11D2E', // rojo principal
  primaryText: '#FFFFFF',
  primarySoft: '#4C0D14', // fondo de elementos seleccionados
  danger: '#7F1D1D', // botones de borrar (rojo oscuro)
  error: '#FF6B6B',
  ok: '#4ADE80',
  warn: '#F59E0B',
  info: '#FCA5A5',
};

export function Card({ title, children, style }) {
  return (
    <View style={[s.card, style]}>
      {title ? <Text style={s.cardTitle}>{title}</Text> : null}
      {children}
    </View>
  );
}

export function Button({ label, onPress, kind = 'primary', loading, disabled, small }) {
  const bg = { primary: C.primary, danger: C.danger, ghost: 'transparent' }[kind];
  const fg = kind === 'primary' ? C.primaryText : kind === 'ghost' ? C.text : '#fff';
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      disabled={disabled || loading}
      style={({ pressed }) => [
        s.btn,
        small && s.btnSmall,
        { backgroundColor: bg, opacity: disabled ? 0.4 : pressed ? 0.75 : 1 },
        kind === 'ghost' && { borderWidth: 1, borderColor: C.border },
      ]}
    >
      {loading ? <ActivityIndicator color={fg} /> : <Text style={[s.btnText, { color: fg }, small && { fontSize: 13 }]}>{label}</Text>}
    </Pressable>
  );
}

export function Field({ label, secure, multiline, style, ...props }) {
  const [hidden, setHidden] = useState(true);
  return (
    <View style={{ marginBottom: 12 }}>
      {label ? <Text style={s.label}>{label}</Text> : null}
      <View style={s.inputRow}>
        <TextInput
          placeholderTextColor={C.muted}
          secureTextEntry={secure && hidden}
          multiline={multiline}
          autoCapitalize="none"
          autoCorrect={false}
          style={[s.input, multiline && { minHeight: 110, textAlignVertical: 'top' }, style]}
          {...props}
        />
        {secure ? (
          <Pressable onPress={() => setHidden(!hidden)} style={s.eye} accessibilityLabel="Mostrar u ocultar">
            <Text style={{ color: C.muted }}>{hidden ? 'Ver' : 'Ocultar'}</Text>
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

export function Message({ msg }) {
  if (!msg) return null;
  const color = { ok: C.ok, error: C.error, warn: C.warn, info: C.info }[msg.type] || C.info;
  return (
    <View style={[s.msg, { borderColor: color }]}>
      <Text style={{ color }}>{msg.text}</Text>
    </View>
  );
}

export function StrengthBar({ strength }) {
  const colors = [C.border, C.error, C.warn, '#A3E635', C.ok];
  return (
    <View style={{ marginTop: -6, marginBottom: 12 }}>
      <View style={{ flexDirection: 'row', gap: 4 }}>
        {[1, 2, 3, 4].map((i) => (
          <View key={i} style={{ flex: 1, height: 5, borderRadius: 3, backgroundColor: i <= strength.score ? colors[strength.score] : C.border }} />
        ))}
      </View>
      <Text style={[s.small, { marginTop: 4 }]}>
        Fortaleza: {strength.label}
        {strength.entropy ? ` (~${strength.entropy} bits de entropía)` : ''}
      </Text>
    </View>
  );
}

/** Copia al portapapeles y lo limpia a los 60 s (reduce la exposición de datos). */
let clearTimer;
export async function copySecure(text) {
  await Clipboard.setStringAsync(text);
  clearTimeout(clearTimer);
  clearTimer = setTimeout(async () => {
    try {
      if ((await Clipboard.getStringAsync()) === text) await Clipboard.setStringAsync('');
    } catch {}
  }, 60000);
}

export const s = StyleSheet.create({
  card: { backgroundColor: C.card, borderRadius: 14, padding: 16, marginBottom: 14, borderWidth: 1, borderColor: C.border },
  cardTitle: { color: C.text, fontSize: 17, fontWeight: '700', marginBottom: 12 },
  label: { color: C.muted, marginBottom: 6, fontSize: 13, fontWeight: '600' },
  inputRow: { flexDirection: 'row', alignItems: 'stretch' },
  input: {
    flex: 1,
    backgroundColor: C.bg,
    color: C.text,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: C.border,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 15,
  },
  eye: { justifyContent: 'center', paddingHorizontal: 12 },
  btn: { paddingVertical: 13, paddingHorizontal: 16, borderRadius: 10, alignItems: 'center', marginTop: 4 },
  btnSmall: { paddingVertical: 8, paddingHorizontal: 12 },
  btnText: { fontWeight: '700', fontSize: 15 },
  msg: { borderWidth: 1, borderRadius: 10, padding: 10, marginTop: 10 },
  seg: { flexDirection: 'row', backgroundColor: C.bg, borderRadius: 10, padding: 4, marginBottom: 14, gap: 4 },
  segItem: { flex: 1, paddingVertical: 9, borderRadius: 8, alignItems: 'center' },
  mono: { fontFamily: 'monospace', color: C.text, fontSize: 13 },
  small: { color: C.muted, fontSize: 12 },
  p: { color: C.text, fontSize: 14, lineHeight: 21, marginBottom: 8 },
  row: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
});
