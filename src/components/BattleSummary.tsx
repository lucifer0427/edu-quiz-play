import {
  ArrowLeft,
  Award,
  BookOpen,
  Clock,
  Flame,
  RotateCcw,
  Sparkles,
  Star,
  Volume2,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type {
  BattleMode,
  Question,
  QuestionAttemptOutcome,
  Stage,
  SubjectId,
} from '../types/quiz';
import { isDynamicStage } from '../utils/generators/registry';
import { playCoin, playFanfare, playStarChime, playTap } from '../utils/sound';
import { isSpeechSupported, speakText, stopSpeech } from '../utils/speech';
import { trackSummaryDwell } from '../utils/localAnalytics';
import { getLevelFromXp } from '../utils/storage';
import { HeroSprite } from './GameSprites';
import { MascotCompanion, type EquippedCosmetics } from './MascotCompanion';

export interface BattleResult {
  stageId: string;
  subjectId: SubjectId;
  stageTitle: string;
  stars: number;
  xpEarned: number;
  coinsEarned: number;
  correctCount: number;
  totalCount: number;
  wrongQuestions: Question[];
  solvedWrongIds: string[];
  isReviewMode: boolean;
  battleMode: BattleMode;
  attemptOutcomes: QuestionAttemptOutcome[];
  repairedCount: number;
  durationSec?: number;
  coinBreakdown?: Array<{ label: string; coins: number }>;
}

interface BattleSummaryProps {
  result: BattleResult;
  stage: Stage;
  selectedAvatarId: string;
  initialXp: number;
  previousStars?: number;
  maxCombo: number;
  focusMode: boolean;
  speechSlowMode: boolean;
  equippedCosmetics?: EquippedCosmetics;
  onRetry: () => void;
  onReviewLesson?: () => void;
  onOpenCertificate?: () => void;
  exitLabel?: string;
  onExit: () => void;
}

function formatDuration(sec: number): string {
  const safe = Math.max(1, Math.round(sec));
  if (safe < 60) return `${safe} 秒`;
  const mins = Math.floor(safe / 60);
  const rem = safe % 60;
  return rem === 0 ? `${mins} 分鐘` : `${mins} 分 ${rem} 秒`;
}

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function BattleSummary({
  result,
  stage,
  selectedAvatarId,
  initialXp,
  previousStars,
  maxCombo,
  focusMode,
  speechSlowMode,
  equippedCosmetics,
  onRetry,
  onReviewLesson,
  onOpenCertificate,
  exitLabel,
  onExit,
}: BattleSummaryProps) {
  const [summaryReady, setSummaryReady] = useState(false);
  useEffect(() => {
    setSummaryReady(false);
    const readyTimer = window.setTimeout(() => setSummaryReady(true), 500);
    const enterMs = Date.now();
    return () => {
      window.clearTimeout(readyTimer);
      trackSummaryDwell(Date.now() - enterMs);
    };
  }, [result.stageId]);
  const beforeLevelInfo = getLevelFromXp(initialXp);
  const afterLevelInfo = getLevelFromXp(initialXp + result.xpEarned);
  const beforeLevel = beforeLevelInfo.level;
  const afterLevel = afterLevelInfo.level;
  const leveledUp = afterLevel > beforeLevel;
  const xpToNextLevel = Math.max(
    0,
    afterLevelInfo.nextLevelXp - afterLevelInfo.currentLevelXp,
  );
  const won = result.stars > 0;
  const isPerfect = result.totalCount > 0 && result.correctCount >= result.totalCount;
  const isWrongReview = result.battleMode === 'wrong-review';
  const isMockExam = result.battleMode === 'mock-exam';
  const accuracyPercent = Math.round(
    (result.correctCount / Math.max(1, result.totalCount)) * 100,
  );
  const starImproved =
    result.battleMode === 'stage' &&
    previousStars !== undefined &&
    result.stars > previousStars;
  const needsLessonReview =
    Boolean(onReviewLesson) &&
    !isWrongReview &&
    (result.stars <= 1 || result.wrongQuestions.length >= 3);

  const shouldSkipInitially = useMemo(
    () => focusMode || prefersReducedMotion() || (!won && result.xpEarned === 0),
    [focusMode, result.xpEarned, won],
  );

  const [litStars, setLitStars] = useState<number>(() =>
    shouldSkipInitially ? result.stars : 0,
  );
  const [displayXp, setDisplayXp] = useState<number>(() =>
    shouldSkipInitially ? result.xpEarned : 0,
  );
  const [displayCoins, setDisplayCoins] = useState<number>(() =>
    shouldSkipInitially ? result.coinsEarned : 0,
  );
  const [animationDone, setAnimationDone] = useState<boolean>(
    shouldSkipInitially,
  );
  const timersRef = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const rafRef = useRef<number | null>(null);
  const skippedRef = useRef<boolean>(shouldSkipInitially);

  const clearCelebrationTimers = useCallback(() => {
    for (const t of timersRef.current) clearTimeout(t);
    timersRef.current = [];
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
  }, []);

  const skipAnimation = useCallback(() => {
    if (skippedRef.current) return;
    skippedRef.current = true;
    clearCelebrationTimers();
    setLitStars(result.stars);
    setDisplayXp(result.xpEarned);
    setDisplayCoins(result.coinsEarned);
    setAnimationDone(true);
  }, [clearCelebrationTimers, result.coinsEarned, result.stars, result.xpEarned]);

  useEffect(() => {
    if (shouldSkipInitially) {
      skippedRef.current = true;
      setLitStars(result.stars);
      setDisplayXp(result.xpEarned);
      setDisplayCoins(result.coinsEarned);
      setAnimationDone(true);
      return;
    }

    skippedRef.current = false;
    setLitStars(0);
    setDisplayXp(0);
    setDisplayCoins(0);
    setAnimationDone(false);

    if (isPerfect || leveledUp) {
      playFanfare();
    }

    // 1–3 星依序點亮並播放遞升叮聲（最晚 1.0s）
    for (let s = 1; s <= result.stars; s++) {
      const starDelay = 250 + (s - 1) * 320;
      const timer = setTimeout(() => {
        if (skippedRef.current) return;
        setLitStars(s);
        playStarChime(s - 1);
      }, starDelay);
      timersRef.current.push(timer);
    }

    // XP / 金幣數字於 1.1s 內完成動畫累加
    const countDurationMs = 1100;
    const startMs = Date.now();
    const tick = () => {
      if (skippedRef.current) return;
      const elapsed = Date.now() - startMs;
      const t = Math.min(1, elapsed / countDurationMs);
      const eased = 1 - Math.pow(1 - t, 3);
      setDisplayXp(Math.round(result.xpEarned * eased));
      setDisplayCoins(Math.round(result.coinsEarned * eased));
      if (t < 1) {
        rafRef.current = requestAnimationFrame(tick);
      } else {
        rafRef.current = null;
        if (result.coinsEarned > 0) playCoin();
      }
    };
    rafRef.current = requestAnimationFrame(tick);

    // 總時長嚴格收斂於 ≤ 1.6s
    const doneTimer = setTimeout(() => {
      skipAnimation();
    }, 1500);
    timersRef.current.push(doneTimer);

    return () => {
      clearCelebrationTimers();
    };
  }, [
    clearCelebrationTimers,
    isPerfect,
    leveledUp,
    result.coinsEarned,
    result.stars,
    result.xpEarned,
    shouldSkipInitially,
    skipAnimation,
  ]);

  const effectiveDurationSec = useMemo(() => {
    if (typeof result.durationSec === 'number' && result.durationSec > 0) {
      return result.durationSec;
    }
    if (result.attemptOutcomes.length === 0) return null;
    const totalMs = result.attemptOutcomes.reduce(
      (sum, o) => sum + Math.max(0, o.responseTimeMs),
      0,
    );
    return totalMs > 0 ? Math.max(1, Math.round(totalMs / 1000)) : null;
  }, [result.attemptOutcomes, result.durationSec]);

  return (
    <div className="mx-auto max-w-2xl px-4 py-8">
      <div
        onClick={() => {
          if (!animationDone) skipAnimation();
        }}
        data-testid="battle-summary-card"
        className={`${focusMode ? '' : 'animate-pop-in '}rounded-3xl border-2 border-amber-200 bg-white p-6 text-center shadow-lg sm:p-8`}
      >
        <div className="flex items-end justify-center gap-3">
          <MascotCompanion
            state={won ? 'victory' : 'wrong'}
            size={84}
            cosmetics={equippedCosmetics}
            focusMode={focusMode}
          />
          <HeroSprite avatarId={selectedAvatarId} size={84} />
        </div>

        <h2 className="mt-3 text-3xl font-black text-slate-800">
          {isMockExam
            ? won
              ? '模擬考完成！'
              : '模擬考結束，再接再厲！'
            : won
              ? '冒險大勝利！'
              : '差一點點就成功了！'}
        </h2>
        <p className="mt-1 text-sm font-bold text-slate-500">
          {stage.title} · 正確率 {accuracyPercent}% ·{' '}
          {result.repairedCount > 0
            ? `主線 ${result.totalCount} 題 · 首次答對 ${result.correctCount} 題（另有 ${result.repairedCount} 次錯題重測已修復）`
            : `答對 ${result.correctCount} / ${result.totalCount} 題`}
        </p>

        {!animationDone && (
          <p
            data-testid="battle-summary-animating-hint"
            className="mt-1 inline-flex items-center gap-1 rounded-full bg-amber-100 px-3 py-0.5 text-xs font-bold text-amber-800"
          >
            結算動畫中，跳動完成後為最終獎勵（點擊卡片可立即跳過慶祝動畫）
          </p>
        )}

        <div
          className="my-5 flex items-center justify-center gap-3"
          aria-label={`獲得 ${result.stars} 顆星（滿分 3 顆星）`}
        >
          {[1, 2, 3].map((s) => {
            const isLit = s <= litStars;
            return (
              <Star
                key={s}
                data-star-lit={isLit ? 'true' : 'false'}
                className={`h-12 w-12 transition-all duration-300 ${
                  isLit
                    ? `${focusMode ? 'scale-105' : 'scale-110'} fill-amber-400 text-amber-500 drop-shadow-sm`
                    : 'scale-95 fill-slate-200 text-slate-300'
                }`}
              />
            );
          })}
        </div>

        {leveledUp && (
          <div className="mb-4 inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-violet-500 to-fuchsia-500 px-4 py-2 text-sm font-black text-white shadow-sm">
            <Sparkles className="h-4 w-4" />
            <span>恭喜升級！目前等級 Lv.{afterLevel}</span>
          </div>
        )}

        <div className="grid grid-cols-2 gap-3 rounded-2xl bg-amber-50 p-4 sm:grid-cols-4">
          <div>
            <div className="text-xs font-bold text-slate-500">獲得經驗值</div>
            <div className="mt-0.5 text-2xl font-black text-violet-600 tabular-nums">
              +{displayXp} XP
            </div>
          </div>
          <div>
            <div className="text-xs font-bold text-slate-500">獲得金幣</div>
            <div className="mt-0.5 text-2xl font-black text-amber-600 tabular-nums">
              +{displayCoins}
            </div>
          </div>
          <div>
            <div className="text-xs font-bold text-slate-500">最高連擊</div>
            <div className="mt-0.5 inline-flex items-center justify-center gap-1 text-2xl font-black text-rose-500 tabular-nums">
              {maxCombo >= 2 && (
                <Flame
                  className={`h-5 w-5 text-orange-500 ${focusMode ? '' : 'animate-pulse'}`}
                  aria-hidden="true"
                />
              )}
              <span>{maxCombo} Combo</span>
            </div>
          </div>
          <div>
            <div className="text-xs font-bold text-slate-500">作答耗時</div>
            <div className="mt-0.5 inline-flex items-center justify-center gap-1 text-lg font-black text-sky-700 tabular-nums sm:text-xl">
              <Clock className="h-4 w-4 shrink-0 text-sky-500" aria-hidden="true" />
              <span>
                {effectiveDurationSec !== null
                  ? formatDuration(effectiveDurationSec)
                  : '—'}
              </span>
            </div>
          </div>
        </div>

        {result.coinBreakdown && result.coinBreakdown.length > 0 && (
          <div
            data-testid="battle-summary-coin-breakdown"
            className="mt-2 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 rounded-xl border border-amber-200 bg-amber-50/60 px-3 py-1.5 text-xs font-bold text-amber-900"
          >
            <span className="text-amber-700">金幣明細：</span>
            {result.coinBreakdown.map((item) => (
              <span key={item.label} className="tabular-nums">
                {item.label} +{item.coins}
              </span>
            ))}
            <span className="font-black text-amber-800 tabular-nums">
              （合計 +{result.coinsEarned}）
            </span>
          </div>
        )}

        <div className="mt-3 rounded-2xl border border-violet-200 bg-violet-50/70 px-4 py-3 text-left">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-black text-violet-900">
            <span>
              Lv.{afterLevel} {afterLevelInfo.title}
            </span>
            <span className="tabular-nums text-violet-700">
              距離 Lv.{afterLevel + 1} 還差 {xpToNextLevel} XP
            </span>
          </div>
          <div
            className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-white/90 ring-1 ring-violet-200"
            role="progressbar"
            aria-valuenow={afterLevelInfo.progressPercent}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="升級經驗值進度"
          >
            <div
              className="h-full rounded-full bg-gradient-to-r from-violet-500 to-fuchsia-500 transition-all duration-500"
              style={{ width: `${afterLevelInfo.progressPercent}%` }}
            />
          </div>
        </div>

        {(starImproved || result.repairedCount > 0 || isPerfect) && (
          <div className="mt-4 flex flex-wrap justify-center gap-2">
            {isPerfect && (
              <span className="rounded-xl bg-emerald-100 px-3 py-1.5 text-xs font-black text-emerald-900">
                🏆 本回合 100% 全對通關！
              </span>
            )}
            {starImproved && (
              <span className="rounded-xl bg-amber-100 px-3 py-1.5 text-xs font-black text-amber-900">
                📈 比上次進步了 +{result.stars - (previousStars ?? 0)} 顆星！
              </span>
            )}
            {result.repairedCount > 0 && (
              <span className="rounded-xl bg-teal-100 px-3 py-1.5 text-xs font-black text-teal-900">
                🔧 本回合已透過即時重測修復 {result.repairedCount} 題觀念！
              </span>
            )}
          </div>
        )}

        {isWrongReview && result.solvedWrongIds.length > 0 && (
          <p className="mt-3 rounded-xl bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-800">
            🌱 本回合完成複習 {result.solvedWrongIds.length}{' '}
            題，FSRS 記憶引擎已自動推進下一次複習排程！（已幫知識花園的小樹澆水囉！）
          </p>
        )}

        {isMockExam && result.wrongQuestions.length === 0 && (
          <p className="mt-3 rounded-xl bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-800">
            📝 模擬考全數答對！考前重點已經穩穩掌握囉！
          </p>
        )}

        {result.wrongQuestions.length > 0 && (
          <div className="mt-4 space-y-3 text-left">
            <p className="rounded-xl bg-rose-50 px-3 py-2 text-center text-xs font-bold text-rose-700">
              {isMockExam
                ? `本次模擬考答錯 ${result.wrongQuestions.length} 題，已收錄至「錯題本」排程複習，先來快速回顧：`
                : `這回合答錯的 ${result.wrongQuestions.length} 題已排入「錯題本」FSRS 今日複習佇列，先來快速回顧一次：`}
            </p>
            <div className="max-h-72 space-y-2.5 overflow-y-auto rounded-2xl border border-rose-200 bg-rose-50/40 p-3">
              {result.wrongQuestions.map((wq, idx) => (
                <div
                  key={wq.id}
                  className="rounded-xl border border-rose-100 bg-white p-3 shadow-2xs"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="text-xs font-black text-slate-800 sm:text-sm">
                      <span className="mr-1.5 inline-block rounded-md bg-rose-100 px-1.5 py-0.5 text-xs text-rose-700">
                        錯題 {idx + 1}
                      </span>
                      {wq.prompt}
                    </div>
                    {isSpeechSupported() && (
                      <button
                        type="button"
                        onClick={() =>
                          speakText(
                            `${wq.speechText || wq.prompt}。正確答案是：${wq.options[wq.answerIndex]}。${wq.explanation}`,
                            wq.speechLang || 'zh-TW',
                            {
                              grade: stage.curriculum?.grade,
                              slowMode: speechSlowMode,
                            },
                          )
                        }
                        aria-label="朗讀錯題與解析"
                        className="shrink-0 rounded-lg bg-violet-50 p-1.5 text-violet-600 hover:bg-violet-100"
                      >
                        <Volume2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                  <div className="mt-1.5 text-xs font-black text-emerald-700">
                    ✓ 正確答案：{wq.options[wq.answerIndex]}
                  </div>
                  <div className="mt-1 text-xs leading-relaxed font-medium text-slate-600">
                    <span className="font-bold text-amber-800">
                      小老師解析：
                    </span>
                    {wq.explanation}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {result.attemptOutcomes.length > 0 && (() => {
          const rushedWrongs = result.attemptOutcomes.filter(
            (o) => !o.wasCorrect && o.responseTimeMs > 0 && o.responseTimeMs < 2500,
          ).length;
          const hintWrongs = result.attemptOutcomes.filter(
            (o) => !o.wasCorrect && o.usedHint,
          ).length;
          const avgSec = Math.round(
            result.attemptOutcomes.reduce((s, o) => s + o.responseTimeMs, 0) /
              result.attemptOutcomes.length /
              1000,
          );
          const advice =
            rushedWrongs >= 2
              ? '⚡ 發現有幾題不到 2.5 秒就作答而失誤，下次先圈出關鍵字再選答案喔！'
              : hintWrongs >= 2
                ? '💡 使用提示後仍答錯較多，建議先回看「課程教學」把核心觀念弄懂！'
                : result.wrongQuestions.length > 0 && result.subjectId === 'math'
                  ? '🧮 偶有計算小失誤，建議搭配右上角「計算紙」列算式驗算！'
                  : '🌟 答題節奏穩健又專心，繼續保持這個好習慣！';
          return (
            <div className="mt-5 rounded-2xl border-2 border-sky-200 bg-sky-50/70 p-4 text-left">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-black text-sky-800">
                <span>🔍 本局作答習慣診斷</span>
                <span
                  className="rounded-full bg-white px-2.5 py-0.5 text-sky-700"
                  title="僅計算每題顯示到點選答案前的思考時間，不含閱讀解析與停頓"
                >
                  平均作答思考 {avgSec} 秒
                </span>
              </div>
              <p className="mt-1.5 text-xs font-bold leading-relaxed text-slate-700">
                {advice}
              </p>
            </div>
          );
        })()}

        <div className="mt-6 flex flex-wrap justify-center gap-3">
          {needsLessonReview && onReviewLesson && (
            <button
              type="button"
              disabled={!summaryReady}
              onClick={() => {
                if (!summaryReady) return;
                playTap();
                stopSpeech();
                onReviewLesson();
              }}
              className="btn-3d inline-flex min-h-[44px] items-center gap-2 rounded-2xl bg-sky-500 px-5 py-3 text-base font-black text-white shadow-[0_4px_0_#0284c7] hover:bg-sky-400 disabled:cursor-wait disabled:opacity-75"
            >
              <BookOpen className="h-5 w-5" />
              <span>回到微課程再看一次關鍵步驟</span>
            </button>
          )}
          {!isWrongReview && (
            <button
              type="button"
              disabled={!summaryReady}
              onClick={() => {
                if (!summaryReady) return;
                onRetry();
              }}
              className="btn-3d inline-flex min-h-[44px] items-center gap-2 rounded-2xl bg-amber-400 px-5 py-3 text-base font-black text-slate-900 shadow-[0_4px_0_#d97706] hover:bg-amber-300 disabled:cursor-wait disabled:opacity-75"
            >
              <RotateCcw className="h-5 w-5" />
              <span>
                {isMockExam
                  ? '再練一次同份試卷'
                  : isDynamicStage(stage)
                    ? '換新題再戰'
                    : '再挑戰一次'}
              </span>
            </button>
          )}
          {won && onOpenCertificate && (
            <button
              type="button"
              disabled={!summaryReady}
              onClick={() => {
                if (!summaryReady) return;
                playTap();
                onOpenCertificate();
              }}
              className="btn-3d inline-flex min-h-[44px] items-center gap-2 rounded-2xl border-2 border-amber-300 bg-amber-50 px-5 py-3 text-base font-black text-amber-900 shadow-[0_4px_0_#fcd34d] hover:bg-amber-100 disabled:cursor-wait disabled:opacity-75"
            >
              <Award className="h-5 w-5 text-amber-600" />
              <span>領取冒險小獎狀</span>
            </button>
          )}
          <button
            type="button"
            disabled={!summaryReady}
            onClick={() => {
              if (!summaryReady) return;
              playTap();
              stopSpeech();
              onExit();
            }}
            className="btn-3d inline-flex min-h-[44px] items-center gap-2 rounded-2xl border-2 border-slate-200 bg-white px-5 py-3 text-base font-black text-slate-700 shadow-[0_4px_0_#cbd5e1] hover:bg-slate-50 disabled:cursor-wait disabled:opacity-75"
          >
            <ArrowLeft className="h-5 w-5" />
            <span>{exitLabel ?? (isWrongReview ? '返回錯題本' : '返回主畫面')}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
