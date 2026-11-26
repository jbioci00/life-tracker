import { describe, expect, it } from 'vitest';
import { localDay } from '../src/date';
import { DEFAULT_SETTINGS, PROFILES, activeQuestions, isLogged, missedDays, suggestHide } from '../src/plan';
import { QUESTIONS } from '../src/questions';
import type { DB, DayEntry } from '../src/types';

const s = { ...DEFAULT_SETTINGS, onboarded: true };
const ids = (qs: { id: string }[]) => qs.map((x) => x.id);
const MON = '2026-11-23';
const SAT = '2026-11-28';

const daysAgo = (n: number) => {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return localDay(d);
};
const entry = (n: number, answers: DayEntry['answers']): DayEntry => ({
  id: `e${n}`, createdAt: '', updatedAt: '', deletedAt: null, date: daysAgo(n), answers,
});
const dbWith = (entries: DayEntry[]): DB => ({ version: 6, entries, settings: s });

describe('activeQuestions', () => {
  it('asks work and study only on work days', () => {
    expect(ids(activeQuestions(s, MON))).toContain('work');
    expect(ids(activeQuestions(s, SAT))).not.toContain('work');
    expect(ids(activeQuestions(s, SAT))).not.toContain('study');
  });
  it('respects the enabled list', () => {
    expect(ids(activeQuestions({ ...s, enabled: ['mood'] }, MON))).toEqual(['mood']);
  });
  it('asks about weight only on the chosen weekday', () => {
    expect(ids(activeQuestions({ ...s, weighDay: 1 }, MON))).toContain('weight');
    expect(ids(activeQuestions({ ...s, weighDay: 1 }, SAT))).not.toContain('weight');
  });
  it('keeps already-answered questions visible even if disabled', () => {
    expect(ids(activeQuestions({ ...s, enabled: ['mood'] }, SAT, { calm: 5 }))).toContain('calm');
  });
});

describe('profiles', () => {
  it('only reference real question ids', () => {
    const all = QUESTIONS.map((x) => x.id);
    for (const p of PROFILES) for (const id of p.ids ?? []) expect(all).toContain(id);
  });
});

describe('isLogged', () => {
  it('does not count counters alone as a logged day', () => {
    expect(isLogged({ caffeine: 2 })).toBe(false);
    expect(isLogged({ caffeine: 2, mood: 6 })).toBe(true);
    expect(isLogged({ note: '' })).toBe(false);
  });
});

describe('missedDays', () => {
  it('lists unlogged days among the last three, nearest first', () => {
    const db = dbWith([entry(5, { mood: 5 }), entry(1, { mood: 5 })]);
    expect(missedDays(db)).toEqual([daysAgo(2), daysAgo(3)]);
  });
  it('does not nag before the first entry or with no entries', () => {
    expect(missedDays(dbWith([]))).toEqual([]);
    expect(missedDays(dbWith([entry(1, { mood: 5 })]))).toEqual([]);
  });
});

describe('suggestHide', () => {
  it('suggests a question skipped 8 times in a row', () => {
    expect(suggestHide({ ...s, skips: { study: 8 } })).toBe('study');
    expect(suggestHide({ ...s, skips: { study: 7 } })).toBeNull();
  });
  it('ignores questions that are already hidden', () => {
    expect(suggestHide({ ...s, enabled: ['mood'], skips: { study: 9 } })).toBeNull();
  });
});
