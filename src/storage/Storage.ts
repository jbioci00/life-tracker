import AsyncStorage from '@react-native-async-storage/async-storage';
import { DEFAULT_SETTINGS } from '../plan';
import type { DB } from '../types';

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

// v1: ljestvica 1-5 (0 = nije uneseno)
// v2: ljestvica 0-10 (null = nije uneseno)
// v3: ljestvica 1-10 (null = nije uneseno)
// v4: dodani dnevni unosi (entries) temeljeni na pitanjima
// v5: stress/fatigue -> calm/energy (10 = uvijek dobro)
// v6: postavke (odabrana pitanja, radni dani, dan vaganja, preskakanja)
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
    db = { ...db, version: 5, entries: [] };
  }
  if (db.version === 4) {
    // stres/umor okrenuti u calm/energy (10 = dobro)
    const flip = (v: any) => (typeof v === 'number' ? 11 - v : v);
    db = {
      ...db,
      version: 5,
      entries: db.entries.map((e: any) => {
        const { stress, fatigue, ...rest } = e.answers;
        const out = { ...rest };
        if (stress !== undefined) out.calm = flip(stress);
        if (fatigue !== undefined) out.energy = flip(fatigue);
        return { ...e, answers: out };
      }),
    };
  }
  if (db.version === 5) {
    // Postojeći korisnici zadržavaju sva pitanja i preskaču odabir profila
    const used = Array.isArray(db.entries) && db.entries.length > 0;
    db = { version: 6, entries: db.entries ?? [], settings: { ...DEFAULT_SETTINGS, onboarded: used } };
  }
  // Zaštita ako u spremljenim postavkama nešto nedostaje
  db.settings = { ...DEFAULT_SETTINGS, ...(db.settings ?? {}) };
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
