import type {
  Grade,
  MockExamRecord,
  MockExamUnitScore,
  Question,
  QuestionAttemptOutcome,
  Semester,
  Stage,
} from '../../types/quiz';
import { shuffleQuestionOptions } from '../../utils/questionUtils';

export interface MockExamFinishPayload {
  record: MockExamRecord;
  wrongQuestions: Question[];
  attemptOutcomes: QuestionAttemptOutcome[];
  xpEarned: number;
  coinsEarned: number;
}

export interface MockExamDraft {
  answers: Record<number, number>;
  flagged: Record<number, boolean>;
  elapsedSec: number;
  currentIndex: number;
  optionOrders: number[][];
}

export const OPTION_LABELS = ['A', 'B', 'C', 'D'];

export function formatDuration(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function isValidOptionOrder(
  order: unknown,
): order is [number, number, number, number] {
  if (!Array.isArray(order) || order.length !== 4) return false;
  const sorted = [...order].sort((a, b) => a - b);
  return sorted[0] === 0 && sorted[1] === 1 && sorted[2] === 2 && sorted[3] === 3;
}

export function buildExamQuestions(
  rawQuestions: Question[],
  savedOrders?: unknown,
): { questions: Question[]; optionOrders: number[][] } {
  const canUseSaved =
    Array.isArray(savedOrders) &&
    savedOrders.length === rawQuestions.length &&
    savedOrders.every(isValidOptionOrder);

  const questions: Question[] = [];
  const optionOrders: number[][] = [];

  rawQuestions.forEach((q, idx) => {
    if (canUseSaved) {
      const order = savedOrders[idx] as [number, number, number, number];
      questions.push({
        ...q,
        options: [
          q.options[order[0]],
          q.options[order[1]],
          q.options[order[2]],
          q.options[order[3]],
        ],
        answerIndex: order.indexOf(q.answerIndex),
      });
      optionOrders.push(order);
    } else {
      const shuffled = shuffleQuestionOptions(q);
      const used = new Set<number>();
      const order = shuffled.options.map((opt) => {
        const found = q.options.findIndex((o, i) => o === opt && !used.has(i));
        const safeIdx = found >= 0 ? found : 0;
        used.add(safeIdx);
        return safeIdx;
      });
      questions.push(shuffled);
      optionOrders.push(order);
    }
  });

  return { questions, optionOrders };
}

export function readMockExamDraft(key: string): Partial<MockExamDraft> | null {
  try {
    const raw = window.sessionStorage.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<MockExamDraft>;
    return parsed && typeof parsed === 'object' ? parsed : null;
  } catch {
    return null;
  }
}

export function writeMockExamDraft(key: string, draft: MockExamDraft): void {
  try {
    window.sessionStorage.setItem(key, JSON.stringify(draft));
  } catch {
    // ignore storage quota errors
  }
}

export function clearMockExamDraft(key: string): void {
  try {
    window.sessionStorage.removeItem(key);
  } catch {
    // ignore storage errors in restricted environments
  }
}

interface BuildPayloadParams {
  stage: Stage;
  grade: Grade;
  semester: Semester;
  timeLimitSec?: number;
  questions: Question[];
  answers: Record<number, number>;
  startedAtMs: number;
}

export function buildMockExamFinishPayload({
  stage,
  grade,
  semester,
  timeLimitSec,
  questions,
  answers,
  startedAtMs,
}: BuildPayloadParams): MockExamFinishPayload {
  const totalCount = questions.length;
  const durationSec = Math.max(1, Math.round((Date.now() - startedAtMs) / 1000));
  const avgMsPerQ = Math.round((durationSec * 1000) / Math.max(1, totalCount));

  let correctCount = 0;
  const wrongQuestions: Question[] = [];
  const attemptOutcomes: QuestionAttemptOutcome[] = [];
  const unitMap = new Map<string, { correct: number; total: number }>();

  questions.forEach((q, idx) => {
    const chosen = answers[idx];
    const wasCorrect = chosen !== undefined && chosen === q.answerIndex;
    if (wasCorrect) {
      correctCount += 1;
    } else {
      wrongQuestions.push(q);
    }
    attemptOutcomes.push({
      question: q,
      wasCorrect,
      usedHint: false,
      responseTimeMs: avgMsPerQ,
    });

    const unitName = q.stageTitle || '綜合單元';
    const entry = unitMap.get(unitName) ?? { correct: 0, total: 0 };
    entry.total += 1;
    if (wasCorrect) entry.correct += 1;
    unitMap.set(unitName, entry);
  });

  const score =
    totalCount > 0 ? Math.round((correctCount / totalCount) * 100) : 0;
  const unitBreakdown: MockExamUnitScore[] = Array.from(unitMap.entries()).map(
    ([stageTitle, stats]) => ({
      stageTitle,
      correct: stats.correct,
      total: stats.total,
    }),
  );

  const xpEarned =
    score < 50 ? 10 : correctCount * 15 + (score >= 85 ? 25 : 0);
  const coinsEarned =
    score < 50
      ? 0
      : score >= 80
        ? correctCount * 8 + (score >= 85 ? 15 : 0)
        : correctCount * 5;

  const record: MockExamRecord = {
    id: `mock-${Date.now()}`,
    takenAt: new Date().toISOString(),
    grade,
    semester,
    subjectId: stage.subjectId,
    title: stage.title,
    score,
    correctCount,
    totalCount,
    durationSec,
    timeLimitSec,
    unitBreakdown,
  };

  return {
    record,
    wrongQuestions,
    attemptOutcomes,
    xpEarned,
    coinsEarned,
  };
}
