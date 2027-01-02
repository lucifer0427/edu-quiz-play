import { describe, expect, it } from 'vitest';
import {
  computeBossOpeningShred,
  computeShieldHit,
  computeUltimateMultiplier,
  hasPerk,
  resolveActivePerks,
  resolveBattlePerkMode,
  resolvePetBattleSkill,
} from '../adventurePerks';
import { normalizeProgress } from '../progressImport';

describe('adventurePerks', () => {
  it('scopes perk modes properly for stage, wrong-review, and mock-exam', () => {
    expect(resolveBattlePerkMode('stage')).toBe('full');
    expect(resolveBattlePerkMode('wrong-review')).toBe('visual-only');
    expect(resolveBattlePerkMode('mock-exam')).toBe('disabled');
  });

  it('resolves cosmetic perks only in full stage mode', () => {
    const equipped = {
      hat: 'hat-cap',
      glasses: 'glasses-round',
      outfit: 'outfit-scarf',
    };
    const stagePerks = resolveActivePerks(equipped, 'stage');
    expect(hasPerk(stagePerks, 'chest_bonus_15')).toBe(true);
    expect(hasPerk(stagePerks, 'extra_hint_1')).toBe(true);
    expect(hasPerk(stagePerks, 'ult_mult_2_2')).toBe(true);
    expect(computeUltimateMultiplier(stagePerks)).toBe(2.2);

    expect(resolveActivePerks(equipped, 'wrong-review')).toEqual([]);
    expect(resolveActivePerks(equipped, 'mock-exam')).toEqual([]);
    expect(computeUltimateMultiplier([])).toBe(2.0);
  });

  it('resolves all 4 Taiwan Blue Magpie pet battle skills accurately', () => {
    const egg = resolvePetBattleSkill(0, 'stage');
    expect(egg.startingShield).toBe(0);
    expect(egg.autoPeckEvery).toBeNull();

    const baby = resolvePetBattleSkill(25, 'stage');
    expect(baby.stage).toBe('baby');
    expect(baby.startingShield).toBe(1);
    expect(baby.autoPeckEvery).toBeNull();

    const junior = resolvePetBattleSkill(90, 'stage');
    expect(junior.stage).toBe('junior');
    expect(junior.autoPeckEvery).toBe(4);

    const evolved = resolvePetBattleSkill(200, 'stage');
    expect(evolved.stage).toBe('evolved');
    expect(evolved.bossShredRatio).toBe(0.2);
    expect(evolved.coinBonusRatio).toBe(0.15);
    expect(computeBossOpeningShred(120, evolved)).toBe(24);

    // Disabled in mock-exam and visual-only in wrong-review
    expect(resolvePetBattleSkill(200, 'mock-exam').startingShield).toBe(0);
    expect(resolvePetBattleSkill(200, 'wrong-review').bossShredRatio).toBe(0);
  });

  it('absorbs wrong answer with shield without losing hearts', () => {
    expect(computeShieldHit(1, 3)).toEqual({
      blocked: true,
      nextShield: 0,
      nextHearts: 3,
    });
    expect(computeShieldHit(0, 3)).toEqual({
      blocked: false,
      nextShield: 0,
      nextHearts: 2,
    });
  });

  it('normalizes legacy v3 profiles cleanly without missing fields crashing', () => {
    const migrated = normalizeProgress({
      schemaVersion: 3,
      nickname: '舊勇者',
      xp: 100,
      coins: 50,
    });
    expect(migrated.nickname).toBe('舊勇者');
    expect(migrated.coins).toBe(50);
    expect(migrated.xp).toBe(100);
  });
});
