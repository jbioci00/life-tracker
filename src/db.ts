import * as Crypto from 'expo-crypto';
import { answered } from './plan';
import { asyncStorageAdapter, emptyDB, type Storage } from './storage/Storage';
import type { Answer, Base, DB, Settings } from './types';

// Repository sloj: ekrani zovu samo ove funkcije, nikad storage izravno.
const storage: Storage = asyncStorageAdapter;
let db: DB = emptyDB();

const now = () => new Date().toISOString();
const base = (): Base => ({ id: Crypto.randomUUID(), createdAt: now(), updatedAt: now(), deletedAt: null });

async function commit(next: DB): Promise<DB> {
  db = next;
  await storage.save(db);
  return db;
}

export async function init(): Promise<DB> {
  db = await storage.load();
  return db;
}

const current = (date: string) => db.entries.find((e) => !e.deletedAt && e.date === date);

const saveEntry = (date: string, answers: Record<string, Answer>) => {
  const found = current(date);
  const list = found
    ? db.entries.map((e) => (e === found ? { ...e, answers, updatedAt: now() } : e))
    : [...db.entries, { ...base(), date, answers }];
  return commit({ ...db, entries: list });
};

export const entries = {
  save: saveEntry,
  // Dodaje ili mijenja samo zadane odgovore (brojači, brzi unos jednim dodirom)
  patch: (date: string, part: Record<string, Answer>) => saveEntry(date, { ...(current(date)?.answers ?? {}), ...part }),
};

export const settings = {
  update: (patch: Partial<Settings>) => commit({ ...db, settings: { ...db.settings, ...patch } }),
  // Za svako pitanje koje se pitalo: odgovoreno = 0, preskočeno = +1
  recordSkips: (asked: string[], answers: Record<string, Answer>) => {
    const skips = { ...db.settings.skips };
    for (const id of asked) skips[id] = answered(answers[id]) ? 0 : (skips[id] ?? 0) + 1;
    return commit({ ...db, settings: { ...db.settings, skips } });
  },
};

export const exportJSON = () => JSON.stringify(db, null, 2);

export const reset = () => commit(emptyDB());
