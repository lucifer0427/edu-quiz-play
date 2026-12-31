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
import { recordDailyStudyActivity } from '../utils/dailyStudy';
import { scheduleCardFor24hRetry } from '../utils/fsrs';
import {
  applyBattleResultToProgress,
  applyMockExamResultToProgress,
  applyNewBadges,
  applyRetreatWrongsToProgress,
} from '../utils/learningMutations';
import { trackUnitCompleted } from '../utils/localAnalytics';
import { playTap, setSoundEnabled } from '../utils/sound';
import { exportProgressJson, markProfileExported } from '../utils/storage';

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

  const markStudyGuideRead = useCallback(
    (unitId: string) => {
      const nowIso = new Date().toISOString();
      setProgress((prev) => {
        const prevIds = prev.readStudyGuideUnitIds ?? [];
        const isNew = !prevIds.includes(unitId);
        const nextReadAt = {
          ...(prev.studyGuideReadAt ?? {}),
          [unitId]: nowIso,
        };
        if (!isNew) {
          return { ...prev, studyGuideReadAt: nextReadAt };
        }
        return applyNewBadges({
          ...prev,
          xp: prev.xp + 5,
          readStudyGuideUnitIds: [...prevIds, unitId],
          studyGuideReadAt: nextReadAt,
        });
      });
    },
    [setProgress],
  );

  const handleFinishBattle = useCallback(
    (result: BattleResult) => {
      if (result.battleMode === 'stage' && result.stars > 0) {
        trackUnitCompleted();
      }
      const now = new Date();
      setProgress((prev) => applyBattleResultToProgress(prev, result, now));
    },
    [setProgress],
  );

  const handleRecordDuoMatch = useCallback(
    (coins: number) => {
      setProgress((prev) =>
        applyNewBadges({
          ...prev,
          coins: prev.coins + Math.max(0, coins),
          duoGamesPlayed: (prev.duoGamesPlayed ?? 0) + 1,
          duoWinsCount: (prev.duoWinsCount ?? 0) + 1,
        }),
      );
    },
    [setProgress],
  );

  const handleRetreatWithWrongs = useCallback(
    (retreatWrongs: Question[], stage: Stage) => {
      if (retreatWrongs.length === 0) return;
      const now = new Date();
      setProgress((prev) =>
        applyRetreatWrongsToProgress(prev, retreatWrongs, stage, now),
      );
    },
    [setProgress],
  );

  const handleFinishMockExam = useCallback(
    (payload: MockExamFinishPayload) => {
      const now = new Date();
      setProgress((prev) => applyMockExamResultToProgress(prev, payload, now));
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
        if (reward.enabled === false) return prev;
        if (prev.coins < reward.costCoins) return prev;
        if (reward.weeklyLimit && reward.weeklyLimit > 0) {
          const weekAgoMs = Date.now() - 7 * 86_400_000;
          const usedThisWeek = (prev.redeemedRewards ?? []).filter(
            (r) =>
              r.rewardId === reward.id &&
              r.status !== 'REFUNDED' &&
              Date.parse(r.redeemedAt) >= weekAgoMs,
          ).length;
          if (usedThisWeek >= reward.weeklyLimit) return prev;
        }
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
              status: 'PENDING_PARENT',
              profileId: activeProfileId,
            },
            ...(prev.redeemedRewards ?? []),
          ],
        };
      });
    },
    [activeProfileId, setProgress],
  );

  const handleMarkRewardUsed = useCallback(
    (redeemedId: string) => {
      const fulfilledAt = new Date().toISOString();
      setProgress((prev) => ({
        ...prev,
        redeemedRewards: (prev.redeemedRewards ?? []).map((item) =>
          item.id === redeemedId && item.status !== 'REFUNDED'
            ? { ...item, used: true, status: 'FULFILLED', fulfilledAt }
            : item,
        ),
      }));
    },
    [setProgress],
  );

  const handleRefundRewardVoucher = useCallback(
    (redeemedId: string) => {
      const refundedAt = new Date().toISOString();
      setProgress((prev) => {
        const target = (prev.redeemedRewards ?? []).find(
          (item) => item.id === redeemedId,
        );
        if (
          !target ||
          target.used ||
          target.status === 'FULFILLED' ||
          target.status === 'REFUNDED'
        ) {
          return prev;
        }
        return {
          ...prev,
          coins: prev.coins + target.costCoins,
          redeemedRewards: (prev.redeemedRewards ?? []).map((item) =>
            item.id === redeemedId
              ? { ...item, used: true, status: 'REFUNDED', refundedAt }
              : item,
          ),
        };
      });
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
      setProgress((prev) => ({
        ...prev,
        lastExportedAt: exportedAt,
        answeredSinceBackup: 0,
      }));
    },
    [activeProfileId, setProgress],
  );

  const handleScheduleRetry24h = useCallback(
    (question: Question, stage: Stage) => {
      setProgress((prev) => {
        const wrongSet = new Set(prev.wrongQuestionIds);
        wrongSet.add(question.id);
        const fallbackGrade = prev.selectedGrade ?? 5;
        const fallbackSemester = prev.selectedSemester ?? 1;
        const nextSnapshots = {
          ...(prev.wrongQuestionSnapshots ?? {}),
          [question.id]: {
            ...question,
            subjectId: question.subjectId ?? stage.subjectId,
            stageTitle: question.stageTitle ?? stage.title,
            sourceGrade: question.sourceGrade ?? fallbackGrade,
            sourceSemester: question.sourceSemester ?? fallbackSemester,
            sourceStageId: question.sourceStageId ?? stage.id,
          },
        };
        const nextFsrsCards = {
          ...(prev.fsrsCards ?? {}),
          [question.id]: scheduleCardFor24hRetry(
            prev.fsrsCards?.[question.id],
            question.id,
          ),
        };
        return {
          ...prev,
          wrongQuestionIds: Array.from(wrongSet),
          wrongQuestionSnapshots: nextSnapshots,
          fsrsCards: nextFsrsCards,
        };
      });
    },
    [setProgress],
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
    handleRecordDuoMatch,
    handleSaveCustomHanziList,
    handleDeleteCustomHanziList,
    handleUpdateExamPlan,
    handleToggleEyeCare,
    handleUpdateDefaultGrade,
    handleUpdateDailyGoal,
    markLessonCompleted,
    markStudyGuideRead,
    handleFinishBattle,
    handleRetreatWithWrongs,
    handleScheduleRetry24h,
    handleFinishMockExam,
    handleSetWrongReasonTag,
    handleSelectAvatar,
    handleUnlockAvatar,
    handleUpdateNickname,
    handleCompleteHanzi,
    handleRedeemFamilyReward,
    handleMarkRewardUsed,
    handleRefundRewardVoucher,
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
