import { AlertTriangle, CheckCircle2, ChevronRight, HelpCircle, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { WorkedExampleData } from '../types/quiz';
import { RubyText } from './RubyText';

interface WorkedExampleSplitProps {
  data: WorkedExampleData;
  compact?: boolean;
  title?: string;
  showZhuyin?: boolean;
  activeStepIndex?: number;
  onActiveStepChange?: (idx: number) => void;
  onSpeakStep?: (stepText: string) => void;
  onDismiss?: () => void;
}

export function WorkedExampleSplit({
  data,
  compact = false,
  title = '🧭 解題示範對比卡（先穩住觀念再繼續！）',
  showZhuyin = false,
  activeStepIndex,
  onActiveStepChange,
  onSpeakStep,
  onDismiss,
}: WorkedExampleSplitProps) {
  const [revealedCount, setRevealedCount] = useState<number>(() =>
    data.keepStepCardVisible ? data.steps.length : 1,
  );
  const [trapChecked, setTrapChecked] = useState(false);
  const [thoughtChecked, setThoughtChecked] = useState(false);
  const [lastStepChoice, setLastStepChoice] = useState<number | null>(null);

  useEffect(() => {
    setRevealedCount(data.keepStepCardVisible ? data.steps.length : 1);
    setTrapChecked(false);
    setThoughtChecked(false);
    setLastStepChoice(null);
  }, [data]);

  const interactiveLast = data.interactiveLastStep;
  const lastStepSolved =
    !interactiveLast || lastStepChoice === interactiveLast.answerIndex;
  const allRevealed = revealedCount >= data.steps.length;

  return (
    <div
      className={`rounded-2xl border-2 border-sky-300 bg-sky-50/70 ${
        compact ? 'p-4' : 'p-5 sm:p-6'
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="space-y-1">
          <div className="text-sm font-black text-sky-900 sm:text-base">
            {title}
          </div>
          <div
            className={`rounded-xl border border-sky-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 sm:text-sm ${
              showZhuyin ? 'pt-2.5 leading-[2.15]' : ''
            }`}
          >
            題目參考：
            <RubyText text={data.problemStatement} enabled={showZhuyin} />
          </div>
        </div>
        {onDismiss && (
          <button
            type="button"
            onClick={onDismiss}
            aria-label="收起示範卡"
            className="min-h-[40px] min-w-[40px] shrink-0 rounded-lg bg-white/80 p-1.5 text-slate-500 hover:bg-white hover:text-slate-800"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <div className="rounded-xl border border-emerald-200 bg-white p-3.5">
          <div className="mb-2 flex items-center gap-1.5 text-xs font-black text-emerald-800 sm:text-sm">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
            <span>✅ 正確思考步驟</span>
          </div>

          <ol className="space-y-1.5">
            {data.steps.slice(0, revealedCount).map((step, idx) => {
              const isMaskedFinal =
                interactiveLast &&
                !lastStepSolved &&
                idx === data.steps.length - 1;
              if (isMaskedFinal) {
                return (
                  <li
                    key={idx}
                    className="rounded-xl border-2 border-dashed border-sky-300 bg-sky-50/80 p-3"
                  >
                    <div
                      className={`text-xs font-black text-sky-900 sm:text-sm ${
                        showZhuyin ? 'leading-[2.15]' : ''
                      }`}
                    >
                      ✍️ 換你完成最後一步：
                      <RubyText
                        text={interactiveLast.prompt}
                        enabled={showZhuyin}
                      />
                    </div>
                    <div className="mt-2 grid gap-1.5">
                      {interactiveLast.options.map((opt, optIdx) => {
                        const picked = lastStepChoice === optIdx;
                        const isWrong = picked && optIdx !== interactiveLast.answerIndex;
                        return (
                          <button
                            key={optIdx}
                            type="button"
                            onClick={() => {
                              setLastStepChoice(optIdx);
                              if (optIdx === interactiveLast.answerIndex) {
                                onActiveStepChange?.(idx);
                                onSpeakStep?.(step);
                              }
                            }}
                            className={`min-h-[44px] w-full rounded-lg border px-3 py-2 text-left text-xs font-bold transition sm:text-sm ${
                              isWrong
                                ? 'border-rose-300 bg-rose-50 text-rose-800'
                                : 'border-sky-200 bg-white text-slate-800 hover:border-sky-400 hover:bg-sky-100/60'
                            }`}
                          >
                            <RubyText text={opt} enabled={showZhuyin} />
                          </button>
                        );
                      })}
                    </div>
                    {lastStepChoice !== null &&
                      lastStepChoice !== interactiveLast.answerIndex && (
                        <div className="mt-2 text-xs font-bold text-rose-700">
                          再想一下喔！
                          <RubyText
                            text={interactiveLast.feedback}
                            enabled={showZhuyin}
                          />
                        </div>
                      )}
                  </li>
                );
              }
              const isStepActive = activeStepIndex === idx;
              return (
                <li key={idx}>
                  <button
                    type="button"
                    onClick={() => {
                      onActiveStepChange?.(idx);
                      onSpeakStep?.(step);
                    }}
                    className={`min-h-[40px] w-full rounded-lg px-2.5 py-1.5 text-left text-xs font-bold transition sm:text-sm ${
                      showZhuyin ? 'leading-[2.15]' : 'leading-relaxed'
                    } ${
                      isStepActive
                        ? 'bg-emerald-100 text-emerald-950 ring-2 ring-emerald-500'
                        : 'bg-emerald-50/70 text-slate-800 hover:bg-emerald-100/70'
                    }`}
                  >
                    <RubyText text={step} enabled={showZhuyin} />
                  </button>
                </li>
              );
            })}
          </ol>

          {interactiveLast && lastStepSolved && (
            <div className="mt-2 rounded-lg bg-emerald-50 px-2.5 py-1.5 text-xs font-black text-emerald-800">
              ✓ 完成步驟演練！
              <RubyText text={interactiveLast.feedback} enabled={showZhuyin} />
            </div>
          )}

          {!data.keepStepCardVisible && !allRevealed && (
            <button
              type="button"
              onClick={() => {
                const nextCount = Math.min(data.steps.length, revealedCount + 1);
                setRevealedCount(nextCount);
                onActiveStepChange?.(nextCount - 1);
              }}
              className="mt-2.5 inline-flex min-h-[40px] items-center gap-1 rounded-xl border border-emerald-300 bg-emerald-50 px-3 py-1.5 text-xs font-black text-emerald-800 hover:bg-emerald-100"
            >
              <span>
                看下一步 ({revealedCount}/{data.steps.length})
              </span>
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        <div className="flex flex-col justify-between rounded-xl border-2 border-rose-200 bg-rose-50/80 p-3.5">
          <div>
            <div className="mb-2 flex items-center gap-1.5 text-xs font-black text-rose-800 sm:text-sm">
              <AlertTriangle className="h-4 w-4 shrink-0 text-rose-600" />
              <span>❌ 容易踩的雷（避錯提醒）</span>
            </div>
            <p
              className={`rounded-lg bg-white/90 px-3 py-2 text-xs font-bold text-rose-900 sm:text-sm ${
                showZhuyin ? 'pt-3 leading-[2.15]' : 'leading-relaxed'
              }`}
            >
              <RubyText text={data.commonErrorContrast} enabled={showZhuyin} />
            </p>
          </div>
          <button
            type="button"
            onClick={() => setTrapChecked((prev) => !prev)}
            aria-pressed={trapChecked}
            className={`mt-2.5 min-h-[40px] self-start rounded-xl border px-3 py-1.5 text-xs font-black transition ${
              trapChecked
                ? 'border-emerald-300 bg-emerald-100 text-emerald-800'
                : 'border-rose-300 bg-white text-rose-700 hover:bg-rose-100'
            }`}
          >
            {trapChecked ? '✓ 我記住這個陷阱了' : '點我標記：記住陷阱'}
          </button>
        </div>
      </div>

      {data.selfExplanationPrompt && (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-indigo-200 bg-indigo-50/90 px-3.5 py-2 text-xs font-bold text-indigo-900">
          <div className="flex items-start gap-2">
            <HelpCircle className="mt-0.5 h-4 w-4 shrink-0 text-indigo-600" />
            <span className={showZhuyin ? 'leading-[2.15]' : ''}>
              <RubyText text={data.selfExplanationPrompt} enabled={showZhuyin} />
            </span>
          </div>
          <button
            type="button"
            onClick={() => setThoughtChecked((prev) => !prev)}
            aria-pressed={thoughtChecked}
            className={`min-h-[40px] shrink-0 rounded-lg border px-2.5 py-1.5 text-xs font-black transition ${
              thoughtChecked
                ? 'border-emerald-300 bg-emerald-100 text-emerald-800'
                : 'border-indigo-300 bg-white text-indigo-700 hover:bg-indigo-100'
            }`}
          >
            {thoughtChecked ? '✓ 我想清楚了！' : '我想好了 ✓'}
          </button>
        </div>
      )}
    </div>
  );
}
