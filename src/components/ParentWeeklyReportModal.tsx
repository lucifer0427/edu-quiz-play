import {
  AlertTriangle,
  ArrowRight,
  Award,
  BarChart3,
  BookOpen,
  Check,
  CheckCircle2,
  Copy,
  Download,
  Flame,
  Printer,
  Sparkles,
  Target,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { SUBJECT_META } from '../data/subjects';
import type { LocalProfileMeta, PlayerProgress, SubjectId } from '../types/quiz';
import {
  getLocalDateKey,
  getTodayStudyStats,
  getWeeklyHistorySummary,
} from '../utils/dailyStudy';
import { countDueWrongQuestions, getMasteryStage } from '../utils/fsrs';
import {
  exportProgressJson,
  getBackupReminderStatus,
  getLevelFromXp,
} from '../utils/storage';

const KNOWN_SUBJECT_IDS = new Set<string>(Object.keys(SUBJECT_META));

function inferSubjectFromQuestionId(questionId: string): SubjectId | 'unknown' {
  // Expected formats: 115-s1-g5-science-u1-q1 or 115-s2-g3-health-pe-u2-q3
  const m = questionId.match(
    /^\d+-s[12]-g[1-6]-(health-pe|[a-z]+)-/,
  );
  if (m && KNOWN_SUBJECT_IDS.has(m[1])) {
    return m[1] as SubjectId;
  }
  return 'unknown';
}

export interface WeakUnitJumpTarget {
  title: string;
  subjectId: SubjectId | 'unknown';
  stageId?: string;
}

interface ParentWeeklyReportModalProps {
  open: boolean;
  progress: PlayerProgress;
  profileMeta?: LocalProfileMeta;
  onClose: () => void;
  onExportBackup?: () => void;
  onGoToWrongBook?: () => void;
  onJumpToWeakUnit?: (target: WeakUnitJumpTarget) => void;
}

export default function ParentWeeklyReportModal({
  open,
  progress,
  profileMeta,
  onClose,
  onExportBackup,
  onGoToWrongBook,
  onJumpToWeakUnit,
}: ParentWeeklyReportModalProps) {
  const [copyStatus, setCopyStatus] = useState<'idle' | 'copied' | 'failed'>(
    'idle',
  );
  const [exportedJustNow, setExportedJustNow] = useState(false);

  const backupReminder = useMemo(
    () => getBackupReminderStatus(progress, profileMeta),
    [progress, profileMeta],
  );

  useEffect(() => {
    if (!open) {
      setExportedJustNow(false);
    }
  }, [open]);

  // Escape 鍵關閉 + 開啟時鎖定底層背景捲動
  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKey);
    };
  }, [open, onClose]);

  const stats = useMemo(() => {
    const now = new Date();
    const reportDateLabel = getLocalDateKey(now).replace(/-/g, '/');
    const levelInfo = getLevelFromXp(progress.xp);
    const todayStats = getTodayStudyStats(progress, now);
    const weekly = getWeeklyHistorySummary(progress, now);

    const totalAnswered = progress.totalAnswered ?? 0;
    const totalCorrect = progress.totalCorrect ?? 0;
    const accuracy =
      totalAnswered > 0 ? Math.round((totalCorrect / totalAnswered) * 100) : 0;
    const dueWrongCount = countDueWrongQuestions(progress, now);
    const totalWrongCount = progress.wrongQuestionIds.length;
    const completedLessons = progress.completedLessonIds?.length ?? 0;
    const studyGuidesRead = progress.readStudyGuideUnitIds?.length ?? 0;
    const practicedHanziCount = Object.keys(progress.practicedHanzi ?? {}).length;
    const masteredStages = Object.values(progress.stageStars).filter(
      (s) => s >= 3,
    ).length;

    // 彙整各科錯題與高頻弱點單元（缺快照時優先由題號推斷，無法推斷則歸類為「未分類」，絕不誤歸國語）
    const wrongBySubject = new Map<SubjectId | 'unknown', number>();
    const weakUnitMap = new Map<
      string,
      {
        title: string;
        subjectId: SubjectId | 'unknown';
        stageId?: string;
        count: number;
      }
    >();

    // FSRS 記憶穩固度三段分佈
    let fsrsNew = 0;
    let fsrsGrowing = 0;
    let fsrsMastered = 0;

    for (const qId of progress.wrongQuestionIds) {
      const snap = progress.wrongQuestionSnapshots?.[qId];
      const subjectId: SubjectId | 'unknown' =
        snap?.subjectId ?? inferSubjectFromQuestionId(qId);
      const mistakes = progress.wrongMistakeCounts?.[qId] ?? 1;
      wrongBySubject.set(subjectId, (wrongBySubject.get(subjectId) ?? 0) + 1);

      const unitTitle = snap?.stageTitle ?? '未分類單元';
      const unitKey = `${subjectId}::${unitTitle}`;
      const existing = weakUnitMap.get(unitKey);
      if (existing) {
        existing.count += mistakes;
        if (!existing.stageId && snap?.sourceStageId) {
          existing.stageId = snap.sourceStageId;
        }
      } else {
        weakUnitMap.set(unitKey, {
          title: unitTitle,
          subjectId,
          stageId: snap?.sourceStageId,
          count: mistakes,
        });
      }

      const stage = getMasteryStage(progress.fsrsCards?.[qId]).level;
      if (stage === 'mastered') fsrsMastered += 1;
      else if (stage === 'growing') fsrsGrowing += 1;
      else fsrsNew += 1;
    }

    const subjectRows = Array.from(wrongBySubject.entries())
      .map(([subjectId, count]) => ({
        subjectId,
        label:
          subjectId === 'unknown'
            ? '未分類'
            : (SUBJECT_META[subjectId]?.name ?? subjectId),
        count,
      }))
      .sort((a, b) => b.count - a.count);

    const maxSubjectWrong = Math.max(1, ...subjectRows.map((r) => r.count));

    const topWeakUnits = Array.from(weakUnitMap.values())
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);

    const recentExams = (progress.mockExamHistory ?? []).slice(0, 5);
    const maxDayAnswered = Math.max(1, ...weekly.days.map((d) => d.answered));

    // 白話陪讀處方
    let coachingTip =
      '學習節奏非常穩定！每天保持 10 題左右的練習量，就能持續穩固長期記憶。';
    if (topWeakUnits.length > 0 && dueWrongCount > 0) {
      const top = topWeakUnits[0];
      const subjName =
        top.subjectId === 'unknown'
          ? '錯題本'
          : (SUBJECT_META[top.subjectId]?.name ?? top.subjectId);
      coachingTip = `建議今天先陪孩子複習【${subjName}】「${top.title}」微課程，再順手消滅 ${dueWrongCount} 題 FSRS 今日到期錯題，效果最明顯！`;
    } else if (dueWrongCount > 0) {
      coachingTip = `今天有 ${dueWrongCount} 題 FSRS 到期錯題等待複習，趁記憶還沒淡忘前花 3 分鐘刷完，記憶就能升級！`;
    } else if (todayStats.answeredToday === 0) {
      coachingTip =
        '今天還沒開始冒險喔！建議先挑選 1 個微課程暖身並挑戰 1 關，維持連續學習習慣。';
    }

    return {
      reportDateLabel,
      levelInfo,
      todayStats,
      weekly,
      maxDayAnswered,
      totalAnswered,
      totalCorrect,
      accuracy,
      dueWrongCount,
      totalWrongCount,
      completedLessons,
      studyGuidesRead,
      practicedHanziCount,
      masteredStages,
      subjectRows,
      maxSubjectWrong,
      topWeakUnits,
      recentExams,
      fsrsNew,
      fsrsGrowing,
      fsrsMastered,
      coachingTip,
    };
  }, [progress]);

  if (!open) return null;

  const handleCopyLineSummary = () => {
    const top2 = stats.topWeakUnits
      .slice(0, 2)
      .map((u, idx) => {
        const sName =
          u.subjectId === 'unknown'
            ? '未分類'
            : (SUBJECT_META[u.subjectId]?.name ?? u.subjectId);
        return `${idx + 1}. [${sName}] ${u.title}（錯 ${u.count} 次）`;
      })
      .join('\n');

    const summary = [
      `📊【知識大冒險 家長學習週報】${stats.reportDateLabel}`,
      `👦 學童：${progress.nickname}（Lv.${stats.levelInfo.level} · ${progress.selectedGrade ?? progress.defaultGrade ?? 5} 年級）`,
      `📅 近 7 日練習：${stats.weekly.thisWeekAnswered} 題${stats.weekly.thisWeekAnswered > 0 ? `（正確率 ${stats.weekly.thisWeekAccuracy}%）` : ''}`,
      `🔥 連續學習：${stats.todayStats.streakDays} 天｜今日已答 ${stats.todayStats.answeredToday} 題`,
      `🎯 累計正確率：${stats.accuracy}%（${stats.totalCorrect}/${stats.totalAnswered} 題）`,
      `🧠 FSRS 待複習：${stats.dueWrongCount} 題（錯題總計 ${stats.totalWrongCount} 題）`,
      top2 ? `⚠️ 優先補強單元：\n${top2}` : '✅ 目前無累積弱點單元，表現優異！',
      `💡 陪讀建議：${stats.coachingTip}`,
    ].join('\n');

    const tryLegacyCopy = (): boolean => {
      try {
        const ta = document.createElement('textarea');
        ta.value = summary;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        const ok =
          typeof document.execCommand === 'function' &&
          document.execCommand('copy');
        document.body.removeChild(ta);
        return Boolean(ok);
      } catch {
        return false;
      }
    };

    const showStatus = (status: 'copied' | 'failed') => {
      setCopyStatus(status);
      window.setTimeout(() => setCopyStatus('idle'), 2500);
    };

    if (navigator.clipboard?.writeText) {
      navigator.clipboard
        .writeText(summary)
        .then(() => showStatus('copied'))
        .catch(() => showStatus(tryLegacyCopy() ? 'copied' : 'failed'));
    } else {
      showStatus(tryLegacyCopy() ? 'copied' : 'failed');
    }
  };

  const fsrsTotal = Math.max(
    1,
    stats.fsrsNew + stats.fsrsGrowing + stats.fsrsMastered,
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-3 backdrop-blur-xs sm:p-5 print:static print:bg-white print:p-0"
      role="dialog"
      aria-modal="true"
      aria-labelledby="parent-weekly-report-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-3xl border-2 border-amber-200 bg-white p-5 shadow-2xl sm:p-7 print:max-h-none print:border-0 print:shadow-none">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-amber-100 pb-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-3 py-1 text-xs font-black text-amber-900">
                <BarChart3 className="h-3.5 w-3.5" />
                <span>家長學習週報</span>
              </span>
              <span className="text-xs font-bold text-slate-500">
                產出日期：{stats.reportDateLabel}
              </span>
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
              本週活躍{' '}
              <span className="text-emerald-700 tabular-nums">
                {stats.weekly.days.filter((d) => d.answered > 0).length} 天
              </span>
              {stats.weekly.prevWeekAnswered > 0 && stats.weekly.thisWeekAnswered > 0 && (
                <>
                  {' · 較上週正確率 '}
                  <span
                    className={`tabular-nums ${
                      stats.weekly.thisWeekAccuracy >= stats.weekly.prevWeekAccuracy
                        ? 'text-emerald-700'
                        : 'text-amber-700'
                    }`}
                  >
                    {stats.weekly.thisWeekAccuracy >= stats.weekly.prevWeekAccuracy ? '+' : ''}
                    {stats.weekly.thisWeekAccuracy - stats.weekly.prevWeekAccuracy}%
                  </span>
                </>
              )}{' '}
              · 統計資料完全儲存於本機裝置
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 print:hidden">
            <button
              type="button"
              onClick={handleCopyLineSummary}
              className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-black ${
                copyStatus === 'failed'
                  ? 'border-rose-200 bg-rose-50 text-rose-800 hover:bg-rose-100'
                  : 'border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
              }`}
            >
              {copyStatus === 'copied' ? (
                <Check className="h-4 w-4" />
              ) : (
                <Copy className="h-4 w-4" />
              )}
              <span>
                {copyStatus === 'copied'
                  ? '已複製 LINE 摘要！'
                  : copyStatus === 'failed'
                    ? '複製失敗，請手動截圖'
                    : '複製 LINE 摘要'}
              </span>
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-black text-amber-900 hover:bg-amber-100"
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

        {/* 定期備份提醒 */}
        {(backupReminder.shouldRemind || exportedJustNow) && (
          <div
            className={`mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-xs font-bold print:hidden ${
              exportedJustNow
                ? 'border-emerald-300 bg-emerald-50 text-emerald-900'
                : 'border-amber-300 bg-amber-50 text-amber-900'
            }`}
          >
            {exportedJustNow ? (
              <span>✓ 已下載學習紀錄備份檔！建議妥善保存以便日後一鍵還原。</span>
            ) : (
              <>
                <span className="leading-relaxed">
                  已累積 {progress.totalAnswered} 題學習紀錄
                  {backupReminder.daysSinceExport !== null
                    ? `（距上次備份已過 ${backupReminder.daysSinceExport} 天）`
                    : ''}
                  ，建議下載一份備份檔，換平板或清除瀏覽器資料時可一鍵還原。
                </span>
                <button
                  type="button"
                  onClick={() => {
                    if (onExportBackup) {
                      onExportBackup();
                    } else {
                      exportProgressJson(progress);
                    }
                    setExportedJustNow(true);
                  }}
                  className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-xl bg-amber-500 px-3.5 py-2 text-xs font-black text-white shadow-2xs hover:bg-amber-600"
                >
                  <Download className="h-4 w-4" />
                  <span>一鍵下載備份檔</span>
                </button>
              </>
            )}
          </div>
        )}

        {/* 白話陪讀處方 */}
        <div className="mt-4 flex items-start gap-2.5 rounded-2xl border border-indigo-200 bg-indigo-50/70 px-4 py-3 text-xs font-bold text-indigo-900 sm:text-sm">
          <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-indigo-600" />
          <span>
            <strong className="font-black">本週陪讀建議：</strong>
            {stats.coachingTip}
          </span>
        </div>

        {/* 核心指標卡 */}
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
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
              {stats.todayStats.streakDays} 天
            </div>
            <div className="mt-0.5 text-xs font-bold text-slate-500">
              今日已答 {stats.todayStats.answeredToday} 題
              {stats.todayStats.graceUsedInStreak && (
                <span className="mt-0.5 block text-xs font-bold text-amber-700">
                  含本週 1 次請假保護
                </span>
              )}
            </div>
          </div>

          <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-3.5">
            <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-700">
              <BookOpen className="h-4 w-4" />
              <span>微課、重點與生字</span>
            </div>
            <div className="mt-1.5 text-2xl font-black text-slate-900">
              {stats.completedLessons} 堂
            </div>
            <div className="mt-0.5 text-xs font-bold text-slate-500">
              已讀重點 {stats.studyGuidesRead} 單元 · 生字 {stats.practicedHanziCount} 字 · 三星 {stats.masteredStages} 關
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

        {/* 近 7 日答題趨勢圖（真正的週報） */}
        <section className="mt-5 rounded-2xl border border-slate-200 bg-slate-50/50 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-black text-slate-800">
              近 7 日練習趨勢（本週 {stats.weekly.thisWeekAnswered} 題）
            </h3>
            <span className="rounded-full bg-white px-2.5 py-0.5 text-xs font-bold text-slate-600 shadow-2xs">
              {stats.weekly.prevWeekAnswered > 0
                ? `較上週 ${stats.weekly.answeredDelta >= 0 ? `+${stats.weekly.answeredDelta}` : stats.weekly.answeredDelta} 題`
                : '本週剛起步，持續累積！'}
            </span>
          </div>
          <p className="mt-1.5 text-xs font-medium text-slate-500">
            統計口徑：含主線關卡、段考模擬與 FSRS 錯題複習；雙人對戰、數學教具與微課暖身不計入題數。
          </p>
          <div className="mt-3 grid grid-cols-7 gap-2">
            {stats.weekly.days.map((day) => {
              const barPct =
                day.answered > 0
                  ? Math.max(14, Math.round((day.answered / stats.maxDayAnswered) * 100))
                  : 4;
              return (
                <div
                  key={day.dateKey}
                  className="flex flex-col items-center gap-1"
                >
                  <span className="text-xs font-black text-slate-700">
                    {day.answered}
                  </span>
                  <div className="flex h-16 w-full items-end justify-center rounded-xl bg-white p-1 shadow-2xs">
                    <div
                      className={`w-full rounded-lg transition-all ${
                        day.answered > 0 ? 'bg-amber-400' : 'bg-slate-200'
                      }`}
                      style={{ height: `${barPct}%` }}
                      title={`${day.label}：答題 ${day.answered} 題（答對 ${day.correct} 題）`}
                    />
                  </div>
                  <span className="text-xs font-bold text-slate-500">
                    {day.label}
                  </span>
                </div>
              );
            })}
          </div>
        </section>

        {/* FSRS 記憶穩固度三段進度條 */}
        {stats.totalWrongCount > 0 && (
          <section className="mt-5 rounded-2xl border border-slate-200 bg-slate-50/50 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-black text-slate-800">
                FSRS 錯題記憶穩固度分佈
              </h3>
              <div className="flex flex-wrap gap-3 text-xs font-bold text-slate-600">
                <span>🌱 新錯題 {stats.fsrsNew}</span>
                <span>🌿 複習中 {stats.fsrsGrowing}</span>
                <span>🌳 快畢業 {stats.fsrsMastered}</span>
              </div>
            </div>
            <div className="mt-2.5 flex h-3.5 w-full overflow-hidden rounded-full bg-slate-200">
              {stats.fsrsNew > 0 && (
                <div
                  className="bg-rose-400"
                  style={{ width: `${(stats.fsrsNew / fsrsTotal) * 100}%` }}
                  title={`新錯題 ${stats.fsrsNew} 題`}
                />
              )}
              {stats.fsrsGrowing > 0 && (
                <div
                  className="bg-amber-400"
                  style={{ width: `${(stats.fsrsGrowing / fsrsTotal) * 100}%` }}
                  title={`複習中 ${stats.fsrsGrowing} 題`}
                />
              )}
              {stats.fsrsMastered > 0 && (
                <div
                  className="bg-emerald-500"
                  style={{
                    width: `${(stats.fsrsMastered / fsrsTotal) * 100}%`,
                  }}
                  title={`快畢業 ${stats.fsrsMastered} 題`}
                />
              )}
            </div>
          </section>
        )}

        {/* 各科錯題分布與弱點單元排行 */}
        <div className="mt-5 grid gap-5 md:grid-cols-2">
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

          {/* 高頻弱點單元排行（可點擊直達補救） */}
          <section className="rounded-2xl border border-slate-200 bg-slate-50/50 p-4">
            <h3 className="text-sm font-black text-slate-800">
              高頻弱點單元排行（點擊直達補強）
            </h3>
            {stats.topWeakUnits.length === 0 ? (
              <p className="mt-3 text-xs font-bold text-slate-500">
                尚無弱點單元紀錄，完成更多關卡後將自動分析。
              </p>
            ) : (
              <ol className="mt-3 space-y-2">
                {stats.topWeakUnits.map((unit, idx) => {
                  const sLabel =
                    unit.subjectId === 'unknown'
                      ? '未分類'
                      : (SUBJECT_META[unit.subjectId]?.name ?? unit.subjectId);
                  return (
                    <li key={`${unit.subjectId}-${unit.title}`}>
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          if (onJumpToWeakUnit) {
                            onJumpToWeakUnit({
                              title: unit.title,
                              subjectId: unit.subjectId,
                              stageId: unit.stageId,
                            });
                          } else {
                            onGoToWrongBook?.();
                          }
                        }}
                        className="flex min-h-[40px] w-full items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-left text-xs font-bold text-slate-700 transition hover:border-amber-300 hover:bg-amber-50/60"
                      >
                        <span className="min-w-0 truncate">
                          {idx + 1}. [{sLabel}] {unit.title}
                        </span>
                        <span className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-rose-100 px-2 py-0.5 text-xs font-black text-rose-800">
                          <span>錯 {unit.count} 次</span>
                          <ArrowRight className="h-3 w-3 print:hidden" />
                        </span>
                      </button>
                    </li>
                  );
                })}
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
