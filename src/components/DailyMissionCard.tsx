import {
  Award,
  BookOpen,
  Calendar,
  CheckCircle2,
  ClipboardCheck,
  Flame,
  PenTool,
  Play,
  Swords,
} from 'lucide-react';
import { SUBJECT_META } from '../data/subjects';
import type { LessonScript } from '../types/lesson';
import type { Semester, Stage } from '../types/quiz';
import type { ExamSprintSummary } from '../utils/examPlanner';
import { getStageQuestionCount } from '../utils/generators/registry';
import { playTap } from '../utils/sound';

const DAILY_GOAL_OPTIONS = [5, 10, 15, 20] as const;

export interface DailyMissionCardProps {
  todayStats: {
    answeredToday: number;
    lessonsToday: number;
    goal: number;
    goalPercent: number;
    goalReached: boolean;
    streakDays: number;
  };
  activeGradeLabel: string;
  activeSemester: Semester;
  subjectShortName: string;
  dueWrongCount: number;
  totalWrongCount: number;
  recommendedNext: {
    stage: Stage;
    lesson: LessonScript;
    lessonCompleted: boolean;
    stars: number;
  } | null;
  isLoadingStages?: boolean;
  examSprint?: ExamSprintSummary | null;
  onStartStage: (stage: Stage) => void;
  onStartLesson?: (lesson: LessonScript, stage: Stage) => void;
  onGoWrongBook: () => void;
  onGoExamReview?: () => void;
  onGoHanzi?: () => void;
  onOpenCertificate?: () => void;
  onUpdateDailyGoal?: (goal: number) => void;
}

export function DailyMissionCard({
  todayStats,
  activeGradeLabel,
  activeSemester,
  subjectShortName,
  dueWrongCount,
  totalWrongCount,
  recommendedNext,
  isLoadingStages = false,
  examSprint,
  onStartStage,
  onStartLesson,
  onGoWrongBook,
  onGoExamReview,
  onGoHanzi,
  onOpenCertificate,
  onUpdateDailyGoal,
}: DailyMissionCardProps) {
  return (
    <section className="space-y-4 rounded-3xl border-2 border-sky-200 bg-white p-5 shadow-xs">
      {examSprint && examSprint.daysLeft >= 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-indigo-200 bg-gradient-to-r from-indigo-50 to-sky-50 px-4 py-3">
          <div className="flex items-start gap-2.5">
            <Calendar className="mt-0.5 h-4 w-4 shrink-0 text-indigo-600" />
            <div>
              <div className="flex flex-wrap items-center gap-2 text-xs font-black text-indigo-950 sm:text-sm">
                <span>{examSprint.title}</span>
                <span className="rounded-full bg-rose-100 px-2 py-0.5 text-xs text-rose-700">
                  {examSprint.daysLeft === 0
                    ? '就是今天！'
                    : `倒數 ${examSprint.daysLeft} 天`}
                </span>
                <span className="rounded-full bg-white px-2 py-0.5 text-xs text-indigo-700">
                  {examSprint.phaseLabel} · 準備度 {examSprint.overallReadinessPercent}%
                </span>
              </div>
              <p className="mt-0.5 text-xs font-bold text-indigo-800">
                {examSprint.priorityTask
                  ? `今日優先衝刺：${SUBJECT_META[examSprint.priorityTask.subjectId].shortName}《${examSprint.priorityTask.stage.title}》（${examSprint.priorityTask.reason}）`
                  : examSprint.recommendationText}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {examSprint.priorityTask && (
              <button
                type="button"
                onClick={() => {
                  playTap();
                  onStartStage(examSprint.priorityTask!.stage);
                }}
                className="inline-flex items-center gap-1 rounded-xl bg-indigo-600 px-3 py-1.5 text-xs font-black text-white shadow-2xs hover:bg-indigo-500"
              >
                <Play className="h-3.5 w-3.5 fill-white" />
                <span>立即衝刺</span>
              </button>
            )}
            {onGoExamReview && (
              <button
                type="button"
                onClick={() => {
                  playTap();
                  onGoExamReview();
                }}
                className="min-h-[40px] rounded-xl border border-indigo-200 bg-white px-3 py-1.5 text-xs font-black text-indigo-700 hover:bg-indigo-100"
              >
                考前中心
              </button>
            )}
          </div>

          {examSprint.dailyPrescription.length > 0 && (
            <div className="grid w-full gap-2 border-t border-indigo-200/70 pt-2.5 sm:grid-cols-3">
              {examSprint.dailyPrescription.map((slot) => (
                <button
                  key={slot.id}
                  type="button"
                  onClick={() => {
                    playTap();
                    if (slot.action === 'wrong-book') onGoWrongBook();
                    else if (slot.action === 'stage' && slot.stage) onStartStage(slot.stage);
                    else if (onGoExamReview) onGoExamReview();
                  }}
                  className="flex min-h-[44px] flex-col items-start rounded-xl border border-indigo-100 bg-white/90 px-3 py-2 text-left transition hover:border-indigo-300 hover:bg-white"
                >
                  <div className="flex w-full items-center justify-between gap-1 text-xs font-black text-indigo-900">
                    <span>{slot.label}</span>
                    <span className="rounded-md bg-indigo-50 px-1.5 py-0.5 text-xs text-indigo-700">
                      {slot.minutes} 分鐘
                    </span>
                  </div>
                  <p className="mt-0.5 line-clamp-2 text-xs font-medium text-slate-600">
                    {slot.description}
                  </p>
                </button>
              ))}
            </div>
          )}
        </div>
      )}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-sky-500 text-white shadow-xs">
            <Flame className="h-5 w-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-lg font-black text-slate-800">
                今日學習任務
              </h3>
              <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-black text-amber-800">
                連續學習 {todayStats.streakDays} 天
              </span>
              {todayStats.goalReached && (
                <>
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-black text-emerald-800">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    今日目標達成！
                  </span>
                  {onOpenCertificate && (
                    <button
                      type="button"
                      onClick={() => {
                        playTap();
                        onOpenCertificate();
                      }}
                      className="inline-flex min-h-[40px] items-center gap-1 rounded-full bg-amber-400 px-3 py-1.5 text-xs font-black text-slate-900 shadow-2xs hover:bg-amber-300"
                    >
                      <Award className="h-3.5 w-3.5" />
                      領取小獎狀
                    </button>
                  )}
                </>
              )}
            </div>
            <p className="text-xs font-bold text-slate-500">
              {todayStats.answeredToday > todayStats.goal
                ? `今日已練習 ${todayStats.answeredToday} 題（已超過目標 ${todayStats.goal} 題）`
                : `今日已練習 ${todayStats.answeredToday} / ${todayStats.goal} 題`}
              {todayStats.lessonsToday > 0
                ? ` · 完成 ${todayStats.lessonsToday} 堂微課程`
                : ''}
            </p>
          </div>
        </div>

        <div className="flex w-full flex-col gap-2 sm:w-auto sm:items-end">
          <div className="w-full sm:w-52">
            <div className="mb-1 flex justify-between text-xs font-black text-slate-500">
              <span>每日練習進度</span>
              <span>{todayStats.goalPercent}%</span>
            </div>
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
              <div
                className={`h-full rounded-full transition-all duration-300 ${
                  todayStats.goalReached ? 'bg-emerald-500' : 'bg-sky-500'
                }`}
                style={{ width: `${todayStats.goalPercent}%` }}
              />
            </div>
          </div>

          {onUpdateDailyGoal && (
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-bold text-slate-500">
                今日累計目標：
              </span>
              {DAILY_GOAL_OPTIONS.map((goalOpt) => (
                <button
                  key={goalOpt}
                  type="button"
                  onClick={() => {
                    playTap();
                    onUpdateDailyGoal(goalOpt);
                  }}
                  aria-pressed={todayStats.goal === goalOpt}
                  className={`min-h-[40px] min-w-[44px] rounded-xl px-3 py-2 text-xs font-black transition ${
                    todayStats.goal === goalOpt
                      ? 'bg-sky-500 text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {goalOpt}題
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="grid gap-3 md:grid-cols-3">
        <div className="flex flex-col justify-between gap-3 rounded-2xl border border-sky-200 bg-sky-50/70 p-4">
          <div>
            <div className="text-xs font-black text-sky-700">
              1. 課業新進度（{activeGradeLabel}
              {activeSemester === 1 ? '上' : '下'} · {subjectShortName}）
            </div>
            {isLoadingStages ? (
              <p className="mt-1 text-sm font-bold text-slate-500">
                正在載入本科單元...
              </p>
            ) : recommendedNext ? (
              <div className="mt-1 flex flex-wrap items-center gap-2">
                <p className="text-sm font-black text-slate-800">
                  {recommendedNext.stage.title}
                </p>
                <span className="rounded-full bg-white px-2.5 py-0.5 text-xs font-black text-sky-700 ring-1 ring-sky-200">
                  本關 {getStageQuestionCount(recommendedNext.stage)} 題
                </span>
              </div>
            ) : (
              <p className="mt-1 text-sm font-black text-emerald-700">
                本科單元都已練過一輪囉！
              </p>
            )}
          </div>
          {recommendedNext ? (
            <div className="flex flex-wrap gap-2">
              {!recommendedNext.lessonCompleted && onStartLesson && (
                <button
                  type="button"
                  onClick={() =>
                    onStartLesson(recommendedNext.lesson, recommendedNext.stage)
                  }
                  className="btn-3d inline-flex min-h-[44px] items-center gap-1 rounded-xl bg-sky-500 px-3.5 py-2 text-xs font-black text-white shadow-[0_2px_0_#0284c7] hover:bg-sky-400"
                >
                  <BookOpen className="h-3.5 w-3.5" />
                  <span>先學觀念</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => onStartStage(recommendedNext.stage)}
                className="inline-flex min-h-[44px] items-center gap-1 rounded-xl border border-amber-300 bg-amber-300/80 px-3.5 py-2 text-xs font-black text-slate-900 hover:bg-amber-300"
              >
                <Play className="h-3.5 w-3.5 fill-slate-900" />
                <span>
                  {recommendedNext.lessonCompleted ? '挑戰單元' : '直接測驗'}
                </span>
              </button>
            </div>
          ) : (
            onGoExamReview && (
              <button
                type="button"
                onClick={onGoExamReview}
                className="inline-flex min-h-[40px] w-fit items-center gap-1 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-black text-white hover:bg-emerald-500"
              >
                <ClipboardCheck className="h-3.5 w-3.5" />
                <span>挑戰模擬考檢核</span>
              </button>
            )
          )}
        </div>

        <div
          className={`flex flex-col justify-between gap-3 rounded-2xl border p-4 ${
            dueWrongCount > 0
              ? 'border-rose-200 bg-rose-50/70'
              : 'border-emerald-200 bg-emerald-50/70'
          }`}
        >
          <div>
            <div
              className={`text-xs font-black ${
                dueWrongCount > 0 ? 'text-rose-700' : 'text-emerald-700'
              }`}
            >
              2. 記憶樹錯題複習 · 約 3 分鐘
            </div>
            <p className="mt-1 text-sm font-black text-slate-800">
              {dueWrongCount > 0
                ? `今日有 ${dueWrongCount} 題到期該複習`
                : totalWrongCount > 0
                  ? `今日複習已清零（${totalWrongCount} 題鞏固中）`
                  : '目前沒有待複習錯題'}
            </p>
          </div>
          <button
            type="button"
            onClick={onGoWrongBook}
            className={`inline-flex min-h-[40px] w-fit items-center gap-1 rounded-xl px-3.5 py-2 text-xs font-black ${
              dueWrongCount > 0
                ? 'btn-3d bg-rose-500 text-white shadow-[0_2px_0_#be123c] hover:bg-rose-400'
                : 'border border-emerald-300 bg-white text-emerald-800 hover:bg-emerald-50'
            }`}
          >
            <Swords className="h-3.5 w-3.5" />
            <span>
              {dueWrongCount > 0 ? '立即複習（最多 5 題）' : '查看錯題本'}
            </span>
          </button>
        </div>

        <div className="flex flex-col justify-between gap-3 rounded-2xl border border-violet-200 bg-violet-50/70 p-4">
          <div>
            <div className="text-xs font-black text-violet-700">
              3. 手寫練字／考前複習 · 約 2 分鐘
            </div>
            <p className="mt-1 text-sm font-black text-slate-800">
              平板手寫國字筆順，或進行考前弱點模擬考
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {onGoHanzi && (
              <button
                type="button"
                onClick={onGoHanzi}
                className="inline-flex min-h-[40px] w-fit items-center gap-1 rounded-xl bg-amber-400 px-3.5 py-2 text-xs font-black text-slate-900 shadow-2xs hover:bg-amber-300"
              >
                <PenTool className="h-3.5 w-3.5" />
                <span>手寫國字練習</span>
              </button>
            )}
            {onGoExamReview && (
              <button
                type="button"
                onClick={onGoExamReview}
                className="inline-flex min-h-[40px] w-fit items-center gap-1 rounded-xl border border-violet-300 bg-white px-3.5 py-2 text-xs font-black text-violet-800 hover:bg-violet-100"
              >
                <ClipboardCheck className="h-3.5 w-3.5" />
                <span>前往考前複習</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
