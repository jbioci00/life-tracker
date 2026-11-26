import AsyncStorage from '@react-native-async-storage/async-storage';
import { DEFAULT_SETTINGS } from '../plan';
import type { DB } from '../types';
import { migrate } from './migrate';

// Cijela aplikacija ovisi samo o ovom sučelju. Kasnije se AsyncStorage
// zamijeni SQLite-om (ili sync slojem) bez diranja ekrana.
export interface Storage {
  load(): Promise<DB>;
  save(db: DB): Promise<void>;
}

const KEY = 'tracker-db-v1';

export const emptyDB = (): DB => ({
  version: 6,
  entries: [],
  settings: { ...DEFAULT_SETTINGS },
});

export const asyncStorageAdapter: Storage = {
  async load() {
    const raw = await AsyncStorage.getItem(KEY);
    return raw ? migrate(JSON.parse(raw)) : emptyDB();
  },
  async save(db) {
    await AsyncStorage.setItem(KEY, JSON.stringify(db));
  },
};
