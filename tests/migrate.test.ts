import { describe, expect, it } from 'vitest';
import { migrate } from '../src/storage/migrate';

const entry = (answers: Record<string, unknown>) => ({ id: 'a', createdAt: '', updatedAt: '', deletedAt: null, date: '2026-01-01', answers });

describe('migrate', () => {
  it('upgrades v5 to v6 and keeps existing users out of onboarding', () => {
    const db = migrate({ version: 5, entries: [entry({ mood: 7 })] });
    expect(db.version).toBe(6);
    expect(db.settings.onboarded).toBe(true);
    expect(db.settings.enabled).toBeNull();
    expect(db.entries).toHaveLength(1);
  });
  it('flips old stress and tiredness (v4) into calm and energy', () => {
    const db = migrate({ version: 4, entries: [entry({ stress: 3, fatigue: 8 })] });
    expect(db.entries[0].answers.calm).toBe(8);
    expect(db.entries[0].answers.energy).toBe(3);
    expect(db.version).toBe(6);
  });
  it('fills in missing settings', () => {
    const db = migrate({ version: 6, entries: [], settings: { onboarded: true } });
    expect(db.settings.workDays).toEqual([1, 2, 3, 4, 5]);
  });
  it('does not mark a brand new v5 database as onboarded', () => {
    expect(migrate({ version: 5, entries: [] }).settings.onboarded).toBe(false);
  });
});
