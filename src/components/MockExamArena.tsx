import { ArrowLeft, Clock, PenTool, Send } from 'lucide-react';
import { useMockExamSession } from '../hooks/useMockExamSession';
import type {
  Grade,
  MockExamRecord,
  Question,
  Semester,
  Stage,
} from '../types/quiz';
import { playTap } from '../utils/sound';
import { isSpeechSupported } from '../utils/speech';
import { MockExamConfirmModals } from './mock-exam/MockExamConfirmModals';
import { MockExamNavigator } from './mock-exam/MockExamNavigator';
import { MockExamQuestionCard } from './mock-exam/MockExamQuestionCard';
import { MockExamReportView } from './mock-exam/MockExamReportView';
import {
  formatDuration,
  type MockExamFinishPayload,
} from './mock-exam/mockExamTypes';

export type { MockExamFinishPayload };

interface MockExamArenaProps {
  stage: Stage;
  grade: Grade;
  semester: Semester;
  timeLimitSec?: number;
  previousRecord?: MockExamRecord;
  speechSlowMode?: boolean;
  onFinishExam: (payload: MockExamFinishPayload) => void;
  onRetryWrongOnly: (wrongQuestions: Question[]) => void;
  onOpenUnitLesson?: (stageTitle: string, sourceStageId?: string) => void;
  onExit: () => void;
}

export function MockExamArena({
  stage,
  grade,
  semester,
  timeLimitSec,
  previousRecord,
  speechSlowMode = false,
  onFinishExam,
  onRetryWrongOnly,
  onOpenUnitLesson,
  onExit,
}: MockExamArenaProps) {
  const speechAvailable = isSpeechSupported();
  const session = useMockExamSession({
    stage,
    grade,
    semester,
    timeLimitSec,
    previousRecord,
    onFinishExam,
    onExit,
  });

  if (session.totalCount === 0) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-12 text-center">
        <p className="text-base font-black text-slate-700">
          此模擬考卷目前沒有題目，請返回重新組卷。
        </p>
        <button
          type="button"
          onClick={onExit}
          className="mt-4 rounded-xl bg-slate-800 px-4 py-2 text-sm font-black text-white"
        >
          返回
        </button>
      </div>
    );
  }

  if (session.submittedPayload) {
    return (
      <MockExamReportView
        submittedPayload={session.submittedPayload}
        baselinePrevRecord={session.baselinePrevRecord}
        questions={session.questions}
        answers={session.answers}
        grade={grade}
        speechAvailable={speechAvailable}
        speechSlowMode={speechSlowMode}
        onRetryWrongOnly={onRetryWrongOnly}
        onOpenUnitLesson={onOpenUnitLesson}
        onExit={onExit}
      />
    );
  }

  const currentQuestion = session.questions[session.currentIndex];

  return (
    <div className="mx-auto max-w-4xl space-y-4 px-4 pt-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))]">
      {session.restoredFromDraft && (
        <div
          role="status"
          className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-sky-200 bg-sky-50 px-4 py-2.5 text-xs font-bold text-sky-800"
        >
          <span>已為你恢復上次未完成的模擬考進度！</span>
          <button
            type="button"
            onClick={() => session.setRestoredFromDraft(false)}
            className="min-h-[32px] rounded-lg border border-sky-200 bg-white px-2.5 py-1 text-xs font-black text-sky-700 hover:bg-sky-100"
          >
            知道了
          </button>
        </div>
      )}

      {/* 考場頂部列 */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border-2 border-indigo-200 bg-white px-4 py-3 shadow-xs">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={session.handleRequestExit}
            className="inline-flex min-h-[40px] items-center gap-1 rounded-xl bg-slate-100 px-3 py-1.5 text-xs font-black text-slate-700 hover:bg-slate-200"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>離開考場</span>
          </button>
          <div>
            <div className="text-xs font-black text-indigo-700">
              真實段考模式 · 已作答 {session.answeredCount}/{session.totalCount}
            </div>
            <div className="max-w-[220px] truncate text-sm font-black text-slate-800 sm:max-w-xs">
              {stage.title}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-black ${
              session.isTimeLow
                ? 'bg-rose-100 text-rose-700'
                : 'bg-slate-100 text-slate-700'
            }`}
          >
            <Clock className="h-3.5 w-3.5" />
            <span>
              {session.remainingSec !== null
                ? `剩餘 ${formatDuration(session.remainingSec)}`
                : `已用時 ${formatDuration(session.elapsedSec)}`}
            </span>
          </div>

          <button
            type="button"
            onClick={() => {
              playTap();
              session.setScratchpadOpen((v) => !v);
            }}
            className={`inline-flex min-h-[44px] items-center gap-1 rounded-xl border px-3 py-1.5 text-xs font-black ${
              session.scratchpadOpen
                ? 'border-sky-400 bg-sky-50 text-sky-800'
                : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
            }`}
          >
            <PenTool className="h-3.5 w-3.5" />
            <span>計算紙</span>
          </button>

          <button
            type="button"
            onClick={session.handleRequestSubmit}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-1.5 text-xs font-black text-white shadow-xs hover:bg-indigo-500"
          >
            <Send className="h-3.5 w-3.5" />
            <span>交卷</span>
          </button>
        </div>
      </div>

      <MockExamNavigator
        questions={session.questions}
        currentIndex={session.currentIndex}
        answers={session.answers}
        flagged={session.flagged}
        onJumpToQuestion={session.setCurrentIndex}
      />

      <MockExamQuestionCard
        stageId={stage.id}
        stageSubjectId={stage.subjectId}
        grade={grade}
        currentQuestion={currentQuestion}
        currentIndex={session.currentIndex}
        totalCount={session.totalCount}
        selectedOption={session.answers[session.currentIndex]}
        isFlagged={Boolean(session.flagged[session.currentIndex])}
        scratchpadOpen={session.scratchpadOpen}
        speechAvailable={speechAvailable}
        speechSlowMode={speechSlowMode}
        onSelectOption={(oIdx) =>
          session.setAnswers((prev) => ({
            ...prev,
            [session.currentIndex]: oIdx,
          }))
        }
        onToggleFlag={() =>
          session.setFlagged((prev) => ({
            ...prev,
            [session.currentIndex]: !prev[session.currentIndex],
          }))
        }
        onPrev={() => session.setCurrentIndex((i) => Math.max(0, i - 1))}
        onNext={() =>
          session.setCurrentIndex((i) =>
            Math.min(session.totalCount - 1, i + 1),
          )
        }
        onRequestSubmit={session.handleRequestSubmit}
      />

      <MockExamConfirmModals
        confirmSubmitOpen={session.confirmSubmitOpen}
        confirmExitOpen={session.confirmExitOpen}
        confirmDialogRef={session.confirmDialogRef}
        unansweredIndices={session.unansweredIndices}
        flaggedIndices={session.flaggedIndices}
        answeredCount={session.answeredCount}
        totalCount={session.totalCount}
        onJumpFromSubmit={(idx) => {
          session.setCurrentIndex(idx);
          session.setConfirmSubmitOpen(false);
        }}
        onCloseSubmit={() => session.setConfirmSubmitOpen(false)}
        onConfirmSubmit={session.submitExam}
        onCloseExit={() => session.setConfirmExitOpen(false)}
        onSaveAndExit={session.handleSaveAndExit}
        onDiscardAndExit={session.handleDiscardAndExit}
      />
    </div>
  );
}

export default MockExamArena;
