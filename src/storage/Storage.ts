import AsyncStorage from '@react-native-async-storage/async-storage';
import type { DB } from '../types';

// Cijela aplikacija ovisi samo o ovom sučelju. Kasnije se AsyncStorage
// zamijeni SQLite-om (ili sync slojem) bez diranja ekrana.
export interface Storage {
  load(): Promise<DB>;
  save(db: DB): Promise<void>;
}

const KEY = 'tracker-db-v1';

export const emptyDB = (): DB => ({
  version: 1,
  habits: [],
  habitLogs: [],
  sleepLogs: [],
  moodLogs: [],
});

export const asyncStorageAdapter: Storage = {
  async load() {
    const raw = await AsyncStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as DB) : emptyDB();
  },
  async save(db) {
    await AsyncStorage.setItem(KEY, JSON.stringify(db));
  },
};
