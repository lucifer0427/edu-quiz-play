import { describe, expect, it } from 'vitest';
import { getIsoWeekKey, getWeeklyWorldBoss, WEEKLY_BOSS_POOL } from '../weeklyBoss';

describe('weeklyBoss deterministic rotation', () => {
  it('returns consistent boss for the same ISO week', () => {
    const a = getWeeklyWorldBoss(new Date('2027-01-05T08:00:00Z'));
    const b = getWeeklyWorldBoss(new Date('2027-01-09T18:00:00Z'));
    expect(a.weekKey).toBe(b.weekKey);
    expect(a.boss.id).toBe(b.boss.id);
  });

  it('rotates across pool of 6 bosses week to week', () => {
    expect(WEEKLY_BOSS_POOL).toHaveLength(6);
    const w1 = getIsoWeekKey(new Date('2027-01-05T08:00:00Z'));
    const w2 = getIsoWeekKey(new Date('2027-01-12T08:00:00Z'));
    expect(w1.key).not.toBe(w2.key);
    expect(getWeeklyWorldBoss(new Date('2027-01-05T08:00:00Z')).boss.id).not.toBe(
      getWeeklyWorldBoss(new Date('2027-01-12T08:00:00Z')).boss.id,
    );
  });
});
