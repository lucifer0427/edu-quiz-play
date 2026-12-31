import { Check, CloudFog, Flag, Lock, Sparkles, Star } from 'lucide-react';
import {
  MAP_THEMES,
  resolveGradeDefaultTheme,
} from '../../data/mascotCosmetics';
import type { Grade, PlayerProgress, Stage } from '../../types/quiz';
import { playTap } from '../../utils/sound';
import { MascotCompanion } from '../MascotCompanion';

interface AdventureJourneyStripProps {
  activeGrade: Grade;
  subjectShortName: string;
  stages: Stage[];
  progress: PlayerProgress;
  onStartStage: (stage: Stage) => void;
  onOpenStory?: () => void;
}

export function AdventureJourneyStrip({
  activeGrade,
  subjectShortName,
  stages,
  progress,
  onStartStage,
  onOpenStory,
}: AdventureJourneyStripProps) {
  if (stages.length === 0) return null;

  const customTheme = MAP_THEMES.find(
    (t) => t.id === progress.selectedMapThemeId && t.id !== 'theme-grade-auto',
  );
  const theme = customTheme ?? resolveGradeDefaultTheme(activeGrade);

  // 顯示前 8 個單元島嶼節點，確保手機／平板清晰好點選
  const nodes = stages.slice(0, 8);
  const clearedFlags = nodes.map((s) => (progress.stageStars[s.id] ?? 0) > 0);
  const firstUnclearedIdx = clearedFlags.findIndex((c) => !c);
  const activeNodeIdx = firstUnclearedIdx === -1 ? nodes.length - 1 : firstUnclearedIdx;
  const clearedTotal = stages.filter((s) => (progress.stageStars[s.id] ?? 0) > 0).length;

  return (
    <section
      aria-label="冒險地圖旅程"
      className={`overflow-hidden rounded-3xl border-2 border-[var(--border-subtle,#e5e0d5)] bg-gradient-to-br ${theme.gradientClass} p-4 shadow-xs sm:p-5`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="text-xl" aria-hidden="true">
            {theme.emoji}
          </span>
          <div>
            <h3 className={`text-sm font-black sm:text-base ${theme.accentText}`}>
              {activeGrade} 年級冒險世界：{theme.name}（{subjectShortName}）
            </h3>
            <p className="text-xs font-bold text-slate-600">
              已完成 {clearedTotal} / {stages.length} 關 · 點擊亮起的島嶼就能直接出發！
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {activeGrade === 1 && onOpenStory && (
            <button
              type="button"
              onClick={() => {
                playTap();
                onOpenStory();
              }}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-amber-400 px-3 py-1.5 text-xs font-black text-slate-900 shadow-2xs hover:bg-amber-300"
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>看一年級冒險故事</span>
            </button>
          )}
        </div>
      </div>

      {/* 蜿蜒島嶼路線（可水平滑動，無整體水平溢出） */}
      <div className="mt-4 overflow-x-auto pb-2">
        <div className="relative flex min-w-max items-center gap-3 px-2 py-3 sm:gap-5">
          {/* 底部連接路徑線 */}
          <svg
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 right-6 left-6 h-4 -translate-y-1/2"
            preserveAspectRatio="none"
            viewBox="0 0 100 10"
          >
            <line
              x1="0"
              y1="5"
              x2="100"
              y2="5"
              stroke={theme.pathStroke}
              strokeOpacity="0.28"
              strokeWidth="2.4"
              strokeDasharray="4 4"
            />
            <line
              x1="0"
              y1="5"
              x2={Math.round((activeNodeIdx / Math.max(1, nodes.length - 1)) * 100)}
              y2="5"
              stroke={theme.pathStroke}
              strokeWidth="2.6"
            />
          </svg>

          {nodes.map((stage, idx) => {
            const stars = progress.stageStars[stage.id] ?? 0;
            const isCleared = stars > 0;
            const isCurrent = idx === activeNodeIdx;
            const isFogged = idx > activeNodeIdx + 1 && !isCleared;
            const staggerY = idx % 2 === 0 ? '-translate-y-1.5' : 'translate-y-1.5';

            return (
              <div
                key={stage.id}
                className={`relative z-10 flex flex-col items-center ${staggerY}`}
              >
                {isCurrent && (
                  <div className="mb-1">
                    <MascotCompanion
                      state={isCleared ? 'victory' : 'idle'}
                      size={40}
                      cosmetics={progress.equippedCosmetics}
                      focusMode={progress.focusMode}
                    />
                  </div>
                )}
                <button
                  type="button"
                  onClick={() => {
                    playTap();
                    onStartStage(stage);
                  }}
                  title={`${stage.title}（${isCleared ? `已獲 ${stars} 星` : isFogged ? '可搶先探索' : '點擊挑戰'}）`}
                  className={`relative flex min-h-[56px] w-[76px] flex-col items-center justify-center rounded-2xl border-2 px-1.5 py-2 text-center shadow-xs transition active:scale-95 ${
                    isCurrent
                      ? `${theme.nodeBg} border-white text-white ring-4 ring-amber-300/70`
                      : isCleared
                        ? 'border-emerald-300 bg-white text-emerald-900 hover:border-emerald-400'
                        : isFogged
                          ? 'border-slate-300 bg-slate-100/90 text-slate-500 hover:bg-white'
                          : 'border-amber-200 bg-white text-slate-800 hover:border-amber-400'
                  }`}
                >
                  {isCleared && (
                    <span
                      className="absolute -top-2 -right-2 flex h-5 w-5 items-center justify-center rounded-full bg-emerald-500 text-white shadow-2xs"
                      aria-label="已插旗過關"
                    >
                      <Flag className="h-3 w-3" />
                    </span>
                  )}
                  {isFogged ? (
                    <CloudFog className="h-4 w-4 text-slate-400" />
                  ) : isCleared ? (
                    <Check className="h-4 w-4 text-emerald-600" />
                  ) : isCurrent ? (
                    <Sparkles className="h-4 w-4 text-amber-200" />
                  ) : (
                    <Lock className="h-3.5 w-3.5 text-slate-400" />
                  )}
                  <span className="mt-0.5 line-clamp-1 max-w-full text-xs font-black">
                    第{idx + 1}島
                  </span>
                </button>
                <div className="mt-1 flex items-center gap-0.5" aria-label={`獲得 ${stars} 顆星`}>
                  {[1, 2, 3].map((s) => (
                    <Star
                      key={s}
                      className={`h-3 w-3 ${
                        s <= stars
                          ? 'fill-amber-400 text-amber-500'
                          : 'text-slate-300'
                      }`}
                    />
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
