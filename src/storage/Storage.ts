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
  version: 4,
  habits: [],
  habitLogs: [],
  sleepLogs: [],
  moodLogs: [],
  entries: [],
});

// v1: ljestvica 1-5 (0 = nije uneseno)
// v2: ljestvica 0-10 (null = nije uneseno)
// v3: ljestvica 1-10 (null = nije uneseno)
// v4: dodani dnevni unosi (entries) temeljeni na pitanjima
function migrate(raw: any): DB {
  let db = raw;
  if (db.version === 1) {
    const to10 = (v: number) => (v > 0 ? v * 2 : null);
    db = {
      ...db,
      version: 2,
      sleepLogs: db.sleepLogs.map((l: any) => ({ ...l, quality: to10(l.quality) })),
      moodLogs: db.moodLogs.map((l: any) => ({ ...l, mood: to10(l.mood), energy: to10(l.energy) })),
    };
  }
  if (db.version === 2) {
    const fix = (v: number | null) => (v ? v : null); // 0 više nije valjana ocjena
    db = {
      ...db,
      version: 3,
      sleepLogs: db.sleepLogs.map((l: any) => ({ ...l, quality: fix(l.quality) })),
      moodLogs: db.moodLogs.map((l: any) => ({ ...l, mood: fix(l.mood), energy: fix(l.energy) })),
    };
  }
  if (db.version === 3) {
    db = { ...db, version: 4, entries: [] };
  }
  return db as DB;
}

export const asyncStorageAdapter: Storage = {
  async load() {
    const raw = await AsyncStorage.getItem(KEY);
    return raw ? migrate(JSON.parse(raw)) : emptyDB();
  },
  async save(db) {
    await AsyncStorage.setItem(KEY, JSON.stringify(db));
  },
};
