export type Base = {
  id: string;
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null; // soft delete, potrebno za kasniji sync
};

export type Answer = number | string | boolean | null;
// Jedan zapis po danu; odgovori su vezani uz id pitanja (vidi questions.ts)
export type DayEntry = Base & { date: string; answers: Record<string, Answer> };

export type Settings = {
  onboarded: boolean;
  enabled: string[] | null; // koja pitanja se pitaju; null = sva
  workDays: number[]; // 0 = nedjelja ... 6 = subota; pitanja o poslu i učenju pitaju se samo tada
  weighDay: number | null; // null = kilaža svaki dan, inače samo taj dan u tjednu
  skips: Record<string, number>; // koliko puta zaredom je pitanje preskočeno
};

export type DB = {
  version: 6;
  entries: DayEntry[];
  settings: Settings;
};
