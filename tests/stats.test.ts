import { describe, expect, it } from 'vitest';
import { localDay } from '../src/date';
import { advice, insights, lastWeight, nugget, overall, periodStats, weightInfo } from '../src/stats';
import { DEFAULT_SETTINGS } from '../src/plan';
import type { DB, DayEntry } from '../src/types';

const daysAgo = (n: number) => {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return localDay(d);
};
const entry = (n: number, answers: DayEntry['answers']): DayEntry => ({
  id: `e${n}`, createdAt: '', updatedAt: '', deletedAt: null, date: daysAgo(n), answers,
});
const dbWith = (entries: DayEntry[]): DB => ({ version: 6, entries, settings: { ...DEFAULT_SETTINGS, onboarded: true } });
const range = (n: number, f: (i: number) => DayEntry['answers']) => Array.from({ length: n }, (_, i) => entry(i, f(i)));

describe('insights', () => {
  it('needs at least 7 entries', () => {
    expect(insights(dbWith(range(6, () => ({ mood: 5, rested: 5 }))))).toEqual([]);
  });
  it('finds that better rest goes with better mood, even with only two distinct values', () => {
    const db = dbWith(range(20, (i) => ({ rested: i % 2 ? 8 : 4, mood: i % 2 ? 8 : 4 })));
    const hit = insights(db).find((x) => x.driver === 'rested' && x.outcome === 'mood');
    expect(hit).toBeDefined();
    expect(hit!.diff).toBeGreaterThan(3);
  });
});

describe('periodStats and overall', () => {
  it('averages the last n days and compares with the n before', () => {
    const db = dbWith([...range(7, () => ({ mood: 8 })), ...Array.from({ length: 7 }, (_, i) => entry(i + 7, { mood: 4 }))]);
    const mood = periodStats(db, 7).find((x) => x.id === 'mood')!;
    expect(mood.score).toBe(8);
    expect(mood.prev).toBe(4);
    expect(mood.days).toBe(7);
  });
  it('reports sleep duration in hours', () => {
    const db = dbWith(range(7, () => ({ sleep_asleep: '23:00', sleep_wake: '06:30' })));
    const sleep = periodStats(db, 7).find((x) => x.id === 'sleep_hours')!;
    expect(sleep.raw).toBeCloseTo(7.5);
    expect(sleep.score).toBe(10);
  });
  it('has no scores for an empty period', () => {
    const o = overall(dbWith([]), 7);
    expect(o.count).toBe(0);
    expect(o.now).toBeNull();
  });
});

describe('advice', () => {
  it('returns the weakest questions below 6.5, lowest first, with their tips', () => {
    const db = dbWith(range(7, () => ({ water: 2, phone: 5, mood: 9 })));
    const a = advice(db, 7);
    expect(a.map((x) => x.id)).toEqual(['water', 'phone']);
    expect(a[0].tip.length).toBeGreaterThan(10);
  });
  it('needs at least 3 days of data for a question', () => {
    expect(advice(dbWith(range(2, () => ({ water: 1 }))), 7)).toEqual([]);
  });
});

describe('weight', () => {
  const db = dbWith(range(14, (i) => ({ weight: 80 - i * 0.1 })));
  it('reports the latest value, a 7 day average and the change vs the week before', () => {
    const w = weightInfo(db);
    expect(w.latest).toBeCloseTo(80);
    expect(w.avg7).toBeCloseTo(79.7);
    expect(w.delta).toBeCloseTo(0.7);
  });
  it('finds the last weight before a day', () => {
    expect(lastWeight(db, daysAgo(0))).toBeCloseTo(79.9);
    expect(lastWeight(dbWith([]))).toBeNull();
  });
  it('is empty without data', () => {
    expect(weightInfo(dbWith([])).latest).toBeNull();
  });
});

describe('nugget', () => {
  it('celebrates a best day', () => {
    const db = dbWith([...range(10, () => ({ mood: 5 })).map((e, i) => ({ ...e, date: daysAgo(i + 1) })), entry(0, { mood: 9 })]);
    expect(nugget(db, daysAgo(0))[0]).toContain('best day');
  });
  it('tells new users how many entries are missing for patterns', () => {
    const lines = nugget(dbWith([entry(0, { mood: 6 })]), daysAgo(0));
    expect(lines.join(' ')).toContain('7 entries');
  });
});
