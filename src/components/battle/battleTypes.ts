import type {
  BattleMode,
  Question,
  QuestionAttemptOutcome,
  Stage,
} from '../../types/quiz';
import { shuffleQuestionOptions } from '../../utils/questionUtils';
import type { BattleResult } from '../BattleSummary';

export interface BattleQueueItem {
  question: Question;
  isRetry: boolean;
  originId: string;
}

export interface FloatingDamage {
  id: number;
  text: string;
  isCrit: boolean;
}

export const READ_LOCK_MS = 1500;
export const OPTION_LABELS = ['1', '2', '3', '4'];
export const OPTION_COLORS = [
  'bg-sky-50 border-sky-300 hover:bg-sky-100 text-sky-900 shadow-[0_4px_0_#7dd3fc]',
  'bg-indigo-50 border-indigo-300 hover:bg-indigo-100 text-indigo-900 shadow-[0_4px_0_#a5b4fc]',
  'bg-amber-50 border-amber-300 hover:bg-amber-100 text-amber-900 shadow-[0_4px_0_#fcd34d]',
  'bg-violet-50 border-violet-300 hover:bg-violet-100 text-violet-900 shadow-[0_4px_0_#c4b5fd]',
];

export function toInitialQueue(questions: Question[]): BattleQueueItem[] {
  return questions.map((question) => ({
    question: shuffleQuestionOptions(question),
    isRetry: false,
    originId: question.id,
  }));
}

export function computeNormalHit(
  queueLength: number,
  currentIndex: number,
  monsterHp: number,
  maxMonsterHp: number,
): { targetHpAfter: number; damage: number } {
  const remainingAfter = Math.max(0, queueLength - 1 - currentIndex);
  const targetHpAfter =
    remainingAfter === 0
      ? 0
      : Math.max(
          1,
          Math.round((remainingAfter / Math.max(1, queueLength)) * maxMonsterHp),
        );
  return { targetHpAfter, damage: Math.max(1, monsterHp - targetHpAfter) };
}

export function insertRetryQuestion(
  prevQueue: BattleQueueItem[],
  currentIndex: number,
  question: Question,
  originId: string,
): BattleQueueItem[] {
  const retryQuestion = shuffleQuestionOptions(question, Math.random, {
    avoidSamePosition: true,
  });
  const insertIndex = Math.min(prevQueue.length, currentIndex + 3);
  const next = [...prevQueue];
  next.splice(insertIndex, 0, {
    question: retryQuestion,
    isRetry: true,
    originId,
  });
  return next;
}

export function computeBattleProgress(
  queue: BattleQueueItem[],
  currentIndex: number,
  baseQuestionCount: number,
  selectedOption: number | null,
): { currentBaseNumber: number; progressPercent: number } {
  const currentItem = queue[currentIndex];
  if (!currentItem) return { currentBaseNumber: 0, progressPercent: 0 };
  const baseAnsweredSoFar = queue
    .slice(0, currentIndex)
    .filter((item) => !item.isRetry).length;
  const currentBaseNumber = Math.min(
    baseQuestionCount,
    baseAnsweredSoFar + (currentItem.isRetry ? 0 : 1),
  );
  const progressPercent = Math.round(
    ((baseAnsweredSoFar +
      (!currentItem.isRetry && selectedOption !== null ? 1 : 0)) /
      Math.max(1, baseQuestionCount)) *
      100,
  );
  return { currentBaseNumber, progressPercent };
}

export function isNumericAnswerQuestion(
  stageSubjectId: Stage['subjectId'],
  question?: Question,
): boolean {
  if (!question) return false;
  if (stageSubjectId !== 'math' && question.subjectId !== 'math') return false;
  return /^-?\d+(?:\.\d+)?$/.test(
    question.options[question.answerIndex]?.trim() ?? '',
  );
}

export interface BuildBattleResultParams {
  stage: Stage;
  baseQuestionCount: number;
  correctCount: number;
  hearts: number;
  maxCombo: number;
  allowHeartElimination: boolean;
  isWrongReview: boolean;
  effectiveBattleMode: BattleMode;
  isDynamic: boolean;
  initialPrevStars?: number;
  wrongQuestions: Question[];
  solvedWrongIds: string[];
  attemptOutcomes: QuestionAttemptOutcome[];
  repairedCount: number;
  durationSec?: number;
}

export function buildBattleResult({
  stage,
  baseQuestionCount,
  correctCount,
  hearts,
  maxCombo,
  allowHeartElimination,
  isWrongReview,
  effectiveBattleMode,
  isDynamic,
  initialPrevStars,
  wrongQuestions,
  solvedWrongIds,
  attemptOutcomes,
  repairedCount,
  durationSec,
}: BuildBattleResultParams): { result: BattleResult; survived: boolean; stars: number } {
  const totalCount = Math.max(1, baseQuestionCount);
  const accuracy = totalCount > 0 ? correctCount / totalCount : 0;
  const survived = allowHeartElimination ? hearts > 0 : accuracy >= 0.4;

  let stars = 0;
  if (survived) {
    if (accuracy >= 0.85 && (hearts >= 2 || !allowHeartElimination)) stars = 3;
    else if (accuracy >= 0.6) stars = 2;
    else stars = 1;
  }

  const xpEarned = survived
    ? correctCount * 15 + Math.min(20, maxCombo * 3) + (stars === 3 ? 25 : 0)
    : Math.max(8, correctCount * 5);
  const rawCoins = survived
    ? correctCount * (isWrongReview ? 8 : 5) +
      Math.min(15, maxCombo * 2) +
      stars * 5
    : 0;
  const isRepeatMasteredStaticStage =
    effectiveBattleMode === 'stage' &&
    !isDynamic &&
    (initialPrevStars ?? 0) >= 3;
  const coinsEarned =
    rawCoins === 0
      ? 0
      : isRepeatMasteredStaticStage
        ? Math.max(5, Math.round(rawCoins * 0.3))
        : rawCoins;

  const result: BattleResult = {
    stageId: stage.id,
    subjectId: stage.subjectId,
    stageTitle: stage.title,
    stars,
    xpEarned,
    coinsEarned,
    correctCount,
    totalCount,
    wrongQuestions,
    solvedWrongIds,
    isReviewMode: isWrongReview,
    battleMode: effectiveBattleMode,
    attemptOutcomes,
    repairedCount,
    durationSec,
  };

  return { result, survived, stars };
}
