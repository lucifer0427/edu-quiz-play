import { useEffect, useState } from 'react';
import type { ClozeSegment } from '../../../types/studyNote';
import { playTap } from '../../../utils/sound';
import { RareGlyphText, RubyText } from '../../RubyText';

interface ClozeTextProps {
  segments: ClozeSegment[];
  clozeEnabled: boolean;
  /** 當外部按下「全部顯示／全部遮罩」時遞增或切換 */
  revealAllSignal?: 'show' | 'hide' | null;
  revealVersion?: number;
  showZhuyin?: boolean;
  printBlank?: boolean;
}

export function ClozeText({
  segments,
  clozeEnabled,
  revealAllSignal = null,
  revealVersion = 0,
  showZhuyin = false,
  printBlank = false,
}: ClozeTextProps) {
  const [revealedMap, setRevealedMap] = useState<Record<number, boolean>>({});

  useEffect(() => {
    if (revealAllSignal === 'show') {
      const next: Record<number, boolean> = {};
      segments.forEach((seg, idx) => {
        if (seg.cloze) next[idx] = true;
      });
      setRevealedMap(next);
    } else if (revealAllSignal === 'hide') {
      setRevealedMap({});
    }
  }, [revealAllSignal, revealVersion, segments]);

  useEffect(() => {
    if (!clozeEnabled) {
      setRevealedMap({});
    }
  }, [clozeEnabled]);

  const renderText = (txt: string) =>
    showZhuyin ? <RubyText text={txt} enabled={true} /> : <RareGlyphText text={txt} />;

  return (
    <span className={showZhuyin ? 'zhuyin-ruby-wrap' : undefined}>
      {segments.map((seg, idx) => {
        if (!seg.cloze) {
          return <span key={idx}>{renderText(seg.text)}</span>;
        }
        if (printBlank) {
          const widthEm = Math.max(4, Math.min(14, seg.text.length * 1.4));
          return (
            <span
              key={idx}
              aria-label="填空處"
              data-print-blank="true"
              className="mx-1 inline-block border-b-2 border-slate-800 px-1 text-center select-none"
              style={{ minWidth: `${widthEm}ch` }}
            >
              {'\u00a0'}
            </span>
          );
        }
        if (!clozeEnabled) {
          return (
            <strong
              key={idx}
              className="font-black text-slate-900 underline decoration-amber-400/70 decoration-2 underline-offset-2"
            >
              {renderText(seg.text)}
            </strong>
          );
        }
        const isRevealed = Boolean(revealedMap[idx]);
        return (
          <button
            key={idx}
            type="button"
            aria-pressed={isRevealed}
            onClick={(e) => {
              e.stopPropagation();
              playTap();
              setRevealedMap((prev) => ({ ...prev, [idx]: !prev[idx] }));
            }}
            title={isRevealed ? '點擊再次遮罩' : '點擊翻開核對答案'}
            className={`mx-0.5 inline-flex min-h-[28px] items-center rounded-md px-2 py-0.5 text-sm font-black transition ${
              isRevealed
                ? 'bg-emerald-100 text-emerald-900 ring-1 ring-emerald-300'
                : 'bg-slate-800 text-amber-200 hover:bg-slate-700'
            }`}
          >
            {isRevealed ? renderText(seg.text) : '點擊回想'}
          </button>
        );
      })}
    </span>
  );
}
