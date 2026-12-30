import { Sparkles, Volume2 } from 'lucide-react';
import type { ClozeSegment } from '../../../types/studyNote';
import { playTap } from '../../../utils/sound';
import { isSpeechSupported, speakText } from '../../../utils/speech';
import { ClozeText } from './ClozeText';

interface KeyTakeawaysCardProps {
  tldrBullets: ClozeSegment[][];
  grade: number;
  clozeEnabled: boolean;
  revealAllSignal: 'show' | 'hide' | null;
  revealVersion: number;
  showZhuyin: boolean;
  speechSlowMode: boolean;
}

export function KeyTakeawaysCard({
  tldrBullets,
  grade,
  clozeEnabled,
  revealAllSignal,
  revealVersion,
  showZhuyin,
  speechSlowMode,
}: KeyTakeawaysCardProps) {
  const speechAvailable = isSpeechSupported();

  const handleSpeakAll = () => {
    playTap();
    const text = tldrBullets
      .map((line) => line.map((s) => s.text).join(''))
      .join('。');
    speakText(text, 'zh-TW', { grade, slowMode: speechSlowMode });
  };

  return (
    <section className="rounded-2xl border border-amber-200 bg-amber-50/60 p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-amber-700" />
          <h3 className="text-base font-black text-amber-950">
            一分鐘核心重點（TL;DR）
          </h3>
        </div>
        {speechAvailable && (
          <button
            type="button"
            onClick={handleSpeakAll}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-amber-300 bg-white px-3 py-1.5 text-xs font-black text-amber-900 hover:bg-amber-100"
          >
            <Volume2 className="h-4 w-4" />
            <span>朗讀重點</span>
          </button>
        )}
      </div>

      <ul className="space-y-2.5 text-[var(--body-base-size,16px)] leading-relaxed text-slate-800">
        {tldrBullets.map((segments, idx) => (
          <li key={idx} className="flex items-start gap-2.5">
            <span className="mt-1 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-amber-200 text-xs font-black text-amber-950 tabular-nums">
              {idx + 1}
            </span>
            <div className="min-w-0 flex-1 font-medium">
              <ClozeText
                segments={segments}
                clozeEnabled={clozeEnabled}
                revealAllSignal={revealAllSignal}
                revealVersion={revealVersion}
                showZhuyin={showZhuyin}
              />
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
