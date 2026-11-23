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
export type SleepLog = Base & { date: string; hours: number; quality: number }; // quality 0 = nije uneseno
export type MoodLog = Base & { date: string; mood: number; energy: number }; // 0 = nije uneseno

export type DB = {
  version: 1;
  habits: Habit[];
  habitLogs: HabitLog[];
  sleepLogs: SleepLog[];
  moodLogs: MoodLog[];
};
