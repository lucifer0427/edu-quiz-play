import { PenTool, Volume2 } from 'lucide-react';
import type { StudyNoteCard } from '../../../types/studyNote';
import { playTap } from '../../../utils/sound';
import { isSpeechSupported, speakText } from '../../../utils/speech';
import { ClozeText } from './ClozeText';

interface StructuredCheatSheetProps {
  card: StudyNoteCard;
  grade: number;
  subjectId: string;
  clozeEnabled: boolean;
  revealAllSignal: 'show' | 'hide' | null;
  revealVersion: number;
  showZhuyin: boolean;
  speechSlowMode: boolean;
  highlighted?: boolean;
  onPracticeHanziChar?: (char: string) => void;
}

export function StructuredCheatSheet({
  card,
  grade,
  subjectId,
  clozeEnabled,
  revealAllSignal,
  revealVersion,
  showZhuyin,
  speechSlowMode,
  highlighted = false,
  onPracticeHanziChar,
}: StructuredCheatSheetProps) {
  const speechAvailable = isSpeechSupported();
  const isMath = subjectId === 'math' || card.type === 'formula_sheet';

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
        <span className="rounded-md bg-[var(--surface-subtle,#f3f0e8)] px-2 py-0.5 text-xs font-bold text-slate-600">
          {card.type === 'formula_sheet'
            ? '公式速查'
            : card.type === 'vocab_table'
              ? '字詞／句型'
              : card.type === 'comparison_table'
                ? '對照比較表'
                : '重點摘要'}
        </span>
      </div>

      {card.segments && card.segments.length > 0 && (
        <p
          className={`mb-3 leading-relaxed font-medium text-slate-700 ${
            isMath ? 'tabular-nums' : ''
          }`}
        >
          <ClozeText
            segments={card.segments}
            clozeEnabled={clozeEnabled}
            revealAllSignal={revealAllSignal}
            revealVersion={revealVersion}
            showZhuyin={showZhuyin}
          />
        </p>
      )}

      {card.tableHeaders && card.tableRows && card.tableRows.length > 0 && (
        <div className="overflow-x-auto rounded-xl border border-[var(--border-subtle,#e5e0d5)]">
          <table className="w-full border-collapse text-left text-sm">
            <thead className="bg-[var(--surface-subtle,#f3f0e8)]">
              <tr>
                {card.tableHeaders.map((h, i) => (
                  <th
                    key={i}
                    className="border-b border-[var(--border-subtle,#e5e0d5)] px-3.5 py-2.5 text-xs font-black text-slate-700"
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {card.tableRows.map((row, rIdx) => (
                <tr key={rIdx} className="align-top hover:bg-slate-50/70">
                  {row.map((cell, cIdx) => (
                    <td
                      key={cIdx}
                      className={`px-3.5 py-2.5 leading-relaxed ${
                        cIdx === 0
                          ? 'font-bold text-slate-900'
                          : 'font-medium text-slate-700'
                      } ${isMath ? 'tabular-nums' : ''}`}
                    >
                      <ClozeText
                        segments={cell}
                        clozeEnabled={clozeEnabled}
                        revealAllSignal={revealAllSignal}
                        revealVersion={revealVersion}
                        showZhuyin={showZhuyin}
                      />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {card.hanziChars && card.hanziChars.length > 0 && (
        <div className="mt-4">
          <div className="mb-2 flex items-center gap-1.5 text-xs font-black text-orange-900">
            <PenTool className="h-3.5 w-3.5" />
            <span>本單元重點國字（點擊可練寫筆順）</span>
          </div>
          <div className="flex flex-wrap gap-2">
            {card.hanziChars.map((ch) => (
              <button
                key={ch}
                type="button"
                onClick={() => {
                  playTap();
                  onPracticeHanziChar?.(ch);
                }}
                className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-orange-200 bg-orange-50/70 text-lg font-black text-orange-950 transition hover:bg-orange-100"
                title={`練寫「${ch}」的筆順`}
              >
                {ch}
              </button>
            ))}
          </div>
        </div>
      )}

      {card.englishWords && card.englishWords.length > 0 && (
        <div className="mt-4">
          <div className="mb-2 text-xs font-black text-violet-900">
            核心英語單字（點擊聽美式發音）
          </div>
          <div className="flex flex-wrap gap-2">
            {card.englishWords.map((word) => (
              <button
                key={word}
                type="button"
                onClick={() => {
                  playTap();
                  if (speechAvailable) {
                    speakText(word, 'en-US', {
                      grade,
                      slowMode: speechSlowMode,
                    });
                  }
                }}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-violet-200 bg-violet-50/70 px-3 py-1.5 text-sm font-bold text-violet-950 transition hover:bg-violet-100"
              >
                <Volume2 className="h-3.5 w-3.5 text-violet-700" />
                <span>{word}</span>
              </button>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
