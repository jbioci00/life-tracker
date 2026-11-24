export type Base = {
  id: string;
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null; // soft delete, potrebno za kasniji sync
};

export type Answer = number | string | boolean | null;
// Jedan zapis po danu; odgovori su vezani uz id pitanja (vidi questions.ts)
export type DayEntry = Base & { date: string; answers: Record<string, Answer> };

export type DB = {
  version: 5;
  entries: DayEntry[];
};