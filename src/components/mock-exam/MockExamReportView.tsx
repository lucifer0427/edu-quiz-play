import { ArrowLeft, BookOpen, ChevronDown, RotateCcw, Volume2 } from 'lucide-react';
import type { Grade, MockExamRecord, Question } from '../../types/quiz';
import { playTap } from '../../utils/sound';
import { speakText, stopSpeech } from '../../utils/speech';
import {
  formatDuration,
  OPTION_LABELS,
  type MockExamFinishPayload,
} from './mockExamTypes';

interface MockExamReportViewProps {
  submittedPayload: MockExamFinishPayload;
  baselinePrevRecord?: MockExamRecord;
  questions: Question[];
  answers: Record<number, number>;
  grade: Grade;
  speechAvailable: boolean;
  speechSlowMode: boolean;
  onRetryWrongOnly: (wrongQuestions: Question[]) => void;
  onOpenUnitLesson?: (stageTitle: string, sourceStageId?: string) => void;
  onExit: () => void;
}

export function MockExamReportView({
  submittedPayload,
  baselinePrevRecord,
  questions,
  answers,
  grade,
  speechAvailable,
  speechSlowMode,
  onRetryWrongOnly,
  onOpenUnitLesson,
  onExit,
}: MockExamReportViewProps) {
  const { record, wrongQuestions, xpEarned, coinsEarned } = submittedPayload;
  const prevRec =
    baselinePrevRecord && baselinePrevRecord.id !== record.id
      ? baselinePrevRecord
      : undefined;
  const scoreDiff = prevRec ? record.score - prevRec.score : null;
  const scoreTone =
    record.score >= 85
      ? 'text-emerald-600'
      : record.score >= 60
        ? 'text-amber-600'
        : 'text-rose-600';

  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-6">
      <section className="rounded-3xl border-2 border-indigo-200 bg-white p-6 shadow-md sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-5">
          <div>
            <span className="rounded-full bg-indigo-100 px-3 py-1 text-xs font-black text-indigo-800">
              真實段考成績單
            </span>
            <h2 className="mt-2 text-2xl font-black text-slate-800">
              {record.title}
            </h2>
            <p className="mt-1 text-xs font-bold text-slate-500">
              答對 {record.correctCount} / {record.totalCount} 題 · 耗時{' '}
              {formatDuration(record.durationSec)}
            </p>
          </div>

          <div className="text-right">
            <div className={`text-5xl font-black ${scoreTone}`}>
              {record.score}
              <span className="ml-1 text-lg font-bold text-slate-500">分</span>
            </div>
            {scoreDiff !== null && (
              <div
                className={`mt-1 text-xs font-black ${
                  scoreDiff >= 0 ? 'text-emerald-600' : 'text-rose-600'
                }`}
              >
                {scoreDiff >= 0
                  ? `比上次進步 +${scoreDiff} 分`
                  : `比上次少 ${Math.abs(scoreDiff)} 分`}
              </div>
            )}
          </div>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-3 rounded-2xl bg-amber-50/80 p-4 text-center sm:grid-cols-3">
          <div>
            <div className="text-xs font-bold text-slate-500">獲得經驗值</div>
            <div className="text-xl font-black text-violet-600">
              +{xpEarned} XP
            </div>
          </div>
          <div>
            <div className="text-xs font-bold text-slate-500">獲得金幣</div>
            <div className="text-xl font-black text-amber-600">
              +{coinsEarned}
            </div>
          </div>
          <div className="col-span-2 sm:col-span-1">
            <div className="text-xs font-bold text-slate-500">錯題收錄</div>
            <div className="text-xl font-black text-rose-600">
              {wrongQuestions.length} 題
            </div>
          </div>
        </div>

        {/* 各單元得分率診斷 */}
        <div className="mt-6 space-y-3">
          <h3 className="text-sm font-black text-slate-800">
            📊 各單元掌握度診斷
          </h3>
          <div className="grid gap-2.5 sm:grid-cols-2">
            {record.unitBreakdown.map((u) => {
              const pct =
                u.total > 0 ? Math.round((u.correct / u.total) * 100) : 0;
              const badgeClass =
                pct >= 85
                  ? 'border-emerald-200 bg-emerald-50/70 text-emerald-900'
                  : pct >= 60
                    ? 'border-amber-200 bg-amber-50/70 text-amber-900'
                    : 'border-rose-200 bg-rose-50/70 text-rose-900';
              const barClass =
                pct >= 85
                  ? 'bg-emerald-500'
                  : pct >= 60
                    ? 'bg-amber-500'
                    : 'bg-rose-500';
              return (
                <div
                  key={u.stageTitle}
                  className={`rounded-2xl border p-3 ${badgeClass}`}
                >
                  <div className="flex items-center justify-between gap-2 text-xs font-black">
                    <span className="truncate">{u.stageTitle}</span>
                    <span>
                      {u.correct}/{u.total} ({pct}%)
                    </span>
                  </div>
                  <div className="mt-2 h-2 overflow-hidden rounded-full bg-white/80">
                    <div
                      className={`h-full rounded-full ${barClass}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  {pct < 85 && onOpenUnitLesson && u.stageTitle !== '綜合單元' && (
                    <button
                      type="button"
                      onClick={() => {
                        playTap();
                        const sourceStageId = questions.find(
                          (q) => q.stageTitle === u.stageTitle && q.sourceStageId,
                        )?.sourceStageId;
                        onOpenUnitLesson(u.stageTitle, sourceStageId);
                      }}
                      className="mt-2 inline-flex min-h-[40px] items-center gap-1 rounded-lg bg-white px-2.5 py-1 text-xs font-black text-sky-700 shadow-2xs hover:bg-sky-50"
                    >
                      <BookOpen className="h-3.5 w-3.5" />
                      <span>回看微課程補觀念</span>
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* 錯題解析清單 */}
        {wrongQuestions.length > 0 ? (
          <div className="mt-6 space-y-3">
            <h3 className="text-sm font-black text-rose-700">
              📝 錯題逐題解析（已自動加入記憶樹錯題本）
            </h3>
            <div className="space-y-3">
              {questions.map((q, idx) => {
                const chosen = answers[idx];
                if (chosen === q.answerIndex) return null;
                return (
                  <div
                    key={`${q.id}-${idx}`}
                    className="rounded-2xl border border-rose-200 bg-rose-50/40 p-4"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="text-sm font-black text-slate-800">
                        <span className="mr-1.5 rounded-md bg-rose-100 px-1.5 py-0.5 text-xs text-rose-700">
                          第 {idx + 1} 題
                        </span>
                        {q.prompt}
                      </div>
                      {speechAvailable && (
                        <button
                          type="button"
                          onClick={() =>
                            speakText(
                              `${q.speechText || q.prompt}。正確答案是：${q.options[q.answerIndex]}。${q.explanation}`,
                              q.speechLang || 'zh-TW',
                              { grade, slowMode: speechSlowMode },
                            )
                          }
                          aria-label="朗讀錯題解析"
                          className="shrink-0 rounded-lg bg-violet-50 p-1.5 text-violet-600 hover:bg-violet-100"
                        >
                          <Volume2 className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                    <div className="mt-2 flex flex-wrap gap-3 text-xs font-bold">
                      <span className="text-rose-600">
                        ✗ 你的作答：
                        {chosen !== undefined
                          ? `${OPTION_LABELS[chosen]}. ${q.options[chosen]}`
                          : '未作答'}
                      </span>
                      <span className="text-emerald-700">
                        ✓ 正確答案：{OPTION_LABELS[q.answerIndex]}.{' '}
                        {q.options[q.answerIndex]}
                      </span>
                    </div>
                    <p className="mt-1.5 text-xs font-medium text-slate-700">
                      <span className="font-black text-amber-800">
                        小老師解析：
                      </span>
                      {q.explanation}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          <div className="mt-6 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-center text-sm font-black text-emerald-800">
            🎉 太強了！本次模擬考 100 分全對！
          </div>
        )}

        {/* 逐題回顧清單（全部題目） */}
        {questions.length > 0 && (
          <details className="group mt-6 rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
            <summary className="flex min-h-[40px] cursor-pointer list-none select-none items-center justify-between gap-2 text-sm font-black text-slate-800 [&::-webkit-details-marker]:hidden">
              <span>📋 逐題回顧清單（共 {questions.length} 題）</span>
              <span className="inline-flex items-center gap-1 text-xs font-bold text-slate-500">
                <span>點擊展開／收合</span>
                <ChevronDown
                  className="h-4 w-4 transition-transform duration-200 group-open:rotate-180"
                  aria-hidden="true"
                />
              </span>
            </summary>
            <div className="mt-3 space-y-2.5">
              {questions.map((q, idx) => {
                const chosen = answers[idx];
                const isCorrect = chosen === q.answerIndex;
                return (
                  <div
                    key={`review-${q.id}-${idx}`}
                    className={`rounded-xl border p-3 text-left ${
                      isCorrect
                        ? 'border-emerald-200 bg-white'
                        : 'border-rose-200 bg-rose-50/60'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2 text-xs font-black text-slate-800">
                      <span>
                        <span
                          className={`mr-1.5 inline-block rounded px-1.5 py-0.5 ${
                            isCorrect
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-rose-100 text-rose-700'
                          }`}
                        >
                          {isCorrect ? '✓' : '✗'} 第 {idx + 1} 題
                        </span>
                        {q.prompt}
                      </span>
                    </div>
                    <div className="mt-1.5 flex flex-wrap gap-3 text-xs font-bold">
                      <span className={isCorrect ? 'text-emerald-700' : 'text-rose-600'}>
                        你的作答：
                        {chosen !== undefined
                          ? `${OPTION_LABELS[chosen]}. ${q.options[chosen]}`
                          : '未作答'}
                      </span>
                      {!isCorrect && (
                        <span className="text-emerald-700">
                          正確答案：{OPTION_LABELS[q.answerIndex]}.{' '}
                          {q.options[q.answerIndex]}
                        </span>
                      )}
                    </div>
                    {q.explanation && (
                      <p className="mt-1 text-xs font-medium text-slate-600">
                        解析：{q.explanation}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </details>
        )}

        <div className="mt-6 flex flex-wrap justify-center gap-3">
          {wrongQuestions.length > 0 && (
            <button
              type="button"
              onClick={() => {
                playTap();
                onRetryWrongOnly(wrongQuestions);
              }}
              className="btn-3d inline-flex items-center gap-2 rounded-2xl bg-rose-500 px-5 py-3 text-sm font-black text-white shadow-[0_4px_0_#be123c] hover:bg-rose-400"
            >
              <RotateCcw className="h-4 w-4" />
              <span>只重考本次錯題 ({wrongQuestions.length} 題)</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              playTap();
              stopSpeech();
              onExit();
            }}
            className="btn-3d inline-flex items-center gap-2 rounded-2xl border-2 border-slate-200 bg-white px-5 py-3 text-sm font-black text-slate-700 shadow-[0_4px_0_#cbd5e1] hover:bg-slate-50"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>返回考前複習中心</span>
          </button>
        </div>
      </section>
    </div>
  );
}
