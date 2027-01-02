import {
  getCosmeticById,
  resolvePetStage,
  type CosmeticPerk,
  type CosmeticPerkId,
  type PetStageMeta,
} from '../data/mascotCosmetics.ts';
import type { BattleMode } from '../types/quiz.ts';

export interface EquippedCosmeticsMap {
  hat?: string;
  glasses?: string;
  outfit?: string;
  backdrop?: string;
}

export type BattlePerkMode = 'full' | 'visual-only' | 'disabled';

export interface PetBattleSkillState {
  stage: PetStageMeta['stage'];
  label: string;
  emoji: string;
  skillName: string;
  skillDescription: string;
  startingShield: number;
  autoPeckEvery: number | null;
  bossShredRatio: number;
  coinBonusRatio: number;
}

export const MAX_SHIELD = 2;
export const COMBO_GAUGE_MAX = 3;

export function resolveBattlePerkMode(battleMode: BattleMode): BattlePerkMode {
  if (battleMode === 'mock-exam') return 'disabled';
  if (battleMode === 'wrong-review') return 'visual-only';
  return 'full';
}

export function resolveActivePerks(
  equipped?: EquippedCosmeticsMap,
  battleMode: BattleMode = 'stage',
): CosmeticPerk[] {
  if (resolveBattlePerkMode(battleMode) !== 'full' || !equipped) return [];
  const slots = [equipped.hat, equipped.glasses, equipped.outfit, equipped.backdrop];
  const seen = new Set<CosmeticPerkId>();
  const perks: CosmeticPerk[] = [];
  for (const id of slots) {
    const item = getCosmeticById(id);
    if (item?.perk && !seen.has(item.perk.id)) {
      seen.add(item.perk.id);
      perks.push(item.perk);
    }
  }
  return perks;
}

export function hasPerk(perks: CosmeticPerk[], perkId: CosmeticPerkId): boolean {
  return perks.some((p) => p.id === perkId);
}

export function resolvePetBattleSkill(
  petExp = 0,
  battleMode: BattleMode = 'stage',
): PetBattleSkillState {
  const stageMeta = resolvePetStage(petExp);
  const mode = resolveBattlePerkMode(battleMode);
  const base = {
    stage: stageMeta.stage,
    label: stageMeta.label,
    emoji: stageMeta.emoji,
  };

  if (mode !== 'full' || stageMeta.stage === 'egg') {
    return {
      ...base,
      skillName: mode === 'disabled' ? '模擬考停用夥伴技能' : '暖暖陪伴',
      skillDescription:
        mode === 'disabled'
          ? '為維持模擬考公平性，夥伴技能已暫停。'
          : mode === 'visual-only'
            ? '錯題複習中維持陪伴與必殺技特效。'
            : '餵食破殼後解鎖「羽毛護盾」實戰技能！',
      startingShield: 0,
      autoPeckEvery: null,
      bossShredRatio: 0,
      coinBonusRatio: 0,
    };
  }

  if (stageMeta.stage === 'baby') {
    return {
      ...base,
      skillName: '羽毛護盾',
      skillDescription: '每場戰鬥開場賦予 1 層護盾，擋下 1 次答錯傷害且不斷連擊。',
      startingShield: 1,
      autoPeckEvery: null,
      bossShredRatio: 0,
      coinBonusRatio: 0,
    };
  }

  if (stageMeta.stage === 'junior') {
    return {
      ...base,
      skillName: '藍鵲啄擊',
      skillDescription: '開場 +1 層羽毛護盾；每答題 4 題自動刪去 1 個錯誤選項。',
      startingShield: 1,
      autoPeckEvery: 4,
      bossShredRatio: 0,
      coinBonusRatio: 0,
    };
  }

  return {
    ...base,
    skillName: '守護破防',
    skillDescription: '開場 +1 層護盾、Boss 戰破防扣 20% 血量，並享金幣 +15%！',
    startingShield: 1,
    autoPeckEvery: 4,
    bossShredRatio: 0.2,
    coinBonusRatio: 0.15,
  };
}

export function computeUltimateMultiplier(perks: CosmeticPerk[]): number {
  return hasPerk(perks, 'ult_mult_2_2') ? 2.2 : 2.0;
}

export function computeShieldHit(
  shield: number,
  hearts: number,
): { blocked: boolean; nextShield: number; nextHearts: number } {
  if (shield > 0) {
    return {
      blocked: true,
      nextShield: Math.max(0, shield - 1),
      nextHearts: hearts,
    };
  }
  return {
    blocked: false,
    nextShield: 0,
    nextHearts: Math.max(0, hearts - 1),
  };
}

export function computeBossOpeningShred(
  maxMonsterHp: number,
  petSkill: PetBattleSkillState,
): number {
  if (petSkill.bossShredRatio <= 0 || maxMonsterHp <= 0) return 0;
  return Math.max(1, Math.round(maxMonsterHp * petSkill.bossShredRatio));
}
