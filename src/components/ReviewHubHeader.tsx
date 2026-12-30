import { BookX, ClipboardCheck } from 'lucide-react';
import { playTap } from '../utils/sound';

export type ReviewSubTab = 'wrong' | 'exam';

interface ReviewHubHeaderProps {
  subTab: ReviewSubTab;
  dueWrongCount: number;
  totalWrongCount: number;
  onChangeSubTab: (tab: ReviewSubTab) => void;
}

export function ReviewHubHeader({
  subTab,
  dueWrongCount,
  totalWrongCount,
  onChangeSubTab,
}: ReviewHubHeaderProps) {
  return (
    <div className="mx-auto max-w-6xl px-4 pt-5 print:hidden">
      <div className="inline-flex rounded-xl border border-[var(--border-subtle,#e5e0d5)] bg-white p-1 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
        <button
          type="button"
          onClick={() => {
            playTap();
            onChangeSubTab('wrong');
          }}
          aria-pressed={subTab === 'wrong'}
          className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-lg px-4 py-2 text-sm font-black transition ${
            subTab === 'wrong'
              ? 'bg-slate-900 text-white shadow-xs'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <BookX className="h-4 w-4" />
          <span>記憶樹錯題本</span>
          {dueWrongCount > 0 ? (
            <span className="rounded-full bg-rose-600 px-1.5 py-0.5 text-xs leading-none font-black text-white">
              {dueWrongCount}
            </span>
          ) : totalWrongCount > 0 ? (
            <span className="text-xs opacity-75">({totalWrongCount})</span>
          ) : null}
        </button>
        <button
          type="button"
          onClick={() => {
            playTap();
            onChangeSubTab('exam');
          }}
          aria-pressed={subTab === 'exam'}
          className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-lg px-4 py-2 text-sm font-black transition ${
            subTab === 'exam'
              ? 'bg-slate-900 text-white shadow-xs'
              : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          <ClipboardCheck className="h-4 w-4" />
          <span>考前複習與模擬考</span>
        </button>
      </div>
    </div>
  );
}
