import { ArrowLeft } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { loadLessonPack } from '../data/curriculum/lessonLoader';
import {
  findStudyGuideForUnit,
  loadStudyNotePack,
} from '../data/curriculum/studyNoteLoader';
import { clearBattleSnapshot, useBattleSession } from '../hooks/useBattleSession';
import { useQuestionAudio } from '../hooks/useQuestionAudio';
import type { LessonScript } from '../types/lesson';
import type { BattleMode, FsrsCardState, Question, Stage } from '../types/quiz';
import type { UnitStudyGuide } from '../types/studyNote';
import { resolveLessonForStage } from '../utils/lessonSynthesizer';
import { playTap } from '../utils/sound';
import { stopSpeech } from '../utils/speech';
import { BattleSummary, type BattleResult } from './BattleSummary';
import { MascotCompanion, type EquippedCosmetics } from './MascotCompanion';
import { BattleQuestionCard } from './battle/BattleQuestionCard';
import { BattleStageVisual } from './battle/BattleStageVisual';
import { BattleTopBar } from './battle/BattleTopBar';
import { RetreatConfirmModal } from './battle/RetreatConfirmModal';
import { StudyGuideDrawer } from './study-guide/StudyGuideDrawer';
import {
  createAdaptiveState,
  DIFFICULTY_LABEL,
  updateAdaptiveState,
} from '../utils/adaptiveDifficulty';

export type { BattleResult };

interface BattleArenaProps {
  stage: Stage;
  selectedAvatarId: string;
  currentXp: number;
  previousStars?: number;
  isWrongReviewMode?: boolean;
  battleMode?: BattleMode;
  focusMode?: boolean;
  speechSlowMode?: boolean;
  autoReadQuestion?: boolean;
  showZhuyin?: boolean;
  isOverlayOpen?: boolean;
  wrongMistakeCounts?: Record<string, number>;
  fsrsCards?: Record<string, FsrsCardState>;
  equippedCosmetics?: EquippedCosmetics;
  petExp?: number;
  openingBuffFirstStrike2x?: boolean;
  initialShieldBonus?: number;
  adventureBonusCoins?: number;
  challengeMode?: boolean;
  onScheduleRetry24h?: (question: Question, stage: Stage) => void;
  onToggleFocusMode?: () => void;
  onToggleSpeechSlow?: () => void;
  onToggleAutoRead?: () => void;
  onToggleZhuyin?: () => void;
  onReviewLesson?: () => void;
  onOpenCertificate?: () => void;
  onFinishBattle: (result: BattleResult) => void;
  onRetreatWithWrongs?: (wrongQuestions: Question[], stage: Stage) => void;
  exitLabel?: string;
  onExit: () => void;
}

export function BattleArena({
  stage,
  selectedAvatarId,
  currentXp,
  previousStars,
  isWrongReviewMode = false,
  battleMode,
  focusMode = false,
  speechSlowMode = false,
  autoReadQuestion = false,
  showZhuyin,
  isOverlayOpen = false,
  wrongMistakeCounts,
  fsrsCards,
  equippedCosmetics,
  petExp = 0,
  openingBuffFirstStrike2x = false,
  initialShieldBonus = 0,
  adventureBonusCoins = 0,
  challengeMode = false,
  onScheduleRetry24h,
  onToggleFocusMode,
  onToggleSpeechSlow,
  onToggleAutoRead,
  onToggleZhuyin,
  onReviewLesson,
  onOpenCertificate,
  onFinishBattle,
  onRetreatWithWrongs,
  exitLabel,
  onExit,
}: BattleArenaProps) {
  const [localZhuyin, setLocalZhuyin] = useState(
    () => (stage.curriculum?.grade ?? 5) === 1,
  );
  const effectiveShowZhuyin = showZhuyin ?? localZhuyin;
  const handleToggleZhuyinClick = () => {
    playTap();
    if (onToggleZhuyin) {
      onToggleZhuyin();
    } else {
      setLocalZhuyin((prev) => !prev);
    }
  };

  const [retreatConfirmOpen, setRetreatConfirmOpen] = useState(false);
  const [conceptDrawerOpen, setConceptDrawerOpen] = useState(false);
  const [conceptDrawerLoading, setConceptDrawerLoading] = useState(false);
  const [conceptDrawerLesson, setConceptDrawerLesson] =
    useState<LessonScript | null>(null);
  const [conceptDrawerStudyGuide, setConceptDrawerStudyGuide] =
    useState<UnitStudyGuide | null>(null);
  const [drawerActiveSteps, setDrawerActiveSteps] = useState<
    Record<string, number>
  >({});

  const resetConceptDrawer = useCallback(() => {
    setConceptDrawerOpen(false);
    setConceptDrawerLesson(null);
    setConceptDrawerStudyGuide(null);
    setDrawerActiveSteps({});
  }, []);

  const closeConceptDrawer = useCallback(() => {
    setConceptDrawerOpen(false);
  }, []);

  const session = useBattleSession({
    stage,
    currentXp,
    previousStars,
    isWrongReviewMode,
    battleMode,
    focusMode,
    isOverlayOpen,
    conceptDrawerOpen,
    wrongMistakeCounts,
    fsrsCards,
    challengeMode,
    equippedCosmetics,
    petExp,
    openingBuffFirstStrike2x,
    initialShieldBonus,
    adventureBonusCoins,
    onCloseConceptDrawer: closeConceptDrawer,
    onResetConceptDrawer: resetConceptDrawer,
    onFinishBattle,
  });

  const audio = useQuestionAudio({
    stageSubjectId: stage.subjectId,
    stageGrade: session.stageGrade,
    currentQuestion: session.currentQuestion,
    currentIndex: session.currentIndex,
    autoReadQuestion,
    listeningMode: session.listeningMode,
    speechSlowMode,
    isLoadingQuestions: session.isLoadingQuestions,
    hasFinishedResult: Boolean(session.finishedResult),
    isAnswered: session.isAnswered,
  });

  const handleOpenConceptDrawer = useCallback(async () => {
    playTap();
    setConceptDrawerOpen(true);
    if (conceptDrawerLesson) return;
    setConceptDrawerLoading(true);
    try {
      const ref = stage.curriculum;
      const [pack, notePack] =
        ref && stage.subjectId !== 'custom'
          ? await Promise.all([
              loadLessonPack(
                ref.academicYear,
                ref.semester,
                ref.grade,
                stage.subjectId,
              ),
              loadStudyNotePack(
                ref.academicYear,
                ref.semester,
                ref.grade,
                stage.subjectId,
              ).catch(() => null),
            ])
          : [null, null];
      if (!session.isMountedRef.current) return;
      setConceptDrawerLesson(resolveLessonForStage(pack, stage).lesson);
      setConceptDrawerStudyGuide(findStudyGuideForUnit(notePack, stage.id));
    } finally {
      if (session.isMountedRef.current) {
        setConceptDrawerLoading(false);
      }
    }
  }, [conceptDrawerLesson, session.isMountedRef, stage]);

  const handleRequestRetreat = () => {
    playTap();
    if (
      !session.isWrongReview &&
      !session.isAnswered &&
      session.attemptOutcomes.length === 0 &&
      session.wrongQuestions.length === 0
    ) {
      session.clearReadLock();
      stopSpeech();
      onExit();
      return;
    }
    setRetreatConfirmOpen(true);
  };

  const handleConfirmRetreat = () => {
    playTap();
    session.clearReadLock();
    stopSpeech();
    clearBattleSnapshot(stage.id);
    if (session.wrongQuestions.length > 0) {
      onRetreatWithWrongs?.(session.wrongQuestions, stage);
    }
    setRetreatConfirmOpen(false);
    onExit();
  };

  const [adaptiveState, setAdaptiveState] = useState(() =>
    createAdaptiveState(stage.difficulty),
  );
  const prevAnsweredRef = useRef(0);
  const currentAdaptiveMode = battleMode ?? (isWrongReviewMode ? 'wrong-review' : 'stage');
  const isMockMode = currentAdaptiveMode === 'mock-exam';

  const currentAnsweredTotal = session.attemptOutcomes.length;
  useEffect(() => {
    if (currentAnsweredTotal === prevAnsweredRef.current) return;
    if (currentAnsweredTotal < prevAnsweredRef.current) {
      setAdaptiveState(createAdaptiveState(stage.difficulty));
    } else {
      const latest = session.attemptOutcomes[currentAnsweredTotal - 1];
      if (latest) {
        setAdaptiveState((prev) =>
          updateAdaptiveState(prev, latest.wasCorrect, { isFixed: isMockMode }),
        );
      }
    }
    prevAnsweredRef.current = currentAnsweredTotal;
  }, [currentAnsweredTotal, isMockMode, session.attemptOutcomes, stage.difficulty]);

  const mascotState = session.isAnswered
    ? session.isAnswerCorrect
      ? session.combo >= 3
        ? 'combo'
        : 'correct'
      : 'wrong'
    : session.hearts <= 0
      ? 'sleep'
      : 'idle';

  const adaptiveLabel = isMockMode
    ? undefined
    : challengeMode
      ? `⚡ 挑戰模式 · 雙倍金幣`
      : `自適應：${DIFFICULTY_LABEL[adaptiveState.currentDifficulty]}${
          adaptiveState.lastShift === 'up'
            ? ' ↑'
            : adaptiveState.lastShift === 'down'
              ? ' ↓'
              : ''
        }`;

  if (session.finishedResult) {
    return (
      <BattleSummary
        result={session.finishedResult}
        stage={stage}
        selectedAvatarId={selectedAvatarId}
        initialXp={session.initialXp}
        previousStars={session.initialPrevStars}
        maxCombo={session.maxCombo}
        focusMode={focusMode}
        speechSlowMode={speechSlowMode}
        equippedCosmetics={equippedCosmetics}
        onRetry={session.handleRetry}
        onReviewLesson={onReviewLesson}
        onOpenCertificate={onOpenCertificate}
        exitLabel={exitLabel}
        onExit={onExit}
      />
    );
  }

  if (session.isLoadingQuestions) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-12">
        <div className="rounded-3xl border-2 border-amber-200 bg-white p-8 text-center shadow-lg">
          <div className="flex justify-center">
            <MascotCompanion
              state="idle"
              size={88}
              cosmetics={equippedCosmetics}
              focusMode={focusMode}
            />
          </div>
          <p className="mt-4 text-lg font-black text-slate-800">
            黑熊阿福正在為你準備題目...
          </p>
          <p className="mt-1 text-sm font-bold text-slate-500">{stage.title}</p>
        </div>
      </div>
    );
  }

  if (!session.currentQuestion || !session.currentItem) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-12 text-center">
        <div className="rounded-3xl border-2 border-amber-200 bg-white p-8 shadow-sm">
          <p className="text-base font-black text-slate-700">
            目前沒有可挑戰的題目，請返回地圖重新選擇關卡。
          </p>
          <button
            type="button"
            onClick={() => {
              playTap();
              stopSpeech();
              onExit();
            }}
            className="mt-4 inline-flex min-h-[44px] items-center gap-1.5 rounded-2xl bg-slate-800 px-5 py-2.5 text-sm font-black text-white hover:bg-slate-700"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>返回地圖</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="animate-page-fade mx-auto max-w-4xl space-y-5 px-4 pt-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))]">
      <BattleTopBar
        isRetry={session.currentItem.isRetry}
        currentBaseNumber={session.currentBaseNumber}
        baseQuestionCount={session.baseQuestionCount}
        hasInterleavedQuestions={session.hasInterleavedQuestions}
        interleavedReviewCount={session.interleavedReviewCount}
        progressPercent={session.progressPercent}
        effectiveShowZhuyin={effectiveShowZhuyin}
        focusMode={focusMode}
        combo={session.combo}
        allowHeartElimination={session.allowHeartElimination}
        hearts={session.hearts}
        effectiveBattleMode={session.effectiveBattleMode}
        onRequestRetreat={handleRequestRetreat}
        onToggleZhuyin={handleToggleZhuyinClick}
        onToggleFocusMode={onToggleFocusMode}
      />

      {session.restoredNotice && (
        <div
          role="status"
          className="rounded-2xl border border-sky-200 bg-sky-50 px-4 py-2.5 text-xs font-bold text-sky-900"
        >
          🔄 {session.restoredNotice}（作答中關閉或重整分頁時會提醒並暫存進度）
        </div>
      )}

      {session.allowHeartElimination && session.hearts <= 0 && (
        <div
          role="status"
          className="flex items-center gap-3 rounded-2xl border-2 border-amber-300 bg-amber-50 px-4 py-3 text-xs font-bold text-amber-950 sm:text-sm"
        >
          <MascotCompanion
            state="wrong"
            size={44}
            cosmetics={equippedCosmetics}
            focusMode={focusMode}
          />
          <div>
            <div className="font-black">休息一下沒關係！</div>
            <div>深呼吸喝口水，看完這題解析就能進入結算領取努力金幣喔。</div>
          </div>
        </div>
      )}

      <BattleStageVisual
        selectedAvatarId={selectedAvatarId}
        monsterId={stage.monsterId}
        monsterName={stage.monsterName}
        monsterHp={session.monsterHp}
        maxMonsterHp={session.maxMonsterHp}
        hpPercent={session.hpPercent}
        monsterHit={session.monsterHit}
        heroAnimClass={session.heroAnimClass}
        monsterAnimClass={session.monsterAnimClass}
        focusMode={focusMode}
        floatingDmg={session.floatingDmg}
        mascotState={mascotState}
        equippedCosmetics={equippedCosmetics}
        adaptiveLabel={adaptiveLabel}
        comboGauge={session.comboGauge}
        shield={session.shield}
        ultReady={session.ultReady}
        petBadge={session.petBadge}
        activePerkLabels={session.activePerkLabels}
        bossEnraged={session.bossEnraged}
      />

      <BattleQuestionCard
        stageSubjectId={stage.subjectId}
        stageGrade={session.stageGrade}
        currentQuestion={session.currentQuestion}
        currentIndex={session.currentIndex}
        queueLength={session.queue.length}
        isRetry={session.currentItem.isRetry}
        isLowerGrade={session.isLowerGrade}
        hasInterleavedQuestions={session.hasInterleavedQuestions}
        activeScaffold={session.activeScaffold}
        onDismissScaffold={() => session.setActiveScaffold(null)}
        effectiveShowZhuyin={effectiveShowZhuyin}
        focusMode={focusMode}
        speechSlowMode={speechSlowMode}
        autoReadQuestion={autoReadQuestion}
        canPlayQuestionAudio={audio.canPlayQuestionAudio}
        isLocalLang={audio.isLocalLang}
        onSpeakPrompt={audio.speakPrompt}
        onSpeakListeningPrompt={audio.speakListeningPrompt}
        onToggleSpeechSlow={onToggleSpeechSlow}
        onToggleAutoRead={onToggleAutoRead}
        scratchpadOpen={session.scratchpadOpen}
        scratchpadLayout={session.scratchpadLayout}
        onScratchpadLayoutChange={session.setScratchpadLayout}
        onToggleScratchpad={() => session.setScratchpadOpen((prev) => !prev)}
        numericFillMode={session.numericFillMode}
        isNumericFillActive={session.isNumericFillActive}
        numericInput={session.numericInput}
        onToggleNumericFill={() => {
          session.setNumericFillMode((prev) => !prev);
          session.setNumericInput('');
        }}
        onNumericInputChange={(updater) => session.setNumericInput(updater)}
        onSubmitNumericInput={session.handleSubmitNumericInput}
        listeningMode={session.listeningMode}
        listeningRevealed={session.listeningRevealed}
        onToggleListeningMode={() => {
          session.setListeningMode((prev) => !prev);
          session.setListeningRevealed(false);
        }}
        onRevealListening={() => session.setListeningRevealed(true)}
        manualEliminatedIndices={session.manualEliminatedIndices}
        manualEliminatedSet={session.manualEliminatedSet}
        onEliminateOptions={session.handleEliminateOptions}
        hintLevel={session.hintLevel}
        hintLevels={session.hintLevels}
        isStubbornQuestion={session.isStubbornCurrent}
        isVariantQuestion={Boolean(
          session.variantOriginMap[session.currentQuestion.id],
        )}
        retry24hScheduled={session.retry24hScheduledIds.includes(
          session.currentQuestion.id,
        )}
        onScheduleRetry24h={
          onScheduleRetry24h
            ? (q) => {
                playTap();
                onScheduleRetry24h(q, stage);
                session.markRetry24hScheduled(q.id);
              }
            : undefined
        }
        onRevealNextHint={session.handleRevealNextHint}
        visibleOptionEntries={session.visibleOptionEntries}
        selectedOption={session.selectedOption}
        isAnswered={session.isAnswered}
        isAnswerCorrect={session.isAnswerCorrect}
        combo={session.combo}
        hearts={session.hearts}
        allowHeartElimination={session.allowHeartElimination}
        isNextLocked={session.isNextLocked}
        readLockRemainingMs={session.readLockRemainingMs}
        onSelectOption={session.handleSelectOption}
        onOpenConceptDrawer={handleOpenConceptDrawer}
        onNext={session.handleNext}
      />

      <StudyGuideDrawer
        open={conceptDrawerOpen}
        stageTitle={stage.title}
        stageGrade={session.stageGrade}
        loading={conceptDrawerLoading}
        studyGuide={conceptDrawerStudyGuide}
        lesson={conceptDrawerLesson}
        highlightNoteId={(() => {
          const tags = session.currentQuestion?.tags ?? [];
          if (!conceptDrawerStudyGuide || tags.length === 0) return undefined;
          const match = conceptDrawerStudyGuide.cards.find(
            (c) =>
              c.type === 'trap_contrast' ||
              (c.linkedQuestionTags ?? []).some((t) => tags.includes(t)),
          );
          return match?.noteId;
        })()}
        activeSteps={drawerActiveSteps}
        showZhuyin={effectiveShowZhuyin}
        speechAvailable={audio.speechAvailable}
        speechSlowMode={speechSlowMode}
        onActiveStepChange={(sceneId, stepIdx) =>
          setDrawerActiveSteps((prev) => ({ ...prev, [sceneId]: stepIdx }))
        }
        onClose={closeConceptDrawer}
      />

      <RetreatConfirmModal
        open={retreatConfirmOpen}
        answeredCount={session.attemptOutcomes.length}
        wrongCount={session.wrongQuestions.length}
        onCancel={() => setRetreatConfirmOpen(false)}
        onConfirm={handleConfirmRetreat}
      />
    </div>
  );
}
