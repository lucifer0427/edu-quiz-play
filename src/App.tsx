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
import { Navbar } from './components/Navbar';
import { loadLessonPack } from './data/curriculum/lessonLoader';
import { getCurriculumCatalog, loadQuizPack } from './data/curriculum/loader';
import { extractHanziCharacters } from './data/hanziVocab';
import { useEyeCareTimer } from './hooks/useEyeCareTimer';
import { useLearningActions } from './hooks/useLearningActions';
import { useProfileStorage } from './hooks/useProfileStorage';
import type {
  ActiveTab,
  Grade,
  PlayerProgress,
  Semester,
  Stage,
  SubjectId,
} from './types/quiz';
import { BADGE_DEFINITIONS, type BadgeDefinition } from './utils/badges';
import { resolveLessonForStage } from './utils/lessonSynthesizer';
import { playTap, playUnlock } from './utils/sound';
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
  const [duoOpen, setDuoOpen] = useState(false);
  const [mathToolsOpen, setMathToolsOpen] = useState(false);
  const [weeklyReportOpen, setWeeklyReportOpen] = useState(false);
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

  const markProfileChosenSession = () => {
    if (typeof window === 'undefined') return;
    try {
      window.sessionStorage.setItem('edu_profile_chosen', '1');
    } catch {
      // ignore storage access failures in private browsing
    }
  };

  const inSession = Boolean(activeBattle || activeLesson || activeMockExam);
  const isOverlayOpen = Boolean(
    duoOpen ||
      mathToolsOpen ||
      weeklyReportOpen ||
      eyeCareOpen ||
      profileSelectorOpen ||
      certificateState.open,
  );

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
        inSession={inSession}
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
          resetActiveSessions();
          if (tab === 'hanzi') setHanziContext(null);
          setActiveTab(tab);
        }}
        onToggleSound={actions.handleToggleSound}
        onToggleFocusMode={actions.handleToggleFocusMode}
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
            certificateState.open || weeklyReportOpen ? 'print:hidden' : undefined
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
            isOverlayOpen={isOverlayOpen}
            onSetActiveTab={setActiveTab}
            onSetActiveBattle={setActiveBattle}
            onSetActiveMockExam={setActiveMockExam}
            onSetActiveLesson={setActiveLesson}
            onClearHanziContext={() => setHanziContext(null)}
            onSetCertificateState={setCertificateState}
            onOpenDuoMode={() => setDuoOpen(true)}
            onOpenMathTools={() => setMathToolsOpen(true)}
            onOpenWeeklyReport={() => setWeeklyReportOpen(true)}
            onToggleFocusMode={actions.handleToggleFocusMode}
            onToggleSpeechSlow={actions.handleToggleSpeechSlow}
            onToggleAutoRead={actions.handleToggleAutoRead}
            onToggleZhuyin={actions.handleToggleZhuyin}
            onUpdatePreferences={actions.handleUpdatePreferences}
            onUpdateMapFilter={actions.handleUpdateMapFilter}
            onUpdateDailyGoal={actions.handleUpdateDailyGoal}
            onReviewStageLesson={handleReviewStageLesson}
            onFinishBattle={actions.handleFinishBattle}
            onRetreatWithWrongs={actions.handleRetreatWithWrongs}
            onFinishMockExam={actions.handleFinishMockExam}
            onOpenLessonForWrongQuestion={handleOpenLessonForWrongQuestion}
            onMarkLessonCompleted={actions.markLessonCompleted}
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
      />

      <footer className="mt-8 pb-6 text-center text-xs font-medium text-slate-400 print:hidden">
        知識大冒險 EduQuiz Play ·{' '}
        {typeof __SW_VERSION__ !== 'undefined' ? __SW_VERSION__ : 'v21'} (
        {typeof __APP_VERSION__ !== 'undefined' ? __APP_VERSION__ : 'dev'})
      </footer>
    </div>
  );
}

export default App;
