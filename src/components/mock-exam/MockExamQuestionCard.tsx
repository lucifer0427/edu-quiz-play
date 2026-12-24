import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Flag,
  Send,
  Volume2,
} from 'lucide-react';
import type { Grade, Question, Stage } from '../../types/quiz';
import { resolvePreAnswerSpeech } from '../../utils/questionUtils';
import { playTap } from '../../utils/sound';
import { speakText } from '../../utils/speech';
import { MathScratchpad } from '../MathScratchpad';
import { QuestionVisual } from '../QuestionVisual';
import { OPTION_LABELS } from './mockExamTypes';

interface MockExamQuestionCardProps {
  stageId: string;
  stageSubjectId: Stage['subjectId'];
  grade: Grade;
  currentQuestion: Question;
  currentIndex: number;
  totalCount: number;
  selectedOption?: number;
  isFlagged: boolean;
  scratchpadOpen: boolean;
  speechAvailable: boolean;
  speechSlowMode: boolean;
  onSelectOption: (optionIndex: number) => void;
  onToggleFlag: () => void;
  onPrev: () => void;
  onNext: () => void;
  onRequestSubmit: () => void;
}

export function MockExamQuestionCard({
  stageId,
  stageSubjectId,
  grade,
  currentQuestion,
  currentIndex,
  totalCount,
  selectedOption,
  isFlagged,
  scratchpadOpen,
  speechAvailable,
  speechSlowMode,
  onSelectOption,
  onToggleFlag,
  onPrev,
  onNext,
  onRequestSubmit,
}: MockExamQuestionCardProps) {
  const isLocalLang =
    stageSubjectId === 'hakka' ||
    stageSubjectId === 'minnan' ||
    currentQuestion.subjectId === 'hakka' ||
    currentQuestion.subjectId === 'minnan';

  return (
    <section className="rounded-3xl border-2 border-slate-200 bg-white p-5 shadow-sm sm:p-7">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="rounded-xl bg-indigo-100 px-3 py-1 text-xs font-black text-indigo-800">
            第 {currentIndex + 1} / {totalCount} 題
          </span>
          {currentQuestion.stageTitle && (
            <span className="rounded-xl bg-slate-100 px-2.5 py-1 text-xs font-bold text-slate-600">
              {currentQuestion.stageTitle}
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          {speechAvailable && (
            <button
              type="button"
              onClick={() => {
                const preSpeech = resolvePreAnswerSpeech(
                  currentQuestion,
                  stageSubjectId,
                );
                speakText(preSpeech.text, preSpeech.lang, {
                  grade,
                  slowMode: speechSlowMode,
                  audioUrl: currentQuestion.audioUrl,
                  bilingual: !isLocalLang,
                });
              }}
              className="inline-flex min-h-[40px] items-center gap-1 rounded-xl bg-violet-50 px-3 py-1.5 text-xs font-black text-violet-700 hover:bg-violet-100"
            >
              <Volume2 className="h-3.5 w-3.5" />
              <span>
                {isLocalLang && !currentQuestion.audioUrl
                  ? '華語讀題（非母語原音）'
                  : '朗讀題目'}
              </span>
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              playTap();
              onToggleFlag();
            }}
            aria-pressed={isFlagged}
            className={`inline-flex items-center gap-1 rounded-xl border px-3 py-1.5 text-xs font-black transition ${
              isFlagged
                ? 'border-amber-400 bg-amber-100 text-amber-900'
                : 'border-slate-200 bg-white text-slate-600 hover:bg-amber-50'
            }`}
          >
            <Flag className="h-3.5 w-3.5" />
            <span>{isFlagged ? '已標記待檢查' : '標記待檢查'}</span>
          </button>
        </div>
      </div>

      {currentQuestion.passage && (
        <div className="mb-3 whitespace-pre-line rounded-2xl border border-sky-200 bg-sky-50/70 p-4 text-sm leading-relaxed font-medium text-slate-800">
          <div className="mb-1 text-xs font-black text-sky-800">📖 閱讀材料／情境資料</div>
          {currentQuestion.passage}
        </div>
      )}

      <h3 className="text-lg font-black leading-relaxed text-slate-800 sm:text-xl">
        {currentQuestion.prompt}
      </h3>

      <QuestionVisual question={currentQuestion} />

      <div className="mt-5 grid gap-3 sm:grid-cols-2">
        {currentQuestion.options.map((opt, oIdx) => {
          const selected = selectedOption === oIdx;
          return (
            <button
              key={oIdx}
              type="button"
              onClick={() => {
                playTap();
                onSelectOption(oIdx);
              }}
              className={`flex items-center gap-3 rounded-2xl border-2 px-4 py-3.5 text-left text-sm font-bold transition sm:text-base ${
                selected
                  ? 'border-indigo-500 bg-indigo-50 text-indigo-950 shadow-xs'
                  : 'border-slate-200 bg-white text-slate-800 hover:border-sky-300 hover:bg-sky-50/40'
              }`}
            >
              <span
                className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-xl text-xs font-black ${
                  selected
                    ? 'bg-indigo-600 text-white'
                    : 'bg-slate-100 text-slate-600'
                }`}
              >
                {OPTION_LABELS[oIdx]}
              </span>
              <span className="flex-1">{opt}</span>
              {selected && (
                <CheckCircle2 className="h-5 w-5 shrink-0 text-indigo-600" />
              )}
            </button>
          );
        })}
      </div>

      {scratchpadOpen && (
        <MathScratchpad questionKey={`${stageId}-${currentIndex}`} />
      )}

      <div className="mt-6 flex items-center justify-between border-t border-slate-100 pt-4">
        <button
          type="button"
          disabled={currentIndex === 0}
          onClick={() => {
            playTap();
            onPrev();
          }}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-black text-slate-700 hover:bg-slate-50 disabled:opacity-40"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>上一題</span>
        </button>

        {currentIndex < totalCount - 1 ? (
          <button
            type="button"
            onClick={() => {
              playTap();
              onNext();
            }}
            className="inline-flex items-center gap-1.5 rounded-xl bg-sky-500 px-5 py-2 text-sm font-black text-white shadow-xs hover:bg-sky-400"
          >
            <span>下一題</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        ) : (
          <button
            type="button"
            onClick={onRequestSubmit}
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-5 py-2 text-sm font-black text-white shadow-xs hover:bg-indigo-500"
          >
            <Send className="h-4 w-4" />
            <span>檢查並交卷</span>
          </button>
        )}
      </div>
    </section>
  );
}
