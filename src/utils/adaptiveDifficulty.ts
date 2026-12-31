import type { Difficulty } from '../types/quiz.ts';

export interface AdaptiveState {
  currentDifficulty: Difficulty;
  consecutiveCorrect: number;
  consecutiveWrong: number;
  totalCorrect: number;
  totalWrong: number;
  /** 建議題目難度變化提示（僅供畫面鼓勵提示，不懲罰學習者） */
  lastShift: 'up' | 'down' | null;
}

const ORDER: Difficulty[] = ['easy', 'medium', 'hard'];

export const DIFFICULTY_LABEL: Record<Difficulty, string> = {
  easy: '基礎',
  medium: '進階',
  hard: '挑戰',
};

export function createAdaptiveState(initial: Difficulty = 'medium'): AdaptiveState {
  return {
    currentDifficulty: initial,
    consecutiveCorrect: 0,
    consecutiveWrong: 0,
    totalCorrect: 0,
    totalWrong: 0,
    lastShift: null,
  };
}

/**
 * 難度自適應規則：
 * - 連對 3 題 → 升一級（easy -> medium -> hard）
 * - 連錯 2 題 → 降一級（hard -> medium -> easy）
 * - 模擬考模式（isFixed = true）永遠維持原難度以確保公平性
 */
export function updateAdaptiveState(
  prev: AdaptiveState,
  wasCorrect: boolean,
  options?: { isFixed?: boolean },
): AdaptiveState {
  if (options?.isFixed) {
    return {
      ...prev,
      totalCorrect: prev.totalCorrect + (wasCorrect ? 1 : 0),
      totalWrong: prev.totalWrong + (wasCorrect ? 0 : 1),
      lastShift: null,
    };
  }

  let idx = ORDER.indexOf(prev.currentDifficulty);
  let consecutiveCorrect = wasCorrect ? prev.consecutiveCorrect + 1 : 0;
  let consecutiveWrong = wasCorrect ? 0 : prev.consecutiveWrong + 1;
  let lastShift: 'up' | 'down' | null = null;

  if (wasCorrect && consecutiveCorrect >= 3) {
    if (idx < ORDER.length - 1) {
      idx += 1;
      lastShift = 'up';
    }
    consecutiveCorrect = 0;
  } else if (!wasCorrect && consecutiveWrong >= 2) {
    if (idx > 0) {
      idx -= 1;
      lastShift = 'down';
    }
    consecutiveWrong = 0;
  }

  return {
    currentDifficulty: ORDER[idx],
    consecutiveCorrect,
    consecutiveWrong,
    totalCorrect: prev.totalCorrect + (wasCorrect ? 1 : 0),
    totalWrong: prev.totalWrong + (wasCorrect ? 0 : 1),
    lastShift,
  };
}

/** 依目前正確率回傳建議難度（目標正確率區間 70–85%） */
export function suggestStageDifficulty(
  accuracyPercent: number,
  fallback: Difficulty = 'medium',
): Difficulty {
  if (!Number.isFinite(accuracyPercent) || accuracyPercent <= 0) return fallback;
  if (accuracyPercent >= 85) return 'hard';
  if (accuracyPercent < 70) return 'easy';
  return 'medium';
}
