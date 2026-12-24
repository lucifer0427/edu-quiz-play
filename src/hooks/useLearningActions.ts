import { useCallback, type Dispatch, type SetStateAction } from 'react';
import type { BattleResult } from '../components/BattleArena';
import type { MockExamFinishPayload } from '../components/MockExamArena';
import type { MapFilterPatch, PreferencePatch } from '../components/app/appTypes';
import type {
  ExamPlan,
  FamilyRewardItem,
  Grade,
  PlayerProgress,
  Question,
  Stage,
  WrongReasonTag,
} from '../types/quiz';
import { findNewlyEarnedBadges } from '../utils/badges';
import { recordDailyStudyActivity } from '../utils/dailyStudy';
import { reviewFsrsCard } from '../utils/fsrs';
import { playTap, setSoundEnabled } from '../utils/sound';
import { exportProgressJson, markProfileExported } from '../utils/storage';

function applyNewBadges(nextProgress: PlayerProgress): PlayerProgress {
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

interface UseLearningActionsParams {
  activeProfileId: string;
  progress: PlayerProgress;
  setProgress: Dispatch<SetStateAction<PlayerProgress>>;
  onMockExamSubmitted: () => void;
}

export function useLearningActions({
  activeProfileId,
  progress,
  setProgress,
  onMockExamSubmitted,
}: UseLearningActionsParams) {
  const handleToggleSound = useCallback(() => {
    setProgress((prev) => {
      const nextEnabled = !prev.soundEnabled;
      setSoundEnabled(nextEnabled);
      if (nextEnabled) playTap();
      return { ...prev, soundEnabled: nextEnabled };
    });
  }, [setProgress]);

  const handleToggleFocusMode = useCallback(() => {
    playTap();
    setProgress((prev) => ({ ...prev, focusMode: !prev.focusMode }));
  }, [setProgress]);

  const handleToggleSpeechSlow = useCallback(() => {
    playTap();
    setProgress((prev) => ({
      ...prev,
      speechRateMode: prev.speechRateMode === 'slow' ? 'normal' : 'slow',
    }));
  }, [setProgress]);

  const handleToggleAutoRead = useCallback(() => {
    playTap();
    setProgress((prev) => ({
      ...prev,
      autoReadQuestion: !prev.autoReadQuestion,
    }));
  }, [setProgress]);

  const handleToggleZhuyin = useCallback(
    (currentEffective: boolean) => {
      playTap();
      setProgress((prev) => ({ ...prev, showZhuyin: !currentEffective }));
    },
    [setProgress],
  );

  const handleUpdatePreferences = useCallback(
    (patch: PreferencePatch) => {
      setProgress((prev) => ({ ...prev, ...patch }));
    },
    [setProgress],
  );

  const handleAwardCoins = useCallback(
    (amount: number) => {
      if (amount <= 0) return;
      setProgress((prev) => ({ ...prev, coins: prev.coins + amount }));
    },
    [setProgress],
  );

  const handleSaveCustomHanziList = useCallback(
    (title: string, chars: string[]) => {
      setProgress((prev) => ({
        ...prev,
        customHanziLists: [
          {
            id: `hanzi-${Date.now()}`,
            title,
            chars,
            createdAt: new Date().toISOString(),
          },
          ...(prev.customHanziLists ?? []),
        ].slice(0, 12),
      }));
    },
    [setProgress],
  );

  const handleDeleteCustomHanziList = useCallback(
    (id: string) => {
      setProgress((prev) => ({
        ...prev,
        customHanziLists: (prev.customHanziLists ?? []).filter(
          (l) => l.id !== id,
        ),
      }));
    },
    [setProgress],
  );

  const handleUpdateExamPlan = useCallback(
    (plan: ExamPlan | undefined) => {
      setProgress((prev) => ({ ...prev, examPlan: plan }));
    },
    [setProgress],
  );

  const handleToggleEyeCare = useCallback(() => {
    setProgress((prev) => ({
      ...prev,
      eyeCareEnabled: prev.eyeCareEnabled === false ? true : false,
    }));
  }, [setProgress]);

  const handleUpdateDefaultGrade = useCallback(
    (grade: Grade | undefined) => {
      setProgress((prev) => ({
        ...prev,
        defaultGrade: grade,
        selectedGrade: grade ?? prev.selectedGrade,
      }));
    },
    [setProgress],
  );

  const handleUpdateDailyGoal = useCallback(
    (goal: number) => {
      setProgress((prev) => ({ ...prev, dailyGoalQuestions: goal }));
    },
    [setProgress],
  );

  const markLessonCompleted = useCallback(
    (lessonId: string) => {
      setProgress((prev) => {
        const prevIds = prev.completedLessonIds ?? [];
        const isNew = !prevIds.includes(lessonId);
        const dailyPatch = recordDailyStudyActivity(prev, {
          lessonCompleted: isNew,
        });
        if (!isNew) return { ...prev, ...dailyPatch };
        return applyNewBadges({
          ...prev,
          ...dailyPatch,
          xp: prev.xp + 10,
          completedLessonIds: [...prevIds, lessonId],
        });
      });
    },
    [setProgress],
  );

  const handleFinishBattle = useCallback(
    (result: BattleResult) => {
      const now = new Date();
      setProgress((prev) => {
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
          },
          now,
        );

        return applyNewBadges({
          ...prev,
          ...dailyPatch,
          xp: prev.xp + result.xpEarned,
          coins: prev.coins + result.coinsEarned,
          totalCorrect: prev.totalCorrect + result.correctCount,
          totalAnswered: prev.totalAnswered + result.totalCount,
          totalRepairedCount:
            (prev.totalRepairedCount ?? 0) + (result.repairedCount ?? 0),
          stageStars: nextStageStars,
          wrongQuestionIds: Array.from(wrongSet),
          wrongQuestionSnapshots: nextSnapshots,
          wrongMistakeCounts: nextMistakeCounts,
          fsrsCards: nextFsrsCards,
        });
      });
    },
    [setProgress],
  );

  const handleRetreatWithWrongs = useCallback(
    (retreatWrongs: Question[], stage: Stage) => {
      if (retreatWrongs.length === 0) return;
      const now = new Date();
      setProgress((prev) => {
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
      });
    },
    [setProgress],
  );

  const handleFinishMockExam = useCallback(
    (payload: MockExamFinishPayload) => {
      const now = new Date();
      setProgress((prev) => {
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
          wrongQuestionIds: Array.from(wrongSet),
          wrongQuestionSnapshots: nextSnapshots,
          wrongMistakeCounts: nextMistakeCounts,
          fsrsCards: nextFsrsCards,
          mockExamHistory: [
            payload.record,
            ...(prev.mockExamHistory ?? []),
          ].slice(0, 30),
        });
      });
      onMockExamSubmitted();
    },
    [onMockExamSubmitted, setProgress],
  );

  const handleSetWrongReasonTag = useCallback(
    (questionId: string, tag: WrongReasonTag | undefined) => {
      setProgress((prev) => {
        const nextTags = { ...(prev.wrongReasonTags ?? {}) };
        if (tag) nextTags[questionId] = tag;
        else delete nextTags[questionId];
        return { ...prev, wrongReasonTags: nextTags };
      });
    },
    [setProgress],
  );

  const handleSelectAvatar = useCallback(
    (avatarId: string) => {
      setProgress((prev) => ({ ...prev, selectedAvatarId: avatarId }));
    },
    [setProgress],
  );

  const handleUnlockAvatar = useCallback(
    (avatarId: string, price: number) => {
      setProgress((prev) => {
        if (prev.unlockedAvatarIds.includes(avatarId) || prev.coins < price) {
          return prev;
        }
        return applyNewBadges({
          ...prev,
          coins: prev.coins - price,
          unlockedAvatarIds: [...prev.unlockedAvatarIds, avatarId],
          selectedAvatarId: avatarId,
        });
      });
    },
    [setProgress],
  );

  const handleUpdateNickname = useCallback(
    (nickname: string) => {
      setProgress((prev) => ({ ...prev, nickname }));
    },
    [setProgress],
  );

  const handleCompleteHanzi = useCallback(
    (char: string) => {
      const now = new Date();
      setProgress((prev) => {
        const existing = prev.practicedHanzi?.[char];
        const isFirstTime = !existing;
        const dailyPatch = recordDailyStudyActivity(
          prev,
          { lessonCompleted: isFirstTime },
          now,
        );
        return applyNewBadges({
          ...prev,
          ...dailyPatch,
          xp: prev.xp + (isFirstTime ? 10 : 5),
          coins: prev.coins + (isFirstTime ? 5 : 3),
          practicedHanzi: {
            ...(prev.practicedHanzi ?? {}),
            [char]: {
              count: (existing?.count ?? 0) + 1,
              masteredAt: existing?.masteredAt ?? now.toISOString(),
            },
          },
        });
      });
    },
    [setProgress],
  );

  const handleRedeemFamilyReward = useCallback(
    (reward: FamilyRewardItem) => {
      setProgress((prev) => {
        if (prev.coins < reward.costCoins) return prev;
        return {
          ...prev,
          coins: prev.coins - reward.costCoins,
          redeemedRewards: [
            {
              id: `voucher-${Date.now()}`,
              rewardId: reward.id,
              title: reward.title,
              emoji: reward.emoji,
              costCoins: reward.costCoins,
              redeemedAt: new Date().toISOString(),
              used: false,
            },
            ...(prev.redeemedRewards ?? []),
          ],
        };
      });
    },
    [setProgress],
  );

  const handleMarkRewardUsed = useCallback(
    (redeemedId: string) => {
      setProgress((prev) => ({
        ...prev,
        redeemedRewards: (prev.redeemedRewards ?? []).map((item) =>
          item.id === redeemedId ? { ...item, used: true } : item,
        ),
      }));
    },
    [setProgress],
  );

  const handleUpdateFamilyRewards = useCallback(
    (rewards: FamilyRewardItem[]) => {
      setProgress((prev) => ({ ...prev, familyRewards: rewards }));
    },
    [setProgress],
  );

  const handleUpdateParentPin = useCallback(
    (pin: string | undefined) => {
      setProgress((prev) => ({ ...prev, parentPin: pin }));
    },
    [setProgress],
  );

  const handleMarkExported = useCallback(
    (exportedAt: string = new Date().toISOString()) => {
      markProfileExported(activeProfileId, exportedAt);
      setProgress((prev) => ({ ...prev, lastExportedAt: exportedAt }));
    },
    [activeProfileId, setProgress],
  );

  const handleExportBackup = useCallback(() => {
    const exportedAt = exportProgressJson(progress);
    handleMarkExported(exportedAt);
  }, [progress, handleMarkExported]);

  const handleUpdateMapFilter = useCallback(
    (patch: MapFilterPatch) => {
      setProgress((prev) => ({ ...prev, ...patch }));
    },
    [setProgress],
  );

  const handleRemoveWrongId = useCallback(
    (questionId: string) => {
      setProgress((prev) => {
        const nextSnapshots = { ...(prev.wrongQuestionSnapshots ?? {}) };
        delete nextSnapshots[questionId];
        const nextFsrsCards = { ...(prev.fsrsCards ?? {}) };
        delete nextFsrsCards[questionId];
        const nextReasonTags = { ...(prev.wrongReasonTags ?? {}) };
        delete nextReasonTags[questionId];
        const nextMistakeCounts = { ...(prev.wrongMistakeCounts ?? {}) };
        delete nextMistakeCounts[questionId];
        return {
          ...prev,
          wrongQuestionIds: prev.wrongQuestionIds.filter(
            (id) => id !== questionId,
          ),
          wrongQuestionSnapshots: nextSnapshots,
          wrongReasonTags: nextReasonTags,
          wrongMistakeCounts: nextMistakeCounts,
          fsrsCards: nextFsrsCards,
        };
      });
    },
    [setProgress],
  );

  const handleAddCustomStage = useCallback(
    (stage: Stage) => {
      setProgress((prev) => ({
        ...prev,
        customStages: [stage, ...prev.customStages],
      }));
    },
    [setProgress],
  );

  const handleDeleteCustomStage = useCallback(
    (stageId: string) => {
      setProgress((prev) => ({
        ...prev,
        customStages: prev.customStages.filter((s) => s.id !== stageId),
      }));
    },
    [setProgress],
  );

  return {
    handleToggleSound,
    handleToggleFocusMode,
    handleToggleSpeechSlow,
    handleToggleAutoRead,
    handleToggleZhuyin,
    handleUpdatePreferences,
    handleAwardCoins,
    handleSaveCustomHanziList,
    handleDeleteCustomHanziList,
    handleUpdateExamPlan,
    handleToggleEyeCare,
    handleUpdateDefaultGrade,
    handleUpdateDailyGoal,
    markLessonCompleted,
    handleFinishBattle,
    handleRetreatWithWrongs,
    handleFinishMockExam,
    handleSetWrongReasonTag,
    handleSelectAvatar,
    handleUnlockAvatar,
    handleUpdateNickname,
    handleCompleteHanzi,
    handleRedeemFamilyReward,
    handleMarkRewardUsed,
    handleUpdateFamilyRewards,
    handleUpdateParentPin,
    handleMarkExported,
    handleExportBackup,
    handleUpdateMapFilter,
    handleRemoveWrongId,
    handleAddCustomStage,
    handleDeleteCustomStage,
  };
}
