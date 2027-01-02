import { ArrowLeft, Clock, FlipVertical2, Heart, Users, Zap } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { Grade, LocalProfileMeta, Question } from '../types/quiz';
import { playBuzzer, playCorrect, playTap, playVictory, playWrong } from '../utils/sound';
import { getWeeklyWorldBoss } from '../utils/weeklyBoss';
import {
  DuoFinishedCard,
  DuoSpeedBuzzPanel,
  DuoSplitPanel,
  recordDuoMatchResult,
  type DuoLeaderboardEntry,
} from './duo/DuoPlayPanels';
import { DuoSetupPanel } from './duo/DuoSetupPanel';
import { loadQuestionsForGrade } from './duo/duoQuestionLoader';
import {
  SPEED_MAX_QUESTIONS,
  SPEED_ROUND_SECONDS,
  SPEED_TARGET_SCORE,
  TARGET_VERSUS_SCORE,
  type DuoMode,
  type DuoSubject,
  type PlayerState,
  type SpeedRoundState,
} from './duo/duoTypes';

interface SiblingDuoArenaProps {
  open: boolean;
  profiles?: LocalProfileMeta[];
  defaultGradeA?: Grade;
  defaultGradeB?: Grade;
  defaultNameA?: string;
  defaultNameB?: string;
  questionLoader?: (grade: Grade, subject: DuoSubject) => Promise<Question[]>;
  onAwardCoins: (coins: number) => void;
  onWeeklyBossDefeated?: (weekKey: string) => void;
  onClose: () => void;
}

export function SiblingDuoArena({
  open,
  profiles = [],
  defaultGradeA = 5,
  defaultGradeB = 2,
  defaultNameA = '大寶',
  defaultNameB = '二寶',
  questionLoader = loadQuestionsForGrade,
  onAwardCoins,
  onWeeklyBossDefeated,
  onClose,
}: SiblingDuoArenaProps) {
  const { weekKey: weeklyBossKey, boss: weeklyBoss } = getWeeklyWorldBoss();
  const [phase, setPhase] = useState<'setup' | 'playing' | 'finished'>('setup');
  const [duoMode, setDuoMode] = useState<DuoMode>('coop');
  const [subject, setSubject] = useState<DuoSubject>('math');
  const [flipTop, setFlipTop] = useState(true);
  const [gradeA, setGradeA] = useState<Grade>(defaultGradeA);
  const [gradeB, setGradeB] = useState<Grade>(defaultGradeB);
  const [nameA, setNameA] = useState(defaultNameA);
  const [nameB, setNameB] = useState(defaultNameB);
  const [nameErrorA, setNameErrorA] = useState<string | null>(null);
  const [nameErrorB, setNameErrorB] = useState<string | null>(null);
  const [leaveConfirmOpen, setLeaveConfirmOpen] = useState(false);
  const [lastReactionSec, setLastReactionSec] = useState<number | null>(null);
  const [finishedLeaderboard, setFinishedLeaderboard] = useState<
    DuoLeaderboardEntry[] | undefined
  >(undefined);

  const [questionsA, setQuestionsA] = useState<Question[]>([]);
  const [questionsB, setQuestionsB] = useState<Question[]>([]);
  const [loading, setLoading] = useState(false);

  const [playerA, setPlayerA] = useState<PlayerState>({
    index: 0,
    score: 0,
    combo: 0,
    feedback: null,
    pickedIdx: null,
  });
  const [playerB, setPlayerB] = useState<PlayerState>({
    index: 0,
    score: 0,
    combo: 0,
    feedback: null,
    pickedIdx: null,
  });
  const [bossHp, setBossHp] = useState(100);

  const [speedState, setSpeedState] = useState<SpeedRoundState>({
    questionIndex: 0,
    timeLeft: SPEED_ROUND_SECONDS,
    lockedA: false,
    lockedB: false,
    winnerThisRound: null,
    pickedOptIdx: null,
    lastMessage: null,
  });

  const roundFinishedRef = useRef(false);
  const timersRef = useRef<number[]>([]);
  const bossHpRef = useRef(100);
  const openRef = useRef(open);
  openRef.current = open;
  const phaseRef = useRef(phase);
  phaseRef.current = phase;
  const leaveConfirmRef = useRef(leaveConfirmOpen);
  leaveConfirmRef.current = leaveConfirmOpen;
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  const startSeqRef = useRef(0);
  const speedRoundStartRef = useRef(Date.now());
  const pausedAtRef = useRef<number | null>(null);
  useEffect(() => {
    if (leaveConfirmOpen) {
      if (pausedAtRef.current === null) pausedAtRef.current = Date.now();
    } else if (pausedAtRef.current !== null) {
      speedRoundStartRef.current += Date.now() - pausedAtRef.current;
      pausedAtRef.current = null;
    }
  }, [leaveConfirmOpen]);
  const dialogRef = useRef<HTMLDivElement>(null);
  const scoreARef = useRef(0);
  scoreARef.current = playerA.score;
  const scoreBRef = useRef(0);
  scoreBRef.current = playerB.score;

  const finalizeDuoMatch = useCallback(
    (coins: number, explicitScoreA?: number, explicitScoreB?: number) => {
      const finalA = explicitScoreA ?? scoreARef.current;
      const finalB = explicitScoreB ?? scoreBRef.current;
      const updated = recordDuoMatchResult(
        nameA || '大寶',
        finalA,
        nameB || '二寶',
        finalB,
        duoMode === 'coop',
      );
      setFinishedLeaderboard(updated);
      playVictory();
      onAwardCoins(coins);
      if (duoMode === 'coop') {
        onWeeklyBossDefeated?.(weeklyBossKey);
      }
      setPhase('finished');
    },
    [duoMode, nameA, nameB, onAwardCoins, onWeeklyBossDefeated, weeklyBossKey],
  );

  const clearTimers = useCallback(() => {
    for (const id of timersRef.current) {
      window.clearTimeout(id);
    }
    timersRef.current = [];
  }, []);

  const resetToLobby = useCallback(() => {
    startSeqRef.current += 1;
    clearTimers();
    roundFinishedRef.current = false;
    bossHpRef.current = 100;
    setLoading(false);
    setNameErrorA(null);
    setNameErrorB(null);
    setLeaveConfirmOpen(false);
    setLastReactionSec(null);
    setPhase('setup');
  }, [clearTimers]);

  const handleRequestClose = useCallback(() => {
    playTap();
    if (phaseRef.current === 'playing') {
      setLeaveConfirmOpen(true);
    } else {
      setLeaveConfirmOpen(false);
      onCloseRef.current();
    }
  }, []);

  useEffect(() => {
    if (phase !== 'playing') {
      setLeaveConfirmOpen(false);
    }
  }, [phase]);

  useEffect(() => {
    if (phase === 'playing' && duoMode === 'speed' && speedState.winnerThisRound === null) {
      speedRoundStartRef.current = Date.now();
    }
  }, [phase, duoMode, speedState.questionIndex, speedState.winnerThisRound]);

  useEffect(() => {
    if (!open) {
      resetToLobby();
      return () => clearTimers();
    }
    dialogRef.current?.focus();
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        playTap();
        if (leaveConfirmRef.current) {
          setLeaveConfirmOpen(false);
        } else if (phaseRef.current === 'playing') {
          setLeaveConfirmOpen(true);
        } else {
          onCloseRef.current();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      clearTimers();
    };
  }, [open, clearTimers, resetToLobby]);

  const startDuoGame = useCallback(async () => {
    const cleanA = nameA.trim();
    const cleanB = nameB.trim();
    if (!cleanA || !cleanB) {
      setNameErrorA(cleanA ? null : '請輸入玩家 A 的暱稱！');
      setNameErrorB(cleanB ? null : '請輸入玩家 B 的暱稱！');
      return;
    }
    setNameErrorA(null);
    setNameErrorB(null);
    playTap();
    clearTimers();
    const seq = ++startSeqRef.current;
    roundFinishedRef.current = false;
    bossHpRef.current = 100;
    setLoading(true);
    try {
      const loadWithTimeout = (g: Grade, s: DuoSubject) =>
        new Promise<Question[]>((resolve) => {
          let settled = false;
          const finish = (qs: Question[]) => {
            if (settled) return;
            settled = true;
            window.clearTimeout(timerId);
            resolve(qs);
          };
          const timerId = window.setTimeout(() => finish([]), 8000);
          questionLoader(g, s)
            .then((qs) => finish(qs))
            .catch(() => finish([]));
        });
      if (duoMode === 'speed') {
        const sharedGrade = (Math.min(gradeA, gradeB) as Grade) || gradeA;
        let sharedQs = await loadWithTimeout(sharedGrade, subject);
        if (sharedQs.length === 0) {
          const { buildFallbackMathQuestions } = await import('./duo/duoQuestionLoader');
          sharedQs = buildFallbackMathQuestions(sharedGrade, 12);
        }
        if (!openRef.current || startSeqRef.current !== seq) return;
        setQuestionsA(sharedQs);
        setQuestionsB(sharedQs);
      } else {
        const [qA, qB] = await Promise.all([
          loadWithTimeout(gradeA, subject),
          loadWithTimeout(gradeB, subject),
        ]);
        const needFallback = qA.length === 0 || qB.length === 0;
        const { buildFallbackMathQuestions } = needFallback
          ? await import('./duo/duoQuestionLoader')
          : { buildFallbackMathQuestions: null };
        if (!openRef.current || startSeqRef.current !== seq) return;
        setQuestionsA(
          qA.length > 0 ? qA : buildFallbackMathQuestions!(gradeA, 12),
        );
        setQuestionsB(
          qB.length > 0 ? qB : buildFallbackMathQuestions!(gradeB, 12),
        );
      }
      setPlayerA({ index: 0, score: 0, combo: 0, feedback: null, pickedIdx: null });
      setPlayerB({ index: 0, score: 0, combo: 0, feedback: null, pickedIdx: null });
      setBossHp(100);
      setSpeedState({
        questionIndex: 0,
        timeLeft: SPEED_ROUND_SECONDS,
        lockedA: false,
        lockedB: false,
        winnerThisRound: null,
        pickedOptIdx: null,
        lastMessage: null,
      });
      setPhase('playing');
    } finally {
      if (openRef.current && startSeqRef.current === seq) {
        setLoading(false);
      }
    }
  }, [clearTimers, duoMode, gradeA, gradeB, nameA, nameB, questionLoader, subject]);

  const advanceSpeedRound = useCallback(
    (nextScoreA: number, nextScoreB: number, curIdx: number) => {
      const nextIdx = curIdx + 1;
      const reachedTarget =
        nextScoreA >= SPEED_TARGET_SCORE || nextScoreB >= SPEED_TARGET_SCORE;
      const outOfQuestions =
        nextIdx >=
        Math.min(SPEED_MAX_QUESTIONS, questionsA.length || SPEED_MAX_QUESTIONS);

      if ((reachedTarget || outOfQuestions) && !roundFinishedRef.current) {
        roundFinishedRef.current = true;
        const t = window.setTimeout(() => {
          finalizeDuoMatch(50, nextScoreA, nextScoreB);
        }, 700);
        timersRef.current.push(t);
        return;
      }

      const t = window.setTimeout(() => {
        if (document.activeElement instanceof HTMLElement) {
          document.activeElement.blur();
        }
        setSpeedState({
          questionIndex: nextIdx,
          timeLeft: SPEED_ROUND_SECONDS,
          lockedA: false,
          lockedB: false,
          winnerThisRound: null,
          pickedOptIdx: null,
          lastMessage: null,
        });
      }, 900);
      timersRef.current.push(t);
    },
    [finalizeDuoMatch, questionsA.length],
  );

  // Speed mode countdown timer
  useEffect(() => {
    if (
      !open ||
      phase !== 'playing' ||
      duoMode !== 'speed' ||
      leaveConfirmOpen ||
      speedState.winnerThisRound !== null ||
      roundFinishedRef.current
    ) {
      return;
    }

    if (speedState.timeLeft <= 0) {
      playWrong();
      setSpeedState((prev) => ({
        ...prev,
        winnerThisRound: 'none',
        lastMessage: '時間到！無人搶答成功，直接進入下一題',
      }));
      advanceSpeedRound(playerA.score, playerB.score, speedState.questionIndex);
      return;
    }

    const id = window.setTimeout(() => {
      setSpeedState((prev) => ({
        ...prev,
        timeLeft: Math.max(0, prev.timeLeft - 1),
      }));
    }, 1000);
    return () => window.clearTimeout(id);
  }, [
    open,
    phase,
    duoMode,
    leaveConfirmOpen,
    speedState.timeLeft,
    speedState.winnerThisRound,
    speedState.questionIndex,
    playerA.score,
    playerB.score,
    advanceSpeedRound,
  ]);

  const handleSpeedAnswer = useCallback(
    (who: 'A' | 'B', optIdx: number) => {
      if (
        phase !== 'playing' ||
        duoMode !== 'speed' ||
        roundFinishedRef.current ||
        speedState.winnerThisRound !== null
      ) {
        return;
      }
      if (who === 'A' && speedState.lockedA) return;
      if (who === 'B' && speedState.lockedB) return;

      const q = questionsA[speedState.questionIndex];
      if (!q) return;

      const isCorrect = optIdx === q.answerIndex;
      const pName = who === 'A' ? nameA || '大寶' : nameB || '二寶';

      if (isCorrect) {
        playBuzzer();
        playCorrect();
        const curCombo = who === 'A' ? playerA.combo : playerB.combo;
        const nextCombo = curCombo + 1;
        const pts = nextCombo >= 2 ? 3 : 2;
        const nextScoreA =
          who === 'A'
            ? Math.min(SPEED_TARGET_SCORE, playerA.score + pts)
            : playerA.score;
        const nextScoreB =
          who === 'B'
            ? Math.min(SPEED_TARGET_SCORE, playerB.score + pts)
            : playerB.score;
        const reactionSec = Math.max(
          0.1,
          Math.round((Date.now() - speedRoundStartRef.current) / 100) / 10,
        );

        if (who === 'A') {
          setPlayerA((prev) => ({
            ...prev,
            score: Math.min(SPEED_TARGET_SCORE, prev.score + pts),
            combo: nextCombo,
          }));
          setPlayerB((prev) => ({ ...prev, combo: 0 }));
        } else {
          setPlayerB((prev) => ({
            ...prev,
            score: Math.min(SPEED_TARGET_SCORE, prev.score + pts),
            combo: nextCombo,
          }));
          setPlayerA((prev) => ({ ...prev, combo: 0 }));
        }

        const prevScore = who === 'A' ? playerA.score : playerB.score;
        const capped = prevScore + pts > SPEED_TARGET_SCORE;
        const actualDelta = Math.max(0, Math.min(SPEED_TARGET_SCORE, prevScore + pts) - prevScore);
        setLastReactionSec(reactionSec);
        setSpeedState((prev) => ({
          ...prev,
          winnerThisRound: who,
          pickedOptIdx: optIdx,
          lastMessage: capped
            ? `${pName} 搶答成功！+${actualDelta} 分（原 +${pts}，已封頂 ${SPEED_TARGET_SCORE} 分！）`
            : `${pName} 搶答成功！+${pts} 分${nextCombo >= 2 ? '（連擊加分！）' : ''}`,
        }));
        advanceSpeedRound(nextScoreA, nextScoreB, speedState.questionIndex);
      } else {
        playWrong();
        const nextScoreA =
          who === 'A' ? Math.max(0, playerA.score - 1) : playerA.score;
        const nextScoreB =
          who === 'B' ? Math.max(0, playerB.score - 1) : playerB.score;

        if (who === 'A') {
          setPlayerA((prev) => ({ ...prev, score: nextScoreA, combo: 0 }));
        } else {
          setPlayerB((prev) => ({ ...prev, score: nextScoreB, combo: 0 }));
        }

        const bothLocked =
          (who === 'A' ? true : speedState.lockedA) &&
          (who === 'B' ? true : speedState.lockedB);

        if (bothLocked) {
          setSpeedState((prev) => ({
            ...prev,
            lockedA: true,
            lockedB: true,
            winnerThisRound: 'none',
            pickedOptIdx: optIdx,
            lastMessage: `雙方皆答錯！正確答案是 ${['A', 'B', 'C', 'D'][q.answerIndex]}. ${q.options[q.answerIndex]}`,
          }));
          advanceSpeedRound(nextScoreA, nextScoreB, speedState.questionIndex);
        } else {
          const otherName = who === 'A' ? nameB || '二寶' : nameA || '大寶';
          setSpeedState((prev) => ({
            ...prev,
            lockedA: who === 'A' ? true : prev.lockedA,
            lockedB: who === 'B' ? true : prev.lockedB,
            lastMessage: `${pName} 答錯 -1 分！換 ${otherName} 補答！`,
          }));
        }
      }
    },
    [
      phase,
      duoMode,
      speedState,
      questionsA,
      nameA,
      nameB,
      playerA.combo,
      playerA.score,
      playerB.combo,
      playerB.score,
      advanceSpeedRound,
    ],
  );

  // Desktop keyboard shortcuts for Speed Duel (A: 1-4, B: 7-0)
  useEffect(() => {
    if (!open || phase !== 'playing' || duoMode !== 'speed') return;
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }
      if (['1', '2', '3', '4'].includes(e.key)) {
        handleSpeedAnswer('A', Number(e.key) - 1);
      } else if (e.key === '7') {
        handleSpeedAnswer('B', 0);
      } else if (e.key === '8') {
        handleSpeedAnswer('B', 1);
      } else if (e.key === '9') {
        handleSpeedAnswer('B', 2);
      } else if (e.key === '0') {
        handleSpeedAnswer('B', 3);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, phase, duoMode, handleSpeedAnswer]);

  if (!open) return null;

  const handleSplitAnswer = (who: 'A' | 'B', optIdx: number) => {
    if (phase !== 'playing' || roundFinishedRef.current) return;
    const isA = who === 'A';
    const state = isA ? playerA : playerB;
    const list = isA ? questionsA : questionsB;
    if (state.feedback !== null || list.length === 0) return;

    const q = list[state.index % list.length];
    const isCorrect = optIdx === q.answerIndex;

    if (isCorrect) {
      playCorrect();
    } else {
      playWrong();
    }

    const nextScore = isCorrect ? state.score + 1 : state.score;
    const nextCombo = isCorrect ? state.combo + 1 : 0;
    const setter = isA ? setPlayerA : setPlayerB;

    setter({
      index: state.index,
      score: nextScore,
      combo: nextCombo,
      feedback: isCorrect ? 'correct' : 'wrong',
      pickedIdx: optIdx,
    });

    if (duoMode === 'coop' && isCorrect) {
      const dmg = 15 + Math.min(10, nextCombo * 2);
      const nextHp = Math.max(0, bossHpRef.current - dmg);
      bossHpRef.current = nextHp;
      setBossHp(nextHp);
      if (nextHp === 0 && !roundFinishedRef.current) {
        roundFinishedRef.current = true;
        const capturedA = who === 'A' ? nextScore : scoreARef.current;
        const capturedB = who === 'B' ? nextScore : scoreBRef.current;
        const t = window.setTimeout(() => {
          finalizeDuoMatch(
            40,
            Math.max(capturedA, scoreARef.current),
            Math.max(capturedB, scoreBRef.current),
          );
        }, 450);
        timersRef.current.push(t);
        return;
      }
    } else if (
      duoMode === 'versus' &&
      nextScore >= TARGET_VERSUS_SCORE &&
      !roundFinishedRef.current
    ) {
      roundFinishedRef.current = true;
      const capturedA = who === 'A' ? nextScore : scoreARef.current;
      const capturedB = who === 'B' ? nextScore : scoreBRef.current;
      const t = window.setTimeout(() => {
        finalizeDuoMatch(
          30,
          Math.max(capturedA, scoreARef.current),
          Math.max(capturedB, scoreBRef.current),
        );
      }, 450);
      timersRef.current.push(t);
      return;
    }

    const advanceTimer = window.setTimeout(() => {
      if (document.activeElement instanceof HTMLElement) {
        document.activeElement.blur();
      }
      setter((curr) => ({
        ...curr,
        index: curr.index + 1,
        feedback: null,
        pickedIdx: null,
      }));
    }, 550);
    timersRef.current.push(advanceTimer);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col overflow-y-auto bg-slate-900/75 p-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] backdrop-blur-sm sm:p-5 sm:pb-[calc(1.25rem+env(safe-area-inset-bottom))]"
      role="dialog"
      aria-modal="true"
      aria-label="雙人同機對戰大廳"
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        className="mx-auto flex w-full max-w-4xl flex-1 flex-col rounded-3xl border-4 border-amber-300 bg-amber-50 p-4 shadow-2xl focus:outline-none sm:p-6"
      >
        {/* Top bar */}
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleRequestClose}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-white px-3 py-2 text-xs font-black text-slate-700 shadow-sm hover:bg-slate-100"
            >
              <ArrowLeft className="h-4 w-4" />
              離開對戰模式
            </button>
            <span className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-violet-600 to-fuchsia-600 px-3 py-1.5 text-xs font-black text-white shadow-sm">
              <Users className="h-4 w-4" />
              雙人同機對戰大廳
            </span>
          </div>

          {phase === 'playing' && (
            <button
              type="button"
              onClick={() => {
                playTap();
                setFlipTop((v) => !v);
              }}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-black shadow-sm transition ${
                flipTop
                  ? 'bg-violet-600 text-white'
                  : 'bg-white text-slate-700 hover:bg-slate-100'
              }`}
            >
              <FlipVertical2 className="h-4 w-4" />
              {flipTop ? '面對面旋轉：開' : '面對面旋轉：關'}
            </button>
          )}
        </div>

        {phase === 'setup' && (
          <DuoSetupPanel
            profiles={profiles}
            duoMode={duoMode}
            subject={subject}
            flipTop={flipTop}
            gradeA={gradeA}
            gradeB={gradeB}
            nameA={nameA}
            nameB={nameB}
            nameErrorA={nameErrorA}
            nameErrorB={nameErrorB}
            loading={loading}
            onChangeMode={setDuoMode}
            onChangeSubject={setSubject}
            onChangeFlipTop={setFlipTop}
            onChangeGradeA={setGradeA}
            onChangeGradeB={setGradeB}
            onChangeNameA={(v) => {
              setNameA(v);
              if (nameErrorA) setNameErrorA(null);
            }}
            onChangeNameB={(v) => {
              setNameB(v);
              if (nameErrorB) setNameErrorB(null);
            }}
            onStart={startDuoGame}
          />
        )}

        {phase === 'playing' && duoMode !== 'speed' && (
          <div className="flex flex-1 flex-col gap-3">
            <DuoSplitPanel
              who="A"
              duoMode={duoMode}
              playerName={nameA || '大寶'}
              playerGrade={gradeA}
              state={playerA}
              question={
                questionsA.length > 0
                  ? questionsA[playerA.index % questionsA.length]
                  : null
              }
              flipTop={flipTop}
              onAnswer={handleSplitAnswer}
            />

            <div className="flex items-center justify-between gap-3 rounded-2xl border-2 border-amber-300 bg-white px-4 py-2.5 shadow-sm">
              {duoMode === 'coop' ? (
                <>
                  <div className="flex flex-wrap items-center gap-2 text-sm font-black text-rose-600">
                    <Heart className="h-5 w-5 fill-rose-500 text-rose-500" />
                    <span className="rounded-lg bg-rose-100 px-2 py-0.5 text-xs font-black text-rose-800">
                      本週魔王：{weeklyBoss.name}
                    </span>
                    <span>魔王血量：{bossHp} / 100</span>
                  </div>
                  <div className="h-3 flex-1 overflow-hidden rounded-full bg-rose-100">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-rose-500 to-orange-500 transition-all duration-300"
                      style={{ width: `${bossHp}%` }}
                    />
                  </div>
                </>
              ) : (
                <div className="flex w-full items-center justify-around text-sm font-black text-slate-700">
                  <span className="text-sky-700">
                    {nameA}：{playerA.score} 分
                  </span>
                  <span className="rounded-full bg-amber-100 px-3 py-0.5 text-xs text-amber-800">
                    先達 {TARGET_VERSUS_SCORE} 分獲勝
                  </span>
                  <span className="text-emerald-700">
                    {nameB}：{playerB.score} 分
                  </span>
                </div>
              )}
            </div>

            <DuoSplitPanel
              who="B"
              duoMode={duoMode}
              playerName={nameB || '二寶'}
              playerGrade={gradeB}
              state={playerB}
              question={
                questionsB.length > 0
                  ? questionsB[playerB.index % questionsB.length]
                  : null
              }
              flipTop={flipTop}
              onAnswer={handleSplitAnswer}
            />
          </div>
        )}

        {phase === 'playing' && duoMode === 'speed' && (
          <div className="flex flex-1 flex-col gap-3">
            <DuoSpeedBuzzPanel
              who="A"
              playerName={nameA || '大寶'}
              score={playerA.score}
              combo={playerA.combo}
              question={questionsA[speedState.questionIndex]}
              speedState={speedState}
              flipTop={flipTop}
              onBuzzAnswer={handleSpeedAnswer}
            />

            <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border-2 border-violet-300 bg-white px-4 py-2.5 shadow-sm">
              <div className="flex items-center gap-2 text-sm font-black text-violet-700">
                <Zap className="h-4 w-4" />
                第 {speedState.questionIndex + 1} /{' '}
                {Math.min(
                  SPEED_MAX_QUESTIONS,
                  questionsA.length || SPEED_MAX_QUESTIONS,
                )}{' '}
                題
              </div>

              <div className="flex flex-1 flex-wrap items-center justify-center gap-1.5 text-center text-xs font-black text-slate-700 sm:text-sm">
                <span>{speedState.lastMessage ?? '誰先答對就得 +2 分（2 連擊以上 +3 分）！答錯 -1 分'}</span>
                {speedState.winnerThisRound !== null &&
                  speedState.winnerThisRound !== 'none' &&
                  lastReactionSec !== null && (
                    <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-black text-amber-800 tabular-nums">
                      反應約 {lastReactionSec} 秒
                    </span>
                  )}
              </div>

              <div
                className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-black ${
                  speedState.timeLeft <= 4
                    ? 'bg-rose-100 text-rose-700'
                    : 'bg-violet-100 text-violet-800'
                }`}
              >
                <Clock className="h-3.5 w-3.5" />
                {speedState.timeLeft}s
              </div>
            </div>

            <DuoSpeedBuzzPanel
              who="B"
              playerName={nameB || '二寶'}
              score={playerB.score}
              combo={playerB.combo}
              question={questionsA[speedState.questionIndex]}
              speedState={speedState}
              flipTop={flipTop}
              onBuzzAnswer={handleSpeedAnswer}
            />
          </div>
        )}

        {phase === 'finished' && (
          <DuoFinishedCard
            duoMode={duoMode}
            nameA={nameA || '大寶'}
            nameB={nameB || '二寶'}
            gradeA={gradeA}
            gradeB={gradeB}
            scoreA={playerA.score}
            scoreB={playerB.score}
            leaderboard={finishedLeaderboard}
            onReplay={startDuoGame}
            onBackToLobby={() => {
              playTap();
              resetToLobby();
            }}
            onClose={onClose}
          />
        )}
      </div>

      {leaveConfirmOpen && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-900/50 p-4"
          role="alertdialog"
          aria-modal="true"
          aria-labelledby="duo-leave-confirm-title"
          aria-describedby="duo-leave-confirm-desc"
        >
          <div className="w-full max-w-sm rounded-3xl border-2 border-amber-300 bg-white p-6 text-center shadow-2xl">
            <h2
              id="duo-leave-confirm-title"
              className="text-lg font-black text-slate-800"
            >
              確定要離開對戰嗎？
            </h2>
            <p
              id="duo-leave-confirm-desc"
              className="mt-2 text-sm font-bold text-slate-600"
            >
              這局對戰還沒結束，離開後本局分數與進度不會保留喔。
            </p>
            <div className="mt-5 flex flex-wrap justify-center gap-3">
              <button
                type="button"
                onClick={() => {
                  playTap();
                  setLeaveConfirmOpen(false);
                }}
                className="min-h-[44px] flex-1 rounded-2xl bg-amber-500 px-4 py-2.5 text-sm font-black text-white shadow-sm hover:bg-amber-600"
              >
                繼續對戰
              </button>
              <button
                type="button"
                onClick={() => {
                  playTap();
                  setLeaveConfirmOpen(false);
                  onClose();
                }}
                className="min-h-[44px] flex-1 rounded-2xl border border-slate-300 bg-slate-50 px-4 py-2.5 text-sm font-black text-slate-700 hover:bg-slate-100"
              >
                確定離開
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default SiblingDuoArena;
