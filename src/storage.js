/**
 * Almacenamiento del historial con AsyncStorage.
 * Guarda SOLO textos ya cifrados y su SHA-256, nunca el texto original ni la contraseña.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';

const HISTORY = 'cs_history';

export async function listHistory() {
  const raw = await AsyncStorage.getItem(HISTORY);
  return raw ? JSON.parse(raw) : [];
}

export async function addHistory(entry) {
  const list = await listHistory();
  const item = { id: Date.now().toString(36), createdAt: new Date().toISOString(), ...entry };
  await AsyncStorage.setItem(HISTORY, JSON.stringify([item, ...list].slice(0, 100)));
  return item;
}

export async function deleteHistory(id) {
  const list = await listHistory();
  await AsyncStorage.setItem(HISTORY, JSON.stringify(list.filter((h) => h.id !== id)));
}

export async function clearHistory() {
  await AsyncStorage.removeItem(HISTORY);
}
