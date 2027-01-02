import { BookOpen, ChevronDown, ChevronUp, Compass, Flame, ShieldAlert, Sparkles, Swords, Tent } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { Grade, LocalProfileMeta, PlayerProgress, Stage } from '../../types/quiz';
import { playTap } from '../../utils/sound';
import { DailyTriviaCard } from '../knowledge/DailyTriviaCard';
import { MascotCompanion } from '../MascotCompanion';
import { FamilyCampPanel } from './FamilyCampPanel';

interface AdventureLobbyProps {
  progress: PlayerProgress;
  profiles: LocalProfileMeta[];
  activeProfileId?: string;
  activeGrade: Grade;
  dueWrongCount: number;
  recommendedStage?: Stage | null;
  onContinueAdventure: () => void;
  onOpenCodex: () => void;
  onOpenDuoMode?: () => void;
  onOpenWrongBook: () => void;
  onOpenEncyclopedia: () => void;
  onCompleteTrivia?: (cardId: string, rewardCoins: number, rewardExp: number, dateKey: string) => void;
}

export function AdventureLobby({
  progress,
  profiles,
  activeProfileId,
  activeGrade,
  dueWrongCount,
  recommendedStage,
  onContinueAdventure,
  onOpenCodex,
  onOpenDuoMode,
  onOpenWrongBook,
  onOpenEncyclopedia,
  onCompleteTrivia,
}: AdventureLobbyProps) {
  const purifiedCount = progress.purifiedMonsterIds?.length ?? 0;
  const [exploreExpanded, setExploreExpanded] = useState(!progress.focusMode);

  useEffect(() => {
    setExploreExpanded(!progress.focusMode);
  }, [progress.focusMode]);

  return (
    <div className="space-y-4">
      <section
        aria-label="冒險大廳"
        className="overflow-hidden rounded-3xl border-2 border-emerald-300 bg-gradient-to-br from-emerald-600 via-teal-600 to-sky-700 p-5 text-white shadow-md sm:p-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1.5">
            <span className="inline-flex items-center gap-1 rounded-full bg-white/20 px-3 py-1 text-xs font-black backdrop-blur-xs">
              <Sparkles className="h-3.5 w-3.5" />
              冒險模式大廳 · {progress.nickname}
            </span>
            <h2 className="text-2xl font-black sm:text-3xl">
              準備好驅散今天的迷霧了嗎？
            </h2>
            <p className="text-xs font-semibold text-emerald-50 sm:text-sm">
              {recommendedStage
                ? `推薦關卡：${recommendedStage.title}`
                : '從下方挑一關開啟 4–6 格迷霧探險路徑吧！'}
            </p>
          </div>
          <div className="flex items-center gap-2 rounded-2xl bg-white/15 p-2 backdrop-blur-xs">
            <MascotCompanion
              state="idle"
              size={76}
              cosmetics={progress.equippedCosmetics}
            />
          </div>
        </div>

        <div className="mt-5 grid gap-2.5 sm:grid-cols-3">
          <button
            type="button"
            onClick={() => {
              playTap();
              onContinueAdventure();
            }}
            className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-2xl bg-amber-400 px-4 py-3 text-sm font-black text-amber-950 shadow-sm transition hover:bg-amber-300"
          >
            <Compass className="h-5 w-5" />
            <span>繼續探險</span>
          </button>

          <button
            type="button"
            onClick={() => {
              playTap();
              onOpenCodex();
            }}
            className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-2xl bg-white/20 px-4 py-3 text-sm font-black text-white backdrop-blur-xs transition hover:bg-white/30"
          >
            <Tent className="h-5 w-5" />
            <span>守護獸圖鑑 ({purifiedCount}/6)</span>
          </button>

          {onOpenDuoMode ? (
            <button
              type="button"
              onClick={() => {
                playTap();
                onOpenDuoMode();
              }}
              className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-2xl bg-rose-500/90 px-4 py-3 text-sm font-black text-white shadow-sm transition hover:bg-rose-400"
            >
              <Swords className="h-5 w-5" />
              <span>雙人討伐世界魔王</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                playTap();
                onOpenEncyclopedia();
              }}
              className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-2xl bg-sky-500/90 px-4 py-3 text-sm font-black text-white shadow-sm transition hover:bg-sky-400"
            >
              <BookOpen className="h-5 w-5" />
              <span>課外百科館</span>
            </button>
          )}
        </div>
      </section>

      {dueWrongCount > 0 && (
        <button
          type="button"
          onClick={() => {
            playTap();
            onOpenWrongBook();
          }}
          className="flex min-h-[56px] w-full items-center justify-between gap-3 rounded-2xl border-2 border-amber-300 bg-amber-50 px-4 py-3 text-left shadow-xs transition hover:bg-amber-100"
        >
          <div className="flex items-center gap-3">
            <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-200 text-amber-950">
              <ShieldAlert className="h-5 w-5" />
            </span>
            <div>
              <p className="text-sm font-black text-amber-950">
                迷霧懸賞令：{dueWrongCount} 隻錯題小怪逃進記憶樹森林了！
              </p>
              <p className="text-xs font-bold text-amber-800">
                完成錯題複習可額外領取 +15 金幣懸賞獎金
              </p>
            </div>
          </div>
          <span className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-amber-500 px-3 py-1.5 text-xs font-black text-white">
            <Flame className="h-3.5 w-3.5" />
            前往討伐
          </span>
        </button>
      )}

      <div className="space-y-3">
        <div className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white/90 px-4 py-2 shadow-xs">
          <div className="min-w-0">
            <p className="text-xs font-black text-slate-700 sm:text-sm">
              {progress.focusMode
                ? '探索活動（家庭營地）'
                : '探索活動（每日冷知識與家庭營地）'}
            </p>
            <p className="text-xs font-medium text-slate-500">
              {exploreExpanded ? '已展開次要探索區' : '已收合，專注下方單元關卡'}
            </p>
          </div>
          <button
            type="button"
            aria-expanded={exploreExpanded}
            aria-controls="adventure-explore-panel"
            onClick={() => {
              playTap();
              setExploreExpanded((prev) => !prev);
            }}
            className="inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-black text-slate-700 transition hover:bg-slate-100"
          >
            {exploreExpanded ? (
              <>
                <ChevronUp className="h-4 w-4" />
                <span>收合探索活動</span>
              </>
            ) : (
              <>
                <ChevronDown className="h-4 w-4" />
                <span>展開探索活動</span>
              </>
            )}
          </button>
        </div>

        {exploreExpanded && (
          <div id="adventure-explore-panel" className="space-y-4">
            {!progress.focusMode && (
              <DailyTriviaCard
                grade={activeGrade}
                showZhuyin={Boolean(progress.showZhuyin)}
                collectedTriviaIds={progress.collectedTriviaIds}
                lastTriviaRewardDate={progress.lastTriviaRewardDate}
                onCompleteTrivia={onCompleteTrivia}
                onOpenEncyclopedia={onOpenEncyclopedia}
              />
            )}

            <FamilyCampPanel
              profiles={profiles}
              activeProfileId={activeProfileId}
              activeProgress={progress}
              unlockedWeeklyBossIds={progress.unlockedWeeklyBossIds}
            />
          </div>
        )}
      </div>
    </div>
  );
}
