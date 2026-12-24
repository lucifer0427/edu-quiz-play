import confetti from 'canvas-confetti';
import {
  ArrowLeft,
  BookOpen,
  Focus,
  Headphones,
  Heart,
  Lightbulb,
  PenTool,
  RefreshCw,
  Shuffle,
  Volume2,
  X,
  Zap,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { loadLessonPack } from '../data/curriculum/lessonLoader';
import type { LessonScript } from '../types/lesson';
import type {
  BattleMode,
  Question,
  QuestionAttemptOutcome,
  Stage,
  WorkedExampleData,
} from '../types/quiz';
import {
  isDynamicStage,
  resolveStageQuestionsAsync,
} from '../utils/generators/registry';
import { resolveLessonForStage } from '../utils/lessonSynthesizer';
import {
  playCorrect,
  playCrit,
  playDefeat,
  playTap,
  playVictory,
  playWrong,
} from '../utils/sound';
import { isSpeechSupported, speakText, stopSpeech } from '../utils/speech';
import {
  resolvePreAnswerSpeech,
  shuffleQuestionOptions,
} from '../utils/questionUtils';
import {
  buildHintLevels,
  buildWorkedExampleFromQuestion,
  pickEliminatedOptionIndices,
} from '../utils/workedExample';
import { BattleSummary, type BattleResult } from './BattleSummary';
import { shouldSuppressZhuyinForQuestion } from '../utils/zhuyinRuby';
import { HeroSprite, MonsterSprite } from './GameSprites';
import { LessonDiagram } from './lesson-diagrams/LessonDiagram';
import { MathScratchpad } from './MathScratchpad';
import { QuestionVisual } from './QuestionVisual';
import { RubyText } from './RubyText';
import { WorkedExampleSplit } from './WorkedExampleSplit';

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
  onToggleFocusMode?: () => void;
  onToggleSpeechSlow?: () => void;
  onToggleAutoRead?: () => void;
  onToggleZhuyin?: () => void;
  onReviewLesson?: () => void;
  onOpenCertificate?: () => void;
  onFinishBattle: (result: BattleResult) => void;
  onRetreatWithWrongs?: (wrongQuestions: Question[], stage: Stage) => void;
  onExit: () => void;
}

interface BattleQueueItem {
  question: Question;
  isRetry: boolean;
  originId: string;
}

const READ_LOCK_MS = 1500;
const OPTION_LABELS = ['1', '2', '3', '4'];
const OPTION_COLORS = [
  'bg-sky-50 border-sky-300 hover:bg-sky-100 text-sky-900 shadow-[0_4px_0_#7dd3fc]',
  'bg-indigo-50 border-indigo-300 hover:bg-indigo-100 text-indigo-900 shadow-[0_4px_0_#a5b4fc]',
  'bg-amber-50 border-amber-300 hover:bg-amber-100 text-amber-900 shadow-[0_4px_0_#fcd34d]',
  'bg-violet-50 border-violet-300 hover:bg-violet-100 text-violet-900 shadow-[0_4px_0_#c4b5fd]',
];

function toInitialQueue(questions: Question[]): BattleQueueItem[] {
  return questions.map((question) => ({
    question: shuffleQuestionOptions(question),
    isRetry: false,
    originId: question.id,
  }));
}

function getPreAnswerSpeech(
  question: Question,
  stageSubjectId: Stage['subjectId'],
): { text: string; lang: string } {
  return resolvePreAnswerSpeech(question, stageSubjectId);
}

function getPostAnswerSpeech(
  question: Question,
  stageSubjectId: Stage['subjectId'],
): { text: string; lang: string } | null {
  const demoText =
    question.answerSpeechText?.trim() ||
    (!question.isListeningQuestion &&
    question.speechText?.trim() &&
    question.speechText.trim() !== question.prompt.trim()
      ? question.speechText.trim()
      : '');
  if (!demoText) return null;
  const isEnglish =
    stageSubjectId === 'english' || question.subjectId === 'english';
  const hasCjk = /[\u4e00-\u9fff]/.test(demoText);
  return {
    text: demoText,
    lang: hasCjk ? 'zh-TW' : isEnglish ? 'en-US' : question.speechLang || 'zh-TW',
  };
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
  onToggleFocusMode,
  onToggleSpeechSlow,
  onToggleAutoRead,
  onToggleZhuyin,
  onReviewLesson,
  onOpenCertificate,
  onFinishBattle,
  onRetreatWithWrongs,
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
  const effectiveBattleMode: BattleMode =
    battleMode ?? (isWrongReviewMode ? 'wrong-review' : 'stage');
  const isWrongReview = effectiveBattleMode === 'wrong-review';
  const allowHeartElimination = effectiveBattleMode === 'stage';
  const isDynamic = isDynamicStage(stage);
  const [queue, setQueue] = useState<BattleQueueItem[]>(() =>
    isDynamic ? [] : toInitialQueue(stage.questions),
  );
  const [baseQuestionCount, setBaseQuestionCount] = useState<number>(() =>
    isDynamic ? 6 : stage.questions.length,
  );
  const [isLoadingQuestions, setIsLoadingQuestions] = useState(isDynamic);
  const maxMonsterHp = useMemo(
    () => Math.max(stage.monsterHp, baseQuestionCount * 20),
    [stage.monsterHp, baseQuestionCount],
  );

  const [currentIndex, setCurrentIndex] = useState(0);
  const [hearts, setHearts] = useState(3);
  const [monsterHp, setMonsterHp] = useState(() =>
    Math.max(stage.monsterHp, (isDynamic ? 6 : stage.questions.length) * 20),
  );
  const [combo, setCombo] = useState(0);
  const [maxCombo, setMaxCombo] = useState(0);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [hintLevel, setHintLevel] = useState<0 | 1 | 2 | 3>(0);
  const [manualEliminatedIndices, setManualEliminatedIndices] = useState<
    number[]
  >([]);
  const [activeScaffold, setActiveScaffold] =
    useState<WorkedExampleData | null>(null);
  const [correctCount, setCorrectCount] = useState(0);
  const [wrongQuestions, setWrongQuestions] = useState<Question[]>([]);
  const [solvedWrongIds, setSolvedWrongIds] = useState<string[]>([]);
  const [repairedIds, setRepairedIds] = useState<string[]>([]);
  const [attemptOutcomes, setAttemptOutcomes] = useState<
    QuestionAttemptOutcome[]
  >([]);
  const [readLockRemainingMs, setReadLockRemainingMs] = useState(0);
  const [heroAttacking, setHeroAttacking] = useState(false);
  const [heroHurt, setHeroHurt] = useState(false);
  const [monsterHit, setMonsterHit] = useState(false);
  const [floatingDmg, setFloatingDmg] = useState<{
    id: number;
    text: string;
    isCrit: boolean;
  } | null>(null);
  const [finishedResult, setFinishedResult] = useState<BattleResult | null>(
    null,
  );
  const [retreatConfirmOpen, setRetreatConfirmOpen] = useState(false);
  const [conceptDrawerOpen, setConceptDrawerOpen] = useState(false);
  const [conceptDrawerLoading, setConceptDrawerLoading] = useState(false);
  const [conceptDrawerLesson, setConceptDrawerLesson] =
    useState<LessonScript | null>(null);
  const [drawerActiveSteps, setDrawerActiveSteps] = useState<
    Record<string, number>
  >({});
  const [scratchpadOpen, setScratchpadOpen] = useState(false);
  const [numericFillMode, setNumericFillMode] = useState(false);
  const [numericInput, setNumericInput] = useState('');
  const [listeningMode, setListeningMode] = useState(false);
  const [listeningRevealed, setListeningRevealed] = useState(false);

  const initialXpRef = useRef(currentXp);
  const latestCurrentXpRef = useRef(currentXp);
  latestCurrentXpRef.current = currentXp;
  const initialPrevStarsRef = useRef(previousStars);
  const latestPrevStarsRef = useRef(previousStars);
  latestPrevStarsRef.current = previousStars;
  const isMountedRef = useRef(true);
  const requestSeqRef = useRef(0);
  const queuedRetryIdsRef = useRef<Set<string>>(new Set());
  const questionStartRef = useRef<number>(Date.now());
  const hintUsedRef = useRef<boolean>(false);
  const consecutiveWrongRef = useRef<number>(0);
  const pendingScaffoldRef = useRef<WorkedExampleData | null>(null);
  const readLockTimerRef = useRef<number | null>(null);
  const animTimersRef = useRef<number[]>([]);

  const clearAnimTimers = useCallback(() => {
    for (const id of animTimersRef.current) {
      window.clearTimeout(id);
    }
    animTimersRef.current = [];
  }, []);

  const scheduleAnimTimer = useCallback((fn: () => void, delayMs: number) => {
    const id = window.setTimeout(() => {
      animTimersRef.current = animTimersRef.current.filter((t) => t !== id);
      if (isMountedRef.current) fn();
    }, delayMs);
    animTimersRef.current.push(id);
  }, []);

  const currentItem = queue[currentIndex];
  const currentQuestion = currentItem?.question;
  const stageGrade = stage.curriculum?.grade;
  const isLowerGrade = stageGrade !== undefined && stageGrade <= 2;
  const visibleOptionEntries = useMemo(() => {
    if (!currentQuestion) return [];
    return currentQuestion.options.map((option, origIndex) => ({
      option,
      origIndex,
    }));
  }, [currentQuestion]);
  const manualEliminatedSet = useMemo(
    () => new Set(manualEliminatedIndices),
    [manualEliminatedIndices],
  );
  const hintLevels = useMemo(
    () => (currentQuestion ? buildHintLevels(currentQuestion) : null),
    [currentQuestion],
  );
  const hasInterleavedQuestions = useMemo(
    () =>
      queue.some(
        (item) => item.question.interleavingOriginTag === 'PREVIOUS_UNIT_REVIEW',
      ),
    [queue],
  );
  const interleavedReviewCount = useMemo(
    () =>
      queue.filter(
        (item) =>
          !item.isRetry &&
          item.question.interleavingOriginTag === 'PREVIOUS_UNIT_REVIEW',
      ).length,
    [queue],
  );
  const speechAvailable = isSpeechSupported();
  const canPlayQuestionAudio =
    speechAvailable || Boolean(currentQuestion?.audioUrl);
  const isNextLocked = readLockRemainingMs > 0;

  const clearReadLock = useCallback(() => {
    if (readLockTimerRef.current !== null) {
      window.clearInterval(readLockTimerRef.current);
      readLockTimerRef.current = null;
    }
    setReadLockRemainingMs(0);
  }, []);

  const startReadLock = useCallback(() => {
    clearReadLock();
    const lockUntil = Date.now() + READ_LOCK_MS;
    setReadLockRemainingMs(READ_LOCK_MS);
    readLockTimerRef.current = window.setInterval(() => {
      const remaining = Math.max(0, lockUntil - Date.now());
      setReadLockRemainingMs(remaining);
      if (remaining <= 0) {
        clearReadLock();
      }
    }, 100);
  }, [clearReadLock]);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      clearAnimTimers();
      clearReadLock();
      stopSpeech();
    };
  }, [clearAnimTimers, clearReadLock]);

  useEffect(() => {
    if (
      (!autoReadQuestion && !listeningMode) ||
      !canPlayQuestionAudio ||
      isLoadingQuestions ||
      finishedResult ||
      selectedOption !== null ||
      !currentQuestion
    ) {
      return;
    }
    const isLocalLang =
      stage.subjectId === 'minnan' ||
      stage.subjectId === 'hakka' ||
      currentQuestion.subjectId === 'minnan' ||
      currentQuestion.subjectId === 'hakka';
    if (isLocalLang && !currentQuestion.audioUrl) {
      return;
    }
    const preSpeech = getPreAnswerSpeech(currentQuestion, stage.subjectId);
    speakText(preSpeech.text, preSpeech.lang, {
      grade: stageGrade,
      slowMode: speechSlowMode,
      audioUrl: currentQuestion.audioUrl,
      bilingual: !isLocalLang,
      disableSynthesisFallback: isLocalLang,
    });
  }, [
    autoReadQuestion,
    canPlayQuestionAudio,
    currentIndex,
    currentQuestion,
    finishedResult,
    isLoadingQuestions,
    listeningMode,
    speechSlowMode,
    stage.subjectId,
    stageGrade,
  ]);

  useEffect(() => {
    const seq = ++requestSeqRef.current;
    initialXpRef.current = latestCurrentXpRef.current;
    initialPrevStarsRef.current = latestPrevStarsRef.current;
    queuedRetryIdsRef.current.clear();
    clearAnimTimers();
    clearReadLock();
    stopSpeech();
    setCurrentIndex(0);
    setHearts(3);
    setCombo(0);
    setMaxCombo(0);
    setSelectedOption(null);
    setListeningRevealed(false);
    setCorrectCount(0);
    setWrongQuestions([]);
    setSolvedWrongIds([]);
    setFloatingDmg(null);
    setFinishedResult(null);
    setRepairedIds([]);
    setAttemptOutcomes([]);
    setHintLevel(0);
    setManualEliminatedIndices([]);
    setActiveScaffold(null);
    setConceptDrawerOpen(false);
    setConceptDrawerLesson(null);
    setDrawerActiveSteps({});
    setNumericInput('');
    setScratchpadOpen(false);
    setHeroAttacking(false);
    setHeroHurt(false);
    setMonsterHit(false);
    consecutiveWrongRef.current = 0;
    pendingScaffoldRef.current = null;
    hintUsedRef.current = false;
    questionStartRef.current = Date.now();

    if (!isDynamicStage(stage)) {
      setQueue(toInitialQueue(stage.questions));
      setBaseQuestionCount(stage.questions.length);
      setMonsterHp(Math.max(stage.monsterHp, stage.questions.length * 20));
      setIsLoadingQuestions(false);
      return;
    }

    let cancelled = false;
    setIsLoadingQuestions(true);
    void resolveStageQuestionsAsync(stage, 6, {
      enableInterleaving: true,
      prevStars: latestPrevStarsRef.current,
      isReviewMode: isWrongReview,
    })
      .then((nextQuestions) => {
        if (cancelled || requestSeqRef.current !== seq) return;
        setQueue(toInitialQueue(nextQuestions));
        setBaseQuestionCount(nextQuestions.length);
        setMonsterHp(Math.max(stage.monsterHp, nextQuestions.length * 20));
        setIsLoadingQuestions(false);
        questionStartRef.current = Date.now();
      })
      .catch(() => {
        if (cancelled || requestSeqRef.current !== seq) return;
        setQueue(toInitialQueue(stage.questions));
        setBaseQuestionCount(stage.questions.length);
        setMonsterHp(Math.max(stage.monsterHp, stage.questions.length * 20));
        setIsLoadingQuestions(false);
        questionStartRef.current = Date.now();
      });

    return () => {
      cancelled = true;
    };
  }, [clearAnimTimers, clearReadLock, isWrongReview, stage]);

  const recordMathAnswerStreak = useCallback(
    (isCorrect: boolean, question: Question) => {
      if (isCorrect) {
        consecutiveWrongRef.current = 0;
        pendingScaffoldRef.current = null;
        setActiveScaffold(null);
        return;
      }

      const nextWrongStreak = consecutiveWrongRef.current + 1;
      consecutiveWrongRef.current = nextWrongStreak;
      if (
        nextWrongStreak >= 2 &&
        (stage.subjectId === 'math' || question.subjectId === 'math')
      ) {
        pendingScaffoldRef.current = buildWorkedExampleFromQuestion(
          question,
          stage.curriculum?.grade,
        );
        setActiveScaffold(null);
      }
    },
    [stage.curriculum?.grade, stage.subjectId],
  );

  const handleSelectOption = useCallback(
    (optionIndex: number) => {
      if (selectedOption !== null || finishedResult || !currentItem) return;

      const question = currentItem.question;
      const responseTimeMs = Math.max(0, Date.now() - questionStartRef.current);
      const usedHint = hintUsedRef.current;
      const isCorrect = optionIndex === question.answerIndex;

      setSelectedOption(optionIndex);
      recordMathAnswerStreak(isCorrect, question);

      if (currentItem.isRetry) {
        if (isCorrect) {
          const baseDmg = Math.ceil(
            maxMonsterHp / Math.max(1, baseQuestionCount),
          );
          const isLastQuestion = currentIndex >= queue.length - 1;
          setMonsterHp((prev) => {
            if (isLastQuestion) return 0;
            const reduced = Math.max(0, prev - baseDmg);
            return reduced === 0 ? 1 : reduced;
          });
          setRepairedIds((prev) =>
            prev.includes(currentItem.originId)
              ? prev
              : [...prev, currentItem.originId],
          );
          setAttemptOutcomes((prev) =>
            prev.map((item) =>
              item.question.id === currentItem.originId
                ? { ...item, repairedInRound: true }
                : item,
            ),
          );
          if (!focusMode) {
            setHeroAttacking(true);
            setMonsterHit(true);
            setFloatingDmg({
              id: Date.now(),
              text: `修復 -${baseDmg}!`,
              isCrit: false,
            });
            scheduleAnimTimer(() => {
              setHeroAttacking(false);
              setMonsterHit(false);
            }, 450);
            scheduleAnimTimer(() => {
              setFloatingDmg(null);
            }, 950);
          }
          playCorrect(1);
        } else {
          if (!focusMode) {
            setHeroHurt(true);
            scheduleAnimTimer(() => setHeroHurt(false), 450);
          }
          playWrong();
          startReadLock();
        }
        return;
      }

      setAttemptOutcomes((prev) => [
        ...prev,
        {
          question,
          wasCorrect: isCorrect,
          usedHint,
          responseTimeMs,
        },
      ]);

      if (isCorrect) {
        const nextCombo = combo + 1;
        const isCrit = nextCombo >= 3;
        const remainingAfter = Math.max(0, queue.length - 1 - currentIndex);
        const targetHpAfter =
          remainingAfter === 0
            ? 0
            : Math.max(
                1,
                Math.round(
                  (remainingAfter / Math.max(1, queue.length)) * maxMonsterHp,
                ),
              );
        const damage = Math.max(1, monsterHp - targetHpAfter);

        setCombo(nextCombo);
        setMaxCombo((prev) => Math.max(prev, nextCombo));
        setCorrectCount((prev) => prev + 1);
        setMonsterHp(targetHpAfter);

        if (!focusMode) {
          setHeroAttacking(true);
          setMonsterHit(true);
          setFloatingDmg({
            id: Date.now(),
            text: isCrit ? `CRIT -${damage}!` : `-${damage}`,
            isCrit,
          });
          scheduleAnimTimer(() => {
            setHeroAttacking(false);
            setMonsterHit(false);
          }, 450);
          scheduleAnimTimer(() => {
            setFloatingDmg(null);
          }, 950);
        }

        if (isWrongReview) {
          setSolvedWrongIds((prev) =>
            prev.includes(question.id) ? prev : [...prev, question.id],
          );
        }

        if (isCrit) {
          playCrit();
        } else {
          playCorrect(nextCombo);
        }
      } else {
        const nextHearts = allowHeartElimination
          ? Math.max(0, hearts - 1)
          : hearts;
        setCombo(0);
        if (allowHeartElimination) {
          setHearts(nextHearts);
        }
        setWrongQuestions((prev) => [...prev, question]);
        if (!focusMode) {
          setHeroHurt(true);
          scheduleAnimTimer(() => setHeroHurt(false), 450);
        }
        playWrong();
        startReadLock();

        if (
          (nextHearts > 0 || !allowHeartElimination) &&
          !queuedRetryIdsRef.current.has(currentItem.originId)
        ) {
          queuedRetryIdsRef.current.add(currentItem.originId);
          const retryQuestion = shuffleQuestionOptions(question, Math.random, {
            avoidSamePosition: true,
          });
          setQueue((prev) => {
            const insertIndex = Math.min(prev.length, currentIndex + 3);
            const next = [...prev];
            next.splice(insertIndex, 0, {
              question: retryQuestion,
              isRetry: true,
              originId: currentItem.originId,
            });
            return next;
          });
        }
      }
    },
    [
      allowHeartElimination,
      baseQuestionCount,
      combo,
      currentIndex,
      currentItem,
      finishedResult,
      focusMode,
      hearts,
      isWrongReview,
      maxMonsterHp,
      recordMathAnswerStreak,
      scheduleAnimTimer,
      selectedOption,
      startReadLock,
    ],
  );

  const finalizeBattle = useCallback(() => {
    clearReadLock();
    stopSpeech();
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
      (initialPrevStarsRef.current ?? 0) >= 3;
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
      repairedCount: repairedIds.length,
    };

    setFinishedResult(result);
    onFinishBattle(result);

    if (survived) {
      setMonsterHp(0);
      playVictory();
      if (!focusMode) {
        void confetti({
          particleCount: stars === 3 ? 110 : 65,
          spread: 75,
          origin: { y: 0.6 },
          disableForReducedMotion: true,
        });
      }
    } else {
      playDefeat();
    }
  }, [
    allowHeartElimination,
    attemptOutcomes,
    baseQuestionCount,
    clearReadLock,
    correctCount,
    effectiveBattleMode,
    focusMode,
    hearts,
    isDynamic,
    isWrongReview,
    maxCombo,
    monsterHp,
    onFinishBattle,
    repairedIds.length,
    solvedWrongIds,
    stage.id,
    stage.subjectId,
    stage.title,
    wrongQuestions,
  ]);

  const handleNext = useCallback(() => {
    if (isNextLocked) return;
    playTap();
    stopSpeech();
    clearReadLock();
    const isLast = currentIndex >= queue.length - 1;
    if ((allowHeartElimination && hearts <= 0) || isLast) {
      finalizeBattle();
      return;
    }
    if (pendingScaffoldRef.current) {
      setActiveScaffold(pendingScaffoldRef.current);
      pendingScaffoldRef.current = null;
    }
    setCurrentIndex((prev) => prev + 1);
    setSelectedOption(null);
    setHintLevel(0);
    setManualEliminatedIndices([]);
    setNumericInput('');
    setListeningRevealed(false);
    hintUsedRef.current = false;
    questionStartRef.current = Date.now();
    if (typeof window !== 'undefined' && typeof window.scrollTo === 'function') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, [
    allowHeartElimination,
    clearReadLock,
    currentIndex,
    finalizeBattle,
    hearts,
    isNextLocked,
    queue.length,
  ]);

  const isNumericFillActive = Boolean(
    numericFillMode &&
      currentQuestion &&
      (stage.subjectId === 'math' || currentQuestion.subjectId === 'math') &&
      /^-?\d+(?:\.\d+)?$/.test(
        currentQuestion.options[currentQuestion.answerIndex]?.trim() ?? '',
      ),
  );

  const handleSubmitNumericInput = useCallback(() => {
    const trimmed = numericInput.trim();
    if (!currentQuestion || trimmed === '' || trimmed === '-') {
      return;
    }
    const target = Number(
      currentQuestion.options[currentQuestion.answerIndex]?.trim(),
    );
    const userVal = Number(trimmed);
    if (!Number.isFinite(userVal)) {
      return;
    }
    if (userVal === target) {
      handleSelectOption(currentQuestion.answerIndex);
    } else {
      const wrongIdx = currentQuestion.options.findIndex(
        (_, i) => i !== currentQuestion.answerIndex,
      );
      handleSelectOption(wrongIdx >= 0 ? wrongIdx : 0);
    }
  }, [currentQuestion, handleSelectOption, numericInput]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (isOverlayOpen || finishedResult || isLoadingQuestions) return;
      if (conceptDrawerOpen) {
        if (e.key === 'Escape') {
          e.preventDefault();
          playTap();
          setConceptDrawerOpen(false);
        }
        return;
      }
      const eventTarget = e.target as HTMLElement | null;
      if (
        eventTarget &&
        (eventTarget.tagName === 'INPUT' ||
          eventTarget.tagName === 'TEXTAREA' ||
          eventTarget.tagName === 'SELECT' ||
          eventTarget.isContentEditable)
      ) {
        return;
      }
      if (selectedOption === null) {
        if (isNumericFillActive) {
          if (/^[0-9]$/.test(e.key)) {
            e.preventDefault();
            setNumericInput((prev) => (prev.length < 12 ? prev + e.key : prev));
          } else if (e.key === '.') {
            e.preventDefault();
            setNumericInput((prev) =>
              prev.includes('.') ? prev : `${prev || '0'}.`,
            );
          } else if (e.key === '-') {
            e.preventDefault();
            setNumericInput((prev) =>
              prev.startsWith('-') ? prev.slice(1) : `-${prev}`,
            );
          } else if (e.key === 'Backspace') {
            e.preventDefault();
            setNumericInput((prev) => prev.slice(0, -1));
          } else if (e.key === 'Enter') {
            e.preventDefault();
            handleSubmitNumericInput();
          }
          return;
        }
        const keyPos = ['1', '2', '3', '4'].indexOf(e.key);
        const target = keyPos !== -1 ? visibleOptionEntries[keyPos] : undefined;
        if (target && !manualEliminatedSet.has(target.origIndex)) {
          handleSelectOption(target.origIndex);
        }
      } else if ((e.key === 'Enter' || e.key === ' ') && !isNextLocked) {
        if (eventTarget?.closest('button, a, [role="button"]')) return;
        e.preventDefault();
        handleNext();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    conceptDrawerOpen,
    finishedResult,
    handleNext,
    handleSelectOption,
    handleSubmitNumericInput,
    isLoadingQuestions,
    isNextLocked,
    isNumericFillActive,
    isOverlayOpen,
    manualEliminatedSet,
    selectedOption,
    visibleOptionEntries,
  ]);

  const handleRetry = async () => {
    playTap();
    clearAnimTimers();
    clearReadLock();
    stopSpeech();
    initialXpRef.current = latestCurrentXpRef.current;
    initialPrevStarsRef.current = latestPrevStarsRef.current;
    const seq = ++requestSeqRef.current;
    const dynamic = isDynamicStage(stage);
    queuedRetryIdsRef.current.clear();
    hintUsedRef.current = false;
    consecutiveWrongRef.current = 0;
    pendingScaffoldRef.current = null;
    questionStartRef.current = Date.now();
    setCurrentIndex(0);
    setHearts(3);
    setCombo(0);
    setMaxCombo(0);
    setSelectedOption(null);
    setListeningRevealed(false);
    setHintLevel(0);
    setManualEliminatedIndices([]);
    setActiveScaffold(null);
    setConceptDrawerOpen(false);
    setConceptDrawerLesson(null);
    setDrawerActiveSteps({});
    setNumericInput('');
    setScratchpadOpen(false);
    setHeroAttacking(false);
    setHeroHurt(false);
    setMonsterHit(false);
    setCorrectCount(0);
    setWrongQuestions([]);
    setSolvedWrongIds([]);
    setRepairedIds([]);
    setAttemptOutcomes([]);
    setFloatingDmg(null);
    setFinishedResult(null);

    if (!dynamic) {
      const nextQuestions = stage.questions;
      setQueue(toInitialQueue(nextQuestions));
      setBaseQuestionCount(nextQuestions.length);
      setMonsterHp(Math.max(stage.monsterHp, nextQuestions.length * 20));
      setIsLoadingQuestions(false);
      return;
    }

    setIsLoadingQuestions(true);
    try {
      const nextQuestions = await resolveStageQuestionsAsync(stage, 6, {
        enableInterleaving: true,
        prevStars: latestPrevStarsRef.current,
        isReviewMode: isWrongReview,
      });
      if (!isMountedRef.current || requestSeqRef.current !== seq) return;
      setQueue(toInitialQueue(nextQuestions));
      setBaseQuestionCount(nextQuestions.length);
      setMonsterHp(Math.max(stage.monsterHp, nextQuestions.length * 20));
      setIsLoadingQuestions(false);
      questionStartRef.current = Date.now();
    } catch {
      if (!isMountedRef.current || requestSeqRef.current !== seq) return;
      setQueue(toInitialQueue(stage.questions));
      setBaseQuestionCount(stage.questions.length);
      setMonsterHp(Math.max(stage.monsterHp, stage.questions.length * 20));
      setIsLoadingQuestions(false);
      questionStartRef.current = Date.now();
    }
  };

  const handleOpenConceptDrawer = useCallback(async () => {
    playTap();
    setConceptDrawerOpen(true);
    if (conceptDrawerLesson) return;
    setConceptDrawerLoading(true);
    try {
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
      if (!isMountedRef.current) return;
      setConceptDrawerLesson(resolveLessonForStage(pack, stage).lesson);
    } finally {
      if (isMountedRef.current) {
        setConceptDrawerLoading(false);
      }
    }
  }, [conceptDrawerLesson, stage]);

  if (finishedResult) {
    return (
      <BattleSummary
        result={finishedResult}
        stage={stage}
        selectedAvatarId={selectedAvatarId}
        initialXp={initialXpRef.current}
        previousStars={initialPrevStarsRef.current}
        maxCombo={maxCombo}
        focusMode={focusMode}
        speechSlowMode={speechSlowMode}
        onRetry={handleRetry}
        onReviewLesson={onReviewLesson}
        onOpenCertificate={onOpenCertificate}
        onExit={onExit}
      />
    );
  }

  if (isLoadingQuestions) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-12">
        <div className="rounded-3xl border-2 border-amber-200 bg-white p-8 text-center shadow-lg">
          <div className="mx-auto flex h-14 w-14 animate-spin items-center justify-center rounded-full border-4 border-amber-200 border-t-amber-500" />
          <p className="mt-4 text-lg font-black text-slate-800">
            正在為你準備數學新題目...
          </p>
          <p className="mt-1 text-sm font-bold text-slate-500">{stage.title}</p>
        </div>
      </div>
    );
  }

  if (!currentQuestion || !currentItem) {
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
            className="mt-4 inline-flex items-center gap-1.5 rounded-2xl bg-slate-800 px-5 py-2.5 text-sm font-black text-white hover:bg-slate-700"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>返回地圖</span>
          </button>
        </div>
      </div>
    );
  }

  const hpPercent = Math.round((monsterHp / maxMonsterHp) * 100);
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
  const isAnswered = selectedOption !== null;
  const isAnswerCorrect = selectedOption === currentQuestion.answerIndex;
  const heroAnimClass = focusMode
    ? ''
    : heroAttacking
      ? 'animate-attack'
      : heroHurt
        ? 'animate-shake'
        : 'animate-bob';
  const monsterAnimClass = focusMode
    ? ''
    : monsterHit
      ? 'animate-shake'
      : 'animate-bob';

  const handleRequestRetreat = () => {
    playTap();
    if (
      !isWrongReview &&
      !isAnswered &&
      attemptOutcomes.length === 0 &&
      wrongQuestions.length === 0
    ) {
      clearReadLock();
      stopSpeech();
      onExit();
      return;
    }
    setRetreatConfirmOpen(true);
  };

  const handleConfirmRetreat = () => {
    playTap();
    clearReadLock();
    stopSpeech();
    if (wrongQuestions.length > 0) {
      onRetreatWithWrongs?.(wrongQuestions, stage);
    }
    setRetreatConfirmOpen(false);
    onExit();
  };

  return (
    <div className="mx-auto max-w-4xl space-y-5 px-4 pt-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))]">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-200 bg-white px-4 py-3 shadow-xs">
        <button
          type="button"
          onClick={handleRequestRetreat}
          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-slate-100 px-3 py-2 text-sm font-bold text-slate-700 hover:bg-slate-200"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>撤退</span>
        </button>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm font-black text-slate-700">
            {currentItem.isRetry
              ? `錯題再挑戰（主線 ${currentBaseNumber} / ${baseQuestionCount} 題）`
              : `第 ${currentBaseNumber} / ${baseQuestionCount} 題`}
          </span>
          {!currentItem.isRetry &&
            hasInterleavedQuestions &&
            interleavedReviewCount > 0 && (
              <span className="rounded-full border border-indigo-200 bg-indigo-50 px-2.5 py-0.5 text-xs font-black text-indigo-800">
                含 {interleavedReviewCount} 題前單元複習
              </span>
            )}
          <div className="h-3 w-28 overflow-hidden rounded-full bg-slate-100 sm:w-40">
            <div
              className="h-full rounded-full bg-emerald-400 transition-all duration-300"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleToggleZhuyinClick}
            aria-pressed={effectiveShowZhuyin}
            title="切換題目與選項螢幕注音標註"
            className={`inline-flex min-h-[40px] items-center gap-1 rounded-xl border px-2.5 py-1.5 text-xs font-black transition ${
              effectiveShowZhuyin
                ? 'border-amber-400 bg-amber-100 text-amber-900'
                : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100'
            }`}
          >
            <span>{effectiveShowZhuyin ? '注音：開' : '注音：關'}</span>
          </button>
          {onToggleFocusMode && (
            <button
              type="button"
              onClick={() => {
                playTap();
                onToggleFocusMode();
              }}
              aria-pressed={focusMode}
              title={
                focusMode
                  ? '專注模式已開啟（關閉晃動與彩帶干擾）'
                  : '開啟低干擾專注模式'
              }
              className={`inline-flex items-center gap-1 rounded-xl border px-2.5 py-1.5 text-xs font-black transition ${
                focusMode
                  ? 'border-indigo-300 bg-indigo-100 text-indigo-800'
                  : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100'
              }`}
            >
              <Focus className="h-3.5 w-3.5" />
              <span>{focusMode ? '專注中' : '專注模式'}</span>
            </button>
          )}

          {combo >= 2 && (
            <div
              className={`${focusMode ? '' : 'animate-pop-in '}inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-orange-500 to-rose-500 px-3 py-1 text-xs font-black text-white shadow-xs`}
            >
              <Zap className="h-3.5 w-3.5 fill-yellow-300 text-yellow-300" />
              <span>
                {combo} Combo {combo >= 3 ? '爆擊!' : ''}
              </span>
            </div>
          )}

          {allowHeartElimination ? (
            <div
              className="flex items-center gap-1"
              aria-label={`剩餘 ${hearts} 顆愛心`}
            >
              {[1, 2, 3].map((h) => (
                <Heart
                  key={h}
                  className={`h-6 w-6 transition-transform ${
                    h <= hearts
                      ? 'fill-rose-500 text-rose-500'
                      : 'scale-90 fill-slate-200 text-slate-300'
                  }`}
                />
              ))}
            </div>
          ) : (
            <span className="rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-black text-emerald-700">
              {effectiveBattleMode === 'mock-exam'
                ? '完整診斷（不淘汰）'
                : 'FSRS 複習（不淘汰）'}
            </span>
          )}
        </div>
      </div>

      <section className="relative overflow-hidden rounded-3xl border-2 border-sky-200 bg-gradient-to-b from-sky-100 via-sky-50 to-emerald-100 p-5 shadow-sm">
        <div className="grid grid-cols-2 items-center gap-4">
          <div className="flex flex-col items-center">
            <div className={heroAnimClass}>
              <HeroSprite avatarId={selectedAvatarId} size={96} />
            </div>
            <span className="mt-1 rounded-full bg-white/85 px-3 py-0.5 text-xs font-black text-slate-700 shadow-2xs">
              我方勇者
            </span>
          </div>

          <div className="relative flex flex-col items-center">
            {!focusMode && floatingDmg && (
              <div
                key={floatingDmg.id}
                className={`animate-float-up pointer-events-none absolute -top-2 z-10 text-2xl font-black drop-shadow-sm ${
                  floatingDmg.isCrit ? 'text-amber-500' : 'text-rose-600'
                }`}
              >
                {floatingDmg.text}
              </div>
            )}

            <div className={monsterAnimClass}>
              <MonsterSprite
                monsterId={stage.monsterId}
                size={98}
                isHit={monsterHit}
                isDefeated={monsterHp <= 0}
              />
            </div>

            <div className="mt-1 w-full max-w-[200px] rounded-xl bg-white/90 p-2 shadow-2xs">
              <div className="flex flex-wrap items-center justify-between gap-1 text-xs font-black text-slate-700">
                <span className="leading-tight break-words">{stage.monsterName}</span>
                <span className="shrink-0">
                  {monsterHp}/{maxMonsterHp}
                </span>
              </div>
              <div className="mt-1 h-2.5 w-full overflow-hidden rounded-full bg-slate-200">
                <div
                  className="h-full rounded-full bg-rose-500 transition-all duration-300"
                  style={{ width: `${hpPercent}%` }}
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="rounded-3xl border-2 border-amber-200 bg-white p-5 shadow-sm sm:p-6">
        {activeScaffold && !isAnswered && (
          <div className="mb-4">
            <WorkedExampleSplit
              compact
              data={activeScaffold}
              title="🧭 連錯 2 題降階鷹架：先對比正確步驟與常見陷阱，再挑戰這題！"
              onDismiss={() => setActiveScaffold(null)}
            />
          </div>
        )}

        <div className="flex flex-wrap items-center gap-2">
          {currentItem.isRetry && (
            <div className="mb-3 inline-flex items-center gap-1.5 rounded-full border border-teal-300 bg-teal-50 px-3 py-1 text-xs font-black text-teal-800">
              <RefreshCw className="h-3.5 w-3.5" />
              <span>🔁 即時修復重測（不扣愛心，再想一次就能記牢！）</span>
            </div>
          )}

          {hasInterleavedQuestions &&
            currentQuestion.interleavingOriginTag === 'PREVIOUS_UNIT_REVIEW' && (
              <div className="mb-3 inline-flex items-center gap-1.5 rounded-full border border-indigo-200 bg-indigo-50 px-3 py-1 text-xs font-black text-indigo-800">
                <Shuffle className="h-3.5 w-3.5" />
                <span>
                  🔀 前單元交錯複習
                  {currentQuestion.interleavingSourceUnit
                    ? `（${currentQuestion.interleavingSourceUnit}）`
                    : ''}
                </span>
              </div>
            )}

          {hasInterleavedQuestions &&
            currentQuestion.interleavingOriginTag === 'CURRENT_UNIT' && (
              <div className="mb-3 inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-black text-emerald-800">
                <span>🎯 本單元主線</span>
              </div>
            )}

        </div>

        <div className="flex flex-col gap-3">
          {listeningMode &&
          (stage.subjectId === 'english' ||
            currentQuestion.subjectId === 'english') &&
          !isAnswered &&
          !listeningRevealed ? (
            <div className="flex flex-1 flex-col items-start gap-2 rounded-2xl border-2 border-violet-200 bg-violet-50/70 p-4">
              <div className="flex items-center gap-2 text-sm font-black text-violet-900">
                <Headphones className="h-5 w-5 text-violet-600" />
                <span>🎧 英語聽力挑戰中：先仔細聽發音，選出正確答案！</span>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const preSpeech = getPreAnswerSpeech(
                      currentQuestion,
                      stage.subjectId,
                    );
                    speakText(preSpeech.text, preSpeech.lang, {
                      grade: stageGrade,
                      slowMode: speechSlowMode,
                      audioUrl: currentQuestion.audioUrl,
                    });
                  }}
                  className="rounded-xl bg-violet-600 px-3.5 py-1.5 text-xs font-black text-white hover:bg-violet-500"
                >
                  🔊 再聽一次
                </button>
                <button
                  type="button"
                  onClick={() => {
                    playTap();
                    setListeningRevealed(true);
                  }}
                  className="rounded-xl border border-violet-300 bg-white px-3 py-1.5 text-xs font-bold text-violet-700 hover:bg-violet-100"
                >
                  偷看題目文字
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-2">
              <h2 className="text-xl leading-snug font-black text-slate-800 sm:text-2xl">
                <RubyText
                  text={currentQuestion.prompt}
                  enabled={
                    effectiveShowZhuyin &&
                    !shouldSuppressZhuyinForQuestion(currentQuestion)
                  }
                />
              </h2>
              {effectiveShowZhuyin &&
                shouldSuppressZhuyinForQuestion(currentQuestion) && (
                  <p className="inline-flex rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-xs font-bold text-amber-900">
                    本題測驗讀音，已自動暫停注音標註
                  </p>
                )}
            </div>
          )}

          <div className="flex max-w-full flex-wrap items-center gap-2">
            {(stage.subjectId === 'math' ||
              currentQuestion.subjectId === 'math') && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    playTap();
                    setScratchpadOpen((prev) => !prev);
                  }}
                  aria-pressed={scratchpadOpen}
                  className={`inline-flex items-center gap-1 rounded-xl border px-2.5 py-2 text-xs font-black transition ${
                    scratchpadOpen
                      ? 'border-sky-400 bg-sky-100 text-sky-900'
                      : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-sky-50'
                  }`}
                  title="開啟／收合計算草稿板"
                >
                  <PenTool className="h-3.5 w-3.5" />
                  <span>{scratchpadOpen ? '收合草稿板' : '計算草稿板'}</span>
                </button>
                {/^-?\d+(?:\.\d+)?$/.test(
                  currentQuestion.options[currentQuestion.answerIndex]?.trim() ??
                    '',
                ) && (
                  <button
                    type="button"
                    onClick={() => {
                      playTap();
                      setNumericFillMode((prev) => !prev);
                      setNumericInput('');
                    }}
                    aria-pressed={numericFillMode}
                    className={`inline-flex items-center gap-1 rounded-xl border px-2.5 py-2 text-xs font-black transition ${
                      numericFillMode
                        ? 'border-amber-400 bg-amber-100 text-amber-900'
                        : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-amber-50'
                    }`}
                    title="隱藏選項，改用數字鍵盤直接填答"
                  >
                    <span>🔢 {numericFillMode ? '直填挑戰中' : '直填挑戰'}</span>
                  </button>
                )}
              </>
            )}

            {canPlayQuestionAudio &&
              (stage.subjectId === 'english' ||
                currentQuestion.subjectId === 'english' ||
                Boolean(currentQuestion.audioUrl)) && (
                <button
                  type="button"
                  onClick={() => {
                    playTap();
                    setListeningMode((prev) => !prev);
                    setListeningRevealed(false);
                  }}
                  aria-pressed={listeningMode}
                  className={`inline-flex items-center gap-1 rounded-xl border px-2.5 py-2 text-xs font-black transition ${
                    listeningMode
                      ? 'border-violet-400 bg-violet-100 text-violet-900'
                      : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-violet-50'
                  }`}
                  title="切換聽力測驗模式（隱藏文字只聽發音）"
                >
                  <Headphones className="h-3.5 w-3.5" />
                  <span>{listeningMode ? '聽力模式中' : '聽力模式'}</span>
                </button>
              )}

            {canPlayQuestionAudio &&
              (() => {
                const isLocalLang =
                  stage.subjectId === 'minnan' ||
                  stage.subjectId === 'hakka' ||
                  currentQuestion.subjectId === 'minnan' ||
                  currentQuestion.subjectId === 'hakka';
                const isLowerGradeReadBtn =
                  typeof stageGrade === 'number' &&
                  stageGrade <= 2 &&
                  !(isLocalLang && !currentQuestion.audioUrl);
                return (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        const preSpeech = getPreAnswerSpeech(
                          currentQuestion,
                          stage.subjectId,
                        );
                        speakText(preSpeech.text, preSpeech.lang, {
                          grade: stageGrade,
                          slowMode: speechSlowMode,
                          audioUrl: currentQuestion.audioUrl,
                          bilingual: !isLocalLang,
                          disableSynthesisFallback: isLocalLang,
                        });
                      }}
                      className={
                        isLowerGradeReadBtn
                          ? 'inline-flex min-h-[48px] items-center gap-2 rounded-xl border border-violet-500 bg-violet-600 px-4 py-2.5 text-sm font-black text-white shadow-sm hover:bg-violet-700'
                          : 'inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-violet-200 bg-violet-50 px-3 py-2 text-xs font-black text-violet-700 hover:bg-violet-100'
                      }
                      title={
                        isLocalLang
                          ? '目前為華語朗讀題意，本土語發音請搭配課本或音檔練習'
                          : '念出題目'
                      }
                    >
                      <Volume2 className="h-4 w-4" />
                      <span>
                        {isLocalLang && !currentQuestion.audioUrl
                          ? '華語讀題（非母語原音）'
                          : isLowerGradeReadBtn
                            ? '朗讀給我聽'
                            : '朗讀'}
                      </span>
                    </button>
                    {isLocalLang &&
                      !currentQuestion.audioUrl && (
                        <div
                          role="note"
                          className="w-full rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-xs font-bold text-amber-900"
                        >
                          ⚠️ 目前瀏覽器無原生
                          {stage.subjectId === 'hakka' ||
                          currentQuestion.subjectId === 'hakka'
                            ? '客語'
                            : '閩南語'}
                          語音引擎，已關閉自動朗讀以免干擾母語記憶；朗讀鈕僅以「華語」念讀題幹輔助理解，可搭配課本標音或教育部臺灣
                          {stage.subjectId === 'hakka' ||
                          currentQuestion.subjectId === 'hakka'
                            ? '客語'
                            : '台語'}
                          常用詞辭典發音練習。
                        </div>
                      )}
                    {onToggleSpeechSlow && (
                      <button
                        type="button"
                        onClick={() => {
                          playTap();
                          onToggleSpeechSlow();
                        }}
                        aria-pressed={speechSlowMode}
                        className={`rounded-xl border px-2.5 py-2 text-xs font-black transition ${
                          speechSlowMode
                            ? 'border-violet-300 bg-violet-100 text-violet-800'
                            : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100'
                        }`}
                        title="切換朗讀語速"
                      >
                        {speechSlowMode ? '慢速' : '標準語速'}
                      </button>
                    )}
                    {onToggleAutoRead && (
                      <button
                        type="button"
                        onClick={() => {
                          playTap();
                          onToggleAutoRead();
                        }}
                        aria-pressed={autoReadQuestion}
                        className={`rounded-xl border px-2.5 py-2 text-xs font-black transition ${
                          autoReadQuestion
                            ? 'border-emerald-300 bg-emerald-100 text-emerald-800'
                            : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100'
                        }`}
                        title="切換進題自動朗讀"
                      >
                        {autoReadQuestion ? '自動朗讀中' : '自動朗讀'}
                      </button>
                    )}
                  </>
                );
              })()}

            {!isAnswered && !isNumericFillActive && (
              <button
                type="button"
                disabled={manualEliminatedIndices.length > 0}
                onClick={() => {
                  playTap();
                  hintUsedRef.current = true;
                  setManualEliminatedIndices(
                    pickEliminatedOptionIndices(
                      currentQuestion,
                      isLowerGrade ? 1 : 2,
                    ),
                  );
                }}
                className={`min-h-[40px] rounded-xl border px-2.5 py-2 text-xs font-black transition ${
                  manualEliminatedIndices.length > 0
                    ? 'cursor-default border-slate-200 bg-slate-100 text-slate-400'
                    : 'border-sky-200 bg-sky-50 text-sky-800 hover:bg-sky-100'
                }`}
                title={isLowerGrade ? '排除 1 個錯誤選項' : '排除 2 個錯誤選項'}
              >
                {manualEliminatedIndices.length > 0
                  ? isLowerGrade
                    ? '已刪去 1 項'
                    : '已 50/50'
                  : isLowerGrade
                    ? '刪去 1 個干擾項'
                    : '50/50 減壓'}
              </button>
            )}

            {!isAnswered && hintLevels && (
              <button
                type="button"
                disabled={hintLevel >= 3}
                onClick={() => {
                  playTap();
                  hintUsedRef.current = true;
                  setHintLevel((prev) =>
                    prev < 3 ? ((prev + 1) as 0 | 1 | 2 | 3) : 3,
                  );
                }}
                className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-black transition ${
                  hintLevel >= 3
                    ? 'cursor-default border-amber-200 bg-amber-100/60 text-amber-700'
                    : 'border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100'
                }`}
              >
                <Lightbulb className="h-4 w-4" />
                <span>
                  {hintLevel === 0
                    ? '免費提示 (剩 3 次)'
                    : hintLevel === 1
                      ? '再提示 (剩 2 次)'
                      : hintLevel === 2
                        ? '第一步 (剩 1 次)'
                        : '已全開 (3/3)'}
                </span>
              </button>
            )}
          </div>
        </div>

        {currentQuestion.passage && (
          <div className="mt-3 whitespace-pre-line rounded-2xl border border-sky-200 bg-sky-50/70 p-4 text-sm leading-relaxed font-medium text-slate-800">
            <div className="mb-1 text-xs font-black text-sky-800">📖 閱讀材料／情境資料</div>
            <RubyText
              text={currentQuestion.passage}
              enabled={
                effectiveShowZhuyin &&
                !shouldSuppressZhuyinForQuestion(currentQuestion)
              }
            />
          </div>
        )}

        <QuestionVisual question={currentQuestion} />

        {scratchpadOpen &&
          (stage.subjectId === 'math' ||
            currentQuestion.subjectId === 'math') && (
            <MathScratchpad
              questionKey={`${currentQuestion.id}-${currentIndex}`}
            />
          )}

        {hintLevel > 0 && hintLevels && !isAnswered && (
          <div className="mt-3 space-y-2">
            <div className="text-xs font-bold text-slate-500">
              💡 免費漸進提示（不扣金幣、不扣愛心，可依序開啟最多 3 層）
            </div>
            {hintLevels.slice(0, hintLevel).map((hintText, levelIdx) => (
              <div
                key={levelIdx}
                className={`${focusMode ? '' : 'animate-pop-in '}rounded-2xl border px-4 py-2.5 text-sm font-bold ${
                  levelIdx === 0
                    ? 'border-sky-200 bg-sky-50 text-sky-900'
                    : levelIdx === 1
                      ? 'border-amber-200 bg-amber-50 text-amber-900'
                      : 'border-emerald-200 bg-emerald-50 text-emerald-900'
                }`}
              >
                {hintText}
              </div>
            ))}
          </div>
        )}

        {numericFillMode &&
        !isAnswered &&
        (stage.subjectId === 'math' ||
          currentQuestion.subjectId === 'math') &&
        /^-?\d+(?:\.\d+)?$/.test(
          currentQuestion.options[currentQuestion.answerIndex]?.trim() ?? '',
        ) ? (
          <div className="mt-5 space-y-4 rounded-2xl border-2 border-amber-200 bg-amber-50/60 p-4">
            <div className="flex items-center justify-between gap-2 rounded-xl border-2 border-amber-300 bg-white px-4 py-3">
              <span className="text-xs font-black text-slate-500">你的答案：</span>
              <span className="font-mono text-2xl font-black text-slate-900">
                {numericInput || '—'}
              </span>
            </div>
            <div className="grid grid-cols-4 gap-2">
              {['1', '2', '3', '⌫', '4', '5', '6', '-', '7', '8', '9', '.', '0', '清除'].map(
                (key) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => {
                      playTap();
                      if (key === '⌫') {
                        setNumericInput((prev) => prev.slice(0, -1));
                      } else if (key === '清除') {
                        setNumericInput('');
                      } else if (key === '-') {
                        setNumericInput((prev) =>
                          prev.startsWith('-') ? prev.slice(1) : `-${prev}`,
                        );
                      } else if (key === '.') {
                        setNumericInput((prev) =>
                          prev.includes('.') ? prev : `${prev || '0'}.`,
                        );
                      } else if (numericInput.length < 12) {
                        setNumericInput((prev) => prev + key);
                      }
                    }}
                    className={`rounded-xl border border-slate-200 bg-white py-3 text-lg font-black text-slate-800 shadow-2xs hover:bg-sky-50 ${
                      key === '清除' ? 'col-span-2 text-sm text-rose-600' : ''
                    }`}
                  >
                    {key}
                  </button>
                ),
              )}
              <button
                type="button"
                disabled={
                  numericInput.trim() === '' ||
                  numericInput.trim() === '-' ||
                  !Number.isFinite(Number(numericInput.trim()))
                }
                onClick={handleSubmitNumericInput}
                className="col-span-1 rounded-xl bg-indigo-600 py-3 text-sm font-black text-white shadow-xs hover:bg-indigo-500 disabled:opacity-40"
              >
                送出
              </button>
            </div>
          </div>
        ) : (
          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            {visibleOptionEntries.map(({ option, origIndex }, visIdx) => {
              const isEliminated = manualEliminatedSet.has(origIndex);
              const isThisSelected = selectedOption === origIndex;
              const isCorrectOption = origIndex === currentQuestion.answerIndex;

              let buttonStyle = OPTION_COLORS[visIdx % OPTION_COLORS.length];
              if (isEliminated && !isAnswered) {
                buttonStyle =
                  'cursor-not-allowed border-slate-200 bg-slate-100 text-slate-400 opacity-40 line-through';
              } else if (isAnswered) {
                if (isCorrectOption) {
                  buttonStyle =
                    'bg-emerald-500 border-emerald-600 text-white shadow-[0_4px_0_#047857]';
                } else if (isThisSelected) {
                  buttonStyle =
                    'bg-rose-500 border-rose-600 text-white shadow-[0_4px_0_#be123c]';
                } else {
                  buttonStyle =
                    'bg-slate-100 border-slate-200 text-slate-400 opacity-75';
                }
              }

              return (
                <button
                  key={origIndex}
                  type="button"
                  disabled={isAnswered || isEliminated}
                  onClick={() => handleSelectOption(origIndex)}
                  className={`btn-3d flex items-center gap-3 rounded-2xl border-2 px-4 py-4 text-left text-base font-black transition sm:text-lg ${buttonStyle}`}
                >
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-white/80 text-sm font-black text-slate-800">
                    {OPTION_LABELS[visIdx]}
                  </span>
                  <span className="flex-1">
                    <RubyText
                      text={option}
                      enabled={
                        effectiveShowZhuyin &&
                        !shouldSuppressZhuyinForQuestion(currentQuestion)
                      }
                    />
                  </span>
                </button>
              );
            })}
          </div>
        )}

        {isAnswered && (
          <div
            className={`${focusMode ? '' : 'animate-pop-in '}mt-5 rounded-2xl border-2 p-4 ${
              isAnswerCorrect
                ? 'border-emerald-300 bg-emerald-50'
                : 'border-rose-300 bg-rose-50'
            }`}
          >
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
              <div className="min-w-0 flex-1 space-y-1">
                <div
                  className={`text-base font-black ${
                    isAnswerCorrect ? 'text-emerald-800' : 'text-rose-800'
                  }`}
                >
                  {isAnswerCorrect
                    ? currentItem.isRetry
                      ? '🎉 太棒了！你成功修復這題的觀念囉！'
                      : combo >= 3
                        ? `🔥 太神啦！${combo} 連擊大爆擊！`
                        : '✨ 答對了！漂亮的一擊！'
                    : currentItem.isRetry
                      ? '💪 沒關係！先記進錯題本，之後我們再慢慢練熟：'
                      : hearts > 0
                        ? '💪 看懂解析了嗎？這題等一下還會再考一次喔！'
                        : '💪 沒關係！看看小老師解析就會了：'}
                </div>
                {!isAnswerCorrect &&
                  selectedOption !== null &&
                  currentQuestion.distractorNotes?.[
                    selectedOption as 0 | 1 | 2 | 3
                  ] && (
                    <div className="mb-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-bold text-rose-900">
                      🎯 錯因診斷：
                      {
                        currentQuestion.distractorNotes[
                          selectedOption as 0 | 1 | 2 | 3
                        ]
                      }
                    </div>
                  )}
                <p className="text-sm leading-relaxed font-medium text-slate-700">
                  {currentQuestion.explanation}
                </p>
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  {(() => {
                    const isLocalLang =
                      stage.subjectId === 'hakka' ||
                      stage.subjectId === 'minnan';
                    const demoAudioUrl =
                      currentQuestion.audioUrl || currentQuestion.answerAudioUrl;
                    if (isLocalLang && demoAudioUrl) {
                      return (
                        <button
                          type="button"
                          onClick={() =>
                            speakText(
                              currentQuestion.answerSpeechText ||
                                currentQuestion.explanation,
                              stage.subjectId === 'hakka' ||
                                stage.subjectId === 'minnan'
                                ? 'zh-TW'
                                : currentQuestion.speechLang || 'zh-TW',
                              {
                                grade: stageGrade,
                                slowMode: speechSlowMode,
                                audioUrl: demoAudioUrl,
                              },
                            )
                          }
                          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-violet-300 bg-white px-3 py-1.5 text-xs font-black text-violet-800 shadow-2xs hover:bg-violet-50"
                        >
                          <Volume2 className="h-3.5 w-3.5" />
                          <span>
                            {currentQuestion.audioUrl
                              ? '🔊 聽教育部真人原音'
                              : '🔊 聽核心詞原音'}
                          </span>
                        </button>
                      );
                    }
                    if (isLocalLang && !demoAudioUrl) {
                      const dictUrl =
                        stage.subjectId === 'hakka'
                          ? 'https://hakka.dict.edu.tw/'
                          : 'https://sutian.moe.edu.tw/';
                      const dictLabel =
                        stage.subjectId === 'hakka'
                          ? '📖 查教育部客語辭典發音'
                          : '📖 查教育部臺語辭典發音';
                      return (
                        <a
                          href={dictUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-amber-300 bg-white px-3 py-1.5 text-xs font-black text-amber-800 shadow-2xs hover:bg-amber-50"
                        >
                          <span>{dictLabel}</span>
                        </a>
                      );
                    }
                    if (!canPlayQuestionAudio) return null;
                    const postSpeech = getPostAnswerSpeech(
                      currentQuestion,
                      stage.subjectId,
                    );
                    if (!postSpeech) return null;
                    return (
                      <button
                        type="button"
                        onClick={() =>
                          speakText(postSpeech.text, postSpeech.lang, {
                            grade: stageGrade,
                            slowMode: speechSlowMode,
                            audioUrl: demoAudioUrl,
                          })
                        }
                        className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-violet-300 bg-white px-3 py-1.5 text-xs font-black text-violet-800 shadow-2xs hover:bg-violet-50"
                      >
                        <Volume2 className="h-3.5 w-3.5" />
                        <span>🔊 聽示範發音</span>
                      </button>
                    );
                  })()}
                  {!isAnswerCorrect && stage.subjectId !== 'custom' && (
                    <button
                      type="button"
                      onClick={handleOpenConceptDrawer}
                      className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-sky-300 bg-white px-3 py-1.5 text-xs font-black text-sky-800 shadow-2xs hover:bg-sky-50"
                    >
                      <BookOpen className="h-3.5 w-3.5" />
                      <span>📖 回看本單元觀念圖解</span>
                    </button>
                  )}
                </div>
              </div>

              <button
                type="button"
                disabled={isNextLocked}
                onClick={handleNext}
                className={`btn-3d min-h-[44px] w-full shrink-0 rounded-2xl px-6 py-3 text-base font-black transition sm:w-auto ${
                  isNextLocked
                    ? 'cursor-not-allowed bg-slate-200 text-slate-500 shadow-none'
                    : 'bg-amber-400 text-slate-900 shadow-[0_4px_0_#d97706] hover:bg-amber-300'
                }`}
              >
                {isNextLocked
                  ? `先讀解析 (${(readLockRemainingMs / 1000).toFixed(1)}s)`
                  : (allowHeartElimination && hearts <= 0) ||
                      currentIndex >= queue.length - 1
                    ? '查看結算'
                    : '下一題 →'}
              </button>
            </div>
          </div>
        )}
      </section>

      {conceptDrawerOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-label="單元觀念即時回看"
        >
          <div className="max-h-[85vh] w-full max-w-2xl overflow-y-auto rounded-3xl border-2 border-sky-300 bg-white p-5 shadow-2xl sm:p-6">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <BookOpen className="h-5 w-5 text-sky-600" />
                <h3 className="text-lg font-black text-slate-800">
                  {stage.title} · 觀念即時回看
                </h3>
              </div>
              <button
                type="button"
                onClick={() => {
                  playTap();
                  setConceptDrawerOpen(false);
                }}
                aria-label="關閉觀念回看"
                className="rounded-xl bg-slate-100 p-2 text-slate-600 hover:bg-slate-200"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {conceptDrawerLoading ? (
              <div className="py-10 text-center text-sm font-black text-slate-500">
                正在載入單元觀念圖解...
              </div>
            ) : conceptDrawerLesson ? (
              <div className="mt-4 space-y-5">
                {conceptDrawerLesson.scenes
                  .filter(
                    (s) =>
                      s.componentType === 'ANCHOR_SCENE' ||
                      s.componentType === 'WORKED_EXAMPLE_SPLIT',
                  )
                  .slice(0, 2)
                  .map((scene) => (
                    <div
                      key={scene.sceneId}
                      className="space-y-3 rounded-2xl border border-slate-200 bg-slate-50/70 p-4"
                    >
                      <h4 className="text-base font-black text-slate-800">
                        {scene.title}
                      </h4>
                      <p className="text-sm leading-relaxed font-medium text-slate-700">
                        {scene.narrationText}
                      </p>
                      {scene.visualSpec && (
                        <LessonDiagram
                          spec={scene.visualSpec}
                          activeStepIndex={
                            scene.workedExampleData
                              ? (drawerActiveSteps[scene.sceneId] ?? 0)
                              : undefined
                          }
                          onNodeSpeak={(text) => {
                            playTap();
                            if (!speechAvailable) return;
                            speakText(text, 'zh-TW', {
                              grade: stageGrade,
                              slowMode: speechSlowMode,
                            });
                          }}
                        />
                      )}
                      {scene.workedExampleData && (
                        <WorkedExampleSplit
                          compact
                          data={scene.workedExampleData}
                          activeStepIndex={drawerActiveSteps[scene.sceneId] ?? 0}
                          onActiveStepChange={(stepIdx) => {
                            playTap();
                            setDrawerActiveSteps((prev) => ({
                              ...prev,
                              [scene.sceneId]: stepIdx,
                            }));
                          }}
                        />
                      )}
                      {scene.cognitiveChunks.length > 0 && (
                        <div className="flex flex-wrap gap-1.5">
                          {scene.cognitiveChunks.map((chunk, cIdx) => (
                            <span
                              key={cIdx}
                              className="rounded-lg border border-sky-200 bg-white px-2.5 py-1 text-xs font-black text-sky-900"
                            >
                              ✓ {chunk}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
              </div>
            ) : (
              <div className="py-8 text-center text-sm font-bold text-slate-500">
                暫無額外微課程資料，請先參考上方小老師解析喔！
              </div>
            )}

            <div className="mt-5 flex justify-end">
              <button
                type="button"
                onClick={() => {
                  playTap();
                  setConceptDrawerOpen(false);
                }}
                className="btn-3d rounded-2xl bg-sky-500 px-5 py-2.5 text-sm font-black text-white shadow-[0_3px_0_#0284c7] hover:bg-sky-400"
              >
                看懂了，繼續戰鬥！
              </button>
            </div>
          </div>
        </div>
      )}

      {retreatConfirmOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="retreat-confirm-title"
        >
          <div className="w-full max-w-md rounded-3xl border-2 border-amber-200 bg-white p-6 shadow-xl">
            <h3
              id="retreat-confirm-title"
              className="text-lg font-black text-slate-900"
            >
              確定要先離開這場冒險嗎？
            </h3>
            <p className="mt-2 text-sm font-bold leading-relaxed text-slate-600">
              目前已經作答了 {attemptOutcomes.length} 題，離開後本場不會結算星等與金幣。
              {wrongQuestions.length > 0
                ? ` 已答錯的 ${wrongQuestions.length} 題會自動收進「錯題本」，方便你之後複習喔！`
                : ''}
            </p>
            <div className="mt-5 flex flex-wrap justify-end gap-2.5">
              <button
                type="button"
                onClick={() => {
                  playTap();
                  setRetreatConfirmOpen(false);
                }}
                className="min-h-[44px] rounded-2xl border-2 border-slate-200 bg-white px-4 py-2 text-sm font-black text-slate-700 hover:bg-slate-50"
              >
                繼續挑戰
              </button>
              <button
                type="button"
                onClick={handleConfirmRetreat}
                className="min-h-[44px] rounded-2xl bg-rose-500 px-4 py-2 text-sm font-black text-white shadow-xs hover:bg-rose-400"
              >
                確定撤退
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
