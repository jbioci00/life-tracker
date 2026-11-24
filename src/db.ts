import * as Crypto from 'expo-crypto';
import { asyncStorageAdapter, emptyDB, type Storage } from './storage/Storage';
import type { Answer, Base, DB } from './types';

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

export const entries = {
  save: (date: string, answers: Record<string, Answer>) => {
    const found = db.entries.find((e) => !e.deletedAt && e.date === date);
    const list = found
      ? db.entries.map((e) => (e === found ? { ...e, answers, updatedAt: now() } : e))
      : [...db.entries, { ...base(), date, answers }];
    return commit({ ...db, entries: list });
  },
};

export const exportJSON = () => JSON.stringify(db, null, 2);