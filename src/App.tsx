import { useCallback, useEffect, useRef, useState } from 'react';
import { AppBanners } from './components/app/AppBanners';
import { AppModalManager } from './components/app/AppModalManager';
import { AppViewRouter } from './components/app/AppViewRouter';
import type {
  ActiveBattleState,
  ActiveLessonState,
  ActiveMockExamState,
  CertificateState,
  HanziContextState,
} from './components/app/appTypes';
import { ErrorBoundary } from './components/ErrorBoundary';
import { InteractivePracticeModal } from './components/InteractivePracticeModal';
import { LegalAttributionModal } from './components/LegalAttributionModal';
import { MascotCompanion } from './components/MascotCompanion';
import { Navbar } from './components/Navbar';
import { ParentCenterModal } from './components/ParentCenterModal';
import { ParentGateModal } from './components/ParentGateModal';
import { PwaUpdateBanner } from './components/PwaUpdateBanner';
import { StudyGuideDrawer } from './components/study-guide/StudyGuideDrawer';
import { loadLessonPack } from './data/curriculum/lessonLoader';
import { getCurriculumCatalog, loadQuizPack } from './data/curriculum/loader';
import {
  findStudyGuideForUnit,
  loadStudyNotePack,
} from './data/curriculum/studyNoteLoader';
import { extractHanziCharacters } from './data/hanziVocab';
import { resolvePetStage, type CosmeticSlot } from './data/mascotCosmetics';
import { useEyeCareTimer } from './hooks/useEyeCareTimer';
import { useLearningActions } from './hooks/useLearningActions';
import { useProfileStorage } from './hooks/useProfileStorage';
import type { AdventureNode, AdventureRunState } from './types/adventure';
import type { LessonScript } from './types/lesson';
import type {
  ActiveTab,
  Grade,
  PlayerProgress,
  Semester,
  Stage,
  SubjectId,
} from './types/quiz';
import type { UnitStudyGuide } from './types/studyNote';
import { applyNodeOutcome, generateUnitRun } from './utils/adventurePathEngine';
import { BADGE_DEFINITIONS, type BadgeDefinition } from './utils/badges';
import { getLocalDateKey, recomputeStudyStreak } from './utils/dailyStudy';
import { resolveHomeMode } from './utils/homeMode';
import { applyNewBadges } from './utils/learningMutations';
import { resolveLessonForStage } from './utils/lessonSynthesizer';
import {
  trackCosmeticBought,
  trackDailyOpen,
  trackPetFed,
  trackTaskCompleted,
} from './utils/localAnalytics';
import { playTap, playUnlock, setBgmFocusMuted, setBgmMood } from './utils/sound';
import { isSpeechSupported } from './utils/speech';
import { decodeCustomStageFromHash } from './utils/storage';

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
  const [activeBattle, setActiveBattle] = useState<ActiveBattleState | null>(null);
  const [activeMockExam, setActiveMockExam] =
    useState<ActiveMockExamState | null>(null);
  const [activeLesson, setActiveLesson] = useState<ActiveLessonState | null>(null);
  const [activeAdventure, setActiveAdventure] = useState<{
    stage: Stage;
    run: AdventureRunState;
    battleNodeIndex?: number;
  } | null>(null);
  const [encyclopediaOpen, setEncyclopediaOpen] = useState(false);
  const [sharedStage, setSharedStage] = useState<Stage | null>(() =>
    typeof window !== 'undefined'
      ? decodeCustomStageFromHash(window.location.hash)
      : null,
  );
  const [certificateState, setCertificateState] = useState<CertificateState>({
    open: false,
    title: '',
    subtitle: '',
  });
  const [recentBadges, setRecentBadges] = useState<BadgeDefinition[]>([]);
  const [hanziContext, setHanziContext] = useState<HanziContextState | null>(null);
  const [studyGuideInitialUnitId, setStudyGuideInitialUnitId] = useState<
    string | null
  >(null);
  const [wrongGuideDrawer, setWrongGuideDrawer] = useState<{
    open: boolean;
    loading: boolean;
    stageTitle: string;
    grade?: number;
    studyGuide: UnitStudyGuide | null;
    lesson: LessonScript | null;
    highlightNoteId?: string;
    activeSteps: Record<string, number>;
  }>({
    open: false,
    loading: false,
    stageTitle: '',
    studyGuide: null,
    lesson: null,
    activeSteps: {},
  });
  const [duoOpen, setDuoOpen] = useState(false);
  const [mathToolsOpen, setMathToolsOpen] = useState(false);
  const [interactivePracticeOpen, setInteractivePracticeOpen] = useState(false);
  const [weeklyReportOpen, setWeeklyReportOpen] = useState(false);
  const [weeklyReportGateOpen, setWeeklyReportGateOpen] = useState(false);
  const [parentCenterOpen, setParentCenterOpen] = useState(false);
  const [teacherGateOpen, setTeacherGateOpen] = useState(false);
  const [legalModalOpen, setLegalModalOpen] = useState(false);
  const [fsrsClockTick, setFsrsClockTick] = useState(0);
  const [iosBackupNudgeDismissed, setIosBackupNudgeDismissed] = useState(() => {
    try {
      return (
        window.localStorage.getItem('edu-quiz-ios-backup-nudge-dismissed') === '1'
      );
    } catch {
      return false;
    }
  });
  const [navToast, setNavToast] = useState<string | null>(null);

  const onMockExamSubmitted = useCallback(() => {
    setActiveMockExam((prev) => (prev ? { ...prev, submitted: true } : prev));
  }, []);

  const actions = useLearningActions({
    activeProfileId,
    progress,
    setProgress,
    onMockExamSubmitted,
  });

  useEffect(() => {
    trackDailyOpen();
  }, []);

  useEffect(() => {
    document.documentElement.dataset.fontScale = progress.fontScale ?? 'md';
    document.documentElement.dataset.roundedFont = progress.roundedFont
      ? 'true'
      : 'false';
  }, [progress.fontScale, progress.roundedFont]);

  useEffect(() => {
    setBgmMood(activeBattle ? 'battle' : 'home');
  }, [activeBattle]);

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
    if (iosBackupNudgeDismissed || (progress.totalAnswered ?? 0) < 30) {
      return false;
    }
    if (typeof window === 'undefined' || typeof navigator === 'undefined') {
      return false;
    }
    const isIos = /iPad|iPhone|iPod/.test(navigator.userAgent);
    const isStandalone =
      window.matchMedia?.('(display-mode: standalone)').matches ||
      Boolean((navigator as Navigator & { standalone?: boolean }).standalone);
    return isIos && !isStandalone;
  })();

  const { eyeCareOpen, setEyeCareOpen } = useEyeCareTimer({
    enabled: progress.eyeCareEnabled !== false,
    paused: Boolean(activeMockExam || activeBattle),
    resetKey: activeProfileId,
    intervalSeconds: (progress.eyeCareIntervalMinutes ?? 25) * 60,
  });

  useEffect(() => {
    setBgmFocusMuted(Boolean(progress.focusMode));
  }, [progress.focusMode]);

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
    const timer = window.setTimeout(() => setRecentBadges([]), 4500);
    return () => window.clearTimeout(timer);
  }, [recentBadges]);

  useEffect(() => {
    if (!navToast) return;
    const timer = window.setTimeout(() => setNavToast(null), 3500);
    return () => window.clearTimeout(timer);
  }, [navToast]);

  useEffect(() => {
    const handleHashChange = () => {
      const decoded = decodeCustomStageFromHash(window.location.hash);
      if (decoded) setSharedStage(decoded);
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

  const resetActiveSessions = useCallback(() => {
    setActiveBattle(null);
    setActiveMockExam(null);
    setActiveLesson(null);
  }, []);

  const handleAcceptSharedStage = (playImmediately: boolean) => {
    if (!sharedStage) return;
    playTap();
    setProgress((prev) => {
      if (prev.customStages.some((s) => s.id === sharedStage.id)) return prev;
      return { ...prev, customStages: [sharedStage, ...prev.customStages] };
    });
    if (playImmediately) {
      setActiveMockExam(null);
      setActiveLesson(null);
      setActiveBattle({ stage: sharedStage, mode: 'stage' });
    }
    setSharedStage(null);
    clearShareHash();
  };

  const handleSwitchProfile = useCallback(
    (profileId: string) => {
      playTap();
      const next = switchActiveProfile(profileId);
      prevBadgeIdsRef.current = new Set(next.unlockedBadgeIds ?? []);
      setRecentBadges([]);
      resetActiveSessions();
    },
    [resetActiveSessions, switchActiveProfile],
  );

  const handleCreateProfile = useCallback(
    (nickname: string, defaultGrade?: Grade) => {
      playTap();
      const next = createNewProfile(nickname, defaultGrade);
      prevBadgeIdsRef.current = new Set(next.unlockedBadgeIds ?? []);
      setRecentBadges([]);
      resetActiveSessions();
    },
    [createNewProfile, resetActiveSessions],
  );

  const handleDeleteProfile = useCallback(
    (profileId: string) => {
      playTap();
      const next = deleteExistingProfile(profileId);
      prevBadgeIdsRef.current = new Set(next.unlockedBadgeIds ?? []);
      setRecentBadges([]);
      resetActiveSessions();
    },
    [deleteExistingProfile, resetActiveSessions],
  );

  const handleImportProgress = useCallback(
    (imported: PlayerProgress) => {
      playTap();
      prevBadgeIdsRef.current = new Set(imported.unlockedBadgeIds ?? []);
      setRecentBadges([]);
      importProfileProgress(imported);
      resetActiveSessions();
    },
    [importProfileProgress, resetActiveSessions],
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
        (stageTitle
          ? pack.stages.find((s) => s.title === stageTitle)
          : undefined) ??
        pack.stages[0];
      const { lesson } = resolveLessonForStage(lessonPack, targetStage);
      setActiveMockExam(null);
      setActiveBattle(null);
      setActiveLesson({ lesson, stage: targetStage });
    },
    [progress.selectedGrade, progress.selectedSemester],
  );

  const handleOpenStudyGuideForWrongQuestion = useCallback(
    async (
      subjectId: SubjectId,
      stageTitle?: string,
      sourceGrade?: Grade,
      sourceSemester?: Semester,
      sourceStageId?: string,
      tags?: string[],
    ) => {
      if (subjectId === 'custom') return;
      const grade = sourceGrade ?? progress.selectedGrade ?? 5;
      const semester = sourceSemester ?? progress.selectedSemester ?? 1;
      const { academicYear } = getCurriculumCatalog();
      setWrongGuideDrawer({
        open: true,
        loading: true,
        stageTitle: stageTitle || '單元重點',
        grade,
        studyGuide: null,
        lesson: null,
        activeSteps: {},
      });

      const [notePack, lessonPack, quizPack] = await Promise.all([
        loadStudyNotePack(academicYear, semester, grade, subjectId).catch(() => null),
        loadLessonPack(academicYear, semester, grade, subjectId).catch(() => null),
        loadQuizPack(academicYear, semester, grade, subjectId).catch(() => null),
      ]);

      const targetStage =
        (sourceStageId
          ? quizPack?.stages.find((s) => s.id === sourceStageId)
          : undefined) ??
        (stageTitle
          ? quizPack?.stages.find((s) => s.title === stageTitle)
          : undefined) ??
        quizPack?.stages[0];

      const unitId = sourceStageId ?? targetStage?.id ?? '';
      const guide = unitId ? findStudyGuideForUnit(notePack, unitId) : null;
      const lesson = targetStage
        ? resolveLessonForStage(lessonPack, targetStage).lesson
        : null;
      const highlightNoteId =
        guide && tags && tags.length > 0
          ? guide.cards.find(
              (c) =>
                c.type === 'trap_contrast' ||
                (c.linkedQuestionTags ?? []).some((t) => tags.includes(t)),
            )?.noteId
          : guide?.cards.find((c) => c.type === 'trap_contrast')?.noteId;

      setWrongGuideDrawer({
        open: true,
        loading: false,
        stageTitle: targetStage?.title || stageTitle || guide?.title || '單元重點',
        grade,
        studyGuide: guide,
        lesson,
        highlightNoteId,
        activeSteps: {},
      });
    },
    [progress.selectedGrade, progress.selectedSemester],
  );

  const handleOpenStudyGuideForStage = useCallback(
    (stage: Stage, highlight?: string) => {
      if (stage.subjectId === 'custom') return;
      playTap();
      const ref = stage.curriculum;
      if (ref) {
        actions.handleUpdateMapFilter({
          selectedGrade: ref.grade,
          selectedSemester: ref.semester,
          selectedSubject: stage.subjectId,
        });
      }
      if (typeof window !== 'undefined') {
        const sp = new URLSearchParams();
        if (ref?.grade) sp.set('grade', String(ref.grade));
        if (ref?.semester) sp.set('sem', String(ref.semester));
        sp.set('subject', stage.subjectId);
        sp.set('unit', stage.id);
        if (highlight) sp.set('highlight', highlight);
        window.history.replaceState(null, '', `#study-guide?${sp.toString()}`);
      }
      setStudyGuideInitialUnitId(stage.id);
      setActiveTab('study-guide');
    },
    [actions],
  );

  useEffect(() => {
    const syncHashTab = () => {
      if (window.location.hash.startsWith('#study-guide')) {
        setActiveTab('study-guide');
      }
    };
    syncHashTab();
    window.addEventListener('hashchange', syncHashTab);
    return () => window.removeEventListener('hashchange', syncHashTab);
  }, []);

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

  const handlePracticeStageHanzi = useCallback((stage: Stage) => {
    playTap();
    const combinedText = [
      stage.title,
      ...stage.questions.slice(0, 5).map((q) => q.options[q.answerIndex] ?? ''),
    ].join('');
    setHanziContext({
      chars: extractHanziCharacters(combinedText).slice(0, 12),
      title: stage.title,
    });
    setActiveTab('hanzi');
  }, []);

  const handlePracticeHanziChar = useCallback((char: string) => {
    setHanziContext({ chars: [char], title: `單字筆順：${char}` });
    setActiveTab('hanzi');
  }, []);

  const markProfileChosenSession = () => {
    if (typeof window === 'undefined') return;
    try {
      window.sessionStorage.setItem('edu_profile_chosen', '1');
    } catch {
      // ignore storage access failures in private browsing
    }
  };

  const guardExamLeave = (): boolean => {
    if (
      activeMockExam &&
      !activeMockExam.submitted &&
      !window.confirm('段考模擬考作答中，確定要離開並放棄本次作答嗎？')
    ) {
      setNavToast('段考模擬考作答中，請先交卷或點擊考場內「離開考場」按鈕喔！');
      return false;
    }
    return true;
  };

  const inSession = Boolean(activeBattle || activeLesson || activeMockExam);
  const isOverlayOpen = Boolean(
    duoOpen ||
      mathToolsOpen ||
      weeklyReportOpen ||
      parentCenterOpen ||
      teacherGateOpen ||
      legalModalOpen ||
      wrongGuideDrawer.open ||
      eyeCareOpen ||
      profileSelectorOpen ||
      certificateState.open,
  );
  const isLowerGrade = (progress.selectedGrade ?? 5) <= 2;

  return (
    <div
      data-fsrs-tick={fsrsClockTick}
      data-grade-band={isLowerGrade ? 'lower' : 'upper'}
      className={`min-h-[100dvh] bg-[var(--surface-canvas,#faf8f4)] pb-12 ${
        isLowerGrade ? 'text-[17px]' : ''
      }`}
    >
      <Navbar
        progress={progress}
        activeTab={activeTab}
        profiles={profiles}
        activeProfileId={activeProfileId}
        inSession={inSession}
        onChangeTab={(tab) => {
          if (!guardExamLeave()) return;
          playTap();
          setNavToast(null);
          resetActiveSessions();
          if (tab === 'hanzi') setHanziContext(null);
          if (
            tab !== 'study-guide' &&
            typeof window !== 'undefined' &&
            window.location.hash.startsWith('#study-guide')
          ) {
            window.history.replaceState(
              null,
              '',
              `${window.location.pathname}${window.location.search}`,
            );
          }
          setActiveTab(tab);
        }}
        onToggleSound={actions.handleToggleSound}
        onToggleFocusMode={actions.handleToggleFocusMode}
        onToggleHomeMode={() => {
          setProgress((prev) => {
            const current = resolveHomeMode(prev);
            return {
              ...prev,
              preferredHomeMode: current === 'adventure' ? 'study' : 'adventure',
            };
          });
        }}
        onSwitchProfile={handleSwitchProfile}
        onCreateProfile={handleCreateProfile}
        onDeleteProfile={handleDeleteProfile}
        onOpenParentCenter={() => {
          playTap();
          setParentCenterOpen(true);
        }}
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
          setWeeklyReportGateOpen(true);
        }}
        onOpenProfileSelector={() => {
          playTap();
          setProfileSelectorOpen(true);
        }}
      />

      <AppBanners
        showIosBackupNudge={showIosBackupNudge}
        totalAnswered={progress.totalAnswered}
        onDismissIosBackupNudge={() => {
          setIosBackupNudgeDismissed(true);
          try {
            window.localStorage.setItem('edu-quiz-ios-backup-nudge-dismissed', '1');
          } catch {
            // ignore storage errors
          }
        }}
        navToast={navToast}
        onDismissNavToast={() => setNavToast(null)}
        storageWarning={storageWarning}
        onDismissStorageWarning={dismissStorageWarning}
        recentBadges={recentBadges}
        onDismissRecentBadges={() => setRecentBadges([])}
        sharedStage={sharedStage}
        inSession={inSession}
        onAcceptSharedStage={handleAcceptSharedStage}
        onDismissSharedStage={() => {
          setSharedStage(null);
          clearShareHash();
        }}
      />

      <ErrorBoundary>
        <main
          className={
            certificateState.open || weeklyReportOpen || parentCenterOpen || legalModalOpen
              ? 'print:hidden'
              : undefined
          }
        >
          <AppViewRouter
            activeProfileId={activeProfileId}
            profiles={profiles}
            progress={progress}
            activeTab={activeTab}
            activeBattle={activeBattle}
            activeMockExam={activeMockExam}
            activeLesson={activeLesson}
            hanziContext={hanziContext}
            studyGuideInitialUnitId={studyGuideInitialUnitId}
            isOverlayOpen={isOverlayOpen}
            onSetActiveTab={setActiveTab}
            onSetActiveBattle={setActiveBattle}
            onSetActiveMockExam={setActiveMockExam}
            onSetActiveLesson={setActiveLesson}
            onClearHanziContext={() => setHanziContext(null)}
            onClearStudyGuideInitialUnit={() => setStudyGuideInitialUnitId(null)}
            onOpenStudyGuideForStage={handleOpenStudyGuideForStage}
            onOpenStudyGuideForQuestion={(
              subjectId,
              stageTitle,
              sourceGrade,
              sourceSemester,
              sourceStageId,
              tags,
            ) => {
              void handleOpenStudyGuideForWrongQuestion(
                subjectId,
                stageTitle,
                sourceGrade,
                sourceSemester,
                sourceStageId,
                tags,
              );
            }}
            onPracticeHanziChar={handlePracticeHanziChar}
            onSetCertificateState={setCertificateState}
            onOpenDuoMode={() => setDuoOpen(true)}
            onOpenMathTools={() => setMathToolsOpen(true)}
            onOpenWeeklyReport={() => setWeeklyReportGateOpen(true)}
            onOpenTeacherGated={() => setTeacherGateOpen(true)}
            onToggleFocusMode={actions.handleToggleFocusMode}
            onToggleSpeechSlow={actions.handleToggleSpeechSlow}
            onToggleAutoRead={actions.handleToggleAutoRead}
            onToggleZhuyin={actions.handleToggleZhuyin}
            onUpdatePreferences={actions.handleUpdatePreferences}
            onUpdateMapFilter={actions.handleUpdateMapFilter}
            onUpdateDailyGoal={actions.handleUpdateDailyGoal}
            onReviewStageLesson={handleReviewStageLesson}
            onFinishBattle={(result) => {
              actions.handleFinishBattle(result);
              const hadBonusCoins15 = Boolean(
                activeAdventure &&
                  typeof activeAdventure.battleNodeIndex === 'number' &&
                  activeAdventure.run.buffs.includes('bonus_coins_15'),
              );
              let updatedRun =
                activeAdventure &&
                typeof activeAdventure.battleNodeIndex === 'number'
                  ? applyNodeOutcome(
                      activeAdventure.run,
                      activeAdventure.battleNodeIndex,
                      {
                        rewardCoins: result.coinsEarned,
                        consumeBuff: 'armor_break_2x',
                      },
                    )
                  : null;
              if (updatedRun && hadBonusCoins15) {
                updatedRun = applyNodeOutcome(
                  updatedRun,
                  activeAdventure!.battleNodeIndex!,
                  { consumeBuff: 'bonus_coins_15' },
                );
              }
              if (activeAdventure && updatedRun) {
                setActiveAdventure({
                  ...activeAdventure,
                  run: updatedRun,
                  battleNodeIndex: undefined,
                });
              }
              setProgress((prev) => {
                let next = prev;
                if (
                  result.battleMode === 'stage' &&
                  (result.stars >= 3 || result.wrongQuestions.length === 0)
                ) {
                  const mId = activeBattle?.stage.monsterId;
                  if (mId && !(next.purifiedMonsterIds ?? []).includes(mId)) {
                    next = {
                      ...next,
                      purifiedMonsterIds: [...(next.purifiedMonsterIds ?? []), mId],
                    };
                  }
                }
                if (
                  result.battleMode === 'wrong-review' &&
                  result.solvedWrongIds.length > 0
                ) {
                  next = {
                    ...next,
                    bountyClearedCount: (next.bountyClearedCount ?? 0) + 1,
                  };
                }
                if (updatedRun) {
                  next = {
                    ...next,
                    activeAdventureRun: updatedRun.completed ? undefined : updatedRun,
                  };
                }
                return applyNewBadges(next);
              });
            }}
            onRetreatWithWrongs={actions.handleRetreatWithWrongs}
            onScheduleRetry24h={actions.handleScheduleRetry24h}
            onFinishMockExam={actions.handleFinishMockExam}
            onOpenLessonForWrongQuestion={handleOpenLessonForWrongQuestion}
            onMarkLessonCompleted={actions.markLessonCompleted}
            onMarkStudyGuideRead={actions.markStudyGuideRead}
            onPracticeStageHanzi={handlePracticeStageHanzi}
            onCompleteHanzi={actions.handleCompleteHanzi}
            onSaveCustomHanziList={actions.handleSaveCustomHanziList}
            onDeleteCustomHanziList={actions.handleDeleteCustomHanziList}
            onUpdateExamPlan={actions.handleUpdateExamPlan}
            onRemoveWrongId={actions.handleRemoveWrongId}
            onSetWrongReasonTag={actions.handleSetWrongReasonTag}
            onSelectAvatar={actions.handleSelectAvatar}
            onUnlockAvatar={actions.handleUnlockAvatar}
            onUpdateNickname={actions.handleUpdateNickname}
            onRedeemFamilyReward={actions.handleRedeemFamilyReward}
            onMarkRewardUsed={actions.handleMarkRewardUsed}
            onUpdateFamilyRewards={actions.handleUpdateFamilyRewards}
            onUpdateParentPin={actions.handleUpdateParentPin}
            onToggleEyeCare={actions.handleToggleEyeCare}
            onUpdateDefaultGrade={actions.handleUpdateDefaultGrade}
            onImportProgress={handleImportProgress}
            onExportBackup={actions.handleExportBackup}
            onMarkExported={actions.handleMarkExported}
            onAddCustomStage={actions.handleAddCustomStage}
            onDeleteCustomStage={actions.handleDeleteCustomStage}
            onOpenInteractivePractice={() => setInteractivePracticeOpen(true)}
            onBuyCosmetic={(itemId, slot: CosmeticSlot, price) => {
              setProgress((prev) => {
                if (prev.coins < price) return prev;
                const unlocked = prev.unlockedCosmeticIds ?? [];
                if (unlocked.includes(itemId)) return prev;
                trackCosmeticBought();
                return {
                  ...prev,
                  coins: prev.coins - price,
                  unlockedCosmeticIds: [...unlocked, itemId],
                  equippedCosmetics: {
                    ...(prev.equippedCosmetics ?? {}),
                    [slot]: itemId,
                  },
                };
              });
            }}
            onEquipCosmetic={(slot: CosmeticSlot, itemId) => {
              setProgress((prev) => ({
                ...prev,
                equippedCosmetics: {
                  ...(prev.equippedCosmetics ?? {}),
                  [slot]: itemId,
                },
              }));
            }}
            onBuyMapTheme={(themeId, price) => {
              setProgress((prev) => {
                if (prev.coins < price) return prev;
                const unlocked = prev.unlockedMapThemeIds ?? [];
                if (unlocked.includes(themeId)) return prev;
                trackCosmeticBought();
                return {
                  ...prev,
                  coins: prev.coins - price,
                  unlockedMapThemeIds: [...unlocked, themeId],
                  selectedMapThemeId: themeId,
                };
              });
            }}
            onSelectMapTheme={(themeId) => {
              setProgress((prev) => ({ ...prev, selectedMapThemeId: themeId }));
            }}
            onBuyConsumable={(kind, price) => {
              setProgress((prev) => {
                if (prev.coins < price) return prev;
                return kind === 'makeup'
                  ? {
                      ...prev,
                      coins: prev.coins - price,
                      makeupCardCount: (prev.makeupCardCount ?? 0) + 1,
                    }
                  : {
                      ...prev,
                      coins: prev.coins - price,
                      analysisCardCount: (prev.analysisCardCount ?? 0) + 1,
                    };
              });
            }}
            onFeedPet={(costCoins) => {
              setProgress((prev) => {
                if (prev.coins < costCoins) return prev;
                const currentPet = prev.petState ?? {
                  name: '小藍鵲',
                  stage: 'egg' as const,
                  exp: 0,
                  fedCount: 0,
                };
                const nextExp = currentPet.exp + 20;
                const nextStage = resolvePetStage(nextExp).stage;
                trackPetFed();
                return {
                  ...prev,
                  coins: prev.coins - costCoins,
                  petState: {
                    ...currentPet,
                    exp: nextExp,
                    stage: nextStage,
                    fedCount: currentPet.fedCount + 1,
                    lastFedAt: new Date().toISOString(),
                  },
                };
              });
            }}
            onClaimDailyTask={(taskId, rewardCoins) => {
              const key = getLocalDateKey();
              setProgress((prev) => {
                const map = prev.claimedDailyTaskIds ?? {};
                const list = map[key] ?? [];
                if (list.includes(taskId)) return prev;
                trackTaskCompleted();
                return {
                  ...prev,
                  coins: prev.coins + rewardCoins,
                  claimedDailyTaskIds: {
                    ...map,
                    [key]: [...list, taskId],
                  },
                };
              });
            }}
            onCompleteTrivia={(cardId, rewardCoins, rewardExp, dateKey) => {
              setProgress((prev) => {
                const collected = prev.collectedTriviaIds ?? [];
                const nextCollected = collected.includes(cardId)
                  ? collected
                  : [...collected, cardId];
                const grantReward = prev.lastTriviaRewardDate !== dateKey;
                const currentPet = prev.petState ?? {
                  name: '小藍鵲',
                  stage: 'egg' as const,
                  exp: 0,
                  fedCount: 0,
                };
                const nextPetExp =
                  currentPet.exp + (grantReward ? rewardExp : 0);
                const nextPetStage = resolvePetStage(nextPetExp).stage;
                return applyNewBadges({
                  ...prev,
                  coins: prev.coins + (grantReward ? rewardCoins : 0),
                  collectedTriviaIds: nextCollected,
                  lastTriviaRewardDate: grantReward
                    ? dateKey
                    : prev.lastTriviaRewardDate,
                  petState: grantReward
                    ? {
                        ...currentPet,
                        exp: nextPetExp,
                        stage: nextPetStage,
                      }
                    : prev.petState,
                });
              });
            }}
            onMakeupCheckin={(dateKey, costCoins, useCard) => {
              setProgress((prev) => {
                const madeUp = prev.makeupCheckinDates ?? [];
                if (madeUp.includes(dateKey)) return prev;
                if (useCard && (prev.makeupCardCount ?? 0) <= 0) return prev;
                if (!useCard && prev.coins < costCoins) return prev;
                const nextDailyHistory = {
                  ...(prev.dailyHistory ?? {}),
                  [dateKey]: {
                    answered: prev.dailyHistory?.[dateKey]?.answered ?? 0,
                    correct: prev.dailyHistory?.[dateKey]?.correct ?? 0,
                    studied: true,
                  },
                };
                const nextDraft: PlayerProgress = {
                  ...prev,
                  coins: useCard ? prev.coins : prev.coins - costCoins,
                  makeupCardCount: useCard
                    ? Math.max(0, (prev.makeupCardCount ?? 0) - 1)
                    : prev.makeupCardCount,
                  makeupCheckinDates: [...madeUp, dateKey],
                  dailyHistory: nextDailyHistory,
                };
                return {
                  ...nextDraft,
                  studyStreakDays: recomputeStudyStreak(nextDraft),
                };
              });
            }}
            activeAdventureStage={activeAdventure?.stage ?? null}
            activeAdventureRun={activeAdventure?.run ?? null}
            onStartAdventurePath={(stage) => {
              const saved = progress.activeAdventureRun;
              const run =
                saved && saved.stageId === stage.id && !saved.completed
                  ? saved
                  : generateUnitRun(stage);
              setActiveAdventure({ stage, run });
              setProgress((prev) => ({ ...prev, activeAdventureRun: run }));
            }}
            onUpdateAdventureRun={(nextRun, rewardCoinsDelta = 0) => {
              setActiveAdventure((prev) =>
                prev ? { ...prev, run: nextRun } : null,
              );
              setProgress((prev) => ({
                ...prev,
                coins: prev.coins + rewardCoinsDelta,
                activeAdventureRun: nextRun.completed ? undefined : nextRun,
              }));
            }}
            onOpenAdventureMonumentLesson={() => {
              if (activeAdventure) {
                void handleReviewStageLesson(activeAdventure.stage);
              }
            }}
            onLaunchAdventureNodeBattle={(node: AdventureNode) => {
              if (!activeAdventure) return;
              const baseStage = activeAdventure.stage;
              const offset = node.questionOffset ?? 0;
              const count = node.questionCount ?? baseStage.questions.length;
              const slicedQuestions =
                baseStage.questions.length > 0
                  ? baseStage.questions.slice(offset, offset + count)
                  : [];
              const nodeStage: Stage =
                slicedQuestions.length > 0
                  ? {
                      ...baseStage,
                      title: `${baseStage.title} · ${node.label}`,
                      questions: slicedQuestions,
                    }
                  : baseStage;
              setActiveAdventure({
                ...activeAdventure,
                battleNodeIndex: node.index,
              });
              setActiveBattle({ stage: nodeStage, mode: 'stage' });
            }}
            onExitAdventurePath={() => setActiveAdventure(null)}
            onOpenEncyclopedia={() => setEncyclopediaOpen(true)}
          />
        </main>
      </ErrorBoundary>

      <AppModalManager
        certificateState={certificateState}
        nickname={progress.nickname}
        onCloseCertificate={() =>
          setCertificateState((prev) => ({ ...prev, open: false }))
        }
        weeklyReportOpen={weeklyReportOpen}
        onCloseWeeklyReport={() => setWeeklyReportOpen(false)}
        progress={progress}
        profiles={profiles}
        activeProfileId={activeProfileId}
        onExportBackup={actions.handleExportBackup}
        onGoToWrongBookFromReport={() => {
          resetActiveSessions();
          setActiveTab('wrong');
        }}
        duoOpen={duoOpen}
        onCloseDuo={() => {
          setDuoOpen(false);
          setActiveBattle(null);
          setActiveLesson(null);
          if (activeMockExam?.submitted) setActiveMockExam(null);
          setActiveTab('map');
        }}
        mathToolsOpen={mathToolsOpen}
        onCloseMathTools={() => setMathToolsOpen(false)}
        eyeCareOpen={eyeCareOpen}
        onCompleteEyeCare={(coins) => {
          actions.handleAwardCoins(coins);
          setEyeCareOpen(false);
        }}
        onSkipEyeCare={() => setEyeCareOpen(false)}
        profileSelectorOpen={profileSelectorOpen}
        onSelectProfile={(id) => {
          markProfileChosenSession();
          handleSwitchProfile(id);
        }}
        onCreateProfile={(name, grade) => {
          markProfileChosenSession();
          handleCreateProfile(name, grade);
        }}
        onCloseProfileSelector={() => {
          markProfileChosenSession();
          setProfileSelectorOpen(false);
        }}
        onAwardCoins={actions.handleAwardCoins}
        onWeeklyBossDefeated={(weekKey) => {
          setProgress((prev) => {
            const list = prev.unlockedWeeklyBossIds ?? [];
            if (list.includes(weekKey)) return prev;
            return {
              ...prev,
              unlockedWeeklyBossIds: [...list, weekKey],
            };
          });
        }}
        encyclopediaOpen={encyclopediaOpen}
        onCloseEncyclopedia={() => setEncyclopediaOpen(false)}
        onCollectTrivia={(cardId) => {
          setProgress((prev) => {
            const list = prev.collectedTriviaIds ?? [];
            if (list.includes(cardId)) return prev;
            return applyNewBadges({
              ...prev,
              collectedTriviaIds: [...list, cardId],
            });
          });
        }}
        onAwardDuoCoins={actions.handleRecordDuoMatch}
      />

      <ParentCenterModal
        open={parentCenterOpen}
        progress={progress}
        profiles={profiles}
        activeProfileId={activeProfileId}
        onClose={() => setParentCenterOpen(false)}
        onOpenWeeklyReport={() => setWeeklyReportGateOpen(true)}
        onOpenTeacherPanel={() => {
          if (!guardExamLeave()) return;
          setTeacherGateOpen(true);
        }}
        onOpenProfileSelector={() => setProfileSelectorOpen(true)}
        onOpenLegalModal={() => setLegalModalOpen(true)}
        onSwitchProfile={handleSwitchProfile}
        onCreateProfile={handleCreateProfile}
        onDeleteProfile={handleDeleteProfile}
        onExportBackup={actions.handleExportBackup}
        onImportProgress={handleImportProgress}
        onMarkRewardUsed={actions.handleMarkRewardUsed}
        onRefundRewardVoucher={actions.handleRefundRewardVoucher}
        onUpdateParentPin={actions.handleUpdateParentPin}
        onUpdatePreferences={(patch) =>
          setProgress((prev) => ({ ...prev, ...patch }))
        }
        onToggleFocusMode={actions.handleToggleFocusMode}
        onToggleEyeCare={actions.handleToggleEyeCare}
      />

      <ParentGateModal
        open={weeklyReportGateOpen}
        savedPin={progress.parentPin}
        description="查看「家長學習週報」需完成家長驗證，保護學習紀錄與診斷資料。"
        onSuccess={() => {
          setWeeklyReportGateOpen(false);
          setWeeklyReportOpen(true);
        }}
        onClose={() => setWeeklyReportGateOpen(false)}
        onResetPin={() => actions.handleUpdateParentPin(undefined)}
      />

      <ParentGateModal
        open={teacherGateOpen}
        savedPin={progress.parentPin}
        description="進入「老師與家長出題管理」需完成家長驗證，避免學童誤刪自訂題庫或誤還原紀錄。"
        onSuccess={() => {
          setTeacherGateOpen(false);
          resetActiveSessions();
          setActiveTab('teacher');
        }}
        onClose={() => setTeacherGateOpen(false)}
        onResetPin={() => actions.handleUpdateParentPin(undefined)}
      />

      <StudyGuideDrawer
        open={wrongGuideDrawer.open}
        stageTitle={wrongGuideDrawer.stageTitle}
        stageGrade={wrongGuideDrawer.grade}
        loading={wrongGuideDrawer.loading}
        studyGuide={wrongGuideDrawer.studyGuide}
        lesson={wrongGuideDrawer.lesson}
        highlightNoteId={wrongGuideDrawer.highlightNoteId}
        activeSteps={wrongGuideDrawer.activeSteps}
        showZhuyin={
          progress.showZhuyin !== undefined
            ? progress.showZhuyin
            : (wrongGuideDrawer.grade ?? 5) === 1
        }
        speechAvailable={isSpeechSupported()}
        speechSlowMode={progress.speechRateMode === 'slow'}
        isRead={Boolean(
          wrongGuideDrawer.studyGuide &&
            progress.readStudyGuideUnitIds?.includes(
              wrongGuideDrawer.studyGuide.unitId,
            ),
        )}
        onMarkRead={actions.markStudyGuideRead}
        onActiveStepChange={(sceneId, stepIdx) =>
          setWrongGuideDrawer((prev) => ({
            ...prev,
            activeSteps: { ...prev.activeSteps, [sceneId]: stepIdx },
          }))
        }
        onClose={() => setWrongGuideDrawer((prev) => ({ ...prev, open: false }))}
      />

      <LegalAttributionModal
        open={legalModalOpen}
        onClose={() => setLegalModalOpen(false)}
      />

      <InteractivePracticeModal
        open={interactivePracticeOpen}
        onClose={() => setInteractivePracticeOpen(false)}
        onReward={(coins, xp) =>
          setProgress((prev) => ({
            ...prev,
            coins: prev.coins + coins,
            xp: prev.xp + xp,
          }))
        }
      />

      {recentBadges.length > 0 && (
        <div
          aria-live="polite"
          className="animate-pop-in pointer-events-none fixed right-4 bottom-4 z-40 flex max-w-xs items-center gap-3 rounded-2xl border-2 border-amber-300 bg-white/95 p-3 shadow-xl backdrop-blur-xs print:hidden"
        >
          <MascotCompanion
            state="victory"
            size={48}
            cosmetics={progress.equippedCosmetics}
            focusMode={progress.focusMode}
          />
          <div className="min-w-0 text-xs font-black text-slate-800">
            <div className="text-amber-700">徽章解鎖慶祝！</div>
            <div className="truncate">
              {recentBadges[0].emoji} {recentBadges[0].title}
            </div>
          </div>
        </div>
      )}

      <PwaUpdateBanner />

      <footer className="mt-8 space-y-2 pb-6 text-center text-xs font-medium text-slate-500 print:hidden">
        <div>
          知識大冒險 EduQuiz Play ·{' '}
          {typeof __SW_VERSION__ !== 'undefined' ? __SW_VERSION__ : 'v21'} (
          {typeof __APP_VERSION__ !== 'undefined' ? __APP_VERSION__ : 'dev'}) ·
          非出版社官方教材
        </div>
        <div className="flex flex-wrap items-center justify-center gap-2">
          <button
            type="button"
            onClick={() => {
              playTap();
              setLegalModalOpen(true);
            }}
            className="inline-flex min-h-[40px] items-center rounded-lg px-3 py-1.5 text-xs font-bold text-slate-600 underline decoration-slate-300 underline-offset-4 hover:bg-slate-100 hover:text-slate-900"
          >
            授權與著作權聲明（含教育部 CC BY-ND 3.0 TW）
          </button>
          <button
            type="button"
            onClick={() => {
              playTap();
              window.dispatchEvent(new CustomEvent('edu-quiz-check-update'));
            }}
            className="inline-flex min-h-[40px] items-center rounded-lg px-3 py-1.5 text-xs font-bold text-slate-600 underline decoration-slate-300 underline-offset-4 hover:bg-slate-100 hover:text-slate-900"
          >
            檢查更新
          </button>
        </div>
      </footer>
    </div>
  );
}

export default App;
