import { RotateCcw, Sparkles, Trophy } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { Grade, Question } from '../../types/quiz';
import {
  SPEED_TARGET_SCORE,
  TARGET_VERSUS_SCORE,
  type DuoMode,
  type PlayerState,
  type SpeedRoundState,
} from './duoTypes';

interface DuoSplitPanelProps {
  who: 'A' | 'B';
  duoMode: DuoMode;
  playerName: string;
  playerGrade: Grade;
  state: PlayerState;
  question: Question | null;
  flipTop: boolean;
  onAnswer: (who: 'A' | 'B', optIdx: number) => void;
}

export function DuoSplitPanel({
  who,
  duoMode,
  playerName,
  playerGrade,
  state,
  question,
  flipTop,
  onAnswer,
}: DuoSplitPanelProps) {
  const isA = who === 'A';
  const roundKey = `${who}-${question?.id ?? 'none'}-${state.index}`;
  const [hoverArmed, setHoverArmed] = useState(false);

  useEffect(() => {
    setHoverArmed(false);
  }, [roundKey]);

  const themeBg = isA
    ? 'border-sky-300 bg-gradient-to-b from-sky-50 to-white'
    : 'border-emerald-300 bg-gradient-to-b from-emerald-50 to-white';

  return (
    <div
      data-testid={`duo-panel-${who}`}
      className={`flex flex-1 flex-col justify-between rounded-3xl border-3 p-4 shadow-sm ${themeBg} ${
        isA && flipTop ? 'rotate-180' : ''
      }`}
    >
      <div className="mb-2 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span
            className={`rounded-full px-3 py-1 text-xs font-black text-white ${
              isA ? 'bg-sky-600' : 'bg-emerald-600'
            }`}
          >
            {playerName} · {playerGrade}年級
          </span>
          {state.combo >= 2 && (
            <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-black text-amber-700">
              {state.combo} 連擊
            </span>
          )}
        </div>
        <div className="text-sm font-black text-slate-700">
          得分：{state.score}
          {duoMode === 'versus' ? ` / ${TARGET_VERSUS_SCORE}` : ''}
        </div>
      </div>

      {question ? (
        <div>
          <div className="mb-3 rounded-2xl bg-white/90 px-4 py-3 text-base font-black text-slate-800 shadow-inner sm:text-lg">
            {question.prompt}
          </div>
          <div
            key={roundKey}
            onPointerMove={() => {
              if (!hoverArmed) setHoverArmed(true);
            }}
            className="grid grid-cols-2 gap-2"
          >
            {question.options.map((opt, idx) => {
              let btnCls = hoverArmed
                ? 'border-slate-200 bg-white text-slate-800 hover:border-amber-400 hover:bg-amber-50'
                : 'border-slate-200 bg-white text-slate-800';
              if (state.feedback !== null) {
                if (idx === question.answerIndex) {
                  btnCls = 'border-emerald-500 bg-emerald-100 text-emerald-900';
                } else if (idx === state.pickedIdx) {
                  btnCls = 'border-rose-400 bg-rose-50 text-rose-800';
                } else {
                  btnCls = 'border-slate-200 bg-slate-100 text-slate-400';
                }
              }
              return (
                <button
                  key={`${roundKey}-${idx}`}
                  type="button"
                  disabled={state.feedback !== null}
                  onClick={() => onAnswer(who, idx)}
                  className={`min-h-[44px] touch-manipulation rounded-2xl border-2 px-3 py-3 text-left text-sm font-extrabold transition-transform active:scale-[0.98] sm:text-base ${btnCls}`}
                >
                  <span className="mr-1.5 inline-block font-black text-slate-400">
                    {['A', 'B', 'C', 'D'][idx]}.
                  </span>
                  {opt}
                </button>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="py-8 text-center text-sm font-bold text-slate-400">
          載入題目中...
        </div>
      )}
    </div>
  );
}

interface DuoSpeedBuzzPanelProps {
  who: 'A' | 'B';
  playerName: string;
  score: number;
  combo: number;
  question: Question | undefined;
  speedState: SpeedRoundState;
  flipTop: boolean;
  onBuzzAnswer: (who: 'A' | 'B', optIdx: number) => void;
}

export function DuoSpeedBuzzPanel({
  who,
  playerName,
  score,
  combo,
  question,
  speedState,
  flipTop,
  onBuzzAnswer,
}: DuoSpeedBuzzPanelProps) {
  const isA = who === 'A';
  const isLocked = isA ? speedState.lockedA : speedState.lockedB;
  const isRoundDone = speedState.winnerThisRound !== null;
  const keys = isA ? ['1', '2', '3', '4'] : ['7', '8', '9', '0'];
  const roundKey = `${who}-${question?.id ?? 'none'}-${speedState.questionIndex}`;
  const [hoverArmed, setHoverArmed] = useState(false);

  useEffect(() => {
    setHoverArmed(false);
  }, [roundKey]);

  return (
    <div
      data-testid={`speed-panel-${who}`}
      className={`flex flex-1 flex-col justify-between rounded-3xl border-3 p-4 shadow-sm ${
        isA
          ? 'border-sky-300 bg-gradient-to-b from-sky-50 to-white'
          : 'border-emerald-300 bg-gradient-to-b from-emerald-50 to-white'
      } ${isA && flipTop ? 'rotate-180' : ''}`}
    >
      <div className="mb-2 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span
            className={`rounded-full px-3 py-1 text-xs font-black text-white ${
              isA ? 'bg-sky-600' : 'bg-emerald-600'
            }`}
          >
            {playerName}
          </span>
          {combo >= 2 && (
            <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-black text-amber-700">
              {combo} 連擊
            </span>
          )}
          {isLocked && !isRoundDone && (
            <span className="rounded-full bg-rose-100 px-2.5 py-0.5 text-xs font-black text-rose-700">
              本題鎖定
            </span>
          )}
        </div>
        <div className="text-sm font-black text-slate-700">
          積分：{score}（先達 {SPEED_TARGET_SCORE} 分勝）
        </div>
      </div>

      {question && (
        <div>
          <div className="mb-2.5 rounded-2xl bg-white/95 px-4 py-2.5 text-sm font-black text-slate-800 shadow-inner sm:text-base">
            {question.prompt}
          </div>
          <div
            key={roundKey}
            onPointerMove={() => {
              if (!hoverArmed) setHoverArmed(true);
            }}
            className="grid grid-cols-2 gap-2"
          >
            {question.options.map((opt, idx) => {
              let btnCls = hoverArmed
                ? 'border-slate-200 bg-white text-slate-800 hover:border-violet-400 hover:bg-violet-50'
                : 'border-slate-200 bg-white text-slate-800';
              if (isRoundDone) {
                if (idx === question.answerIndex) {
                  btnCls = 'border-emerald-500 bg-emerald-100 text-emerald-900';
                } else {
                  btnCls = 'border-slate-200 bg-slate-100 text-slate-400';
                }
              } else if (isLocked) {
                btnCls = 'border-slate-200 bg-slate-100 text-slate-400 opacity-60';
              }
              return (
                <button
                  key={`${roundKey}-${idx}`}
                  type="button"
                  disabled={isLocked || isRoundDone}
                  onClick={() => onBuzzAnswer(who, idx)}
                  className={`min-h-[44px] touch-manipulation rounded-2xl border-2 px-3 py-2.5 text-left text-sm font-extrabold transition-transform active:scale-[0.97] ${btnCls}`}
                >
                  <span className="mr-1.5 inline-flex items-center gap-1 font-black text-slate-400">
                    {['A', 'B', 'C', 'D'][idx]}.
                    <span className="hidden text-xs font-bold text-slate-400 md:inline">
                      [{keys[idx]}]
                    </span>
                  </span>
                  {opt}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

interface DuoFinishedCardProps {
  duoMode: DuoMode;
  nameA: string;
  nameB: string;
  gradeA: Grade;
  gradeB: Grade;
  scoreA: number;
  scoreB: number;
  leaderboard?: DuoLeaderboardEntry[];
  onReplay: () => void;
  onBackToLobby?: () => void;
  onClose: () => void;
}

import { MascotCompanion } from '../MascotCompanion';

export interface DuoLeaderboardEntry {
  name: string;
  wins: number;
  bestScore: number;
}

export const DUO_LEADERBOARD_KEY = 'edu_quiz_duo_leaderboard_v1';

export function readDuoLeaderboard(): DuoLeaderboardEntry[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(DUO_LEADERBOARD_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function recordDuoMatchResult(
  nameA: string,
  scoreA: number,
  nameB: string,
  scoreB: number,
  isCoop: boolean,
): DuoLeaderboardEntry[] {
  if (typeof window === 'undefined') return [];
  try {
    const list = readDuoLeaderboard();
    const map = new Map<string, DuoLeaderboardEntry>();
    for (const item of list) {
      if (item && typeof item.name === 'string') map.set(item.name, item);
    }
    const update = (name: string, score: number, won: boolean) => {
      const clean = name.trim();
      if (!clean) return;
      const prev = map.get(clean) ?? { name: clean, wins: 0, bestScore: 0 };
      map.set(clean, {
        name: clean,
        wins: prev.wins + (won ? 1 : 0),
        bestScore: Math.max(prev.bestScore, score),
      });
    };
    update(nameA, scoreA, isCoop || scoreA > scoreB);
    update(nameB, scoreB, isCoop || scoreB > scoreA);
    const sorted = Array.from(map.values())
      .sort(
        (a, b) =>
          b.wins - a.wins ||
          b.bestScore - a.bestScore ||
          a.name.localeCompare(b.name, 'zh-Hant'),
      )
      .slice(0, 6);
    window.localStorage.setItem(DUO_LEADERBOARD_KEY, JSON.stringify(sorted));
    return sorted;
  } catch {
    return readDuoLeaderboard();
  }
}

export function DuoFinishedCard({
  duoMode,
  nameA,
  nameB,
  gradeA,
  gradeB,
  scoreA,
  scoreB,
  leaderboard: leaderboardProp,
  onReplay,
  onBackToLobby,
  onClose,
}: DuoFinishedCardProps) {
  const leaderboard = leaderboardProp ?? readDuoLeaderboard();
  return (
    <div className="mx-auto my-auto w-full max-w-md rounded-3xl border-4 border-amber-300 bg-white p-6 text-center shadow-lg">
      <div className="mx-auto mb-2 flex items-center justify-center gap-2">
        <MascotCompanion state="victory" size={64} />
        <div className="flex h-14 w-14 items-center justify-center rounded-full bg-amber-100 text-amber-500">
          <Trophy className="h-8 w-8" />
        </div>
      </div>
      <h2 className="text-2xl font-black text-slate-800">
        {duoMode === 'coop'
          ? '雙人合作打敗大魔王！'
          : scoreA === scoreB
            ? '勢均力敵！平手！'
            : scoreA > scoreB
              ? `恭喜 ${nameA} 獲勝！`
              : `恭喜 ${nameB} 獲勝！`}
      </h2>
      <p className="mt-2 text-sm font-bold text-slate-600">
        {nameA}（{gradeA}年級）{scoreA} 分 · {nameB}（{gradeB}年級）{scoreB} 分
      </p>
      <div className="my-4 inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-4 py-1.5 text-sm font-black text-amber-800">
        <Sparkles className="h-4 w-4" />
        已為目前帳號加上 +
        {duoMode === 'coop' ? 40 : duoMode === 'speed' ? 50 : 30} 金幣！
      </div>
      {leaderboard.length > 0 && (
        <div className="mb-4 rounded-2xl border border-amber-200 bg-amber-50/60 p-3 text-left">
          <div className="mb-1.5 text-xs font-black text-amber-900">
            🏆 家庭同機對戰排行榜
          </div>
          <div className="space-y-1">
            {leaderboard.slice(0, 4).map((entry, idx) => (
              <div
                key={entry.name}
                className="flex items-center justify-between text-xs font-bold text-slate-700"
              >
                <span>
                  {idx + 1}. {entry.name}
                </span>
                <span className="tabular-nums text-amber-800">
                  {entry.wins} 勝 · 最高 {entry.bestScore} 分
                </span>
              </div>
            ))}
          </div>
          <p className="mt-2 text-xs font-medium text-amber-800/80">
            排序規則：依勝場、最高分；兩者相同時按暱稱順序排列。
            {leaderboard.some((entry) => entry.bestScore > SPEED_TARGET_SCORE)
              ? `（註：超過 ${SPEED_TARGET_SCORE} 分之紀錄為舊版賽制歷史成績）`
              : ''}
          </p>
        </div>
      )}
      <div className="mt-4 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={onReplay}
          className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-2xl bg-amber-500 px-3 py-3 text-sm font-black text-white hover:bg-amber-600"
        >
          <RotateCcw className="h-4 w-4" />
          再玩一局（同模式）
        </button>
        {onBackToLobby && (
          <button
            type="button"
            onClick={onBackToLobby}
            className="min-h-[44px] flex-1 rounded-2xl border-2 border-violet-200 bg-violet-50 px-3 py-3 text-sm font-black text-violet-800 hover:bg-violet-100"
          >
            回大廳換模式
          </button>
        )}
        <button
          type="button"
          onClick={onClose}
          className="min-h-[44px] flex-1 rounded-2xl bg-slate-100 px-3 py-3 text-sm font-black text-slate-700 hover:bg-slate-200"
        >
          返回地圖
        </button>
      </div>
    </div>
  );
}
