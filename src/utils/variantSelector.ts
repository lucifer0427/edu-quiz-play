import type { FsrsCardState, Question } from '../types/quiz.ts';
import { isStubbornQuestion } from './fsrs.ts';

export interface VariantMatch {
  question: Question;
  replacedOriginalId: string;
}

/**
 * 針對頑固錯題挑選「同觀念不同題幹」的變體題，避免孩童背選項位置而非真正理解觀念。
 * 匹配優先序：
 * 1. 同 subjectId + 至少一個共同標籤（tag）
 * 2. 同 sourceStageId（或同 subjectId + stageTitle）
 */
export function findConceptVariantForStubborn(
  target: Question,
  pool: readonly Question[],
  excludeIds: ReadonlySet<string> = new Set(),
): VariantMatch | null {
  const targetTags = new Set(target.tags ?? []);
  let bestCandidate: Question | null = null;
  let bestScore = 0;

  for (const cand of pool) {
    if (cand.id === target.id || excludeIds.has(cand.id)) continue;
    if (cand.prompt.trim() === target.prompt.trim()) continue;
    if (target.subjectId && cand.subjectId && target.subjectId !== cand.subjectId) continue;

    let score = 0;
    if (targetTags.size > 0 && cand.tags && cand.tags.length > 0) {
      const overlap = cand.tags.filter((t) => targetTags.has(t)).length;
      if (overlap > 0) score += 10 + overlap * 2;
    }
    if (target.sourceStageId && cand.sourceStageId === target.sourceStageId) {
      score += 5;
    } else if (target.stageTitle && cand.stageTitle === target.stageTitle) {
      score += 3;
    }

    if (score > bestScore) {
      bestScore = score;
      bestCandidate = cand;
    }
  }

  if (!bestCandidate || bestScore <= 0) return null;
  return {
    question: bestCandidate,
    replacedOriginalId: target.id,
  };
}

/**
 * 在錯題複習佇列中，若題目被標記為頑固錯題且池中有同觀念變體題，
 * 回傳替代後的題目清單與 replacedMap（variantId -> originalStubbornId）。
 */
export function substituteStubbornVariants(
  queue: readonly Question[],
  candidatePool: readonly Question[],
  fsrsCards?: Record<string, FsrsCardState>,
  wrongMistakeCounts?: Record<string, number>,
): { questions: Question[]; replacedOriginMap: Record<string, string> } {
  const usedIds = new Set(queue.map((q) => q.id));
  const replacedOriginMap: Record<string, string> = {};

  const questions = queue.map((q) => {
    if (!isStubbornQuestion(fsrsCards?.[q.id], wrongMistakeCounts?.[q.id])) {
      return q;
    }
    const match = findConceptVariantForStubborn(q, candidatePool, usedIds);
    if (!match) return q;
    usedIds.add(match.question.id);
    replacedOriginMap[match.question.id] = match.replacedOriginalId;
    return {
      ...match.question,
      subjectId: match.question.subjectId ?? q.subjectId,
      stageTitle: match.question.stageTitle ?? q.stageTitle,
      sourceGrade: match.question.sourceGrade ?? q.sourceGrade,
      sourceSemester: match.question.sourceSemester ?? q.sourceSemester,
      sourceStageId: match.question.sourceStageId ?? q.sourceStageId,
    };
  });

  return { questions, replacedOriginMap };
}
