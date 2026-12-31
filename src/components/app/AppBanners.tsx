import { Sparkles, X } from 'lucide-react';
import type { Stage } from '../../types/quiz';
import type { BadgeDefinition } from '../../utils/badges';

interface AppBannersProps {
  showIosBackupNudge: boolean;
  totalAnswered: number;
  onDismissIosBackupNudge: () => void;
  navToast: string | null;
  onDismissNavToast: () => void;
  storageWarning: string | null;
  onDismissStorageWarning: () => void;
  recentBadges: BadgeDefinition[];
  onDismissRecentBadges: () => void;
  sharedStage: Stage | null;
  inSession: boolean;
  onAcceptSharedStage: (playImmediately: boolean) => void;
  onDismissSharedStage: () => void;
}

export function AppBanners({
  showIosBackupNudge,
  totalAnswered,
  onDismissIosBackupNudge,
  navToast,
  onDismissNavToast,
  storageWarning,
  onDismissStorageWarning,
  recentBadges,
  onDismissRecentBadges,
  sharedStage,
  inSession,
  onAcceptSharedStage,
  onDismissSharedStage,
}: AppBannersProps) {
  return (
    <>
      {showIosBackupNudge && (
        <div className="mx-auto mt-3 max-w-6xl px-4 print:hidden">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-sky-200 bg-sky-50 px-4 py-2.5 text-xs font-bold text-sky-900">
            <span>
              📱 iOS Safari 提醒：已累積 {totalAnswered} 題學習紀錄！建議點選瀏覽器「分享 → 加入主畫面」或使用「家長週報／同步碼」備份，避免 7 天未開啟被系統清除本機資料。
            </span>
            <button
              type="button"
              onClick={onDismissIosBackupNudge}
              className="min-h-[40px] shrink-0 rounded-xl border border-sky-300 bg-white px-3 py-1.5 text-xs font-black text-sky-800 hover:bg-sky-100"
            >
              知道了
            </button>
          </div>
        </div>
      )}

      {navToast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 left-1/2 z-50 w-[min(92vw,28rem)] -translate-x-1/2 print:hidden"
        >
          <div className="flex items-center justify-between gap-3 rounded-2xl border-2 border-amber-300 bg-slate-900/95 px-4 py-3 text-xs font-bold text-amber-100 shadow-lg sm:text-sm">
            <span>🔒 {navToast}</span>
            <button
              type="button"
              onClick={onDismissNavToast}
              aria-label="關閉提示"
              className="rounded-lg p-1 text-amber-200 hover:bg-white/10"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {storageWarning && (
        <div className="mx-auto mt-3 max-w-4xl px-4 print:hidden">
          <div className="flex items-center justify-between gap-3 rounded-2xl border-2 border-rose-300 bg-rose-50 px-4 py-2.5 text-xs font-bold text-rose-800 shadow-xs sm:text-sm">
            <span>⚠️ {storageWarning}</span>
            <button
              type="button"
              onClick={onDismissStorageWarning}
              aria-label="關閉儲存警告"
              className="rounded-lg p-1 text-rose-600 hover:bg-rose-100"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {recentBadges.length > 0 && (
        <div className="mx-auto mt-3 max-w-4xl px-4 print:hidden">
          <div className="animate-pop-in flex flex-wrap items-center justify-between gap-3 rounded-2xl border-2 border-violet-300 bg-gradient-to-r from-violet-50 to-amber-50 px-4 py-3 shadow-sm">
            <div className="flex items-center gap-2.5 text-sm font-black text-slate-800">
              <span className="text-2xl" aria-hidden="true">
                {recentBadges[0].emoji}
              </span>
              <span>
                🎉 恭喜解鎖新徽章：
                {recentBadges
                  .map((b) => `「${b.title}」(+${b.rewardCoins} 金幣)`)
                  .join('、')}
              </span>
            </div>
            <button
              type="button"
              onClick={onDismissRecentBadges}
              aria-label="關閉徽章通知"
              className="rounded-lg p-1 text-slate-500 hover:bg-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {sharedStage && !inSession && (
        <div className="mx-auto mt-4 max-w-4xl px-4 print:hidden">
          <div className="animate-pop-in flex flex-wrap items-center justify-between gap-3 rounded-2xl border-2 border-amber-400 bg-gradient-to-r from-amber-100 to-yellow-100 px-4 py-3 shadow-sm">
            <div className="flex items-center gap-2.5">
              <Sparkles className="h-5 w-5 shrink-0 text-amber-600" />
              <div className="text-sm font-bold text-slate-800">
                收到老師分享的專屬測驗：「
                <span className="font-black text-amber-900">
                  {sharedStage.title}
                </span>
                」（共 {sharedStage.questions.length} 題）
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => onAcceptSharedStage(true)}
                className="btn-3d rounded-xl bg-amber-400 px-3.5 py-1.5 text-xs font-black text-slate-900 shadow-[0_2px_0_#d97706] hover:bg-amber-300"
              >
                儲存並立即開戰
              </button>
              <button
                type="button"
                onClick={() => onAcceptSharedStage(false)}
                className="rounded-xl bg-white px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-amber-50"
              >
                先加入關卡列表
              </button>
              <button
                type="button"
                onClick={onDismissSharedStage}
                aria-label="關閉分享提示"
                className="rounded-lg p-1 text-slate-500 hover:bg-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
