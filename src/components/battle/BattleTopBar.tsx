import { ArrowLeft, Focus, Heart, Zap } from 'lucide-react';
import type { BattleMode } from '../../types/quiz';
import { playTap } from '../../utils/sound';

interface BattleTopBarProps {
  isRetry: boolean;
  currentBaseNumber: number;
  baseQuestionCount: number;
  hasInterleavedQuestions: boolean;
  interleavedReviewCount: number;
  progressPercent: number;
  effectiveShowZhuyin: boolean;
  focusMode: boolean;
  combo: number;
  allowHeartElimination: boolean;
  hearts: number;
  effectiveBattleMode: BattleMode;
  onRequestRetreat: () => void;
  onToggleZhuyin: () => void;
  onToggleFocusMode?: () => void;
}

export function BattleTopBar({
  isRetry,
  currentBaseNumber,
  baseQuestionCount,
  hasInterleavedQuestions,
  interleavedReviewCount,
  progressPercent,
  effectiveShowZhuyin,
  focusMode,
  combo,
  allowHeartElimination,
  hearts,
  effectiveBattleMode,
  onRequestRetreat,
  onToggleZhuyin,
  onToggleFocusMode,
}: BattleTopBarProps) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-200 bg-white px-4 py-3 shadow-xs">
      <button
        type="button"
        onClick={onRequestRetreat}
        title="作答前可直接返回；開始作答後撤退會跳出確認視窗"
        className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-slate-100 px-3 py-2 text-sm font-bold text-slate-700 hover:bg-slate-200"
      >
        <ArrowLeft className="h-4 w-4" />
        <span>撤退</span>
      </button>

      <div className="flex flex-wrap items-center gap-2">
        <span className="text-sm font-black text-slate-700">
          {isRetry
            ? `錯題再挑戰（主線 ${currentBaseNumber} / ${baseQuestionCount} 題）`
            : `第 ${currentBaseNumber} / ${baseQuestionCount} 題`}
        </span>
        {!isRetry &&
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
          onClick={onToggleZhuyin}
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
  );
}
