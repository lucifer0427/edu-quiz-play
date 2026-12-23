import { Lock, RotateCcw, ShieldAlert, X } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { playTap } from '../utils/sound';

interface ParentGateModalProps {
  open: boolean;
  savedPin?: string;
  description?: string;
  onSuccess: () => void;
  onClose: () => void;
  onResetPin?: () => void;
}

export interface AdultChallenge {
  expr: string;
  answer: number;
}

const HOLD_UNLOCK_MS = 2000;
const HOLD_RESET_MS = 3000;
const HOLD_TICK_MS = 50;

function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

export function generateAdultChallenge(prevExpr?: string): AdultChallenge {
  for (let attempt = 0; attempt < 10; attempt++) {
    const useTwoStep = Math.random() < 0.5;
    let candidate: AdultChallenge;
    if (useTwoStep) {
      const a = randInt(24, 68);
      const b = randInt(13, 27);
      const c = randInt(45, 189);
      candidate = {
        expr: `${a} × ${b} - ${c}`,
        answer: a * b - c,
      };
    } else {
      let a = randInt(123, 389);
      while (a % 10 === 0) a = randInt(123, 389);
      let b = randInt(13, 29);
      while (b % 10 === 0) b = randInt(13, 29);
      candidate = {
        expr: `${a} × ${b}`,
        answer: a * b,
      };
    }
    if (candidate.expr !== prevExpr) return candidate;
  }
  return { expr: '237 × 16', answer: 237 * 16 };
}

export function generateResetChallenge(prevExpr?: string): AdultChallenge {
  for (let attempt = 0; attempt < 10; attempt++) {
    let a = randInt(123, 349);
    while (a % 10 === 0) a = randInt(123, 349);
    let b = randInt(12, 24);
    while (b % 10 === 0) b = randInt(12, 24);
    const c = randInt(1050, 2890);
    const candidate = {
      expr: `${a} × ${b} + ${c}`,
      answer: a * b + c,
    };
    if (candidate.expr !== prevExpr) return candidate;
  }
  return { expr: '243 × 17 + 1285', answer: 243 * 17 + 1285 };
}

export function ParentGateModal({
  open,
  savedPin,
  description,
  onSuccess,
  onClose,
  onResetPin,
}: ParentGateModalProps) {
  const [answer, setAnswer] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [resetMode, setResetMode] = useState(false);
  const [holdProgress, setHoldProgress] = useState(0);
  const [challenge, setChallenge] = useState<AdultChallenge>(() =>
    generateAdultChallenge(),
  );
  const [resetChallenge, setResetChallenge] = useState<AdultChallenge>(() =>
    generateResetChallenge(),
  );

  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  const answerRef = useRef(answer);
  answerRef.current = answer;
  const challengeRef = useRef(challenge);
  challengeRef.current = challenge;
  const resetChallengeRef = useRef(resetChallenge);
  resetChallengeRef.current = resetChallenge;
  const holdTimerRef = useRef<number | null>(null);
  const holdIntervalRef = useRef<number | null>(null);
  const holdCompletedRef = useRef(false);
  const holdActiveRef = useRef(false);

  const clearHoldTimers = useCallback(() => {
    if (holdTimerRef.current !== null) {
      window.clearTimeout(holdTimerRef.current);
      holdTimerRef.current = null;
    }
    if (holdIntervalRef.current !== null) {
      window.clearInterval(holdIntervalRef.current);
      holdIntervalRef.current = null;
    }
    holdActiveRef.current = false;
    setHoldProgress(0);
  }, []);

  useEffect(() => {
    if (!open) {
      clearHoldTimers();
      setAnswer('');
      setError('');
      setNotice('');
      setResetMode(false);
      setChallenge((prev) => generateAdultChallenge(prev.expr));
      setResetChallenge((prev) => generateResetChallenge(prev.expr));
      return;
    }

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        playTap();
        clearHoldTimers();
        setAnswer('');
        setError('');
        setNotice('');
        setResetMode(false);
        onCloseRef.current();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      clearHoldTimers();
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, clearHoldTimers]);

  useEffect(() => {
    return () => {
      clearHoldTimers();
    };
  }, [clearHoldTimers]);

  if (!open) return null;

  const hasPin = Boolean(savedPin && /^\d{4}$/.test(savedPin));

  const startHold = (durationMs: number, mode: 'unlock' | 'reset') => {
    clearHoldTimers();
    holdCompletedRef.current = false;
    holdActiveRef.current = true;
    setError('');
    const startedAt = Date.now();

    holdIntervalRef.current = window.setInterval(() => {
      const elapsed = Date.now() - startedAt;
      setHoldProgress(Math.min(100, Math.round((elapsed / durationMs) * 100)));
    }, HOLD_TICK_MS);

    holdTimerRef.current = window.setTimeout(() => {
      holdCompletedRef.current = true;
      clearHoldTimers();
      const trimmed = answerRef.current.trim();
      if (mode === 'reset') {
        if (trimmed && Number(trimmed) === resetChallengeRef.current.answer) {
          onResetPin?.();
          setResetMode(false);
          setAnswer('');
          setError('');
          setNotice('已清除舊的家長密碼，所有學習進度、錯題本與記憶樹紀錄皆完整保留。');
          setChallenge((prev) => generateAdultChallenge(prev.expr));
        } else {
          setError('答案不對喔！請由家長協助計算並輸入正確答案後再清除密碼。');
        }
        return;
      }

      if (trimmed && Number(trimmed) === challengeRef.current.answer) {
        setAnswer('');
        setError('');
        setNotice('');
        onSuccess();
      } else {
        setError('答案不對喔！請由家長協助計算並輸入正確答案。');
      }
    }, durationMs);
  };

  const cancelHold = (mode: 'unlock' | 'reset') => {
    if (!holdActiveRef.current) return;
    clearHoldTimers();
    if (!holdCompletedRef.current) {
      setError(
        mode === 'reset'
          ? '請長按按鈕 3 秒以清除家長密碼。'
          : '請長按按鈕 2 秒以確認解鎖。',
      );
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (resetMode) {
      setError('請長按按鈕 3 秒以清除家長密碼。');
      return;
    }
    const trimmed = answer.trim();
    if (hasPin) {
      if (trimmed === savedPin) {
        setAnswer('');
        setError('');
        setNotice('');
        onSuccess();
      } else {
        setError('家長密碼不正確，請再試一次。');
      }
      return;
    }

    setError('請長按按鈕 2 秒以確認解鎖。');
  };

  const activeHoldMs = resetMode ? HOLD_RESET_MS : HOLD_UNLOCK_MS;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="家長身份驗證"
    >
      <div className="w-full max-w-sm rounded-3xl border-2 border-emerald-300 bg-white p-6 shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2">
            <Lock className="h-5 w-5 text-emerald-600" />
            <h3 className="text-lg font-black text-slate-800">
              {resetMode ? '重設家長密碼' : '家長管理驗證'}
            </h3>
          </div>
          <button
            type="button"
            onClick={() => {
              playTap();
              clearHoldTimers();
              setAnswer('');
              setError('');
              setNotice('');
              setResetMode(false);
              onClose();
            }}
            aria-label="關閉家長驗證"
            className="min-h-[40px] min-w-[40px] rounded-xl bg-slate-100 p-2 text-slate-500 hover:bg-slate-200"
          >
            <X className="mx-auto h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-3">
          {description && !resetMode && (
            <p className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-bold leading-relaxed text-amber-900">
              {description}
            </p>
          )}

          {notice && (
            <p className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-bold leading-relaxed text-emerald-900">
              {notice}
            </p>
          )}

          {resetMode ? (
            <>
              <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2.5 text-xs font-bold leading-relaxed text-amber-900">
                <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                <span>
                  重設只會清除 4 位數家長密碼，不會刪除任何學習進度、錯題本或記憶樹紀錄。
                </span>
              </div>
              <p className="text-sm font-bold text-slate-700">
                請由家長完成進階驗證題：{resetChallenge.expr} = ?
              </p>
              <input
                type="number"
                inputMode="numeric"
                autoFocus
                value={answer}
                onChange={(e) => {
                  setAnswer(e.target.value);
                  setError('');
                }}
                placeholder="輸入進階驗證結果"
                className="w-full rounded-2xl border-2 border-slate-200 px-4 py-2.5 text-center text-lg font-black text-slate-900 focus:border-emerald-400 focus:outline-none"
              />
              {error && <p className="text-xs font-bold text-rose-600">{error}</p>}
              <button
                type="button"
                aria-label="長按 3 秒清除密碼"
                onPointerDown={() => startHold(HOLD_RESET_MS, 'reset')}
                onPointerUp={() => cancelHold('reset')}
                onPointerLeave={() => cancelHold('reset')}
                onPointerCancel={() => cancelHold('reset')}
                className="btn-3d relative min-h-[44px] w-full overflow-hidden rounded-2xl bg-rose-600 py-2.5 text-sm font-black text-white shadow-[0_3px_0_#be123c] hover:bg-rose-500 select-none touch-none"
              >
                <span
                  aria-hidden="true"
                  className="absolute inset-y-0 left-0 bg-white/25 transition-[width] duration-75"
                  style={{ width: `${holdProgress}%` }}
                />
                <span className="relative z-10 inline-flex items-center justify-center gap-1.5">
                  <RotateCcw className="h-4 w-4" />
                  {holdProgress > 0
                    ? `長按中... ${Math.ceil(((100 - holdProgress) / 100) * (activeHoldMs / 1000))} 秒`
                    : '長按 3 秒清除密碼'}
                </span>
              </button>
              <button
                type="button"
                onClick={() => {
                  playTap();
                  clearHoldTimers();
                  setResetMode(false);
                  setAnswer('');
                  setError('');
                }}
                className="min-h-[40px] w-full rounded-2xl bg-slate-100 py-2 text-xs font-bold text-slate-600 hover:bg-slate-200"
              >
                返回輸入密碼
              </button>
            </>
          ) : (
            <>
              <p className="text-sm font-bold text-slate-700">
                {hasPin
                  ? '請輸入 4 位數家長管理密碼：'
                  : `請計算成人驗證題以解鎖家長功能：${challenge.expr} = ?`}
              </p>
              <input
                type={hasPin ? 'password' : 'number'}
                inputMode="numeric"
                autoFocus
                value={answer}
                onChange={(e) => {
                  setAnswer(e.target.value);
                  setError('');
                }}
                placeholder={hasPin ? '輸入 4 碼數字密碼' : '輸入計算結果'}
                className="w-full rounded-2xl border-2 border-slate-200 px-4 py-2.5 text-center text-lg font-black text-slate-900 focus:border-emerald-400 focus:outline-none"
              />
              {error && <p className="text-xs font-bold text-rose-600">{error}</p>}

              {hasPin ? (
                <button
                  type="submit"
                  className="btn-3d min-h-[44px] w-full rounded-2xl bg-emerald-600 py-2.5 text-sm font-black text-white shadow-[0_3px_0_#047857] hover:bg-emerald-500"
                >
                  確認解鎖
                </button>
              ) : (
                <button
                  type="button"
                  aria-label="長按 2 秒確認解鎖"
                  onPointerDown={() => startHold(HOLD_UNLOCK_MS, 'unlock')}
                  onPointerUp={() => cancelHold('unlock')}
                  onPointerLeave={() => cancelHold('unlock')}
                  onPointerCancel={() => cancelHold('unlock')}
                  className="btn-3d relative min-h-[44px] w-full overflow-hidden rounded-2xl bg-emerald-600 py-2.5 text-sm font-black text-white shadow-[0_3px_0_#047857] hover:bg-emerald-500 select-none touch-none"
                >
                  <span
                    aria-hidden="true"
                    className="absolute inset-y-0 left-0 bg-white/25 transition-[width] duration-75"
                    style={{ width: `${holdProgress}%` }}
                  />
                  <span className="relative z-10">
                    {holdProgress > 0
                      ? `長按中... ${Math.ceil(((100 - holdProgress) / 100) * (activeHoldMs / 1000))} 秒`
                      : '長按 2 秒確認解鎖'}
                  </span>
                </button>
              )}

              {hasPin && onResetPin && (
                <button
                  type="button"
                  onClick={() => {
                    playTap();
                    clearHoldTimers();
                    setAnswer('');
                    setError('');
                    setNotice('');
                    setResetChallenge((prev) => generateResetChallenge(prev.expr));
                    setResetMode(true);
                  }}
                  className="min-h-[40px] w-full rounded-2xl bg-slate-50 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100"
                >
                  忘記密碼？
                </button>
              )}
            </>
          )}
        </form>
      </div>
    </div>
  );
}
