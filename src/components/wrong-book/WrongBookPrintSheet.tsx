import type { WrongQuestionItem } from './wrongBookTypes';

interface WrongBookPrintSheetProps {
  nickname: string;
  printableItems: WrongQuestionItem[];
}

export function WrongBookPrintSheet({
  nickname,
  printableItems,
}: WrongBookPrintSheetProps) {
  if (printableItems.length === 0) return null;

  return (
    <div className="hidden print:block print:p-6 print:text-slate-900">
      <div className="mb-6 border-b-2 border-slate-800 pb-3">
        <h1 className="text-xl font-black">知識大冒險 · 錯題精選複習卷</h1>
        <div className="mt-1 flex justify-between text-xs font-bold text-slate-600">
          <span>學生：{nickname}</span>
          <span>
            列印日期：{new Date().toLocaleDateString('zh-TW')} · 共{' '}
            {printableItems.length} 題
          </span>
        </div>
      </div>

      <ol className="space-y-5">
        {printableItems.map((item, idx) => (
          <li
            key={`print-${item.question.id}`}
            className="break-inside-avoid border-b border-slate-200 pb-3"
          >
            <div className="text-sm font-bold">
              {idx + 1}. {item.question.prompt}
            </div>
            <div className="mt-2 grid grid-cols-2 gap-2 text-xs">
              {item.question.options.map((opt, oIdx) => (
                <div key={oIdx}>
                  ({['A', 'B', 'C', 'D'][oIdx]}) {opt}
                </div>
              ))}
            </div>
            <div className="mt-2 text-xs text-slate-500">作答：________</div>
          </li>
        ))}
      </ol>

      <div className="mt-8 break-before-page border-t-2 border-slate-800 pt-4">
        <h2 className="mb-3 text-base font-black">解答與解析</h2>
        <ol className="space-y-2 text-xs">
          {printableItems.map((item, idx) => (
            <li key={`ans-${item.question.id}`}>
              <span className="font-bold">
                {idx + 1}. 答案：({['A', 'B', 'C', 'D'][item.question.answerIndex]}){' '}
                {item.question.options[item.question.answerIndex]}
              </span>
              {' — '}
              <span>{item.question.explanation}</span>
            </li>
          ))}
        </ol>
      </div>
      <p className="mt-6 border-t border-slate-200 pt-2 text-center text-xs text-slate-500">
        知識大冒險 EduQuiz Play · 原創學習整理（非出版社官方教材）
      </p>
    </div>
  );
}
