import React, { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import * as ExpoCrypto from 'expo-crypto';
import { setRandomSource } from './src/crypto';
import { C } from './src/ui';
import EncryptScreen from './src/screens/EncryptScreen';
import DecryptScreen from './src/screens/DecryptScreen';
import HistoryScreen from './src/screens/HistoryScreen';
import AboutScreen from './src/screens/AboutScreen';

// Generador aleatorio criptográficamente seguro del sistema operativo.
setRandomSource((n) => ExpoCrypto.getRandomBytes(n));

const TABS = [
  { id: 'enc', label: 'Cifrar', icon: '🔒' },
  { id: 'dec', label: 'Descifrar', icon: '🔓' },
  { id: 'hist', label: 'Historial', icon: '🗂' },
  { id: 'about', label: 'Info', icon: 'ℹ' },
];

export default function App() {
  const [tab, setTab] = useState('enc');
  const [dataVersion, setDataVersion] = useState(0);
  const [incoming, setIncoming] = useState(null);
  const bump = () => setDataVersion((v) => v + 1);
  const common = { dataVersion, onDataChanged: bump };

  return (
    <SafeAreaProvider>
      <SafeAreaView style={{ flex: 1, backgroundColor: C.bg }} edges={['top', 'bottom']}>
        <StatusBar style="light" />
        <View style={{ paddingHorizontal: 18, paddingVertical: 12, borderBottomWidth: 3, borderBottomColor: C.primary }}>
          <Text style={{ color: C.text, fontSize: 22, fontWeight: '800' }}>CryptoSegura</Text>
          <Text style={{ color: C.muted, fontSize: 12 }}>Cifrado AES-256-GCM en tu teléfono</Text>
        </View>

        <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <ScrollView contentContainerStyle={{ padding: 16 }} keyboardShouldPersistTaps="handled">
            {/* Las pantallas se mantienen montadas para no perder lo escrito al cambiar de pestaña. */}
            <View style={{ display: tab === 'enc' ? 'flex' : 'none' }}>
              <EncryptScreen {...common} />
            </View>
            <View style={{ display: tab === 'dec' ? 'flex' : 'none' }}>
              <DecryptScreen {...common} incoming={incoming} />
            </View>
            <View style={{ display: tab === 'hist' ? 'flex' : 'none' }}>
              <HistoryScreen
                {...common}
                onOpen={(h) => {
                  setIncoming({ ...h, at: Date.now() });
                  setTab('dec');
                }}
              />
            </View>
            <View style={{ display: tab === 'about' ? 'flex' : 'none' }}>
              <AboutScreen />
            </View>
          </ScrollView>
        </KeyboardAvoidingView>

        <View style={{ flexDirection: 'row', borderTopWidth: 1, borderTopColor: C.border, backgroundColor: C.card }}>
          {TABS.map((t) => (
            <Pressable
              key={t.id}
              onPress={() => setTab(t.id)}
              accessibilityRole="tab"
              accessibilityState={{ selected: tab === t.id }}
              style={{
                flex: 1,
                alignItems: 'center',
                paddingVertical: 8,
                borderTopWidth: 3,
                borderTopColor: tab === t.id ? C.primary : 'transparent',
              }}
            >
              <Text style={{ fontSize: 18, opacity: tab === t.id ? 1 : 0.5 }}>{t.icon}</Text>
              <Text style={{ fontSize: 11, color: tab === t.id ? C.primary : C.muted, fontWeight: '600' }}>{t.label}</Text>
            </Pressable>
          ))}
        </View>
      </SafeAreaView>
    </SafeAreaProvider>
  );
}
