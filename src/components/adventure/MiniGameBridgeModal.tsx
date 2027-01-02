import { useMemo, useState } from 'react';
import { Gift, RotateCcw, Sparkles, X } from 'lucide-react';
import type { MiniGameBridgeResult } from '../../types/adventure';
import type { Stage } from '../../types/quiz';
import { getTriviaCardById, pickDailyTriviaCard, getTodayDateKey } from '../../utils/extraKnowledge';
import { playCorrect, playTap, playWrong } from '../../utils/sound';
import { RubyText } from '../RubyText';

interface MiniGameBridgeModalProps {
  open: boolean;
  stage: Stage;
  triviaCardId?: string;
  showZhuyin?: boolean;
  onResult: (result: MiniGameBridgeResult) => void;
  onClose: () => void;
}

interface QuickPuzzle {
  title: string;
  prompt: string;
  options: number[];
  answer: number;
}

function makeQuickPuzzle(seedStr: string): QuickPuzzle {
  let h = 0;
  for (let i = 0; i < seedStr.length; i += 1) {
    h = (h * 31 + seedStr.charCodeAt(i)) % 997;
  }
  const a = 3 + (h % 7);
  const b = 4 + ((h >> 2) % 6);
  const answer = a * b;
  const set = new Set<number>([answer]);
  set.add(answer + a);
  set.add(Math.max(1, answer - b));
  set.add(answer + 2);
  const options = Array.from(set).sort((x, y) => x - y);
  return {
    title: '教具速解機關鎖',
    prompt: `把寶箱密碼鎖轉到 ${a} × ${b} 的正確結果：`,
    options,
    answer,
  };
}

/**
 * 工具箱機關寶箱橋接元件：
 * - 不扣愛心、可自由重試
 * - 失敗 2 次後自動解鎖「改答趣味選擇題開啟寶箱」降級按鈕
 * - 統一回傳 { success, score }
 */
export function MiniGameBridgeModal({
  open,
  stage,
  triviaCardId,
  showZhuyin = false,
  onResult,
  onClose,
}: MiniGameBridgeModalProps) {
  const [failCount, setFailCount] = useState(0);
  const [fallbackMode, setFallbackMode] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [unlocked, setUnlocked] = useState(false);

  const puzzle = useMemo(() => makeQuickPuzzle(`${stage.id}:${stage.title}`), [stage.id, stage.title]);
  const triviaCard = useMemo(
    () =>
      (triviaCardId ? getTriviaCardById(triviaCardId) : undefined) ??
      pickDailyTriviaCard(getTodayDateKey(), 3),
    [triviaCardId],
  );

  if (!open) return null;

  const handlePuzzlePick = (val: number) => {
    if (unlocked) return;
    if (val === puzzle.answer) {
      playCorrect();
      setUnlocked(true);
      setFeedback('咔噠！機關鎖打開囉，獲得金幣獎勵！');
    } else {
      playWrong();
      const nextFails = failCount + 1;
      setFailCount(nextFails);
      setFeedback(
        nextFails >= 2
          ? '沒關係不扣愛心！可以再試一次，或改答趣味選擇題開箱喔！'
          : '密碼差一點點喔！不扣愛心，再試一次吧！',
      );
    }
  };

  const handleTriviaPick = (idx: number) => {
    if (unlocked) return;
    if (idx === triviaCard.answerIndex) {
      playCorrect();
      setUnlocked(true);
      setFeedback(`答對了！${triviaCard.takeaway}`);
    } else {
      playTap();
      setFeedback(`小提示：${triviaCard.explanationStep1}`);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="機關寶箱挑戰"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
    >
      <div className="w-full max-w-md space-y-4 rounded-3xl border-2 border-amber-300 bg-white p-5 shadow-xl sm:p-6">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-amber-100 text-amber-800">
              <Gift className="h-5 w-5" />
            </span>
            <div>
              <h3 className="text-lg font-black text-slate-900">
                {fallbackMode ? '趣味知識開寶箱' : puzzle.title}
              </h3>
              <p className="text-xs font-bold text-emerald-700">
                不扣愛心 · 可免費重試
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              playTap();
              onClose();
            }}
            aria-label="關閉寶箱"
            className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl bg-slate-100 text-slate-600 hover:bg-slate-200"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {!fallbackMode ? (
          <div className="space-y-3">
            <p className="rounded-2xl bg-amber-50 p-3.5 text-sm font-black text-amber-950">
              {puzzle.prompt}
            </p>
            <div className="grid grid-cols-2 gap-2.5">
              {puzzle.options.map((opt) => (
                <button
                  key={opt}
                  type="button"
                  disabled={unlocked}
                  onClick={() => handlePuzzlePick(opt)}
                  className="min-h-[48px] rounded-2xl border-2 border-slate-200 bg-white text-lg font-black text-slate-800 transition hover:border-amber-400 hover:bg-amber-50 disabled:opacity-60"
                >
                  {opt}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            <p className={`rounded-2xl bg-sky-50 p-3.5 text-sm font-bold text-sky-950 ${showZhuyin ? 'leading-[2.15]' : ''}`}>
              <RubyText text={triviaCard.prompt} enabled={showZhuyin} />
            </p>
            <div className="space-y-2">
              {triviaCard.options.map((opt, idx) => (
                <button
                  key={opt}
                  type="button"
                  disabled={unlocked}
                  onClick={() => handleTriviaPick(idx)}
                  className="min-h-[44px] w-full rounded-2xl border-2 border-sky-200 bg-white px-4 py-2.5 text-left text-sm font-black text-slate-800 transition hover:border-sky-400 hover:bg-sky-50 disabled:opacity-60"
                >
                  <RubyText text={opt} enabled={showZhuyin} />
                </button>
              ))}
            </div>
          </div>
        )}

        {feedback && (
          <div
            role="status"
            className={`rounded-2xl px-3.5 py-2.5 text-xs font-black sm:text-sm ${
              unlocked
                ? 'bg-emerald-100 text-emerald-900'
                : 'bg-amber-100 text-amber-900'
            }`}
          >
            {feedback}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          {!unlocked && failCount >= 2 && !fallbackMode && (
            <button
              type="button"
              onClick={() => {
                playTap();
                setFallbackMode(true);
                setFeedback(null);
              }}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-sky-300 bg-sky-50 px-3.5 py-2 text-xs font-black text-sky-900 transition hover:bg-sky-100"
            >
              <Sparkles className="h-4 w-4" />
              <span>改答趣味選擇題開啟寶箱</span>
            </button>
          )}
          {!unlocked && failCount > 0 && !fallbackMode && (
            <button
              type="button"
              onClick={() => {
                playTap();
                setFeedback(null);
              }}
              className="inline-flex min-h-[40px] items-center gap-1 rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>再試一次</span>
            </button>
          )}
          {unlocked && (
            <button
              type="button"
              onClick={() => {
                playTap();
                onResult({ success: true, score: fallbackMode ? 80 : 100 });
              }}
              className="ml-auto inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-black text-white shadow-sm transition hover:bg-emerald-700"
            >
              <Gift className="h-4 w-4" />
              <span>領取寶箱獎勵 (+15 金幣)</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
