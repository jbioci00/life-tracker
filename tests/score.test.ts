import { describe, expect, it } from 'vitest';
import { QUESTIONS } from '../src/questions';
import { COUNT_SCORE, dayScore, questionScore, sectionScore, sleepScore } from '../src/score';

const q = (id: string) => QUESTIONS.find((x) => x.id === id)!;

describe('sleepScore', () => {
  it('gives 10 for 7-9 hours', () => {
    for (const h of [7, 7.5, 8, 9]) expect(sleepScore(h)).toBe(10);
  });
  it('loses 2 points per hour outside 7-9', () => {
    expect(sleepScore(6)).toBe(8);
    expect(sleepScore(5)).toBe(6);
    expect(sleepScore(10)).toBe(8);
  });
  it('never drops below 1', () => {
    expect(sleepScore(0)).toBe(1);
    expect(sleepScore(2)).toBe(1);
  });
});

describe('count scores (10 is always good)', () => {
  it('alcohol: none is 10, floor is 2', () => {
    expect(COUNT_SCORE.alcohol(0)).toBe(10);
    expect(COUNT_SCORE.alcohol(2)).toBe(6);
    expect(COUNT_SCORE.alcohol(20)).toBe(2);
  });
  it('caffeine: up to 2 is fine, floor is 3', () => {
    expect(COUNT_SCORE.caffeine(2)).toBe(10);
    expect(COUNT_SCORE.caffeine(4)).toBe(6);
    expect(COUNT_SCORE.caffeine(20)).toBe(3);
  });
});

describe('questionScore', () => {
  it('returns scale answers as they are', () => {
    expect(questionScore(q('mood'), { mood: 7 })).toBe(7);
  });
  it('converts counters', () => {
    expect(questionScore(q('alcohol'), { alcohol: 3 })).toBe(4);
  });
  it('ignores unanswered and non-scored questions (weight is a measurement)', () => {
    expect(questionScore(q('mood'), {})).toBeNull();
    expect(questionScore(q('weight'), { weight: 80 })).toBeNull();
    expect(questionScore(q('note'), { note: 'hi' })).toBeNull();
  });
});

describe('sectionScore and dayScore', () => {
  it('averages the answered questions of a section', () => {
    expect(sectionScore('Mind', { mood: 8, calm: 6 })).toBe(7);
  });
  it('includes sleep duration in the Sleep section', () => {
    // 23:00 -> 07:00 = 8 h = 10, rested 6 => 8
    expect(sectionScore('Sleep', { sleep_asleep: '23:00', sleep_wake: '07:00', rested: 6 })).toBe(8);
  });
  it('handles sleeping after midnight', () => {
    expect(sectionScore('Sleep', { sleep_asleep: '01:00', sleep_wake: '09:00' })).toBe(10);
  });
  it('is null when nothing in the section was answered', () => {
    expect(sectionScore('Mind', {})).toBeNull();
    expect(dayScore({})).toBeNull();
  });
  it('averages only the categories that have data', () => {
    expect(dayScore({ mood: 8, rested: 6 })).toBe(7);
  });
});
