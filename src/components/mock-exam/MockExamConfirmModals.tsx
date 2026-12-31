import { AlertCircle } from 'lucide-react';
import type { RefObject } from 'react';
import { playTap } from '../../utils/sound';

interface MockExamConfirmModalsProps {
  confirmSubmitOpen: boolean;
  confirmExitOpen: boolean;
  confirmDialogRef: RefObject<HTMLDivElement | null>;
  unansweredIndices: number[];
  flaggedIndices: number[];
  answeredCount: number;
  totalCount: number;
  onJumpFromSubmit: (idx: number) => void;
  onCloseSubmit: () => void;
  onConfirmSubmit: () => void;
  onCloseExit: () => void;
  onSaveAndExit: () => void;
  onDiscardAndExit: () => void;
}

export function MockExamConfirmModals({
  confirmSubmitOpen,
  confirmExitOpen,
  confirmDialogRef,
  unansweredIndices,
  flaggedIndices,
  answeredCount,
  totalCount,
  onJumpFromSubmit,
  onCloseSubmit,
  onConfirmSubmit,
  onCloseExit,
  onSaveAndExit,
  onDiscardAndExit,
}: MockExamConfirmModalsProps) {
  return (
    <>
      {confirmSubmitOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="交卷前確認"
        >
          <div
            ref={confirmDialogRef}
            tabIndex={-1}
            className="w-full max-w-md space-y-4 rounded-3xl border-2 border-amber-200 bg-white p-6 shadow-xl focus:outline-none"
          >
            <div className="flex items-center gap-2.5 text-amber-800">
              <AlertCircle className="h-6 w-6 shrink-0 text-amber-500" />
              <h3 className="text-lg font-black">交卷前再確認一下！</h3>
            </div>

            {unansweredIndices.length === 0 && flaggedIndices.length === 0 && (
              <p className="rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-bold text-emerald-900">
                ✓ 所有 {totalCount} 題都已作答完成（未答 0 題），確定要現在交卷嗎？
              </p>
            )}

            {unansweredIndices.length > 0 && (
              <div>
                <p className="text-xs font-black text-rose-700">
                  還有 {unansweredIndices.length} 題尚未作答（點擊題號可跳過去寫）：
                </p>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {unansweredIndices.map((idx) => (
                    <button
                      key={`un-${idx}`}
                      type="button"
                      onClick={() => onJumpFromSubmit(idx)}
                      className="rounded-lg bg-rose-100 px-2.5 py-1 text-xs font-black text-rose-800 hover:bg-rose-200"
                    >
                      第 {idx + 1} 題
                    </button>
                  ))}
                </div>
              </div>
            )}

            {flaggedIndices.length > 0 && (
              <div>
                <p className="text-xs font-black text-amber-800">
                  有 {flaggedIndices.length} 題標記為待檢查：
                </p>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {flaggedIndices.map((idx) => (
                    <button
                      key={`fl-${idx}`}
                      type="button"
                      onClick={() => onJumpFromSubmit(idx)}
                      className="rounded-lg bg-amber-100 px-2.5 py-1 text-xs font-black text-amber-900 hover:bg-amber-200"
                    >
                      🚩 第 {idx + 1} 題
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={onCloseSubmit}
                className="min-h-[44px] rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-black text-slate-700 hover:bg-slate-50"
              >
                回去檢查
              </button>
              <button
                type="button"
                onClick={onConfirmSubmit}
                className="min-h-[44px] rounded-xl bg-indigo-600 px-4 py-2 text-xs font-black text-white hover:bg-indigo-500"
              >
                確定交卷
              </button>
            </div>
          </div>
        </div>
      )}

      {confirmExitOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="離開考場確認"
        >
          <div
            ref={confirmDialogRef}
            tabIndex={-1}
            className="w-full max-w-md space-y-4 rounded-3xl border-2 border-amber-200 bg-white p-6 shadow-xl focus:outline-none"
          >
            <div className="flex items-center gap-2.5 text-amber-800">
              <AlertCircle className="h-6 w-6 shrink-0 text-amber-500" />
              <h3 className="text-lg font-black">確定要離開模擬考嗎？</h3>
            </div>
            <p className="text-sm font-medium leading-relaxed text-slate-600">
              {answeredCount > 0 ? (
                <>
                  你目前已經作答了 <strong className="text-indigo-700">{answeredCount}/{totalCount}</strong> 題。
                  你可以暫存進度稍後回來續作，或放棄本次作答進度。
                </>
              ) : (
                <>
                  本份模擬考共有 <strong className="text-indigo-700">{totalCount}</strong> 題，目前尚未作答。確定要現在離開考場嗎？
                </>
              )}
            </p>
            <div className="flex flex-wrap justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => {
                  playTap();
                  onCloseExit();
                }}
                className="min-h-[44px] rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-black text-slate-700 hover:bg-slate-50"
              >
                繼續作答
              </button>
              {answeredCount > 0 && (
                <button
                  type="button"
                  onClick={onSaveAndExit}
                  className="min-h-[44px] rounded-xl bg-amber-500 px-4 py-2 text-xs font-black text-white hover:bg-amber-600"
                >
                  暫存並離開
                </button>
              )}
              <button
                type="button"
                onClick={onDiscardAndExit}
                className="min-h-[44px] rounded-xl bg-rose-600 px-4 py-2 text-xs font-black text-white hover:bg-rose-500"
              >
                確定離開
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
