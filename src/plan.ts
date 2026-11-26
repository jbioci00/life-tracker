import { QUESTIONS, type Question } from './questions';
import { daysBack } from './date';
import type { Answer, DB, Settings } from './types';

export const DEFAULT_SETTINGS: Settings = {
  onboarded: false,
  enabled: null,
  workDays: [1, 2, 3, 4, 5],
  weighDay: null,
  skips: {},
};

// Brojači se mogu mijenjati preko dana i sami ne znače da je dan "unesen"
export const COUNTER_IDS = ['caffeine', 'alcohol'];
const WORK_IDS = ['work', 'study'];
const SLEEP = ['sleep_asleep', 'sleep_wake', 'rested'];

export const answered = (v: Answer | undefined) => v !== undefined && v !== null && v !== '';
export const isLogged = (a: Record<string, Answer>) => Object.keys(a).some((k) => !COUNTER_IDS.includes(k) && answered(a[k]));
export const enabledIds = (s: Settings) => s.enabled ?? QUESTIONS.map((q) => q.id);
export const weekday = (day: string) => {
  const [y, m, d] = day.split('-').map(Number);
  return new Date(y, m - 1, d).getDay();
};

// Koja se pitanja pitaju taj dan. Pitanje s već upisanim odgovorom uvijek ostaje vidljivo.
export function activeQuestions(s: Settings, day: string, existing: Record<string, Answer> = {}): Question[] {
  const wd = weekday(day);
  const on = enabledIds(s);
  return QUESTIONS.filter((q) => {
    if (answered(existing[q.id])) return true;
    if (!on.includes(q.id)) return false;
    if (WORK_IDS.includes(q.id) && !s.workDays.includes(wd)) return false;
    if (q.id === 'weight' && s.weighDay !== null && s.weighDay !== wd) return false;
    return true;
  });
}

export type Profile = { id: string; name: string; desc: string; ids: string[] | null };
export const PROFILES: Profile[] = [
  { id: 'essentials', name: 'Essentials', desc: 'Sleep, weight, mood and energy. About 10 seconds a day.', ids: [...SLEEP, 'weight', 'energy', 'mood', 'calm', 'note'] },
  { id: 'student', name: 'Student', desc: 'Sleep, focus, study, caffeine and phone use.', ids: [...SLEEP, 'water', 'food', 'energy', 'mood', 'calm', 'focus', 'phone', 'caffeine', 'study', 'note'] },
  { id: 'athlete', name: 'Fitness', desc: 'Workouts, walking, food, water, weight and recovery.', ids: [...SLEEP, 'weight', 'workout', 'walk', 'water', 'food', 'energy', 'outside', 'mood', 'alcohol', 'note'] },
  { id: 'cutback', name: 'Cut back', desc: 'Alcohol, nicotine and caffeine, plus the mood and sleep around them.', ids: ['sleep_asleep', 'sleep_wake', 'mood', 'calm', 'relax', 'social', 'alcohol', 'caffeine', 'nicotine', 'phone', 'note'] },
  { id: 'mental', name: 'Mental wellbeing', desc: 'Mood, calm, gratitude, social time and rest.', ids: [...SLEEP, 'outside', 'social', 'mood', 'calm', 'relax', 'grateful', 'focus', 'phone', 'note'] },
  { id: 'all', name: 'Everything', desc: 'All questions. You can switch things off later in Settings.', ids: null },
];

// Zadnja 3 dana (bez danas) bez unosa, ali tek nakon prvog unosa
export function missedDays(db: DB, n = 3): string[] {
  const logged = new Set(db.entries.filter((e) => !e.deletedAt && isLogged(e.answers)).map((e) => e.date));
  if (!logged.size) return [];
  const first = [...logged].sort()[0];
  return daysBack(n + 1).slice(1).filter((d) => d > first && !logged.has(d));
}

// Pitanje preskočeno 8 puta zaredom: predloži da se sakrije
export function suggestHide(s: Settings): string | null {
  const on = enabledIds(s);
  const hit = Object.entries(s.skips).find(([id, n]) => n >= 8 && on.includes(id));
  return hit ? hit[0] : null;
}
