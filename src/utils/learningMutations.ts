import type { BattleResult } from '../components/BattleArena';
import type { MockExamFinishPayload } from '../components/MockExamArena';
import { resolvePetStage } from '../data/mascotCosmetics';
import type { PlayerProgress, Question, Stage } from '../types/quiz';
import { findNewlyEarnedBadges } from './badges';
import { recordDailyStudyActivity } from './dailyStudy';
import { reviewFsrsCard } from './fsrs';

export function applyNewBadges(nextProgress: PlayerProgress): PlayerProgress {
  const newBadges = findNewlyEarnedBadges(nextProgress);
  if (newBadges.length === 0) return nextProgress;
  const bonusCoins = newBadges.reduce((sum, b) => sum + b.rewardCoins, 0);
  return {
    ...nextProgress,
    coins: nextProgress.coins + bonusCoins,
    unlockedBadgeIds: [
      ...(nextProgress.unlockedBadgeIds ?? []),
      ...newBadges.map((b) => b.id),
    ],
  };
}

export function applyBattleResultToProgress(
  prev: PlayerProgress,
  result: BattleResult,
  now: Date = new Date(),
): PlayerProgress {
  const prevStars = prev.stageStars[result.stageId] ?? 0;
  const nextStageStars =
    result.battleMode !== 'stage'
      ? prev.stageStars
      : {
          ...prev.stageStars,
          [result.stageId]: Math.max(prevStars, result.stars),
        };

  const wrongSet = new Set(prev.wrongQuestionIds);
  const nextSnapshots = { ...(prev.wrongQuestionSnapshots ?? {}) };
  const nextMistakeCounts = { ...(prev.wrongMistakeCounts ?? {}) };
  const nextFsrsCards = { ...(prev.fsrsCards ?? {}) };
  const fallbackGrade = prev.selectedGrade ?? 5;
  const fallbackSemester = prev.selectedSemester ?? 1;

  result.wrongQuestions.forEach((q) => {
    wrongSet.add(q.id);
    nextSnapshots[q.id] = {
      ...q,
      subjectId: q.subjectId ?? result.subjectId,
      stageTitle: q.stageTitle ?? result.stageTitle,
      sourceGrade: q.sourceGrade ?? fallbackGrade,
      sourceSemester: q.sourceSemester ?? fallbackSemester,
      sourceStageId: q.sourceStageId ?? result.stageId,
    };
  });

  // 答錯加入錯題排程；複習答對改為推進 FSRS 記憶間隔，不再直接刪除
  for (const outcome of result.attemptOutcomes) {
    const q = outcome.question;
    const shouldTrack =
      !outcome.wasCorrect || wrongSet.has(q.id) || q.id in nextFsrsCards;
    if (!shouldTrack) continue;

    if (!outcome.wasCorrect) {
      wrongSet.add(q.id);
      nextMistakeCounts[q.id] = (nextMistakeCounts[q.id] ?? 0) + 1;
      nextSnapshots[q.id] = {
        ...q,
        subjectId: q.subjectId ?? result.subjectId,
        stageTitle: q.stageTitle ?? result.stageTitle,
        sourceGrade: q.sourceGrade ?? fallbackGrade,
        sourceSemester: q.sourceSemester ?? fallbackSemester,
        sourceStageId: q.sourceStageId ?? result.stageId,
      };
    }

    nextFsrsCards[q.id] = reviewFsrsCard(
      nextFsrsCards[q.id],
      q.id,
      {
        wasCorrect: outcome.wasCorrect,
        usedHint: outcome.usedHint,
        responseTimeMs: outcome.responseTimeMs,
        subjectId: q.subjectId ?? result.subjectId,
        grade: q.sourceGrade ?? fallbackGrade,
      },
      now,
    );
  }

  const dailyPatch = recordDailyStudyActivity(
    prev,
    {
      answered: result.totalCount,
      correct: result.correctCount,
      reviewCompleted: result.isReviewMode,
      reviewedQuestions: result.isReviewMode ? result.totalCount : 0,
    },
    now,
  );

  const petBoostPct = prev.petState
    ? resolvePetStage(prev.petState.exp).xpBoostPercent
    : 0;
  const boostedXp =
    petBoostPct > 0
      ? Math.round(result.xpEarned * (1 + petBoostPct / 100))
      : result.xpEarned;
  const isPerfectStage =
    result.battleMode === 'stage' &&
    result.stars >= 3 &&
    result.totalCount > 0 &&
    result.correctCount >= result.totalCount;

  return applyNewBadges({
    ...prev,
    ...dailyPatch,
    xp: prev.xp + boostedXp,
    coins: prev.coins + result.coinsEarned,
    totalCorrect: prev.totalCorrect + result.correctCount,
    totalAnswered: prev.totalAnswered + result.totalCount,
    perfectStageCount:
      (prev.perfectStageCount ?? 0) + (isPerfectStage ? 1 : 0),
    answeredSinceBackup:
      (prev.answeredSinceBackup ?? (prev.lastExportedAt ? 0 : prev.totalAnswered)) +
      result.totalCount,
    totalRepairedCount:
      (prev.totalRepairedCount ?? 0) + (result.repairedCount ?? 0),
    stageStars: nextStageStars,
    wrongQuestionIds: Array.from(wrongSet),
    wrongQuestionSnapshots: nextSnapshots,
    wrongMistakeCounts: nextMistakeCounts,
    fsrsCards: nextFsrsCards,
  });
}

export function applyRetreatWrongsToProgress(
  prev: PlayerProgress,
  retreatWrongs: Question[],
  stage: Stage,
  now: Date = new Date(),
): PlayerProgress {
  const wrongSet = new Set(prev.wrongQuestionIds);
  const nextSnapshots = { ...(prev.wrongQuestionSnapshots ?? {}) };
  const nextMistakeCounts = { ...(prev.wrongMistakeCounts ?? {}) };
  const nextFsrsCards = { ...(prev.fsrsCards ?? {}) };
  const fallbackGrade = prev.selectedGrade ?? 5;
  const fallbackSemester = prev.selectedSemester ?? 1;

  for (const q of retreatWrongs) {
    wrongSet.add(q.id);
    nextMistakeCounts[q.id] = (nextMistakeCounts[q.id] ?? 0) + 1;
    nextSnapshots[q.id] = {
      ...q,
      subjectId: q.subjectId ?? stage.subjectId,
      stageTitle: q.stageTitle ?? stage.title,
      sourceGrade: q.sourceGrade ?? fallbackGrade,
      sourceSemester: q.sourceSemester ?? fallbackSemester,
      sourceStageId: q.sourceStageId ?? stage.id,
    };
    nextFsrsCards[q.id] = reviewFsrsCard(
      nextFsrsCards[q.id],
      q.id,
      {
        wasCorrect: false,
        usedHint: false,
        responseTimeMs: 0,
        subjectId: q.subjectId ?? stage.subjectId,
        grade: q.sourceGrade ?? fallbackGrade,
      },
      now,
    );
  }

  return {
    ...prev,
    wrongQuestionIds: Array.from(wrongSet),
    wrongQuestionSnapshots: nextSnapshots,
    wrongMistakeCounts: nextMistakeCounts,
    fsrsCards: nextFsrsCards,
  };
}

export function applyMockExamResultToProgress(
  prev: PlayerProgress,
  payload: MockExamFinishPayload,
  now: Date = new Date(),
): PlayerProgress {
  const wrongSet = new Set(prev.wrongQuestionIds);
  const nextSnapshots = { ...(prev.wrongQuestionSnapshots ?? {}) };
  const nextMistakeCounts = { ...(prev.wrongMistakeCounts ?? {}) };
  const nextFsrsCards = { ...(prev.fsrsCards ?? {}) };

  for (const outcome of payload.attemptOutcomes) {
    const q = outcome.question;
    if (!outcome.wasCorrect) {
      wrongSet.add(q.id);
      nextMistakeCounts[q.id] = (nextMistakeCounts[q.id] ?? 0) + 1;
      nextSnapshots[q.id] = {
        ...q,
        subjectId: q.subjectId ?? payload.record.subjectId,
        sourceGrade: q.sourceGrade ?? payload.record.grade,
        sourceSemester: q.sourceSemester ?? payload.record.semester,
      };
    }
    nextFsrsCards[q.id] = reviewFsrsCard(
      nextFsrsCards[q.id],
      q.id,
      {
        wasCorrect: outcome.wasCorrect,
        usedHint: outcome.usedHint,
        responseTimeMs: outcome.responseTimeMs,
        subjectId: q.subjectId ?? payload.record.subjectId,
        grade: q.sourceGrade ?? payload.record.grade,
      },
      now,
    );
  }

  const dailyPatch = recordDailyStudyActivity(
    prev,
    {
      answered: payload.record.totalCount,
      correct: payload.record.correctCount,
    },
    now,
  );

  return applyNewBadges({
    ...prev,
    ...dailyPatch,
    xp: prev.xp + payload.xpEarned,
    coins: prev.coins + payload.coinsEarned,
    totalCorrect: prev.totalCorrect + payload.record.correctCount,
    totalAnswered: prev.totalAnswered + payload.record.totalCount,
    answeredSinceBackup:
      (prev.answeredSinceBackup ?? (prev.lastExportedAt ? 0 : prev.totalAnswered)) +
      payload.record.totalCount,
    wrongQuestionIds: Array.from(wrongSet),
    wrongQuestionSnapshots: nextSnapshots,
    wrongMistakeCounts: nextMistakeCounts,
    fsrsCards: nextFsrsCards,
    mockExamHistory: [
      payload.record,
      ...(prev.mockExamHistory ?? []),
    ].slice(0, 30),
  });
}
