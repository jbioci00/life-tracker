import * as Crypto from 'expo-crypto';
import { asyncStorageAdapter, emptyDB, type Storage } from './storage/Storage';
import type { Answer, Base, DayEntry, DB, Habit, HabitKind, HabitLog, MoodLog, SleepLog } from './types';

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

function upsert<T extends Base>(list: T[], match: (x: T) => boolean, patch: Partial<T>, create: () => T): T[] {
  const found = list.find((x) => !x.deletedAt && match(x));
  if (found) return list.map((x) => (x === found ? { ...x, ...patch, updatedAt: now() } : x));
  return [...list, create()];
}

export async function init(): Promise<DB> {
  db = await storage.load();
  return db;
}

export const habits = {
  create: (name: string, kind: HabitKind) =>
    commit({ ...db, habits: [...db.habits, { ...base(), name, kind } as Habit] }),
  remove: (id: string) =>
    commit({
      ...db,
      habits: db.habits.map((h) => (h.id === id ? { ...h, deletedAt: now(), updatedAt: now() } : h)),
    }),
};

export const habitLogs = {
  set: (habitId: string, date: string, value: number) =>
    commit({
      ...db,
      habitLogs: upsert<HabitLog>(
        db.habitLogs,
        (l) => l.habitId === habitId && l.date === date,
        { value },
        () => ({ ...base(), habitId, date, value }),
      ),
    }),
};

export const sleep = {
  set: (date: string, patch: Partial<Pick<SleepLog, 'hours' | 'quality'>>) =>
    commit({
      ...db,
      sleepLogs: upsert<SleepLog>(
        db.sleepLogs,
        (l) => l.date === date,
        patch,
        () => ({ ...base(), date, hours: 0, quality: null, ...patch }),
      ),
    }),
};

export const mood = {
  set: (date: string, patch: Partial<Pick<MoodLog, 'mood' | 'energy'>>) =>
    commit({
      ...db,
      moodLogs: upsert<MoodLog>(
        db.moodLogs,
        (l) => l.date === date,
        patch,
        () => ({ ...base(), date, mood: null, energy: null, ...patch }),
      ),
    }),
};

export const entries = {
  save: (date: string, answers: Record<string, Answer>) =>
    commit({
      ...db,
      entries: upsert<DayEntry>(
        db.entries,
        (e) => e.date === date,
        { answers },
        () => ({ ...base(), date, answers }),
      ),
    }),
};

export const exportJSON = () => JSON.stringify(db, null, 2);
