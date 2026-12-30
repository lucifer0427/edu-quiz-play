import type { LessonScript } from '../../types/lesson';
import type { Grade, Stage } from '../../types/quiz';
import { playTap } from '../../utils/sound';
import { GRADE_LABELS } from './worldMapConstants';

interface LowGradeFocusHomeProps {
  activeGrade: Grade;
  todayStats: {
    answeredToday: number;
    goal: number;
    streakDays: number;
  };
  curriculumShortName: string;
  dueWrongCount: number;
  totalWrongCount: number;
  recommendedNext: {
    stage: Stage;
    lesson: LessonScript;
    lessonCompleted: boolean;
    stars: number;
  } | null;
  toolsDrawerOpen: boolean;
  onToggleToolsDrawer: () => void;
  onSwitchToFullHome: () => void;
  onStartStage: (stage: Stage) => void;
  onStartLesson?: (lesson: LessonScript, stage: Stage) => void;
  onGoToCurriculum: () => void;
  onGoWrongBook: () => void;
  onGoHanzi?: () => void;
  onGoExamReview?: () => void;
  onOpenMathTools?: () => void;
  onOpenDuoMode?: () => void;
  onGoShop?: () => void;
  onOpenWeeklyReport?: () => void;
  onGoTeacher: () => void;
}

export function LowGradeFocusHome({
  activeGrade,
  todayStats,
  curriculumShortName,
  dueWrongCount,
  totalWrongCount,
  recommendedNext,
  toolsDrawerOpen,
  onToggleToolsDrawer,
  onSwitchToFullHome,
  onStartStage,
  onStartLesson,
  onGoToCurriculum,
  onGoWrongBook,
  onGoHanzi,
  onGoExamReview,
  onOpenMathTools,
  onOpenDuoMode,
  onGoShop,
  onOpenWeeklyReport,
  onGoTeacher,
}: LowGradeFocusHomeProps) {
  return (
    <section
      aria-label="低年級專注首頁"
      className="space-y-4 rounded-2xl border border-[var(--border-subtle,#e5e0d5)] bg-[var(--surface-card,#ffffff)] p-5 shadow-[0_1px_3px_rgba(15,23,42,0.06)]"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-lg font-black text-slate-800 sm:text-xl">
            🌟 {GRADE_LABELS[activeGrade]}專注首頁
          </h3>
          <p className="mt-0.5 text-xs font-bold text-slate-500">
            今日進度 {todayStats.answeredToday}/{todayStats.goal} 題 · 連續 {todayStats.streakDays} 天，選一個大按鈕就能開始！
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            playTap();
            onSwitchToFullHome();
          }}
          className="min-h-[40px] rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-black text-slate-600 hover:bg-slate-100"
        >
          切換完整首頁
        </button>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <button
          type="button"
          onClick={() => {
            playTap();
            if (recommendedNext) {
              if (onStartLesson && !recommendedNext.lessonCompleted) {
                onStartLesson(recommendedNext.lesson, recommendedNext.stage);
              } else {
                onStartStage(recommendedNext.stage);
              }
            } else {
              onGoToCurriculum();
            }
          }}
          className="btn-3d flex min-h-[76px] flex-col items-start justify-center rounded-2xl border-2 border-amber-400 bg-amber-300 px-5 py-4 text-left text-slate-900 shadow-[0_4px_0_#d97706] hover:bg-amber-200"
        >
          <span className="text-base font-black sm:text-lg">🎯 今日任務</span>
          <span className="mt-0.5 text-xs font-bold text-amber-950">
            {recommendedNext
              ? `${curriculumShortName}・${recommendedNext.lessonCompleted ? '直接挑戰' : '先學觀念'}`
              : '跟著推薦開始學習'}
          </span>
        </button>

        <button
          type="button"
          onClick={() => {
            playTap();
            onGoToCurriculum();
          }}
          className="btn-3d flex min-h-[76px] flex-col items-start justify-center rounded-2xl border-2 border-sky-400 bg-sky-500 px-5 py-4 text-left text-white shadow-[0_4px_0_#0284c7] hover:bg-sky-400"
        >
          <span className="text-base font-black sm:text-lg">🗺️ 開始闖關</span>
          <span className="mt-0.5 text-xs font-bold text-sky-100">
            挑選科目與單元關卡
          </span>
        </button>

        <button
          type="button"
          onClick={() => {
            playTap();
            onGoWrongBook();
          }}
          className="btn-3d flex min-h-[76px] flex-col items-start justify-center rounded-2xl border-2 border-rose-300 bg-rose-500 px-5 py-4 text-left text-white shadow-[0_4px_0_#be123c] hover:bg-rose-400"
        >
          <span className="text-base font-black sm:text-lg">📖 錯題本</span>
          <span className="mt-0.5 text-xs font-bold text-rose-100">
            {dueWrongCount > 0
              ? `今天有 ${dueWrongCount} 題待複習`
              : `目前共 ${totalWrongCount} 題紀錄`}
          </span>
        </button>
      </div>

      <div className="space-y-3 border-t border-slate-100 pt-3">
        <button
          type="button"
          aria-expanded={toolsDrawerOpen}
          onClick={() => {
            playTap();
            onToggleToolsDrawer();
          }}
          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2 text-xs font-black text-slate-700 hover:bg-slate-100"
        >
          <span>{toolsDrawerOpen ? '收合更多工具 ▲' : '🧰 更多工具 ▼'}</span>
        </button>

        {toolsDrawerOpen && (
          <div className="space-y-3 rounded-2xl border border-slate-200 bg-slate-50/80 p-3.5">
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-5">
              {onGoHanzi && (
                <button
                  type="button"
                  onClick={() => {
                    playTap();
                    onGoHanzi();
                  }}
                  className="min-h-[44px] rounded-xl border border-amber-200 bg-white px-3 py-2 text-xs font-black text-slate-700 hover:bg-amber-50"
                >
                  ✍️ 國字筆順
                </button>
              )}
              {onGoExamReview && (
                <button
                  type="button"
                  onClick={() => {
                    playTap();
                    onGoExamReview();
                  }}
                  className="min-h-[44px] rounded-xl border border-indigo-200 bg-white px-3 py-2 text-xs font-black text-slate-700 hover:bg-indigo-50"
                >
                  📋 考前複習
                </button>
              )}
              {onOpenMathTools && (
                <button
                  type="button"
                  onClick={() => {
                    playTap();
                    onOpenMathTools();
                  }}
                  className="min-h-[44px] rounded-xl border border-sky-200 bg-white px-3 py-2 text-xs font-black text-slate-700 hover:bg-sky-50"
                >
                  📐 數學教具
                </button>
              )}
              {onOpenDuoMode && (
                <button
                  type="button"
                  onClick={() => {
                    playTap();
                    onOpenDuoMode();
                  }}
                  className="min-h-[44px] rounded-xl border border-violet-200 bg-white px-3 py-2 text-xs font-black text-slate-700 hover:bg-violet-50"
                >
                  ⚔️ 雙人對戰
                </button>
              )}
              {onGoShop && (
                <button
                  type="button"
                  onClick={() => {
                    playTap();
                    onGoShop();
                  }}
                  className="min-h-[44px] rounded-xl border border-emerald-200 bg-white px-3 py-2 text-xs font-black text-slate-700 hover:bg-emerald-50"
                >
                  🛍️ 英雄商店
                </button>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-2 border-t border-slate-200 pt-2.5">
              <span className="text-xs font-bold text-slate-500">
                家長與老師工具：
              </span>
              {onOpenWeeklyReport && (
                <button
                  type="button"
                  onClick={() => {
                    playTap();
                    onOpenWeeklyReport();
                  }}
                  className="min-h-[40px] rounded-xl border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-black text-amber-900 hover:bg-amber-100"
                >
                  📊 家長週報
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  playTap();
                  onGoTeacher();
                }}
                className="min-h-[40px] rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-black text-slate-700 hover:bg-slate-100"
              >
                🔒 老師出題
              </button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
