import {
  Archive,
  Clock,
  Flame,
  Play,
  Printer,
  Sprout,
} from 'lucide-react';
import { playTap } from '../../utils/sound';
import {
  REVIEW_CAP_OPTIONS,
  type FocusFilter,
  type GardenCounts,
} from './wrongBookTypes';

interface WrongBookHeaderProps {
  totalWrongCount: number;
  filteredCount: number;
  dueFilteredCount: number;
  reviewCap: number;
  focusFilter: FocusFilter;
  stubbornCount: number;
  hasExamSubjects: boolean;
  totalDueCount: number;
  totalScheduledCount: number;
  totalMasteredCount: number;
  gardenCounts: GardenCounts;
  onPrint: () => void;
  onLaunchDueReview: () => void;
  onLaunchEarlyReview: () => void;
  onSelectReviewCap: (cap: number) => void;
  onSelectFocusFilter: (filter: FocusFilter) => void;
}

export function WrongBookHeader({
  totalWrongCount,
  filteredCount,
  dueFilteredCount,
  reviewCap,
  focusFilter,
  stubbornCount,
  hasExamSubjects,
  totalDueCount,
  totalScheduledCount,
  totalMasteredCount,
  gardenCounts,
  onPrint,
  onLaunchDueReview,
  onLaunchEarlyReview,
  onSelectReviewCap,
  onSelectFocusFilter,
}: WrongBookHeaderProps) {
  return (
    <section className="space-y-4 rounded-3xl border-2 border-rose-200 bg-gradient-to-r from-rose-50 to-orange-50 p-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-2xl font-black text-slate-800">
            記憶樹錯題本（共 {totalWrongCount} 題 · FSRS 排程）
          </h2>
          <p className="mt-1 text-sm font-medium text-slate-600">
            答對不會立刻消失，而是依記憶曲線跨日鞏固。平時建議每次 5 題，考前可切換集中掃雷！
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {filteredCount > 0 && (
            <button
              type="button"
              onClick={onPrint}
              className="inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-2xl border-2 border-slate-300 bg-white px-3.5 py-2.5 text-xs font-black text-slate-700 shadow-xs hover:bg-slate-50"
            >
              <Printer className="h-4 w-4" />
              <span>列印 A4 錯題卷</span>
            </button>
          )}
          {dueFilteredCount > 0 ? (
            <button
              type="button"
              onClick={onLaunchDueReview}
              className="btn-3d inline-flex min-h-[44px] shrink-0 items-center gap-2 rounded-2xl bg-rose-500 px-5 py-3 text-base font-black text-white shadow-[0_4px_0_#be123c] hover:bg-rose-400"
            >
              <Play className="h-5 w-5 fill-white" />
              <span>
                啟動今日複習戰 ({Math.min(dueFilteredCount, reviewCap)}{' '}
                題)
              </span>
            </button>
          ) : (
            filteredCount > 0 && (
              <button
                type="button"
                onClick={onLaunchEarlyReview}
                className="btn-3d inline-flex min-h-[44px] shrink-0 items-center gap-2 rounded-2xl border-2 border-emerald-400 bg-white px-4 py-2.5 text-sm font-black text-emerald-800 shadow-[0_3px_0_#34d399] hover:bg-emerald-50"
              >
                <Play className="h-4 w-4 fill-emerald-600 text-emerald-600" />
                <span>
                  提前練習 ({Math.min(filteredCount, reviewCap)}{' '}
                  題 · 今日已達標)
                </span>
              </button>
            )
          )}
        </div>
      </div>

      {/* 魔王來襲 HP 條 & 怪獸圖鑑收服包裝（完全沿用 FSRS 排程數值） */}
      {totalWrongCount > 0 && (
        <div className="grid gap-3 rounded-2xl border border-rose-200/80 bg-white/90 p-3.5 sm:grid-cols-2">
          <div>
            <div className="flex items-center justify-between text-xs font-black text-rose-800">
              <span>{totalDueCount > 0 ? '👹 魔王來襲 HP' : '🎁 魔王寶箱已解鎖！'}</span>
              <span className="tabular-nums">
                {totalDueCount} / {Math.max(1, totalWrongCount)} HP
              </span>
            </div>
            <div className="mt-1.5 h-3 w-full overflow-hidden rounded-full bg-rose-100">
              <div
                className={`h-full rounded-full transition-all duration-500 ${
                  totalDueCount > 0 ? 'progress-shimmer bg-rose-500' : 'bg-emerald-500'
                }`}
                style={{
                  width: `${
                    totalDueCount > 0
                      ? Math.max(8, Math.round((totalDueCount / Math.max(1, totalWrongCount)) * 100))
                      : 0
                  }%`,
                }}
              />
            </div>
            <p className="mt-1 text-xs font-medium text-slate-600">
              {totalDueCount > 0
                ? '每答對 1 題就削弱魔王 1 點血量，清空即可開啟寶箱！'
                : '今日到期魔王已全數擊敗，記憶正在穩固成長中！'}
            </p>
          </div>
          <div className="flex items-center justify-between gap-2 rounded-xl bg-emerald-50 px-3.5 py-2.5">
            <div>
              <div className="text-xs font-black text-emerald-900">
                🐾 怪獸圖鑑收服進度
              </div>
              <div className="text-xs font-medium text-emerald-800">
                每道錯題都是一隻小怪獸，複習精熟就能收服！
              </div>
            </div>
            <span className="shrink-0 rounded-full bg-white px-3 py-1 text-xs font-black text-emerald-800 shadow-2xs tabular-nums">
              已收服 {totalMasteredCount} 隻
            </span>
          </div>
        </div>
      )}

      {totalWrongCount > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-rose-200/80 bg-white/80 px-3.5 py-2.5">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs font-black text-slate-600">
              考前掃雷題數：
            </span>
            {REVIEW_CAP_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => {
                  playTap();
                  onSelectReviewCap(opt.value);
                }}
                className={`rounded-xl px-2.5 py-1 text-xs font-black transition ${
                  reviewCap === opt.value
                    ? 'bg-rose-500 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-rose-100'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                playTap();
                onSelectFocusFilter('all');
              }}
              className={`rounded-xl px-2.5 py-1 text-xs font-black ${
                focusFilter === 'all'
                  ? 'bg-slate-800 text-white'
                  : 'bg-slate-100 text-slate-600'
              }`}
            >
              全部
            </button>
            {stubbornCount > 0 && (
              <button
                type="button"
                onClick={() => {
                  playTap();
                  onSelectFocusFilter('stubborn');
                }}
                className={`inline-flex items-center gap-1 rounded-xl px-2.5 py-1 text-xs font-black ${
                  focusFilter === 'stubborn'
                    ? 'bg-orange-500 text-white'
                    : 'bg-orange-50 text-orange-800 hover:bg-orange-100'
                }`}
              >
                <Flame className="h-3 w-3" />
                頑固錯題 ({stubbornCount})
              </button>
            )}
            {hasExamSubjects && (
              <button
                type="button"
                onClick={() => {
                  playTap();
                  onSelectFocusFilter('exam');
                }}
                className={`rounded-xl px-2.5 py-1 text-xs font-black ${
                  focusFilter === 'exam'
                    ? 'bg-indigo-600 text-white'
                    : 'bg-indigo-50 text-indigo-800 hover:bg-indigo-100'
                }`}
              >
                📅 段考科目
              </button>
            )}
          </div>
        </div>
      )}

      {totalWrongCount > 0 && (
        <div className="grid grid-cols-3 gap-2.5 sm:gap-3">
          <div className="rounded-2xl border border-rose-200 bg-white/90 px-3.5 py-2.5">
            <div className="flex items-center gap-1.5 text-xs font-bold text-rose-700">
              <Clock className="h-3.5 w-3.5" />
              <span>今日到期複習</span>
            </div>
            <div className="mt-0.5 text-xl font-black text-rose-600">
              {totalDueCount} 題
            </div>
          </div>
          <div className="rounded-2xl border border-teal-200 bg-white/90 px-3.5 py-2.5">
            <div className="flex items-center gap-1.5 text-xs font-bold text-teal-700">
              <Sprout className="h-3.5 w-3.5" />
              <span>尚未到期（鞏固中）</span>
            </div>
            <div className="mt-0.5 text-xl font-black text-teal-700">
              {totalScheduledCount} 題
            </div>
          </div>
          <div className="rounded-2xl border border-emerald-200 bg-white/90 px-3.5 py-2.5">
            <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-700">
              <Archive className="h-3.5 w-3.5" />
              <span>🌳 已長期掌握</span>
            </div>
            <div className="mt-0.5 text-xl font-black text-emerald-700">
              {totalMasteredCount} 題
            </div>
          </div>
        </div>
      )}
      {totalWrongCount > 0 && (
        <div className="rounded-2xl border border-emerald-200 bg-gradient-to-r from-emerald-50 to-lime-50 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="text-sm font-black text-emerald-900">
              🏡 我的知識花園（每答對一次複習，就幫小樹澆水！）
            </div>
            <div className="flex flex-wrap items-center gap-3 text-xs font-black">
              <span className="text-amber-800">🌱 種子 {gardenCounts.seeds}</span>
              <span className="text-emerald-700">🌿 嫩芽 {gardenCounts.sprouts}</span>
              <span className="text-green-800">🌳 大樹 {gardenCounts.trees}</span>
            </div>
          </div>
          <div className="mt-2.5 flex flex-wrap gap-1.5 rounded-xl bg-white/80 p-2.5 text-xl">
            {Array.from({ length: Math.min(12, gardenCounts.trees) }).map((_, i) => (
              <span key={`t-${i}`} title="長期記憶大樹">🌳</span>
            ))}
            {Array.from({ length: Math.min(12, gardenCounts.sprouts) }).map((_, i) => (
              <span key={`s-${i}`} title="穩固成長嫩芽">🌿</span>
            ))}
            {Array.from({ length: Math.min(12, gardenCounts.seeds) }).map((_, i) => (
              <span key={`g-${i}`} title="剛播下的種子">🌱</span>
            ))}
            {(gardenCounts.trees > 12 ||
              gardenCounts.sprouts > 12 ||
              gardenCounts.seeds > 12) && (
              <span className="self-center text-xs font-black text-slate-500">
                ⋯等共 {totalWrongCount} 株
              </span>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
