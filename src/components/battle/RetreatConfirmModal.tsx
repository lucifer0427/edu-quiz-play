import { playTap } from '../../utils/sound';

interface RetreatConfirmModalProps {
  open: boolean;
  answeredCount: number;
  wrongCount: number;
  onCancel: () => void;
  onConfirm: () => void;
}

export function RetreatConfirmModal({
  open,
  answeredCount,
  wrongCount,
  onCancel,
  onConfirm,
}: RetreatConfirmModalProps) {
  if (!open) return null;

  return (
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
          目前已經作答了 {answeredCount} 題，離開後本場不會結算星等與金幣。
          {wrongCount > 0
            ? ` 已答錯的 ${wrongCount} 題會自動收進「錯題本」，方便你之後複習喔！`
            : ''}
        </p>
        <div className="mt-5 flex flex-wrap justify-end gap-2.5">
          <button
            type="button"
            onClick={() => {
              playTap();
              onCancel();
            }}
            className="min-h-[44px] rounded-2xl border-2 border-slate-200 bg-white px-4 py-2 text-sm font-black text-slate-700 hover:bg-slate-50"
          >
            繼續挑戰
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="min-h-[44px] rounded-2xl bg-rose-500 px-4 py-2 text-sm font-black text-white shadow-xs hover:bg-rose-400"
          >
            確定撤退
          </button>
        </div>
      </div>
    </div>
  );
}
