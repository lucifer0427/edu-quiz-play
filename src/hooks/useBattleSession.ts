import confetti from 'canvas-confetti';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  buildBattleResult,
  computeBattleProgress,
  computeHitDamage,
  insertRetryQuestion,
  isNumericAnswerQuestion,
  toInitialQueue,
  type BattleQueueItem,
} from '../components/battle/battleTypes';
import type { BattleResult } from '../components/BattleSummary';
import type { ScratchpadLayout } from '../components/MathScratchpad';
import type { BattleMode, FsrsCardState, Question, QuestionAttemptOutcome, Stage, WorkedExampleData } from '../types/quiz';
import { isStubbornQuestion } from '../utils/fsrs';
import { DEFAULT_DYNAMIC_COUNT, isDynamicStage, resolveStageQuestionsAsync } from '../utils/generators/registry';
import { playCorrect, playCrit, playDefeat, playTap, playVictory, playWrong } from '../utils/sound';
import { stopSpeech } from '../utils/speech';
import { getActiveProfileId, getLevelFromXp } from '../utils/storage';
import { substituteStubbornVariants } from '../utils/variantSelector';
import { buildHintLevels, buildWorkedExampleFromQuestion, resolveHintEliminatedIndices } from '../utils/workedExample';
import {
  COMBO_GAUGE_MAX,
  MAX_SHIELD,
  computeBossOpeningShred,
  computeShieldHit,
  computeUltimateMultiplier,
  hasPerk,
  resolveActivePerks,
  resolveBattlePerkMode,
  resolvePetBattleSkill,
  type EquippedCosmeticsMap,
} from '../utils/adventurePerks';
import { useBattleEffects } from './useBattleEffects';
import { useBattleKeyboard } from './useBattleKeyboard';

const BATTLE_SNAPSHOT_PREFIX = 'edu_quiz_battle_snapshot_v1:';
const BATTLE_SNAPSHOT_MAX_AGE_MS = 2 * 60 * 60 * 1000;

interface BattleSessionSnapshot {
  profileId: string;
  stageId: string;
  savedAt: number;
  queue: BattleQueueItem[];
  baseQuestionCount: number;
  currentIndex: number;
  hearts: number;
  shield: number;
  monsterHp: number;
  combo: number;
  comboGauge: number;
  maxCombo: number;
  petSkillUsedCount?: number;
  ultBonusCoins?: number;
  firstStrikeAvailable?: boolean;
  initialXp?: number;
  correctCount: number;
  wrongQuestions: Question[];
  solvedWrongIds: string[];
  repairedIds: string[];
  attemptOutcomes: QuestionAttemptOutcome[];
  selectedOption: number | null;
}

function getBattleSnapshotKey(stageId: string): string {
  const profileId = getActiveProfileId();
  return `${BATTLE_SNAPSHOT_PREFIX}${profileId}:${stageId}`;
}

function isValidQueueItem(item: unknown): item is BattleQueueItem {
  if (!item || typeof item !== 'object') return false;
  const q = (item as BattleQueueItem).question;
  return Boolean(
    q &&
      typeof q.id === 'string' &&
      Array.isArray(q.options) &&
      q.options.length >= 2 &&
      typeof q.answerIndex === 'number' &&
      q.answerIndex >= 0 &&
      q.answerIndex < q.options.length,
  );
}

function readBattleSnapshot(stageId: string): BattleSessionSnapshot | null {
  if (typeof window === 'undefined') return null;
  try {
    const profileId = getActiveProfileId();
    const raw = window.sessionStorage.getItem(getBattleSnapshotKey(stageId));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<BattleSessionSnapshot>;
    if (
      !parsed ||
      parsed.profileId !== profileId ||
      parsed.stageId !== stageId ||
      typeof parsed.savedAt !== 'number' ||
      Date.now() - parsed.savedAt > BATTLE_SNAPSHOT_MAX_AGE_MS ||
      !Array.isArray(parsed.queue) ||
      parsed.queue.length === 0 ||
      !parsed.queue.every(isValidQueueItem) ||
      typeof parsed.currentIndex !== 'number' ||
      parsed.currentIndex < 0 ||
      parsed.currentIndex >= parsed.queue.length
    ) {
      return null;
    }
    return parsed as BattleSessionSnapshot;
  } catch {
    return null;
  }
}

function writeBattleSnapshot(snapshot: BattleSessionSnapshot): void {
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage.setItem(
      `${BATTLE_SNAPSHOT_PREFIX}${snapshot.profileId}:${snapshot.stageId}`,
      JSON.stringify(snapshot),
    );
  } catch {
    // Ignore storage quota or private-mode errors
  }
}

export function clearBattleSnapshot(stageId: string): void {
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage.removeItem(getBattleSnapshotKey(stageId));
  } catch {
    // Ignore storage errors
  }
}

interface UseBattleSessionParams {
  stage: Stage;
  currentXp: number;
  previousStars?: number;
  isWrongReviewMode: boolean;
  battleMode?: BattleMode;
  focusMode: boolean;
  isOverlayOpen: boolean;
  conceptDrawerOpen: boolean;
  wrongMistakeCounts?: Record<string, number>;
  fsrsCards?: Record<string, FsrsCardState>;
  challengeMode?: boolean;
  equippedCosmetics?: EquippedCosmeticsMap;
  petExp?: number;
  openingBuffFirstStrike2x?: boolean;
  initialShieldBonus?: number;
  adventureBonusCoins?: number;
  onCloseConceptDrawer: () => void;
  onResetConceptDrawer: () => void;
  onFinishBattle: (result: BattleResult) => void;
}

export function useBattleSession({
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
  challengeMode = false,
  equippedCosmetics,
  petExp = 0,
  openingBuffFirstStrike2x = false,
  initialShieldBonus = 0,
  adventureBonusCoins = 0,
  onCloseConceptDrawer,
  onResetConceptDrawer,
  onFinishBattle,
}: UseBattleSessionParams) {
  const effectiveBattleMode: BattleMode = battleMode ?? (isWrongReviewMode ? 'wrong-review' : 'stage');
  const isWrongReview = effectiveBattleMode === 'wrong-review';
  const allowHeartElimination = effectiveBattleMode === 'stage';
  const perkMode = resolveBattlePerkMode(effectiveBattleMode);
  const activePerks = useMemo(
    () => resolveActivePerks(equippedCosmetics, effectiveBattleMode),
    [effectiveBattleMode, equippedCosmetics],
  );
  const petSkill = useMemo(
    () => resolvePetBattleSkill(petExp, effectiveBattleMode),
    [effectiveBattleMode, petExp],
  );
  const ultMultiplier = useMemo(() => computeUltimateMultiplier(activePerks), [activePerks]);
  const ultBonusCoinsPerCast = useMemo(
    () => (hasPerk(activePerks, 'ult_bonus_coin_5') ? 5 : 0),
    [activePerks],
  );
  const startingShield = useMemo(
    () =>
      perkMode === 'full'
        ? Math.min(MAX_SHIELD, petSkill.startingShield + Math.max(0, initialShieldBonus))
        : 0,
    [initialShieldBonus, perkMode, petSkill.startingShield],
  );
  const isDynamic = isDynamicStage(stage);

  const effects = useBattleEffects(focusMode);
  const { isMountedRef, isNextLocked, clearReadLock, startReadLock, triggerHitAnimation, triggerHurtAnimation, resetVisualEffects } = effects;

  const [queue, setQueue] = useState<BattleQueueItem[]>(() => (isDynamic ? [] : toInitialQueue(stage.questions)));
  const [baseQuestionCount, setBaseQuestionCount] = useState<number>(() => (isDynamic ? DEFAULT_DYNAMIC_COUNT : stage.questions.length));
  const [isLoadingQuestions, setIsLoadingQuestions] = useState(isDynamic);
  const maxMonsterHp = useMemo(() => Math.max(stage.monsterHp, baseQuestionCount * 20), [stage.monsterHp, baseQuestionCount]);

  const [currentIndex, setCurrentIndex] = useState(0);
  const [hearts, setHearts] = useState(3);
  const [shield, setShield] = useState(startingShield);
  const [monsterHp, setMonsterHp] = useState(() => Math.max(stage.monsterHp, (isDynamic ? DEFAULT_DYNAMIC_COUNT : stage.questions.length) * 20));
  const [combo, setCombo] = useState(0);
  const [comboGauge, setComboGauge] = useState(0);
  const [maxCombo, setMaxCombo] = useState(0);
  const [petSkillUsedCount, setPetSkillUsedCount] = useState(0);
  const [ultBonusCoins, setUltBonusCoins] = useState(0);
  const [firstStrikeAvailable, setFirstStrikeAvailable] = useState(openingBuffFirstStrike2x);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [hintLevel, setHintLevel] = useState<0 | 1 | 2 | 3>(0);
  const [manualEliminatedIndices, setManualEliminatedIndices] = useState<number[]>([]);
  const [activeScaffold, setActiveScaffold] = useState<WorkedExampleData | null>(null);
  const [correctCount, setCorrectCount] = useState(0);
  const [wrongQuestions, setWrongQuestions] = useState<Question[]>([]);
  const [solvedWrongIds, setSolvedWrongIds] = useState<string[]>([]);
  const [repairedIds, setRepairedIds] = useState<string[]>([]);
  const [attemptOutcomes, setAttemptOutcomes] = useState<QuestionAttemptOutcome[]>([]);
  const [finishedResult, setFinishedResult] = useState<BattleResult | null>(null);
  const [scratchpadOpen, setScratchpadOpen] = useState(false);
  const [scratchpadLayout, setScratchpadLayout] = useState<ScratchpadLayout>('inline');
  const [retry24hScheduledIds, setRetry24hScheduledIds] = useState<string[]>([]);
  const [variantOriginMap, setVariantOriginMap] = useState<Record<string, string>>({});
  const [numericFillMode, setNumericFillMode] = useState(false);
  const [numericInput, setNumericInput] = useState('');
  const [listeningMode, setListeningMode] = useState(false);
  const [listeningRevealed, setListeningRevealed] = useState(false);
  const [initialXp, setInitialXp] = useState(currentXp);
  const [initialPrevStars, setInitialPrevStars] = useState(previousStars);
  const [restoredNotice, setRestoredNotice] = useState<string | null>(null);

  const latestCurrentXpRef = useRef(currentXp);
  latestCurrentXpRef.current = currentXp;
  const latestPrevStarsRef = useRef(previousStars);
  latestPrevStarsRef.current = previousStars;
  const initialPrevStarsRef = useRef(previousStars);
  const requestSeqRef = useRef(0);
  const finishedRef = useRef(false);
  const queuedRetryIdsRef = useRef<Set<string>>(new Set());
  const roundStartRef = useRef<number>(Date.now());
  const questionStartRef = useRef<number>(Date.now());
  const hintUsedRef = useRef<boolean>(false);
  const consecutiveWrongRef = useRef<number>(0);
  const pendingScaffoldRef = useRef<WorkedExampleData | null>(null);
  const fsrsCardsRef = useRef(fsrsCards);
  fsrsCardsRef.current = fsrsCards;
  const wrongMistakeCountsRef = useRef(wrongMistakeCounts);
  wrongMistakeCountsRef.current = wrongMistakeCounts;
  const onResetConceptDrawerRef = useRef(onResetConceptDrawer);
  onResetConceptDrawerRef.current = onResetConceptDrawer;

  const currentItem = queue[currentIndex];
  const currentQuestion = currentItem?.question;
  const stageGrade = stage.curriculum?.grade;
  const isLowerGrade = stageGrade !== undefined && stageGrade <= 2;
  const visibleOptionEntries = useMemo(
    () => (currentQuestion ? currentQuestion.options.map((option, origIndex) => ({ option, origIndex })) : []),
    [currentQuestion],
  );
  const manualEliminatedSet = useMemo(() => new Set(manualEliminatedIndices), [manualEliminatedIndices]);
  const hintLevels = useMemo(() => (currentQuestion ? buildHintLevels(currentQuestion) : null), [currentQuestion]);
  const isStubbornCurrent = useMemo(
    () =>
      currentQuestion
        ? isStubbornQuestion(fsrsCardsRef.current?.[currentQuestion.id], wrongMistakeCountsRef.current?.[currentQuestion.id])
        : false,
    [currentQuestion],
  );
  const hasInterleavedQuestions = useMemo(
    () => queue.some((item) => item.question.interleavingOriginTag === 'PREVIOUS_UNIT_REVIEW'),
    [queue],
  );
  const interleavedReviewCount = useMemo(
    () => queue.filter((item) => !item.isRetry && item.question.interleavingOriginTag === 'PREVIOUS_UNIT_REVIEW').length,
    [queue],
  );

  // 頑固錯題自動展開第一層觀念錨點（不標記為手動使用提示以免懲罰學習者）
  useEffect(() => {
    if (!currentQuestion || selectedOption !== null) return;
    if (isStubbornCurrent) {
      setHintLevel((prev) => (prev === 0 ? 1 : prev));
    }
  }, [currentIndex, currentQuestion, isStubbornCurrent, selectedOption]);

  const resetRoundState = useCallback(() => {
    setInitialXp(latestCurrentXpRef.current);
    setInitialPrevStars(latestPrevStarsRef.current);
    initialPrevStarsRef.current = latestPrevStarsRef.current;
    finishedRef.current = false;
    queuedRetryIdsRef.current.clear();
    resetVisualEffects();
    stopSpeech();
    setCurrentIndex(0);
    setHearts(3);
    setShield(startingShield);
    setCombo(0);
    setComboGauge(0);
    setMaxCombo(0);
    setPetSkillUsedCount(0);
    setUltBonusCoins(0);
    setFirstStrikeAvailable(openingBuffFirstStrike2x);
    setSelectedOption(null);
    setListeningRevealed(false);
    setCorrectCount(0);
    setWrongQuestions([]);
    setSolvedWrongIds([]);
    setFinishedResult(null);
    setRepairedIds([]);
    setAttemptOutcomes([]);
    setHintLevel(0);
    setManualEliminatedIndices([]);
    setActiveScaffold(null);
    onResetConceptDrawerRef.current();
    setNumericInput('');
    setScratchpadOpen(false);
    setScratchpadLayout('inline');
    setRetry24hScheduledIds([]);
    setVariantOriginMap({});
    consecutiveWrongRef.current = 0;
    pendingScaffoldRef.current = null;
    hintUsedRef.current = false;
    roundStartRef.current = Date.now();
    questionStartRef.current = Date.now();
  }, [openingBuffFirstStrike2x, resetVisualEffects, startingShield]);

  const applyLoadedQuestions = useCallback((nextQuestions: Question[]) => {
    let finalQuestions = nextQuestions;
    if (isWrongReview && stage.questions.length > 1) {
      const result = substituteStubbornVariants(
        nextQuestions,
        stage.questions,
        fsrsCardsRef.current,
        wrongMistakeCountsRef.current,
      );
      finalQuestions = result.questions;
      setVariantOriginMap(result.replacedOriginMap);
    } else {
      setVariantOriginMap({});
    }
    const maxHp = Math.max(stage.monsterHp, finalQuestions.length * 20);
    const openingShred = perkMode === 'full' ? computeBossOpeningShred(maxHp, petSkill) : 0;
    setQueue(toInitialQueue(finalQuestions));
    setBaseQuestionCount(finalQuestions.length);
    setMonsterHp(Math.max(1, maxHp - openingShred));
    if (openingShred > 0) setPetSkillUsedCount(1);
    setIsLoadingQuestions(false);
    roundStartRef.current = Date.now();
    questionStartRef.current = Date.now();
  }, [isWrongReview, perkMode, petSkill, stage.monsterHp, stage.questions]);

  useEffect(() => {
    const seq = ++requestSeqRef.current;
    resetRoundState();
    setRestoredNotice(null);
    if (effectiveBattleMode === 'stage') {
      const saved = readBattleSnapshot(stage.id);
      if (saved) {
        queuedRetryIdsRef.current = new Set(
          saved.queue.filter((item) => item.isRetry).map((item) => item.question.id),
        );
        setQueue(saved.queue);
        setBaseQuestionCount(saved.baseQuestionCount || saved.queue.length);
        setCurrentIndex(Math.min(saved.currentIndex, saved.queue.length - 1));
        setHearts(typeof saved.hearts === 'number' ? saved.hearts : 3);
        setShield(typeof saved.shield === 'number' ? saved.shield : startingShield);
        setMonsterHp(typeof saved.monsterHp === 'number' ? Math.max(1, saved.monsterHp) : Math.max(stage.monsterHp, saved.queue.length * 20));
        setCombo(typeof saved.combo === 'number' ? saved.combo : 0);
        setComboGauge(typeof saved.comboGauge === 'number' ? saved.comboGauge : 0);
        setMaxCombo(typeof saved.maxCombo === 'number' ? saved.maxCombo : 0);
        if (typeof saved.petSkillUsedCount === 'number') setPetSkillUsedCount(saved.petSkillUsedCount);
        if (typeof saved.ultBonusCoins === 'number') setUltBonusCoins(saved.ultBonusCoins);
        if (typeof saved.firstStrikeAvailable === 'boolean') setFirstStrikeAvailable(saved.firstStrikeAvailable);
        if (typeof saved.initialXp === 'number') setInitialXp(saved.initialXp);
        setCorrectCount(typeof saved.correctCount === 'number' ? saved.correctCount : 0);
        setWrongQuestions(Array.isArray(saved.wrongQuestions) ? saved.wrongQuestions : []);
        setSolvedWrongIds(Array.isArray(saved.solvedWrongIds) ? saved.solvedWrongIds : []);
        setRepairedIds(Array.isArray(saved.repairedIds) ? saved.repairedIds : []);
        setAttemptOutcomes(Array.isArray(saved.attemptOutcomes) ? saved.attemptOutcomes : []);
        setSelectedOption(typeof saved.selectedOption === 'number' ? saved.selectedOption : null);
        setIsLoadingQuestions(false);
        const resumedNo = Math.min(saved.currentIndex + 1, saved.baseQuestionCount || saved.queue.length);
        setRestoredNotice(`已恢復上次作答進度（第 ${resumedNo} 題）`);
        return;
      }
    }
    if (!isDynamicStage(stage)) {
      applyLoadedQuestions(stage.questions);
      return;
    }
    let cancelled = false;
    setIsLoadingQuestions(true);
    void resolveStageQuestionsAsync(stage, DEFAULT_DYNAMIC_COUNT, {
      enableInterleaving: true,
      prevStars: latestPrevStarsRef.current,
      isReviewMode: isWrongReview,
    })
      .then((nextQuestions) => {
        if (!cancelled && requestSeqRef.current === seq) applyLoadedQuestions(nextQuestions);
      })
      .catch(() => {
        if (!cancelled && requestSeqRef.current === seq) applyLoadedQuestions(stage.questions);
      });
    return () => {
      cancelled = true;
    };
  }, [applyLoadedQuestions, effectiveBattleMode, isWrongReview, resetRoundState, stage, startingShield]);

  // 儲存單元測驗中途進度（供重新進入或重整後續答）
  useEffect(() => {
    if (effectiveBattleMode !== 'stage' || finishedResult || isLoadingQuestions || queue.length === 0) {
      return;
    }
    if (currentIndex === 0 && selectedOption === null && attemptOutcomes.length === 0) {
      return;
    }
    writeBattleSnapshot({
      profileId: getActiveProfileId(),
      stageId: stage.id,
      savedAt: Date.now(),
      queue,
      baseQuestionCount,
      currentIndex,
      hearts,
      shield,
      monsterHp,
      combo,
      comboGauge,
      maxCombo,
      petSkillUsedCount,
      ultBonusCoins,
      firstStrikeAvailable,
      initialXp,
      correctCount,
      wrongQuestions,
      solvedWrongIds,
      repairedIds,
      attemptOutcomes,
      selectedOption,
    });
  }, [
    attemptOutcomes,
    baseQuestionCount,
    combo,
    comboGauge,
    correctCount,
    currentIndex,
    effectiveBattleMode,
    finishedResult,
    firstStrikeAvailable,
    hearts,
    initialXp,
    isLoadingQuestions,
    maxCombo,
    monsterHp,
    petSkillUsedCount,
    queue,
    repairedIds,
    selectedOption,
    shield,
    solvedWrongIds,
    stage.id,
    ultBonusCoins,
    wrongQuestions,
  ]);

  // 作答途中提醒使用者重新整理或關閉分頁前先確認
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const hasUnsavedMidBattle =
      effectiveBattleMode === 'stage' &&
      !finishedResult &&
      (attemptOutcomes.length > 0 || selectedOption !== null);
    if (!hasUnsavedMidBattle) return;
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [attemptOutcomes.length, effectiveBattleMode, finishedResult, selectedOption]);

  const recordMathAnswerStreak = useCallback((isCorrect: boolean, question: Question) => {
    if (isCorrect) {
      consecutiveWrongRef.current = 0;
      pendingScaffoldRef.current = null;
      setActiveScaffold(null);
      return;
    }
    const nextWrongStreak = consecutiveWrongRef.current + 1;
    consecutiveWrongRef.current = nextWrongStreak;
    if (nextWrongStreak >= 2 && (stage.subjectId === 'math' || question.subjectId === 'math')) {
      pendingScaffoldRef.current = buildWorkedExampleFromQuestion(
        question.subjectId ? question : { ...question, subjectId: stage.subjectId },
        stage.curriculum?.grade,
      );
      setActiveScaffold(null);
    }
  }, [stage.curriculum?.grade, stage.subjectId]);

  const handleSelectOption = useCallback((optionIndex: number) => {
    if (selectedOption !== null || finishedResult || !currentItem) return;
    const question = currentItem.question;
    const responseTimeMs = Math.max(0, Date.now() - questionStartRef.current);
    const usedHint = hintUsedRef.current;
    const isCorrect = optionIndex === question.answerIndex;

    setSelectedOption(optionIndex);
    recordMathAnswerStreak(isCorrect, question);

    if (currentItem.isRetry) {
      if (isCorrect) {
        const baseDmg = Math.ceil(maxMonsterHp / Math.max(1, baseQuestionCount));
        const isLastQuestion = currentIndex >= queue.length - 1;
        setMonsterHp((prev) => (isLastQuestion ? 0 : Math.max(1, prev - baseDmg)));
        setRepairedIds((prev) => (prev.includes(currentItem.originId) ? prev : [...prev, currentItem.originId]));
        setAttemptOutcomes((prev) =>
          prev.map((item) => (item.question.id === currentItem.originId ? { ...item, repairedInRound: true } : item)),
        );
        triggerHitAnimation(`修復 -${baseDmg}!`, false);
        playCorrect(1);
      } else {
        triggerHurtAnimation();
        playWrong();
        startReadLock();
      }
      return;
    }

    setAttemptOutcomes((prev) => [...prev, { question, wasCorrect: isCorrect, usedHint, responseTimeMs }]);
    if (isCorrect) {
      const nextCombo = combo + 1;
      const isUltReady = perkMode !== 'disabled' && comboGauge >= COMBO_GAUGE_MAX;
      const isFirstStrike = perkMode === 'full' && firstStrikeAvailable;
      const isCrit = isUltReady || isFirstStrike || nextCombo >= 3;
      const { scaledDmg, nextHp } = computeHitDamage({
        queueLength: queue.length,
        currentIndex,
        monsterHp,
        maxMonsterHp,
        nextCombo,
        isUltReady,
        isFirstStrike,
        ultMultiplier,
      });

      setCombo(nextCombo);
      setMaxCombo((prev) => Math.max(prev, nextCombo));
      setCorrectCount((prev) => prev + 1);
      setMonsterHp(nextHp);
      if (isFirstStrike) setFirstStrikeAvailable(false);
      if (perkMode !== 'disabled') {
        if (isUltReady) {
          setComboGauge(0);
          if (perkMode === 'full' && ultBonusCoinsPerCast > 0) {
            setUltBonusCoins((prev) => prev + ultBonusCoinsPerCast);
          }
        } else {
          setComboGauge((prev) => Math.min(COMBO_GAUGE_MAX, prev + 1));
        }
      }
      const isCritDisplay = isCrit && scaledDmg > 1;
      const hitLabel = isUltReady
        ? `必殺 -${scaledDmg}!`
        : isFirstStrike
          ? `破防 -${scaledDmg}!`
          : isCritDisplay
            ? `暴擊 CRIT -${scaledDmg}!`
            : `-${scaledDmg}`;
      triggerHitAnimation(hitLabel, isCritDisplay);
      if (isWrongReview) {
        setSolvedWrongIds((prev) => (prev.includes(question.id) ? prev : [...prev, question.id]));
      }
      if (isCrit) playCrit();
      else playCorrect(nextCombo);
    } else {
      const shieldResult =
        allowHeartElimination && perkMode === 'full'
          ? computeShieldHit(shield, hearts)
          : { blocked: false, nextShield: shield, nextHearts: allowHeartElimination ? Math.max(0, hearts - 1) : hearts };
      if (shieldResult.blocked) {
        setShield(shieldResult.nextShield);
        setPetSkillUsedCount((prev) => prev + 1);
        triggerHitAnimation('護盾抵銷!', true);
      } else {
        setCombo(0);
        setComboGauge(0);
        if (allowHeartElimination) setHearts(shieldResult.nextHearts);
        triggerHurtAnimation();
      }
      setWrongQuestions((prev) => [...prev, question]);
      playWrong();
      startReadLock();
      if ((shieldResult.nextHearts > 0 || !allowHeartElimination) && !queuedRetryIdsRef.current.has(currentItem.originId)) {
        queuedRetryIdsRef.current.add(currentItem.originId);
        setQueue((prev) => insertRetryQuestion(prev, currentIndex, question, currentItem.originId));
      }
    }
  }, [
    allowHeartElimination, baseQuestionCount, combo, comboGauge, currentIndex, currentItem,
    finishedResult, firstStrikeAvailable, hearts, isWrongReview, maxMonsterHp, monsterHp,
    perkMode, queue.length, recordMathAnswerStreak, selectedOption, shield, startReadLock,
    triggerHitAnimation, triggerHurtAnimation, ultBonusCoinsPerCast, ultMultiplier,
  ]);

  const finalizeBattle = useCallback(() => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    clearReadLock();
    stopSpeech();
    const durationSec = Math.max(1, Math.round((Date.now() - roundStartRef.current) / 1000));
    const { result: rawResult, survived } = buildBattleResult({
      stage, baseQuestionCount, correctCount, hearts, maxCombo, allowHeartElimination,
      isWrongReview, effectiveBattleMode, isDynamic, initialPrevStars: initialPrevStarsRef.current,
      wrongQuestions, solvedWrongIds, attemptOutcomes, repairedCount: repairedIds.length,
      durationSec,
    });
    const coinBreakdown: Array<{ label: string; coins: number }> = [];
    if (rawResult.coinsEarned > 0) {
      coinBreakdown.push({ label: '答題與通關獎勵', coins: rawResult.coinsEarned });
    }
    const petExtraCoins =
      perkMode === 'full' && survived
        ? Math.round(rawResult.coinsEarned * (1 + petSkill.coinBonusRatio)) - rawResult.coinsEarned
        : 0;
    if (petExtraCoins > 0) {
      coinBreakdown.push({ label: '夥伴技能加成', coins: petExtraCoins });
    }
    if (perkMode === 'full' && survived && ultBonusCoins > 0) {
      coinBreakdown.push({ label: '大招獎勵', coins: ultBonusCoins });
    }
    const baseCoinsWithBonus = rawResult.coinsEarned + petExtraCoins + (perkMode === 'full' && survived ? ultBonusCoins : 0);
    const challengeBonus =
      challengeMode && effectiveBattleMode !== 'mock-exam' ? baseCoinsWithBonus : 0;
    if (challengeBonus > 0) {
      coinBreakdown.push({ label: '雙倍挑戰加成', coins: challengeBonus });
    }
    const appliedAdventureBonus =
      survived && adventureBonusCoins > 0 ? adventureBonusCoins : 0;
    if (appliedAdventureBonus > 0) {
      coinBreakdown.push({ label: '冒險事件加成', coins: appliedAdventureBonus });
    }
    const bountyBonus =
      effectiveBattleMode === 'wrong-review' && solvedWrongIds.length > 0 ? 15 : 0;
    if (bountyBonus > 0) {
      coinBreakdown.push({ label: '錯題懸賞任務', coins: bountyBonus });
    }
    const totalCoins = baseCoinsWithBonus + challengeBonus + appliedAdventureBonus + bountyBonus;
    const result: BattleResult = {
      ...rawResult,
      coinsEarned: totalCoins,
      coinBreakdown:
        coinBreakdown.length > 1 || bountyBonus > 0 || appliedAdventureBonus > 0
          ? coinBreakdown
          : undefined,
    };
    const isPerfect = baseQuestionCount > 0 && correctCount >= baseQuestionCount;
    const leveledUp =
      getLevelFromXp(initialXp + result.xpEarned).level >
      getLevelFromXp(initialXp).level;
    clearBattleSnapshot(stage.id);
    setRestoredNotice(null);
    setFinishedResult(result);
    onFinishBattle(result);
    if (survived) {
      setMonsterHp(0);
      if (focusMode) {
        playVictory();
      } else if (isPerfect || leveledUp) {
        void confetti({ particleCount: isPerfect ? 110 : 80, spread: 75, origin: { y: 0.6 }, disableForReducedMotion: true });
      }
    } else {
      playDefeat();
    }
  }, [
    adventureBonusCoins, allowHeartElimination, attemptOutcomes, baseQuestionCount, challengeMode, clearReadLock, correctCount,
    effectiveBattleMode, focusMode, hearts, initialXp, isDynamic, isWrongReview, maxCombo,
    onFinishBattle, perkMode, petSkill.coinBonusRatio, repairedIds.length, solvedWrongIds, stage,
    ultBonusCoins, wrongQuestions,
  ]);

  const handleNext = useCallback(() => {
    if (isNextLocked) return;
    playTap();
    stopSpeech();
    clearReadLock();
    if ((allowHeartElimination && hearts <= 0) || currentIndex >= queue.length - 1) {
      finalizeBattle();
      return;
    }
    if (pendingScaffoldRef.current) {
      setActiveScaffold(pendingScaffoldRef.current);
      pendingScaffoldRef.current = null;
    }
    setCurrentIndex((prev) => prev + 1);
    setRestoredNotice(null);
    setSelectedOption(null);
    setHintLevel(0);
    setManualEliminatedIndices([]);
    setNumericInput('');
    setListeningRevealed(false);
    setScratchpadLayout((prev) => (prev === 'overlay' ? 'inline' : prev));
    hintUsedRef.current = false;
    questionStartRef.current = Date.now();
    if (typeof window !== 'undefined' && typeof window.scrollTo === 'function') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, [allowHeartElimination, clearReadLock, currentIndex, finalizeBattle, hearts, isNextLocked, queue.length]);

  const isNumericFillActive = Boolean(numericFillMode && isNumericAnswerQuestion(stage.subjectId, currentQuestion));

  const handleSubmitNumericInput = useCallback(() => {
    const trimmed = numericInput.trim();
    if (!currentQuestion || trimmed === '' || trimmed === '-') return;
    const target = Number(currentQuestion.options[currentQuestion.answerIndex]?.trim());
    const userVal = Number(trimmed);
    if (!Number.isFinite(userVal)) return;
    if (userVal === target) {
      handleSelectOption(currentQuestion.answerIndex);
    } else {
      const wrongIdx = currentQuestion.options.findIndex((_, i) => i !== currentQuestion.answerIndex);
      handleSelectOption(wrongIdx >= 0 ? wrongIdx : 0);
    }
  }, [currentQuestion, handleSelectOption, numericInput]);

  useBattleKeyboard({
    isOverlayOpen, hasFinishedResult: Boolean(finishedResult), isLoadingQuestions,
    conceptDrawerOpen, selectedOption, isNumericFillActive, isNextLocked,
    visibleOptionEntries, manualEliminatedSet, onCloseConceptDrawer,
    onNumericInputChange: setNumericInput, onSubmitNumericInput: handleSubmitNumericInput,
    onSelectOption: handleSelectOption, onNext: handleNext,
  });

  const handleRetry = useCallback(async () => {
    playTap();
    clearBattleSnapshot(stage.id);
    setRestoredNotice(null);
    const seq = ++requestSeqRef.current;
    resetRoundState();
    if (!isDynamicStage(stage)) {
      applyLoadedQuestions(stage.questions);
      return;
    }
    setIsLoadingQuestions(true);
    try {
      const nextQuestions = await resolveStageQuestionsAsync(stage, DEFAULT_DYNAMIC_COUNT, {
        enableInterleaving: true,
        prevStars: latestPrevStarsRef.current,
        isReviewMode: isWrongReview,
      });
      if (isMountedRef.current && requestSeqRef.current === seq) applyLoadedQuestions(nextQuestions);
    } catch {
      if (isMountedRef.current && requestSeqRef.current === seq) applyLoadedQuestions(stage.questions);
    }
  }, [applyLoadedQuestions, isMountedRef, isWrongReview, resetRoundState, stage]);

  const handleEliminateOptions = useCallback(() => {
    if (!currentQuestion) return;
    playTap();
    hintUsedRef.current = true;
    setManualEliminatedIndices(resolveHintEliminatedIndices(currentQuestion, isLowerGrade ? 1 : 2));
  }, [currentQuestion, isLowerGrade]);

  const handleRevealNextHint = useCallback(() => {
    playTap();
    hintUsedRef.current = true;
    setHintLevel((prev) => (prev < 3 ? ((prev + 1) as 0 | 1 | 2 | 3) : 3));
  }, []);

  const markRetry24hScheduled = useCallback((questionId: string) => {
    setRetry24hScheduledIds((prev) => (prev.includes(questionId) ? prev : [...prev, questionId]));
  }, []);

  // 台灣藍鵲 Stage 2+「藍鵲啄擊」：每累積第 4 題自動刪去 1 個錯誤選項（僅一般關卡／探險模式）
  useEffect(() => {
    if (perkMode !== 'full' || !petSkill.autoPeckEvery || !currentQuestion || selectedOption !== null) return;
    if (currentIndex > 0 && (currentIndex + 1) % petSkill.autoPeckEvery === 0) {
      const elim = resolveHintEliminatedIndices(currentQuestion, 1);
      if (elim.length > 0) {
        setManualEliminatedIndices((prev) => (prev.length > 0 ? prev : elim));
        setPetSkillUsedCount((prev) => prev + 1);
      }
    }
  }, [currentIndex, currentQuestion, perkMode, petSkill.autoPeckEvery, selectedOption]);

  const hpPercent = Math.round((monsterHp / maxMonsterHp) * 100);
  const ultReady = perkMode !== 'disabled' && comboGauge >= COMBO_GAUGE_MAX;
  const bossEnraged = hpPercent > 0 && hpPercent <= 50;
  const activePerkLabels = useMemo(() => activePerks.map((p) => p.label), [activePerks]);
  const petBadge = useMemo(
    () =>
      perkMode !== 'disabled'
        ? { emoji: petSkill.emoji, skillName: petSkill.skillName, usedCount: petSkillUsedCount }
        : undefined,
    [perkMode, petSkill.emoji, petSkill.skillName, petSkillUsedCount],
  );
  const { currentBaseNumber, progressPercent } = computeBattleProgress(
    queue, currentIndex, baseQuestionCount, selectedOption,
  );

  return {
    effectiveBattleMode, isWrongReview, allowHeartElimination, queue, baseQuestionCount,
    isLoadingQuestions, maxMonsterHp, currentIndex, hearts, shield, monsterHp, combo, comboGauge, maxCombo,
    ultReady, bossEnraged, petBadge, activePerkLabels,
    selectedOption, hintLevel, manualEliminatedIndices, manualEliminatedSet,
    activeScaffold, setActiveScaffold, wrongQuestions, attemptOutcomes,
    readLockRemainingMs: effects.readLockRemainingMs, monsterHit: effects.monsterHit,
    floatingDmg: effects.floatingDmg, finishedResult, scratchpadOpen, setScratchpadOpen,
    scratchpadLayout, setScratchpadLayout, retry24hScheduledIds, markRetry24hScheduled,
    isStubbornCurrent, variantOriginMap,
    numericFillMode, setNumericFillMode, numericInput, setNumericInput,
    listeningMode, setListeningMode, listeningRevealed, setListeningRevealed,
    initialXp, initialPrevStars, restoredNotice, currentItem, currentQuestion, stageGrade, isLowerGrade,
    visibleOptionEntries, hintLevels, hasInterleavedQuestions, interleavedReviewCount,
    isNextLocked, isNumericFillActive, hpPercent, currentBaseNumber, progressPercent,
    isAnswered: selectedOption !== null,
    isAnswerCorrect: currentQuestion ? selectedOption === currentQuestion.answerIndex : false,
    heroAnimClass: effects.heroAnimClass, monsterAnimClass: effects.monsterAnimClass,
    isMountedRef, clearReadLock, handleSelectOption, handleNext,
    handleSubmitNumericInput, handleRetry, handleEliminateOptions, handleRevealNextHint,
  };
}
