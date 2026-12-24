import type { Question } from '../../types/quiz';
import { playTap } from '../../utils/sound';

interface MockExamNavigatorProps {
  questions: Question[];
  currentIndex: number;
  answers: Record<number, number>;
  flagged: Record<number, boolean>;
  onJumpToQuestion: (index: number) => void;
}

export function MockExamNavigator({
  questions,
  currentIndex,
  answers,
  flagged,
  onJumpToQuestion,
}: MockExamNavigatorProps) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-3 shadow-2xs">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-[11px] font-bold text-slate-500">
        <span>題號導覽（點擊可快速跳題）</span>
        <div className="flex items-center gap-3">
          <span className="inline-flex items-center gap-1">
            <span className="h-2.5 w-2.5 rounded-sm bg-sky-500" /> 已作答
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="h-2.5 w-2.5 rounded-sm border border-amber-400 bg-amber-100" />{' '}
            待檢查（角標）
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="h-2.5 w-2.5 rounded-sm border border-slate-300 bg-white" />{' '}
            未作答
          </span>
        </div>
      </div>
      <div className="flex flex-wrap gap-1.5">
        {questions.map((_, idx) => {
          const isCurrent = idx === currentIndex;
          const isAnswered = answers[idx] !== undefined;
          const isFlagged = Boolean(flagged[idx]);
          return (
            <button
              key={idx}
              type="button"
              onClick={() => {
                playTap();
                onJumpToQuestion(idx);
              }}
              aria-label={`跳至第 ${idx + 1} 題${isAnswered ? '（已作答）' : '（未作答）'}${isFlagged ? '（已標記待檢查）' : ''}`}
              data-answered={isAnswered ? 'true' : 'false'}
              data-flagged={isFlagged ? 'true' : 'false'}
              className={`relative flex h-9 w-9 items-center justify-center rounded-xl border-2 text-xs font-black transition ${
                isAnswered
                  ? 'bg-sky-500 text-white'
                  : 'bg-white text-slate-600 hover:bg-slate-50'
              } ${
                isFlagged
                  ? 'border-amber-400'
                  : isAnswered
                    ? 'border-sky-500'
                    : 'border-slate-200'
              } ${isCurrent ? 'ring-2 ring-indigo-600 ring-offset-1' : ''}`}
            >
              {idx + 1}
              {isFlagged && (
                <span
                  aria-hidden="true"
                  className="absolute -top-1 -right-1 h-3 w-3 rounded-full border-2 border-white bg-amber-400 shadow-2xs"
                />
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
