export type HabitKind = 'good' | 'bad';

export type Base = {
  id: string;
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null; // soft delete, potrebno za kasniji sync
};

export type Habit = Base & { name: string; kind: HabitKind };
// dobra navika: value 1 = napravljeno; loša navika: value = broj puta
export type HabitLog = Base & { habitId: string; date: string; value: number };
export type SleepLog = Base & { date: string; hours: number; quality: number | null }; // 1-10, null = nije uneseno
export type MoodLog = Base & { date: string; mood: number | null; energy: number | null }; // 1-10, null = nije uneseno

export type Answer = number | string | boolean | null;
// Jedan zapis po danu; odgovori su vezani uz id pitanja (vidi questions.ts)
export type DayEntry = Base & { date: string; answers: Record<string, Answer> };

export type DB = {
  version: 4;
  habits: Habit[];
  habitLogs: HabitLog[];
  sleepLogs: SleepLog[];
  moodLogs: MoodLog[];
  entries: DayEntry[];
};
