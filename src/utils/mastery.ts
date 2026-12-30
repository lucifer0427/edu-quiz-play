import type { PlayerProgress } from '../types/quiz.ts';
import { isCardDue } from './fsrs.ts';

export type UnitMasteryStage =
  | 'not_started'
  | 'guide_read'
  | 'practicing'
  | 'mastered';

export interface UnitMasteryResult {
  score: 0 | 25 | 60 | 100;
  stage: UnitMasteryStage;
  label: string;
  barClass: string;
  badgeClass: string;
  dueWrongCount: number;
}

export function countUnitDueWrongQuestions(
  stageId: string,
  progress: PlayerProgress,
  now: Date = new Date(),
): number {
  const wrongIds = progress.wrongQuestionIds ?? [];
  if (wrongIds.length === 0) return 0;
  const snapshots = progress.wrongQuestionSnapshots ?? {};
  const fsrsCards = progress.fsrsCards ?? {};
  let count = 0;
  for (const qId of wrongIds) {
    const snap = snapshots[qId];
    const belongs =
      snap?.sourceStageId === stageId ||
      qId.startsWith(`${stageId}-`);
    if (!belongs) continue;
    const card = fsrsCards[qId];
    if (!card || isCardDue(card, now)) {
      count++;
    }
  }
  return count;
}

/**
 * 單元四階段精熟度模型（沿用既有 stageStars）：
 * - 0% 未開始：未讀重點、未學微課、無星等
 * - 25% 已讀重點：已讀重點整理（readStudyGuideUnitIds），尚未完成微課或測驗
 * - 60% 練習中：已完成微課、獲得 1–2 星、或雖達 3 星但仍有該單元逾期 FSRS 錯題
 * - 100% 已精熟：達 3 星且無該單元逾期 FSRS 錯題
 */
export function computeUnitMastery(
  stageId: string,
  lessonId: string | undefined,
  progress: PlayerProgress,
  now: Date = new Date(),
): UnitMasteryResult {
  const stars = progress.stageStars?.[stageId] ?? 0;
  const guideRead = Boolean(progress.readStudyGuideUnitIds?.includes(stageId));
  const lessonCompleted = Boolean(
    lessonId && progress.completedLessonIds?.includes(lessonId),
  );
  const dueWrongCount = countUnitDueWrongQuestions(stageId, progress, now);

  if (stars >= 3 && dueWrongCount === 0) {
    return {
      score: 100,
      stage: 'mastered',
      label: '已精熟',
      barClass: 'bg-[var(--status-success,#059669)]',
      badgeClass: 'bg-emerald-100 text-emerald-800',
      dueWrongCount: 0,
    };
  }

  if (lessonCompleted || stars >= 1) {
    return {
      score: 60,
      stage: 'practicing',
      label: dueWrongCount > 0 ? `需複習 (${dueWrongCount})` : '練習中',
      barClass: 'bg-[var(--status-warning,#d97706)]',
      badgeClass:
        dueWrongCount > 0
          ? 'bg-rose-100 text-rose-800'
          : 'bg-amber-100 text-amber-900',
      dueWrongCount,
    };
  }

  if (guideRead) {
    return {
      score: 25,
      stage: 'guide_read',
      label: '已讀重點',
      barClass: 'bg-blue-600',
      badgeClass: 'bg-blue-100 text-blue-800',
      dueWrongCount: 0,
    };
  }

  return {
    score: 0,
    stage: 'not_started',
    label: '未開始',
    barClass: 'bg-slate-300',
    badgeClass: 'bg-slate-100 text-slate-600',
    dueWrongCount: 0,
  };
}
