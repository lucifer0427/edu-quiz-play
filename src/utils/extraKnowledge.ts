import rawCards from '../data/extraKnowledge.json';
import type {
  ExtraKnowledgeCard,
  ExtraKnowledgeGradeBand,
  ExtraKnowledgeThemeId,
} from '../types/extraKnowledge';
import type { Grade } from '../types/quiz';

export const TRIVIA_DAILY_REWARD_COINS = 10;
export const TRIVIA_DAILY_REWARD_EXP = 15;

export const EXTRA_KNOWLEDGE_CARDS: ExtraKnowledgeCard[] =
  rawCards as ExtraKnowledgeCard[];

export function gradeToKnowledgeBand(
  grade?: Grade | number,
): ExtraKnowledgeGradeBand {
  const g = Number(grade ?? 5);
  if (g <= 2) return '1-2';
  if (g <= 4) return '3-4';
  return '5-6';
}

export function getTodayDateKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function hashSeed(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

/**
 * 依日期與年級確定性離線輪替「今日冷知識」卡片（優先同適齡年段）。
 */
export function pickDailyTriviaCard(
  dateKey: string,
  grade?: Grade | number,
): ExtraKnowledgeCard {
  const band = gradeToKnowledgeBand(grade);
  const pool = EXTRA_KNOWLEDGE_CARDS.filter((c) => c.gradeBand === band);
  const source = pool.length > 0 ? pool : EXTRA_KNOWLEDGE_CARDS;
  const idx = hashSeed(`${dateKey}:${band}`) % source.length;
  return source[idx] ?? EXTRA_KNOWLEDGE_CARDS[0];
}

export function getTriviaCardById(id: string): ExtraKnowledgeCard | undefined {
  return EXTRA_KNOWLEDGE_CARDS.find((c) => c.id === id);
}

export function filterTriviaCards(opts: {
  themeId?: ExtraKnowledgeThemeId | 'all';
  gradeBand?: ExtraKnowledgeGradeBand | 'all';
}): ExtraKnowledgeCard[] {
  return EXTRA_KNOWLEDGE_CARDS.filter((card) => {
    if (opts.themeId && opts.themeId !== 'all' && card.themeId !== opts.themeId) {
      return false;
    }
    if (
      opts.gradeBand &&
      opts.gradeBand !== 'all' &&
      card.gradeBand !== opts.gradeBand
    ) {
      return false;
    }
    return true;
  });
}

export function countCollectedByTheme(
  collectedIds: readonly string[],
): Record<ExtraKnowledgeThemeId, { collected: number; total: number }> {
  const set = new Set(collectedIds);
  const stats = {
    'taiwan-nature': { collected: 0, total: 0 },
    'life-science-space': { collected: 0, total: 0 },
    'geography-culture': { collected: 0, total: 0 },
    'finance-media-safety': { collected: 0, total: 0 },
    'reading-idiom-story': { collected: 0, total: 0 },
    'first-aid-disaster-sel': { collected: 0, total: 0 },
  };
  for (const card of EXTRA_KNOWLEDGE_CARDS) {
    stats[card.themeId].total += 1;
    if (set.has(card.id)) stats[card.themeId].collected += 1;
  }
  return stats;
}
