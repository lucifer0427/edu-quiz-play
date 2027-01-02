import { CheckCircle2, Lightbulb, XCircle } from 'lucide-react';
import type { StudyNoteCard } from '../../../types/studyNote';
import { RareGlyphText, RubyText } from '../../RubyText';

interface TrapContrastCardProps {
  card: StudyNoteCard;
  showZhuyin: boolean;
  highlighted?: boolean;
}

export function TrapContrastCard({
  card,
  showZhuyin,
  highlighted = false,
}: TrapContrastCardProps) {
  const trap = card.trapExample;
  if (!trap) return null;

  const renderTxt = (txt: string) =>
    showZhuyin ? <RubyText text={txt} enabled={true} /> : <RareGlyphText text={txt} />;

  return (
    <section
      id={card.noteId}
      data-note-id={card.noteId}
      className={`rounded-2xl border bg-white p-5 transition ${
        highlighted
          ? 'border-amber-400 bg-amber-50/40 ring-2 ring-amber-300'
          : 'border-[var(--border-subtle,#e5e0d5)] shadow-[0_1px_2px_rgba(15,23,42,0.04)]'
      }`}
    >
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h4 className="text-base font-black text-slate-900">{card.title}</h4>
        <span className="rounded-md bg-rose-50 px-2 py-0.5 text-xs font-bold text-rose-800">
          易錯陷阱對照
        </span>
      </div>

      <p
        className={`mb-4 rounded-xl bg-[var(--surface-subtle,#f3f0e8)]/70 px-3.5 py-2.5 text-sm font-bold text-slate-800 ${
          showZhuyin ? 'zhuyin-ruby-wrap' : ''
        }`}
      >
        題目：{renderTxt(trap.question)}
      </p>

      <div className="grid gap-3 md:grid-cols-2">
        <div className="rounded-xl border border-rose-200 bg-rose-50/80 p-4">
          <div className="mb-1.5 flex items-center gap-1.5 text-xs font-black text-rose-800">
            <XCircle className="h-4 w-4 shrink-0" />
            <span>這樣寫容易扣分</span>
          </div>
          <p
            className={`text-sm leading-relaxed font-medium text-rose-950 ${
              showZhuyin ? 'zhuyin-ruby-wrap' : ''
            }`}
          >
            {renderTxt(trap.wrongApproach)}
          </p>
        </div>

        <div className="rounded-xl border border-emerald-200 bg-emerald-50/80 p-4">
          <div className="mb-1.5 flex items-center gap-1.5 text-xs font-black text-emerald-800">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>滿分這樣做</span>
          </div>
          <ol
            className={`list-decimal space-y-1 pl-5 text-sm leading-relaxed font-medium text-emerald-950 ${
              showZhuyin ? 'zhuyin-ruby-wrap' : ''
            }`}
          >
            {trap.correctSteps.map((step, idx) => (
              <li key={idx}>{renderTxt(step)}</li>
            ))}
          </ol>
        </div>
      </div>

      {trap.memoryTip && (
        <div className="mt-3 flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs font-bold text-amber-950">
          <Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
          <span className={showZhuyin ? 'zhuyin-ruby-wrap' : undefined}>
            防錯口訣：{renderTxt(trap.memoryTip)}
          </span>
        </div>
      )}
    </section>
  );
}
