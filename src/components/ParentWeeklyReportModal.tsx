import {
  AlertTriangle,
  Award,
  BarChart3,
  BookOpen,
  CheckCircle2,
  Flame,
  Printer,
  Target,
  X,
} from 'lucide-react';
import { useEffect, useMemo } from 'react';
import { SUBJECT_META } from '../data/subjects';
import type { PlayerProgress, SubjectId } from '../types/quiz';
import { countDueWrongQuestions } from '../utils/fsrs';
import { getLevelFromXp } from '../utils/storage';

interface ParentWeeklyReportModalProps {
  open: boolean;
  progress: PlayerProgress;
  onClose: () => void;
  onGoToWrongBook?: () => void;
}

export default function ParentWeeklyReportModal({
  open,
  progress,
  onClose,
  onGoToWrongBook,
}: ParentWeeklyReportModalProps) {
  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  const stats = useMemo(() => {
    const levelInfo = getLevelFromXp(progress.xp);
    const totalAnswered = progress.totalAnswered ?? 0;
    const totalCorrect = progress.totalCorrect ?? 0;
    const accuracy =
      totalAnswered > 0 ? Math.round((totalCorrect / totalAnswered) * 100) : 0;
    const dueWrongCount = countDueWrongQuestions(progress);
    const totalWrongCount = progress.wrongQuestionIds.length;
    const completedLessons = progress.completedLessonIds?.length ?? 0;
    const practicedHanziCount = Object.keys(progress.practicedHanzi ?? {}).length;
    const streakDays = progress.studyStreakDays ?? 0;
    const masteredStages = Object.values(progress.stageStars).filter(
      (s) => s >= 3,
    ).length;

    // 彙整各科錯題與高頻弱點單元
    const wrongBySubject = new Map<SubjectId, number>();
    const weakUnitMap = new Map<
      string,
      { title: string; subjectId: SubjectId; count: number }
    >();

    for (const qId of progress.wrongQuestionIds) {
      const snap = progress.wrongQuestionSnapshots?.[qId];
      const subjectId: SubjectId = snap?.subjectId ?? 'mandarin';
      const mistakes = progress.wrongMistakeCounts?.[qId] ?? 1;
      wrongBySubject.set(
        subjectId,
        (wrongBySubject.get(subjectId) ?? 0) + 1,
      );
      const unitKey = `${subjectId}::${snap?.stageTitle ?? '其他單元'}`;
      const existing = weakUnitMap.get(unitKey);
      if (existing) {
        existing.count += mistakes;
      } else {
        weakUnitMap.set(unitKey, {
          title: snap?.stageTitle ?? '未分類單元',
          subjectId,
          count: mistakes,
        });
      }
    }

    const subjectRows = Array.from(wrongBySubject.entries())
      .map(([subjectId, count]) => ({
        subjectId,
        label: SUBJECT_META[subjectId]?.name ?? subjectId,
        count,
      }))
      .sort((a, b) => b.count - a.count);

    const maxSubjectWrong = Math.max(
      1,
      ...subjectRows.map((r) => r.count),
    );

    const topWeakUnits = Array.from(weakUnitMap.values())
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);

    const recentExams = (progress.mockExamHistory ?? []).slice(0, 5);

    return {
      levelInfo,
      totalAnswered,
      totalCorrect,
      accuracy,
      dueWrongCount,
      totalWrongCount,
      completedLessons,
      practicedHanziCount,
      streakDays,
      masteredStages,
      subjectRows,
      maxSubjectWrong,
      topWeakUnits,
      recentExams,
    };
  }, [progress]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-3 backdrop-blur-xs sm:p-5 print:static print:bg-white print:p-0"
      role="dialog"
      aria-modal="true"
      aria-labelledby="parent-weekly-report-title"
    >
      <div className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-3xl border-2 border-amber-200 bg-white p-5 shadow-2xl sm:p-7 print:max-h-none print:border-0 print:shadow-none">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-amber-100 pb-4">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-3 py-1 text-xs font-black text-amber-900">
              <BarChart3 className="h-3.5 w-3.5" />
              <span>家長學習週報</span>
            </div>
            <h2
              id="parent-weekly-report-title"
              className="mt-2 text-xl font-black text-slate-900 sm:text-2xl"
            >
              {progress.nickname} 的學習概況與弱點診斷
            </h2>
            <p className="mt-1 text-xs font-bold text-slate-500">
              目前等級 Lv.{stats.levelInfo.level} · 目標年級{' '}
              {progress.selectedGrade ?? progress.defaultGrade ?? 5} 年級 ·
              統計資料完全儲存於本機裝置
            </p>
          </div>

          <div className="flex items-center gap-2 print:hidden">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2 text-xs font-black text-amber-900 hover:bg-amber-100"
            >
              <Printer className="h-4 w-4" />
              <span>列印週報</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="關閉家長學習週報"
              className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* 核心指標卡 */}
        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-2xl border border-sky-200 bg-sky-50/70 p-3.5">
            <div className="flex items-center gap-1.5 text-xs font-bold text-sky-700">
              <Target className="h-4 w-4" />
              <span>累計正確率</span>
            </div>
            <div className="mt-1.5 text-2xl font-black text-slate-900">
              {stats.accuracy}%
            </div>
            <div className="mt-0.5 text-xs font-bold text-slate-500">
              答對 {stats.totalCorrect} / {stats.totalAnswered} 題
            </div>
          </div>

          <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-3.5">
            <div className="flex items-center gap-1.5 text-xs font-bold text-amber-700">
              <Flame className="h-4 w-4" />
              <span>連續學習</span>
            </div>
            <div className="mt-1.5 text-2xl font-black text-slate-900">
              {stats.streakDays} 天
            </div>
            <div className="mt-0.5 text-xs font-bold text-slate-500">
              今日已答 {progress.dailyActivity?.answeredCount ?? 0} 題
            </div>
          </div>

          <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-3.5">
            <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-700">
              <BookOpen className="h-4 w-4" />
              <span>微課與生字</span>
            </div>
            <div className="mt-1.5 text-2xl font-black text-slate-900">
              {stats.completedLessons} 堂
            </div>
            <div className="mt-0.5 text-xs font-bold text-slate-500">
              已練生字 {stats.practicedHanziCount} 字 · 三星關卡{' '}
              {stats.masteredStages} 關
            </div>
          </div>

          <div className="rounded-2xl border border-rose-200 bg-rose-50/70 p-3.5">
            <div className="flex items-center gap-1.5 text-xs font-bold text-rose-700">
              <AlertTriangle className="h-4 w-4" />
              <span>FSRS 待複習</span>
            </div>
            <div className="mt-1.5 text-2xl font-black text-slate-900">
              {stats.dueWrongCount} 題
            </div>
            <div className="mt-0.5 text-xs font-bold text-slate-500">
              錯題本總計 {stats.totalWrongCount} 題
            </div>
          </div>
        </div>

        {/* 各科錯題分布 */}
        <div className="mt-6 grid gap-5 md:grid-cols-2">
          <section className="rounded-2xl border border-slate-200 bg-slate-50/50 p-4">
            <h3 className="text-sm font-black text-slate-800">
              各科錯題分布（優先補強方向）
            </h3>
            {stats.subjectRows.length === 0 ? (
              <div className="mt-3 flex items-center gap-2 rounded-xl bg-emerald-50 p-3 text-xs font-bold text-emerald-800">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span>目前沒有累積錯題，表現非常棒！</span>
              </div>
            ) : (
              <div className="mt-3 space-y-2.5">
                {stats.subjectRows.map((row) => (
                  <div key={row.subjectId} className="space-y-1">
                    <div className="flex items-center justify-between text-xs font-bold text-slate-700">
                      <span>{row.label}</span>
                      <span>{row.count} 題</span>
                    </div>
                    <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-200">
                      <div
                        className="h-full rounded-full bg-amber-500"
                        style={{
                          width: `${Math.max(12, Math.round((row.count / stats.maxSubjectWrong) * 100))}%`,
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* 高頻弱點單元排行 */}
          <section className="rounded-2xl border border-slate-200 bg-slate-50/50 p-4">
            <h3 className="text-sm font-black text-slate-800">
              高頻弱點單元排行（Top 5）
            </h3>
            {stats.topWeakUnits.length === 0 ? (
              <p className="mt-3 text-xs font-bold text-slate-500">
                尚無弱點單元紀錄，完成更多關卡後將自動分析。
              </p>
            ) : (
              <ol className="mt-3 space-y-2">
                {stats.topWeakUnits.map((unit, idx) => (
                  <li
                    key={`${unit.subjectId}-${unit.title}`}
                    className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700"
                  >
                    <span className="min-w-0 truncate">
                      {idx + 1}. [{SUBJECT_META[unit.subjectId]?.name ?? unit.subjectId}]{' '}
                      {unit.title}
                    </span>
                    <span className="shrink-0 rounded-lg bg-rose-100 px-2 py-0.5 text-xs font-black text-rose-800">
                      錯 {unit.count} 次
                    </span>
                  </li>
                ))}
              </ol>
            )}
          </section>
        </div>

        {/* 近期模擬考成績 */}
        {stats.recentExams.length > 0 && (
          <section className="mt-5 rounded-2xl border border-slate-200 bg-slate-50/50 p-4">
            <div className="flex items-center gap-1.5 text-sm font-black text-slate-800">
              <Award className="h-4 w-4 text-amber-500" />
              <span>近期模擬考紀錄</span>
            </div>
            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              {stats.recentExams.map((exam) => (
                <div
                  key={exam.id}
                  className="flex items-center justify-between rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700"
                >
                  <span className="truncate">{exam.title}</span>
                  <span className="shrink-0 rounded-lg bg-sky-100 px-2 py-0.5 font-black text-sky-900">
                    {exam.score} 分（{exam.correctCount}/{exam.totalCount}）
                  </span>
                </div>
              ))}
            </div>
          </section>
        )}

        <div className="mt-6 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-4 print:hidden">
          <p className="text-xs font-bold text-slate-500">
            建議：定期使用「個人選單 → 複製同步碼」備份進度，避免瀏覽器清除資料。
          </p>
          <div className="flex gap-2">
            {onGoToWrongBook && stats.dueWrongCount > 0 && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onGoToWrongBook();
                }}
                className="min-h-[44px] rounded-2xl bg-amber-500 px-4 py-2 text-sm font-black text-white shadow-xs hover:bg-amber-400"
              >
                前往複習到期錯題 ({stats.dueWrongCount})
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] rounded-2xl border-2 border-slate-200 bg-white px-4 py-2 text-sm font-black text-slate-700 hover:bg-slate-50"
            >
              關閉
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
