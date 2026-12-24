import { Sparkles, X } from 'lucide-react';
import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import type { BattleResult } from './components/BattleArena';
import type { MockExamFinishPayload } from './components/MockExamArena';
import { CertificateModal } from './components/CertificateModal';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Navbar } from './components/Navbar';
import { WorldMap } from './components/WorldMap';
import { loadLessonPack } from './data/curriculum/lessonLoader';
import { getCurriculumCatalog, loadQuizPack } from './data/curriculum/loader';
import { extractHanziCharacters } from './data/hanziVocab';
import { useEyeCareTimer } from './hooks/useEyeCareTimer';
import { useProfileStorage } from './hooks/useProfileStorage';
import type { LessonScript } from './types/lesson';
import type {
  ActiveTab,
  BattleMode,
  ExamPlan,
  FamilyRewardItem,
  Grade,
  PlayerProgress,
  Question,
  Semester,
  Stage,
  SubjectId,
  WrongReasonTag,
} from './types/quiz';

const BattleArena = lazy(() =>
  import('./components/BattleArena').then((m) => ({ default: m.BattleArena })),
);
const MockExamArena = lazy(() => import('./components/MockExamArena'));
const ExamReview = lazy(() => import('./components/ExamReview'));
const EyeCareModal = lazy(() => import('./components/EyeCareModal'));
const HanziPractice = lazy(() => import('./components/HanziPractice'));
const HeroShop = lazy(() => import('./components/HeroShop'));
const LessonPlayer = lazy(() => import('./components/LessonPlayer'));
const MathToolsModal = lazy(() => import('./components/MathToolsModal'));
const ParentWeeklyReportModal = lazy(
  () => import('./components/ParentWeeklyReportModal'),
);
const ProfileSelectorModal = lazy(
  () => import('./components/ProfileSelectorModal'),
);
const SiblingDuoArena = lazy(() => import('./components/SiblingDuoArena'));
const TeacherPanel = lazy(() => import('./components/TeacherPanel'));
const WrongBook = lazy(() => import('./components/WrongBook'));
import {
  BADGE_DEFINITIONS,
  findNewlyEarnedBadges,
  type BadgeDefinition,
} from './utils/badges';
import { recordDailyStudyActivity } from './utils/dailyStudy';
import { reviewFsrsCard } from './utils/fsrs';
import { resolveLessonForStage } from './utils/lessonSynthesizer';
import { playTap, playUnlock, setSoundEnabled } from './utils/sound';
import {
  decodeCustomStageFromHash,
  exportProgressJson,
  markProfileExported,
} from './utils/storage';

export function App() {
  const {
    activeProfileId,
    profiles,
    progress,
    setProgress,
    profileSelectorOpen,
    setProfileSelectorOpen,
    storageWarning,
    dismissStorageWarning,
    switchActiveProfile,
    createNewProfile,
    deleteExistingProfile,
    importProfileProgress,
  } = useProfileStorage();
  const [activeTab, setActiveTab] = useState<ActiveTab>('map');
  const [activeBattle, setActiveBattle] = useState<{
    stage: Stage;
    mode: BattleMode;
  } | null>(null);
  const [activeMockExam, setActiveMockExam] = useState<{
    stage: Stage;
    grade: Grade;
    semester: Semester;
    timeLimitSec?: number;
    submitted?: boolean;
  } | null>(null);
  const [activeLesson, setActiveLesson] = useState<{
    lesson: LessonScript;
    stage: Stage;
  } | null>(null);
  const [sharedStage, setSharedStage] = useState<Stage | null>(() =>
    typeof window !== 'undefined'
      ? decodeCustomStageFromHash(window.location.hash)
      : null,
  );
  const [certificateState, setCertificateState] = useState<{
    open: boolean;
    title: string;
    subtitle: string;
  }>({ open: false, title: '', subtitle: '' });
  const [recentBadges, setRecentBadges] = useState<BadgeDefinition[]>([]);
  const [hanziContext, setHanziContext] = useState<{
    chars: string[];
    title: string;
  } | null>(null);
  const [duoOpen, setDuoOpen] = useState(false);
  const [mathToolsOpen, setMathToolsOpen] = useState(false);
  const [weeklyReportOpen, setWeeklyReportOpen] = useState(false);
  const [fsrsClockTick, setFsrsClockTick] = useState(0);
  const [iosBackupNudgeDismissed, setIosBackupNudgeDismissed] = useState(() => {
    try {
      return window.localStorage.getItem('edu-quiz-ios-backup-nudge-dismissed') === '1';
    } catch {
      return false;
    }
  });
  const [navToast, setNavToast] = useState<string | null>(null);

  useEffect(() => {
    const tick = () => setFsrsClockTick((prev) => prev + 1);
    const intervalId = window.setInterval(tick, 60_000);
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') tick();
    };
    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      window.clearInterval(intervalId);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, []);
  const showIosBackupNudge = (() => {
    if (iosBackupNudgeDismissed || (progress.totalAnswered ?? 0) < 30) return false;
    if (typeof window === 'undefined' || typeof navigator === 'undefined') return false;
    const isIos = /iPad|iPhone|iPod/.test(navigator.userAgent);
    const isStandalone =
      window.matchMedia?.('(display-mode: standalone)').matches ||
      Boolean((navigator as Navigator & { standalone?: boolean }).standalone);
    return isIos && !isStandalone;
  })();
  const { eyeCareOpen, setEyeCareOpen } = useEyeCareTimer({
    enabled: progress.eyeCareEnabled !== false && !activeMockExam,
    resetKey: activeProfileId,
  });
  const prevBadgeIdsRef = useRef<Set<string>>(
    new Set(progress.unlockedBadgeIds ?? []),
  );

  useEffect(() => {
    const currentIds = progress.unlockedBadgeIds ?? [];
    const newlyAdded = currentIds.filter((id) => !prevBadgeIdsRef.current.has(id));
    prevBadgeIdsRef.current = new Set(currentIds);
    if (newlyAdded.length === 0) return;
    const defs = newlyAdded
      .map((id) => BADGE_DEFINITIONS.find((b) => b.id === id))
      .filter((b): b is BadgeDefinition => Boolean(b));
    if (defs.length === 0) return;
    playUnlock();
    setRecentBadges(defs);
  }, [progress.unlockedBadgeIds]);

  useEffect(() => {
    if (recentBadges.length === 0) return;
    const timer = window.setTimeout(() => {
      setRecentBadges([]);
    }, 4500);
    return () => window.clearTimeout(timer);
  }, [recentBadges]);

  useEffect(() => {
    if (!navToast) return;
    const timer = window.setTimeout(() => {
      setNavToast(null);
    }, 3500);
    return () => window.clearTimeout(timer);
  }, [navToast]);

  useEffect(() => {
    const handleHashChange = () => {
      const decoded = decodeCustomStageFromHash(window.location.hash);
      if (decoded) {
        setSharedStage(decoded);
      }
    };
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  const clearShareHash = () => {
    if (window.location.hash.includes('quiz=')) {
      window.history.replaceState(
        null,
        '',
        `${window.location.pathname}${window.location.search}`,
      );
    }
  };

  const handleAcceptSharedStage = (playImmediately: boolean) => {
    if (!sharedStage) return;
    playTap();
    setProgress((prev) => {
      const exists = prev.customStages.some((s) => s.id === sharedStage.id);
      if (exists) return prev;
      return {
        ...prev,
        customStages: [sharedStage, ...prev.customStages],
      };
    });
    if (playImmediately) {
      setActiveMockExam(null);
      setActiveLesson(null);
      setActiveBattle({ stage: sharedStage, mode: 'stage' });
    }
    setSharedStage(null);
    clearShareHash();
  };

  const handleToggleSound = () => {
    setProgress((prev) => {
      const nextEnabled = !prev.soundEnabled;
      setSoundEnabled(nextEnabled);
      if (nextEnabled) {
        playTap();
      }
      return { ...prev, soundEnabled: nextEnabled };
    });
  };

  const handleToggleFocusMode = useCallback(() => {
    playTap();
    setProgress((prev) => ({
      ...prev,
      focusMode: !prev.focusMode,
    }));
  }, []);

  const handleToggleSpeechSlow = useCallback(() => {
    playTap();
    setProgress((prev) => ({
      ...prev,
      speechRateMode: prev.speechRateMode === 'slow' ? 'normal' : 'slow',
    }));
  }, []);

  const handleToggleAutoRead = useCallback(() => {
    playTap();
    setProgress((prev) => ({
      ...prev,
      autoReadQuestion: !prev.autoReadQuestion,
    }));
  }, []);

  const handleToggleZhuyin = useCallback((currentEffective: boolean) => {
    playTap();
    setProgress((prev) => ({
      ...prev,
      showZhuyin: !currentEffective,
    }));
  }, []);

  const handleUpdatePreferences = useCallback(
    (
      patch: Partial<
        Pick<
          PlayerProgress,
          | 'focusMode'
          | 'speechRateMode'
          | 'autoReadQuestion'
          | 'lowerGradeNudgeDismissed'
          | 'showZhuyin'
          | 'lowerGradeSimpleHome'
        >
      >,
    ) => {
      setProgress((prev) => ({
        ...prev,
        ...patch,
      }));
    },
    [],
  );

  const handleSwitchProfile = useCallback(
    (profileId: string) => {
      playTap();
      const next = switchActiveProfile(profileId);
      prevBadgeIdsRef.current = new Set(next.unlockedBadgeIds ?? []);
      setRecentBadges([]);
      setActiveBattle(null);
      setActiveMockExam(null);
      setActiveLesson(null);
    },
    [switchActiveProfile],
  );

  const handleCreateProfile = useCallback(
    (nickname: string, defaultGrade?: Grade) => {
      playTap();
      const next = createNewProfile(nickname, defaultGrade);
      prevBadgeIdsRef.current = new Set(next.unlockedBadgeIds ?? []);
      setRecentBadges([]);
      setActiveBattle(null);
      setActiveMockExam(null);
      setActiveLesson(null);
    },
    [createNewProfile],
  );

  const handleDeleteProfile = useCallback(
    (profileId: string) => {
      playTap();
      const next = deleteExistingProfile(profileId);
      prevBadgeIdsRef.current = new Set(next.unlockedBadgeIds ?? []);
      setRecentBadges([]);
      setActiveBattle(null);
      setActiveMockExam(null);
      setActiveLesson(null);
    },
    [deleteExistingProfile],
  );

  const handleImportProgress = useCallback(
    (imported: PlayerProgress) => {
      playTap();
      prevBadgeIdsRef.current = new Set(imported.unlockedBadgeIds ?? []);
      setRecentBadges([]);
      importProfileProgress(imported);
      setActiveBattle(null);
      setActiveMockExam(null);
      setActiveLesson(null);
    },
    [importProfileProgress],
  );

  const handleAwardCoins = useCallback((amount: number) => {
    if (amount <= 0) return;
    setProgress((prev) => ({
      ...prev,
      coins: prev.coins + amount,
    }));
  }, []);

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
    [],
  );

  const handleDeleteCustomHanziList = useCallback((id: string) => {
    setProgress((prev) => ({
      ...prev,
      customHanziLists: (prev.customHanziLists ?? []).filter(
        (l) => l.id !== id,
      ),
    }));
  }, []);

  const handleUpdateExamPlan = useCallback((plan: ExamPlan | undefined) => {
    setProgress((prev) => ({
      ...prev,
      examPlan: plan,
    }));
  }, []);

  const handleToggleEyeCare = useCallback(() => {
    setProgress((prev) => ({
      ...prev,
      eyeCareEnabled: prev.eyeCareEnabled === false ? true : false,
    }));
  }, []);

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

  const handleOpenLessonForWrongQuestion = useCallback(
    async (
      subjectId: SubjectId,
      stageTitle?: string,
      sourceGrade?: Grade,
      sourceSemester?: Semester,
      sourceStageId?: string,
    ) => {
      if (subjectId === 'custom') return;
      const grade = sourceGrade ?? progress.selectedGrade ?? 5;
      const semester = sourceSemester ?? progress.selectedSemester ?? 1;
      const { academicYear } = getCurriculumCatalog();
      const pack = await loadQuizPack(academicYear, semester, grade, subjectId);
      const lessonPack = await loadLessonPack(
        academicYear,
        semester,
        grade,
        subjectId,
      );
      if (!pack || pack.stages.length === 0) return;
      const targetStage =
        (sourceStageId
          ? pack.stages.find((s) => s.id === sourceStageId)
          : undefined) ??
        (stageTitle ? pack.stages.find((s) => s.title === stageTitle) : undefined) ??
        pack.stages[0];
      const { lesson } = resolveLessonForStage(lessonPack, targetStage);
      setActiveMockExam(null);
      setActiveBattle(null);
      setActiveLesson({ lesson, stage: targetStage });
    },
    [progress.selectedGrade, progress.selectedSemester],
  );

  const markLessonCompleted = useCallback((lessonId: string) => {
    setProgress((prev) => {
      const prevIds = prev.completedLessonIds ?? [];
      const isNew = !prevIds.includes(lessonId);
      const dailyPatch = recordDailyStudyActivity(prev, {
        lessonCompleted: isNew,
      });
      if (!isNew) {
        return { ...prev, ...dailyPatch };
      }
      const nextProgress: PlayerProgress = {
        ...prev,
        ...dailyPatch,
        xp: prev.xp + 10,
        completedLessonIds: [...prevIds, lessonId],
      };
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
    });
  }, []);

  const handleFinishBattle = useCallback((result: BattleResult) => {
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

      const nextProgress: PlayerProgress = {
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
      };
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
    });
  }, []);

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
    [],
  );

  const handleFinishMockExam = useCallback((payload: MockExamFinishPayload) => {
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

      const nextHistory = [
        payload.record,
        ...(prev.mockExamHistory ?? []),
      ].slice(0, 30);

      const nextProgress: PlayerProgress = {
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
        mockExamHistory: nextHistory,
      };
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
    });
    setActiveMockExam((prev) => (prev ? { ...prev, submitted: true } : prev));
  }, []);

  const handleSetWrongReasonTag = useCallback(
    (questionId: string, tag: WrongReasonTag | undefined) => {
      setProgress((prev) => {
        const nextTags = { ...(prev.wrongReasonTags ?? {}) };
        if (tag) {
          nextTags[questionId] = tag;
        } else {
          delete nextTags[questionId];
        }
        return {
          ...prev,
          wrongReasonTags: nextTags,
        };
      });
    },
    [],
  );

  const handleSelectAvatar = (avatarId: string) => {
    setProgress((prev) => ({ ...prev, selectedAvatarId: avatarId }));
  };

  const handleUnlockAvatar = (avatarId: string, price: number) => {
    setProgress((prev) => {
      if (prev.unlockedAvatarIds.includes(avatarId) || prev.coins < price) {
        return prev;
      }
      const nextProgress: PlayerProgress = {
        ...prev,
        coins: prev.coins - price,
        unlockedAvatarIds: [...prev.unlockedAvatarIds, avatarId],
        selectedAvatarId: avatarId,
      };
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
    });
  };

  const handleUpdateNickname = (nickname: string) => {
    setProgress((prev) => ({ ...prev, nickname }));
  };

  const handleCompleteHanzi = useCallback((char: string) => {
    const now = new Date();
    setProgress((prev) => {
      const existing = prev.practicedHanzi?.[char];
      const isFirstTime = !existing;
      const dailyPatch = recordDailyStudyActivity(
        prev,
        { lessonCompleted: isFirstTime },
        now,
      );
      const nextProgress: PlayerProgress = {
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
      };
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
    });
  }, []);

  const handleRedeemFamilyReward = useCallback((reward: FamilyRewardItem) => {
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
  }, []);

  const handleMarkRewardUsed = useCallback((redeemedId: string) => {
    setProgress((prev) => ({
      ...prev,
      redeemedRewards: (prev.redeemedRewards ?? []).map((item) =>
        item.id === redeemedId ? { ...item, used: true } : item,
      ),
    }));
  }, []);

  const handleUpdateFamilyRewards = useCallback(
    (rewards: FamilyRewardItem[]) => {
      setProgress((prev) => ({
        ...prev,
        familyRewards: rewards,
      }));
    },
    [],
  );

  const handleReviewStageLesson = useCallback(async (stage: Stage) => {
    const ref = stage.curriculum;
    const pack =
      ref && stage.subjectId !== 'custom'
        ? await loadLessonPack(
            ref.academicYear,
            ref.semester,
            ref.grade,
            stage.subjectId,
          )
        : null;
    const { lesson } = resolveLessonForStage(pack, stage);
    setActiveMockExam(null);
    setActiveBattle(null);
    setActiveLesson({ lesson, stage });
  }, []);

  const handleUpdateParentPin = useCallback((pin: string | undefined) => {
    setProgress((prev) => ({
      ...prev,
      parentPin: pin,
    }));
  }, []);

  const handleMarkExported = useCallback(
    (exportedAt: string = new Date().toISOString()) => {
      markProfileExported(activeProfileId, exportedAt);
      setProgress((prev) => ({
        ...prev,
        lastExportedAt: exportedAt,
      }));
    },
    [activeProfileId, setProgress],
  );

  const handleExportBackup = useCallback(() => {
    const exportedAt = exportProgressJson(progress);
    handleMarkExported(exportedAt);
  }, [progress, handleMarkExported]);

  const handlePracticeStageHanzi = useCallback((stage: Stage) => {
    playTap();
    const combinedText = [
      stage.title,
      ...stage.questions.slice(0, 5).map((q) => q.options[q.answerIndex] ?? ''),
    ].join('');
    const chars = extractHanziCharacters(combinedText).slice(0, 12);
    setHanziContext({
      chars,
      title: stage.title,
    });
    setActiveTab('hanzi');
  }, []);

  const handleUpdateMapFilter = useCallback(
    (
      patch: Partial<
        Pick<
          PlayerProgress,
          'selectedView' | 'selectedGrade' | 'selectedSemester' | 'selectedSubject'
        >
      >,
    ) => {
      setProgress((prev) => ({ ...prev, ...patch }));
    },
    [],
  );

  const handleRemoveWrongId = (questionId: string) => {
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
  };

  const handleAddCustomStage = (stage: Stage) => {
    setProgress((prev) => ({
      ...prev,
      customStages: [stage, ...prev.customStages],
    }));
  };

  const handleDeleteCustomStage = (stageId: string) => {
    setProgress((prev) => ({
      ...prev,
      customStages: prev.customStages.filter((s) => s.id !== stageId),
    }));
  };

  const isOverlayOpen = Boolean(
    duoOpen ||
      mathToolsOpen ||
      weeklyReportOpen ||
      eyeCareOpen ||
      profileSelectorOpen ||
      certificateState.open,
  );

  const markProfileChosenSession = () => {
    if (typeof window === 'undefined') return;
    try {
      window.sessionStorage.setItem('edu_profile_chosen', '1');
    } catch {
      // ignore storage access failures in private browsing
    }
  };

  return (
    <div
      data-fsrs-tick={fsrsClockTick}
      className={`min-h-[100dvh] bg-amber-50 pb-12 ${
        (progress.selectedGrade ?? 5) <= 2 ? 'text-[17px]' : ''
      }`}
    >
      <Navbar
        progress={progress}
        activeTab={activeTab}
        profiles={profiles}
        activeProfileId={activeProfileId}
        inSession={Boolean(activeBattle || activeLesson || activeMockExam)}
        onChangeTab={(tab) => {
          if (
            activeMockExam &&
            !activeMockExam.submitted &&
            !window.confirm('段考模擬考作答中，確定要離開並放棄本次作答嗎？')
          ) {
            setNavToast('段考模擬考作答中，請先交卷或點擊考場內「離開考場」按鈕喔！');
            return;
          }
          playTap();
          setNavToast(null);
          setActiveBattle(null);
          setActiveMockExam(null);
          setActiveLesson(null);
          if (tab === 'hanzi') {
            setHanziContext(null);
          }
          setActiveTab(tab);
        }}
        onToggleSound={handleToggleSound}
        onToggleFocusMode={handleToggleFocusMode}
        onSwitchProfile={handleSwitchProfile}
        onCreateProfile={handleCreateProfile}
        onDeleteProfile={handleDeleteProfile}
        onOpenDuoMode={() => {
          if (activeMockExam && !activeMockExam.submitted) {
            setNavToast('段考模擬考作答中，請先交卷或離開考場再開啟對戰模式喔！');
            return;
          }
          playTap();
          setDuoOpen(true);
        }}
        onOpenMathTools={() => {
          playTap();
          setMathToolsOpen(true);
        }}
        onOpenWeeklyReport={() => {
          playTap();
          setWeeklyReportOpen(true);
        }}
        onOpenProfileSelector={() => {
          playTap();
          setProfileSelectorOpen(true);
        }}
      />

      {showIosBackupNudge && (
        <div className="mx-auto mt-3 max-w-6xl px-4 print:hidden">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-sky-200 bg-sky-50 px-4 py-2.5 text-xs font-bold text-sky-900">
            <span>
              📱 iOS Safari 提醒：已累積 {progress.totalAnswered} 題學習紀錄！建議點選瀏覽器「分享 → 加入主畫面」或使用「家長週報／同步碼」備份，避免 7 天未開啟被系統清除本機資料。
            </span>
            <button
              type="button"
              onClick={() => {
                setIosBackupNudgeDismissed(true);
                try {
                  window.localStorage.setItem('edu-quiz-ios-backup-nudge-dismissed', '1');
                } catch {
                  // ignore storage errors
                }
              }}
              className="min-h-[40px] shrink-0 rounded-xl border border-sky-300 bg-white px-3 py-1.5 text-xs font-black text-sky-800 hover:bg-sky-100"
            >
              知道了
            </button>
          </div>
        </div>
      )}

      {navToast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 left-1/2 z-50 w-[min(92vw,28rem)] -translate-x-1/2 print:hidden"
        >
          <div className="flex items-center justify-between gap-3 rounded-2xl border-2 border-amber-300 bg-slate-900/95 px-4 py-3 text-xs font-bold text-amber-100 shadow-lg sm:text-sm">
            <span>🔒 {navToast}</span>
            <button
              type="button"
              onClick={() => setNavToast(null)}
              aria-label="關閉提示"
              className="rounded-lg p-1 text-amber-200 hover:bg-white/10"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {storageWarning && (
        <div className="mx-auto mt-3 max-w-4xl px-4 print:hidden">
          <div className="flex items-center justify-between gap-3 rounded-2xl border-2 border-rose-300 bg-rose-50 px-4 py-2.5 text-xs font-bold text-rose-800 shadow-xs sm:text-sm">
            <span>⚠️ {storageWarning}</span>
            <button
              type="button"
              onClick={dismissStorageWarning}
              aria-label="關閉儲存警告"
              className="rounded-lg p-1 text-rose-600 hover:bg-rose-100"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {recentBadges.length > 0 && (
        <div className="mx-auto mt-3 max-w-4xl px-4 print:hidden">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border-2 border-violet-300 bg-gradient-to-r from-violet-50 to-amber-50 px-4 py-3 shadow-sm">
            <div className="flex items-center gap-2.5 text-sm font-black text-slate-800">
              <span className="text-xl">{recentBadges[0].emoji}</span>
              <span>
                🎉 恭喜解鎖新徽章：
                {recentBadges
                  .map((b) => `「${b.title}」(+${b.rewardCoins} 金幣)`)
                  .join('、')}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setRecentBadges([])}
              aria-label="關閉徽章通知"
              className="rounded-lg p-1 text-slate-500 hover:bg-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {sharedStage && !activeBattle && !activeLesson && !activeMockExam && (
        <div className="mx-auto mt-4 max-w-4xl px-4 print:hidden">
          <div className="animate-pop-in flex flex-wrap items-center justify-between gap-3 rounded-2xl border-2 border-amber-400 bg-gradient-to-r from-amber-100 to-yellow-100 px-4 py-3 shadow-sm">
            <div className="flex items-center gap-2.5">
              <Sparkles className="h-5 w-5 shrink-0 text-amber-600" />
              <div className="text-sm font-bold text-slate-800">
                收到老師分享的專屬測驗：「
                <span className="font-black text-amber-900">
                  {sharedStage.title}
                </span>
                」（共 {sharedStage.questions.length} 題）
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => handleAcceptSharedStage(true)}
                className="btn-3d rounded-xl bg-amber-400 px-3.5 py-1.5 text-xs font-black text-slate-900 shadow-[0_2px_0_#d97706] hover:bg-amber-300"
              >
                儲存並立即開戰
              </button>
              <button
                type="button"
                onClick={() => handleAcceptSharedStage(false)}
                className="rounded-xl bg-white px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-amber-50"
              >
                先加入關卡列表
              </button>
              <button
                type="button"
                onClick={() => {
                  setSharedStage(null);
                  clearShareHash();
                }}
                aria-label="關閉分享提示"
                className="rounded-lg p-1 text-slate-500 hover:bg-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      <ErrorBoundary>
        <main
          className={
            certificateState.open || weeklyReportOpen ? 'print:hidden' : undefined
          }
        >
          {activeMockExam ? (
            <Suspense
              fallback={
                <div className="mx-auto max-w-2xl px-4 py-12 text-center text-sm font-black text-slate-600">
                  正在準備真實段考考場...
                </div>
              }
            >
              <MockExamArena
                key={activeMockExam.stage.id}
                stage={activeMockExam.stage}
                grade={activeMockExam.grade}
                semester={activeMockExam.semester}
                timeLimitSec={activeMockExam.timeLimitSec}
                previousRecord={(progress.mockExamHistory ?? []).find(
                  (r) =>
                    r.subjectId === activeMockExam.stage.subjectId &&
                    r.grade === activeMockExam.grade &&
                    r.semester === activeMockExam.semester,
                )}
                speechSlowMode={progress.speechRateMode === 'slow'}
                onFinishExam={handleFinishMockExam}
                onRetryWrongOnly={(wrongQs) => {
                  setActiveMockExam({
                    ...activeMockExam,
                    stage: {
                      ...activeMockExam.stage,
                      id: `exam-retry-${Date.now()}`,
                      title: `${activeMockExam.stage.title}（錯題重考）`,
                      questions: wrongQs,
                    },
                    timeLimitSec: undefined,
                    submitted: false,
                  });
                }}
                onOpenUnitLesson={(stageTitle, sourceStageId) => {
                  void handleOpenLessonForWrongQuestion(
                    activeMockExam.stage.subjectId,
                    stageTitle,
                    activeMockExam.grade,
                    activeMockExam.semester,
                    sourceStageId,
                  );
                }}
                onExit={() => setActiveMockExam(null)}
              />
            </Suspense>
          ) : activeBattle ? (
            <Suspense
              fallback={
                <div className="mx-auto max-w-2xl px-4 py-12 text-center text-sm font-black text-slate-600">
                  正在準備冒險對戰關卡...
                </div>
              }
            >
              <BattleArena
                key={activeBattle.stage.id}
                stage={activeBattle.stage}
                selectedAvatarId={progress.selectedAvatarId}
                currentXp={progress.xp}
                previousStars={progress.stageStars[activeBattle.stage.id]}
                battleMode={activeBattle.mode}
                isWrongReviewMode={activeBattle.mode === 'wrong-review'}
                focusMode={Boolean(progress.focusMode)}
                speechSlowMode={progress.speechRateMode === 'slow'}
                autoReadQuestion={Boolean(progress.autoReadQuestion)}
                showZhuyin={
                  progress.showZhuyin !== undefined
                    ? progress.showZhuyin
                    : (activeBattle.stage.curriculum?.grade ??
                        progress.selectedGrade ??
                        5) === 1
                }
                isOverlayOpen={isOverlayOpen}
                onToggleFocusMode={handleToggleFocusMode}
                onToggleSpeechSlow={handleToggleSpeechSlow}
                onToggleAutoRead={handleToggleAutoRead}
                onToggleZhuyin={() => {
                  const g =
                    activeBattle.stage.curriculum?.grade ??
                    progress.selectedGrade ??
                    5;
                  const eff =
                    progress.showZhuyin !== undefined
                      ? progress.showZhuyin
                      : g === 1;
                  handleToggleZhuyin(eff);
                }}
                onReviewLesson={
                  activeBattle.stage.subjectId !== 'custom'
                    ? () => {
                        void handleReviewStageLesson(activeBattle.stage);
                      }
                    : undefined
                }
                onOpenCertificate={() =>
                  setCertificateState({
                    open: true,
                    title: `成功通關「${activeBattle.stage.title}」`,
                    subtitle: '完成關卡挑戰，持續累積學習能量！',
                  })
                }
                onFinishBattle={handleFinishBattle}
                onRetreatWithWrongs={handleRetreatWithWrongs}
                onExit={() => setActiveBattle(null)}
              />
            </Suspense>
          ) : activeLesson ? (
            <Suspense
              fallback={
                <div className="mx-auto max-w-2xl px-4 py-12 text-center text-sm font-black text-slate-600">
                  正在載入微課程內容...
                </div>
              }
            >
              <LessonPlayer
                key={activeLesson.lesson.lessonId}
                lesson={activeLesson.lesson}
                stage={activeLesson.stage}
                alreadyCompleted={Boolean(
                  progress.completedLessonIds?.includes(
                    activeLesson.lesson.lessonId,
                  ),
                )}
                focusMode={Boolean(progress.focusMode)}
                speechSlowMode={progress.speechRateMode === 'slow'}
                autoReadQuestion={Boolean(progress.autoReadQuestion)}
                showZhuyin={
                  progress.showZhuyin !== undefined
                    ? progress.showZhuyin
                    : (activeLesson.stage.curriculum?.grade ??
                        progress.selectedGrade ??
                        5) === 1
                }
                onToggleSpeechSlow={handleToggleSpeechSlow}
                onToggleAutoRead={handleToggleAutoRead}
                onToggleZhuyin={() => {
                  const g =
                    activeLesson.stage.curriculum?.grade ??
                    progress.selectedGrade ??
                    5;
                  const eff =
                    progress.showZhuyin !== undefined
                      ? progress.showZhuyin
                      : g === 1;
                  handleToggleZhuyin(eff);
                }}
                onCompleteAndStartQuiz={() => {
                  markLessonCompleted(activeLesson.lesson.lessonId);
                  const targetStage = activeLesson.stage;
                  setActiveLesson(null);
                  setActiveBattle({ stage: targetStage, mode: 'stage' });
                }}
                onCompleteAndExit={() => {
                  markLessonCompleted(activeLesson.lesson.lessonId);
                  setActiveLesson(null);
                }}
                onSkipToQuizWithoutReward={() => {
                  const targetStage = activeLesson.stage;
                  setActiveLesson(null);
                  setActiveBattle({ stage: targetStage, mode: 'stage' });
                }}
                onExit={() => setActiveLesson(null)}
              />
            </Suspense>
          ) : activeTab === 'map' ? (
            <WorldMap
              progress={progress}
              profiles={profiles}
              onStartStage={(stage) => {
                playTap();
                setActiveBattle({ stage, mode: 'stage' });
              }}
              onStartLesson={(lesson, stage) => {
                playTap();
                setActiveLesson({ lesson, stage });
              }}
              onPracticeHanzi={handlePracticeStageHanzi}
              onGoWrongBook={() => {
                playTap();
                setActiveTab('wrong');
              }}
              onGoExamReview={() => {
                playTap();
                setActiveTab('exam');
              }}
              onGoHanzi={() => {
                playTap();
                setHanziContext(null);
                setActiveTab('hanzi');
              }}
              onGoShop={() => {
                playTap();
                setActiveTab('shop');
              }}
              onOpenDuoMode={() => {
                playTap();
                setDuoOpen(true);
              }}
              onOpenMathTools={() => {
                playTap();
                setMathToolsOpen(true);
              }}
              onOpenWeeklyReport={() => {
                playTap();
                setWeeklyReportOpen(true);
              }}
              onOpenCertificate={() =>
                setCertificateState({
                  open: true,
                  title: `達成今日學習目標（連續 ${progress.studyStreakDays ?? 1} 天）`,
                  subtitle: '每天穩穩進步一點點，就是最棒的冒險家！',
                })
              }
              onGoTeacher={() => {
                playTap();
                setActiveTab('teacher');
              }}
              onUpdateDailyGoal={(goal) => {
                setProgress((prev) => ({ ...prev, dailyGoalQuestions: goal }));
              }}
              onUpdatePreferences={handleUpdatePreferences}
              onUpdateMapFilter={handleUpdateMapFilter}
            />
          ) : activeTab === 'hanzi' ? (
            <Suspense
              fallback={
                <div className="mx-auto max-w-2xl px-4 py-12 text-center text-sm font-black text-slate-600">
                  正在載入平板手寫國字練字坊...
                </div>
              }
            >
              <HanziPractice
                key={activeProfileId}
                progress={progress}
                initialChars={hanziContext?.chars}
                initialTitle={hanziContext?.title}
                onCompleteHanzi={handleCompleteHanzi}
                onSaveCustomList={handleSaveCustomHanziList}
                onDeleteCustomList={handleDeleteCustomHanziList}
              />
            </Suspense>
          ) : activeTab === 'exam' ? (
            <Suspense
              fallback={
                <div className="mx-auto max-w-2xl px-4 py-12 text-center text-sm font-black text-slate-600">
                  正在載入考前重點複習...
                </div>
              }
            >
              <ExamReview
                key={activeProfileId}
                progress={progress}
                onStartMockExam={(mockStage) => {
                  playTap();
                  setActiveBattle({ stage: mockStage, mode: 'mock-exam' });
                }}
                onStartRealMockExam={(mockStage, examGrade, examSemester, timeLimitSec) => {
                  playTap();
                  setActiveMockExam({
                    stage: mockStage,
                    grade: examGrade,
                    semester: examSemester,
                    timeLimitSec,
                  });
                }}
                onStartStage={(stage) => {
                  playTap();
                  setActiveBattle({ stage, mode: 'stage' });
                }}
                onStartLesson={(lesson, stage) => {
                  playTap();
                  setActiveLesson({ lesson, stage });
                }}
                onUpdateExamPlan={handleUpdateExamPlan}
                onUpdateMapFilter={handleUpdateMapFilter}
              />
            </Suspense>
          ) : activeTab === 'wrong' ? (
            <Suspense
              fallback={
                <div className="mx-auto max-w-2xl px-4 py-12 text-center text-sm font-black text-slate-600">
                  正在載入記憶樹錯題本...
                </div>
              }
            >
              <WrongBook
                key={activeProfileId}
                progress={progress}
                onRemoveWrongId={handleRemoveWrongId}
                onSetWrongReasonTag={handleSetWrongReasonTag}
                onStartWrongReview={(reviewStage) =>
                  setActiveBattle({ stage: reviewStage, mode: 'wrong-review' })
                }
                onOpenLessonForQuestion={(
                  subjectId,
                  stageTitle,
                  sourceGrade,
                  sourceSemester,
                  sourceStageId,
                ) => {
                  void handleOpenLessonForWrongQuestion(
                    subjectId,
                    stageTitle,
                    sourceGrade,
                    sourceSemester,
                    sourceStageId,
                  );
                }}
              />
            </Suspense>
          ) : activeTab === 'shop' ? (
            <Suspense
              fallback={
                <div className="mx-auto max-w-2xl px-4 py-12 text-center text-sm font-black text-slate-600">
                  正在載入英雄商店...
                </div>
              }
            >
              <HeroShop
                key={activeProfileId}
                progress={progress}
                onSelectAvatar={handleSelectAvatar}
                onUnlockAvatar={handleUnlockAvatar}
                onUpdateNickname={handleUpdateNickname}
                onRedeemFamilyReward={handleRedeemFamilyReward}
                onMarkRewardUsed={handleMarkRewardUsed}
                onUpdateFamilyRewards={handleUpdateFamilyRewards}
                onUpdateParentPin={handleUpdateParentPin}
                onToggleEyeCare={handleToggleEyeCare}
                onUpdateDefaultGrade={handleUpdateDefaultGrade}
                onImportProgress={handleImportProgress}
                onExportBackup={handleExportBackup}
                onMarkExported={handleMarkExported}
              />
            </Suspense>
          ) : (
            <Suspense
              fallback={
                <div className="mx-auto max-w-2xl px-4 py-12 text-center text-sm font-black text-slate-600">
                  正在載入老師出題專區...
                </div>
              }
            >
              <TeacherPanel
                key={activeProfileId}
                progress={progress}
                onAddCustomStage={handleAddCustomStage}
                onDeleteCustomStage={handleDeleteCustomStage}
                onImportProgress={handleImportProgress}
                onUpdateParentPin={handleUpdateParentPin}
                onExportBackup={handleExportBackup}
                onStartStage={(stage) =>
                  setActiveBattle({ stage, mode: 'stage' })
                }
              />
            </Suspense>
          )}
        </main>
      </ErrorBoundary>

      <CertificateModal
        open={certificateState.open}
        nickname={progress.nickname}
        achievementTitle={certificateState.title}
        subtitle={certificateState.subtitle}
        onClose={() =>
          setCertificateState((prev) => ({ ...prev, open: false }))
        }
      />

      <Suspense
        fallback={
          duoOpen || mathToolsOpen || weeklyReportOpen || eyeCareOpen ? (
            <div
              role="status"
              aria-live="polite"
              className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 backdrop-blur-xs"
            >
              <div className="flex items-center gap-3 rounded-2xl border-2 border-violet-200 bg-white px-5 py-4 text-sm font-black text-slate-800 shadow-xl">
                <span className="h-5 w-5 animate-spin rounded-full border-2 border-violet-500 border-t-transparent" />
                <span>
                  {duoOpen
                    ? '載入雙人對戰模式中⋯'
                    : mathToolsOpen
                      ? '載入數學教具中⋯'
                      : weeklyReportOpen
                        ? '載入家長學習週報中⋯'
                        : '載入護眼提醒中⋯'}
                </span>
              </div>
            </div>
          ) : null
        }
      >
        {weeklyReportOpen && (
          <ParentWeeklyReportModal
            open={weeklyReportOpen}
            progress={progress}
            profileMeta={profiles.find((p) => p.id === activeProfileId)}
            onExportBackup={handleExportBackup}
            onClose={() => setWeeklyReportOpen(false)}
            onGoToWrongBook={() => {
              setActiveBattle(null);
              setActiveLesson(null);
              setActiveMockExam(null);
              setActiveTab('wrong');
            }}
            onJumpToWeakUnit={() => {
              setActiveBattle(null);
              setActiveLesson(null);
              setActiveMockExam(null);
              setActiveTab('wrong');
            }}
          />
        )}
        {duoOpen && (
          <SiblingDuoArena
            open={duoOpen}
            profiles={profiles}
            defaultGradeA={
              profiles.find((p) => (p.defaultGrade ?? 0) >= 3)?.defaultGrade ?? 5
            }
            defaultGradeB={
              profiles.find((p) => (p.defaultGrade ?? 9) <= 2)?.defaultGrade ?? 2
            }
            defaultNameA={
              profiles.find((p) => (p.defaultGrade ?? 0) >= 3)?.nickname ?? '大寶'
            }
            defaultNameB={
              profiles.find((p) => (p.defaultGrade ?? 9) <= 2)?.nickname ?? '二寶'
            }
            onAwardCoins={handleAwardCoins}
            onClose={() => {
              setDuoOpen(false);
              setActiveBattle(null);
              setActiveLesson(null);
              if (activeMockExam?.submitted) {
                setActiveMockExam(null);
              }
              setActiveTab('map');
            }}
          />
        )}
        {mathToolsOpen && (
          <MathToolsModal
            open={mathToolsOpen}
            onAwardCoins={handleAwardCoins}
            onClose={() => setMathToolsOpen(false)}
          />
        )}
        {eyeCareOpen && (
          <EyeCareModal
            open={eyeCareOpen}
            onComplete={(coins) => {
              handleAwardCoins(coins);
              setEyeCareOpen(false);
            }}
            onSkip={() => setEyeCareOpen(false)}
          />
        )}
        {profileSelectorOpen && (
          <ProfileSelectorModal
            open={profileSelectorOpen}
            profiles={profiles}
            activeProfileId={activeProfileId}
            onSelectProfile={(id) => {
              markProfileChosenSession();
              handleSwitchProfile(id);
            }}
            onCreateProfile={(name, grade) => {
              markProfileChosenSession();
              handleCreateProfile(name, grade);
            }}
            onClose={() => {
              markProfileChosenSession();
              setProfileSelectorOpen(false);
            }}
          />
        )}
      </Suspense>
      <footer className="mt-8 pb-6 text-center text-xs font-medium text-slate-400 print:hidden">
        知識大冒險 EduQuiz Play · {typeof __SW_VERSION__ !== 'undefined' ? __SW_VERSION__ : 'v21'} ({typeof __APP_VERSION__ !== 'undefined' ? __APP_VERSION__ : 'dev'})
      </footer>
    </div>
  );
}

export default App;
