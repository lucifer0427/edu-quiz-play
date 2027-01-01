import {
  Award,
  BookMarked,
  BookOpen,
  Calendar,
  Flame,
  Play,
  RotateCcw,
  Star,
} from 'lucide-react';
import { SUBJECT_META } from '../../data/subjects';
import type { LessonScript } from '../../types/lesson';
import type { Semester, Stage } from '../../types/quiz';
import type { ExamSprintSummary } from '../../utils/examPlanner';
import { playTap } from '../../utils/sound';
import { HeroSprite } from '../GameSprites';
import { MascotCompanion, type EquippedCosmetics } from '../MascotCompanion';

interface ActionFirstHeroProps {
  selectedAvatarId: string;
  nickname: string;
  focusMode?: boolean;
  level: number;
  levelTitle: string;
  activeGradeLabel: string;
  activeSemester: Semester;
  subjectShortName: string;
  scopedStars: number;
  maxScopedStars: number;
  accuracy: number;
  todayStats: {
    answeredToday: number;
    goal: number;
    goalPercent: number;
    goalReached: boolean;
    streakDays: number;
  };
  dueWrongCount: number;
  equippedCosmetics?: EquippedCosmetics;
  dailyTasksDone?: number;
  dailyTasksTotal?: number;
  recommendedNext: {
    stage: Stage;
    lesson: LessonScript;
    lessonCompleted: boolean;
    stars: number;
  } | null;
  examSprint?: ExamSprintSummary | null;
  onStartStage: (stage: Stage) => void;
  onStartLesson?: (lesson: LessonScript, stage: Stage) => void;
  onOpenStudyGuide?: (stage: Stage) => void;
  onGoWrongBook: () => void;
  onGoExamReview?: () => void;
  onOpenCertificate?: () => void;
}

export function ActionFirstHero({
  selectedAvatarId,
  nickname,
  focusMode,
  level,
  levelTitle,
  activeGradeLabel,
  activeSemester,
  subjectShortName,
  scopedStars,
  maxScopedStars,
  accuracy,
  todayStats,
  dueWrongCount,
  equippedCosmetics,
  dailyTasksDone,
  dailyTasksTotal = 3,
  recommendedNext,
  examSprint,
  onStartStage,
  onStartLesson,
  onOpenStudyGuide,
  onGoWrongBook,
  onGoExamReview,
  onOpenCertificate,
}: ActionFirstHeroProps) {
  // 單一首要任務優先序：
  // 優先 1：FSRS 到期錯題 → 立即複習
  // 優先 2：進行中未精熟單元 → 繼續挑戰
  // 優先 3：今日學習新單元 / 目標達成
  const isDuePriority = dueWrongCount > 0;
  const estMinutes = Math.max(2, Math.min(10, Math.ceil(dueWrongCount * 0.7)));
  const semText = activeSemester === 1 ? '上' : '下';
  const mascotState = todayStats.goalReached
    ? 'victory'
    : todayStats.answeredToday > 0
      ? 'correct'
      : 'idle';

  return (
    <section
      aria-label="今日學習建議"
      className="animate-page-fade overflow-hidden rounded-2xl border border-[var(--border-subtle,#e5e0d5)] bg-[var(--surface-card,#ffffff)] shadow-[0_1px_3px_rgba(15,23,42,0.06)]"
    >
      <div className="flex flex-col gap-5 p-5 lg:flex-row lg:items-center lg:justify-between lg:p-6">
        <div className="flex min-w-0 flex-1 items-start gap-4">
          <div className="hidden shrink-0 flex-col items-center gap-1 rounded-2xl bg-[var(--surface-subtle,#f3f0e8)] p-2 sm:flex">
            <MascotCompanion
              state={mascotState}
              size={64}
              cosmetics={equippedCosmetics}
              focusMode={focusMode}
            />
            <span className="inline-flex items-center gap-1 text-xs font-bold text-slate-600">
              <HeroSprite avatarId={selectedAvatarId} size={18} />
              阿福陪伴
            </span>
          </div>

          <div className="min-w-0 flex-1 space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-md bg-amber-100 px-2 py-0.5 text-xs font-black text-amber-900">
                <Award className="h-3.5 w-3.5" />
                Lv.{level} {levelTitle}
              </span>
              <span className="inline-flex items-center gap-1 rounded-md bg-[var(--surface-subtle,#f3f0e8)] px-2 py-0.5 text-xs font-bold text-slate-700">
                <Flame className="h-3.5 w-3.5 text-orange-600" />
                連續 {todayStats.streakDays} 天
              </span>
              {dailyTasksDone !== undefined && (
                <span className="inline-flex items-center gap-1 rounded-md bg-sky-100 px-2 py-0.5 text-xs font-black text-sky-900">
                  今日任務 {dailyTasksDone}/{dailyTasksTotal}
                </span>
              )}
              <span
                title="僅統計已完成輪次（單元測驗、模擬考與到期複習），不含中途撤退與雙人對戰"
                className="text-xs font-bold text-slate-500"
              >
                今日 {todayStats.answeredToday}/{todayStats.goal} 題（{todayStats.goalPercent}%）
                <span className="ml-1 text-slate-400">· 已完成輪次</span>
              </span>
            </div>

            {isDuePriority ? (
              <>
                <h2 className="text-xl font-black tracking-tight text-slate-900 sm:text-2xl">
                  {nickname}，魔王來襲！今日有{' '}
                  <span className="text-rose-600 tabular-nums">
                    {dueWrongCount}
                  </span>{' '}
                  題記憶樹到期複習
                </h2>
                <p className="text-sm font-medium text-slate-600">
                  預計約 {estMinutes} 分鐘清空魔王 HP，趁記憶還溫熱先補強弱點，效率最高！
                </p>
              </>
            ) : recommendedNext ? (
              <>
                <h2 className="text-xl font-black tracking-tight text-slate-900 sm:text-2xl">
                  接著學：{activeGradeLabel}
                  {semText} {subjectShortName}《{recommendedNext.stage.title}》
                </h2>
                <p className="text-sm font-medium text-slate-600">
                  {recommendedNext.lessonCompleted
                    ? '已完成觀念微課程，下一步直接測驗拿滿 3 顆星！'
                    : '建議先用 3 分鐘速讀重點或看觀念微課程，再挑戰測驗。'}
                </p>
              </>
            ) : (
              <>
                <h2 className="text-xl font-black tracking-tight text-slate-900 sm:text-2xl">
                  哈囉，{nickname}！本範圍單元已全數練過一輪
                </h2>
                <p className="text-sm font-medium text-slate-600">
                  可切換科目繼續探索，或到「重點整理」做考前速讀與 A4 挖空自測。
                </p>
              </>
            )}

            <div className="flex flex-wrap items-center gap-2 pt-1">
              {isDuePriority ? (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      playTap();
                      onGoWrongBook();
                    }}
                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-rose-600 px-5 py-2.5 text-sm font-black text-white shadow-xs transition hover:bg-rose-700"
                  >
                    <RotateCcw className="h-4 w-4" />
                    <span>立即複習 ({dueWrongCount} 題)</span>
                  </button>
                  {recommendedNext && (
                    <button
                      type="button"
                      onClick={() => {
                        playTap();
                        onStartStage(recommendedNext.stage);
                      }}
                      className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[var(--border-subtle,#e5e0d5)] bg-white px-4 py-2.5 text-xs font-black text-slate-700 hover:bg-[var(--surface-subtle,#f3f0e8)]"
                    >
                      <Play className="h-3.5 w-3.5" />
                      <span>改練新單元</span>
                    </button>
                  )}
                </>
              ) : recommendedNext ? (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      playTap();
                      onStartStage(recommendedNext.stage);
                    }}
                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-[var(--brand-primary,#d97706)] px-5 py-2.5 text-sm font-black text-white shadow-xs transition hover:bg-[var(--brand-primary-hover,#b45309)]"
                  >
                    <Play className="h-4 w-4 fill-white" />
                    <span>開始挑戰</span>
                  </button>
                  {onStartLesson && !recommendedNext.lessonCompleted && (
                    <button
                      type="button"
                      onClick={() => {
                        playTap();
                        onStartLesson(
                          recommendedNext.lesson,
                          recommendedNext.stage,
                        );
                      }}
                      className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-sky-200 bg-sky-50 px-4 py-2.5 text-xs font-black text-sky-900 hover:bg-sky-100"
                    >
                      <BookOpen className="h-3.5 w-3.5" />
                      <span>先學觀念</span>
                    </button>
                  )}
                  {onOpenStudyGuide &&
                    recommendedNext.stage.subjectId !== 'custom' && (
                      <button
                        type="button"
                        onClick={() => {
                          playTap();
                          onOpenStudyGuide(recommendedNext.stage);
                        }}
                        className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[var(--border-subtle,#e5e0d5)] bg-white px-4 py-2.5 text-xs font-black text-slate-700 hover:bg-[var(--surface-subtle,#f3f0e8)]"
                      >
                        <BookMarked className="h-3.5 w-3.5" />
                        <span>速讀重點</span>
                      </button>
                    )}
                </>
              ) : (
                todayStats.goalReached &&
                onOpenCertificate && (
                  <button
                    type="button"
                    onClick={() => {
                      playTap();
                      onOpenCertificate();
                    }}
                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-[var(--brand-primary,#d97706)] px-5 py-2.5 text-sm font-black text-white hover:bg-[var(--brand-primary-hover,#b45309)]"
                  >
                    <Award className="h-4 w-4" />
                    <span>領取今日小獎狀</span>
                  </button>
                )
              )}
            </div>
          </div>
        </div>

        {/* 右側精簡數據摘要 */}
        <div className="grid w-full shrink-0 grid-cols-3 gap-2 border-t border-slate-100 pt-4 lg:w-auto lg:border-t-0 lg:border-l lg:pt-0 lg:pl-5">
          <div className="rounded-xl bg-[var(--surface-subtle,#f3f0e8)]/60 px-3 py-2.5 text-center">
            <div className="whitespace-nowrap text-xs font-bold text-slate-500">
              {subjectShortName}星星
            </div>
            <div className="mt-0.5 flex items-center justify-center gap-1 text-base font-black text-amber-600 tabular-nums sm:text-lg">
              <Star className="h-4 w-4 shrink-0 fill-amber-400 text-amber-500" />
              <span>
                {maxScopedStars > 0 ? `${scopedStars}/${maxScopedStars}` : '—'}
              </span>
            </div>
          </div>
          <div className="rounded-xl bg-[var(--surface-subtle,#f3f0e8)]/60 px-3 py-2.5 text-center">
            <div className="whitespace-nowrap text-xs font-bold text-slate-500">
              正確率
            </div>
            <div className="mt-0.5 text-base font-black text-emerald-700 tabular-nums sm:text-lg">
              {accuracy}%
            </div>
          </div>
          <div className="rounded-xl bg-[var(--surface-subtle,#f3f0e8)]/60 px-3 py-2.5 text-center">
            <div className="whitespace-nowrap text-xs font-bold text-slate-500">
              今日目標
            </div>
            <div className="mt-0.5 text-base font-black text-blue-700 tabular-nums sm:text-lg">
              {todayStats.goalPercent}%
            </div>
          </div>
        </div>
      </div>

      {/* 精簡段考倒數提示條（僅有計畫時顯示） */}
      {examSprint && examSprint.daysLeft >= 0 && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-indigo-100 bg-indigo-50/70 px-5 py-2.5">
          <div className="flex flex-wrap items-center gap-2 text-xs font-bold text-indigo-950">
            <Calendar className="h-3.5 w-3.5 shrink-0 text-indigo-700" />
            <span>{examSprint.title}</span>
            <span className="rounded-md bg-rose-100 px-2 py-0.5 font-black text-rose-800">
              {examSprint.daysLeft === 0
                ? '就是今天'
                : `倒數 ${examSprint.daysLeft} 天`}
            </span>
            <span className="text-indigo-800">
              準備度 {examSprint.overallReadinessPercent}%
            </span>
            {examSprint.priorityTask && (
              <span className="hidden text-indigo-700 sm:inline">
                · 建議先衝：{SUBJECT_META[examSprint.priorityTask.subjectId].shortName}《
                {examSprint.priorityTask.stage.title}》
              </span>
            )}
          </div>
          {onGoExamReview && (
            <button
              type="button"
              onClick={() => {
                playTap();
                onGoExamReview();
              }}
              className="min-h-[40px] rounded-lg bg-white px-3 py-1 text-xs font-black text-indigo-800 ring-1 ring-indigo-200 hover:bg-indigo-100"
            >
              前往考前衝刺
            </button>
          )}
        </div>
      )}
    </section>
  );
}
