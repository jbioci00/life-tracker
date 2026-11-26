import { QUESTIONS, sleepHours, type Question } from './questions';
import type { Answer } from './types';

type A = Record<string, Answer>;
export const CATS = ['Sleep', 'Body', 'Mind', 'Habits'];
export const CAT_LABEL: Record<string, string> = { Sleep: 'Sleep', Body: 'Physical', Mind: 'Mental', Habits: 'Habits' };

const mean = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null);
export const avg = (xs: (number | null)[]) => mean(xs.filter((x): x is number => x !== null));

// Brojači pretvoreni u ocjenu 1-10 (10 = dobro)
export const COUNT_SCORE: Record<string, (n: number) => number> = {
  alcohol: (n) => Math.max(2, 10 - 2 * n), // 0 pića = 10
  caffeine: (n) => (n <= 2 ? 10 : Math.max(3, 10 - 2 * (n - 2))), // do 2 = 10
};

// 7-9 h sna = 10, svaki sat izvan toga oduzima 2
export const sleepScore = (h: number) => Math.max(1, 10 - 2 * (h < 7 ? 7 - h : h > 9 ? h - 9 : 0));

// Ocjena jednog pitanja (1-10, 10 = dobro). Pitanja bez ocjene (npr. kilaža) vraćaju null.
export function questionScore(q: Question, a: A): number | null {
  const v = a[q.id];
  if (typeof v !== 'number') return null;
  if (q.type === 'scale') return v;
  const f = COUNT_SCORE[q.id];
  return f ? f(v) : null;
}

// Every score is 1-10 and 10 is always good.
export function sectionScore(sec: string, a: A): number | null {
  const xs: number[] = [];
  for (const q of QUESTIONS.filter((q) => q.section === sec)) {
    const v = questionScore(q, a);
    if (v !== null) xs.push(v);
  }
  if (sec === 'Sleep') {
    const h = sleepHours(a.sleep_asleep, a.sleep_wake);
    if (h !== null) xs.push(sleepScore(h));
  }
  return mean(xs);
}

export const dayScore = (a: A) => avg(CATS.map((c) => sectionScore(c, a)));
