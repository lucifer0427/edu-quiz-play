import { useMemo, useState } from 'react';
import { BookOpen, ExternalLink, MessageCircleHeart, Sparkles, Volume2 } from 'lucide-react';
import { EXTRA_KNOWLEDGE_THEME_MAP } from '../../types/extraKnowledge';
import type { Grade } from '../../types/quiz';
import {
  getTodayDateKey,
  pickDailyTriviaCard,
  TRIVIA_DAILY_REWARD_COINS,
  TRIVIA_DAILY_REWARD_EXP,
} from '../../utils/extraKnowledge';
import { playCorrect, playTap } from '../../utils/sound';
import { speakText } from '../../utils/speech';
import { RubyText } from '../RubyText';

interface DailyTriviaCardProps {
  grade?: Grade;
  showZhuyin: boolean;
  collectedTriviaIds?: string[];
  lastTriviaRewardDate?: string;
  onCompleteTrivia?: (cardId: string, rewardCoins: number, rewardExp: number, dateKey: string) => void;
  onOpenEncyclopedia?: () => void;
}

export function DailyTriviaCard({
  grade,
  showZhuyin,
  collectedTriviaIds = [],
  lastTriviaRewardDate,
  onCompleteTrivia,
  onOpenEncyclopedia,
}: DailyTriviaCardProps) {
  const dateKey = useMemo(() => getTodayDateKey(), []);
  const card = useMemo(() => pickDailyTriviaCard(dateKey, grade), [dateKey, grade]);
  const theme = EXTRA_KNOWLEDGE_THEME_MAP[card.themeId];
  const isCollected = collectedTriviaIds.includes(card.id);
  const alreadyRewardedToday = lastTriviaRewardDate === dateKey;

  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);
  const [revealed, setRevealed] = useState<boolean>(isCollected);

  const handleGuess = (idx: number) => {
    setSelectedIdx(idx);
    if (!revealed) {
      setRevealed(true);
      if (idx === card.answerIndex) playCorrect();
      else playTap();
      onCompleteTrivia?.(
        card.id,
        alreadyRewardedToday ? 0 : TRIVIA_DAILY_REWARD_COINS,
        alreadyRewardedToday ? 0 : TRIVIA_DAILY_REWARD_EXP,
        dateKey,
      );
    } else {
      playTap();
    }
  };

  const handleSpeak = () => {
    playTap();
    speakText(card.speechText, 'zh-TW', { grade: grade ?? 4 });
  };

  const isCorrect = selectedIdx === card.answerIndex;

  return (
    <section
      aria-label="今日課外冷知識"
      className="rounded-3xl border-2 border-amber-200 bg-gradient-to-br from-amber-50 via-white to-sky-50 p-4 shadow-sm sm:p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1 rounded-full bg-amber-400/90 px-2.5 py-1 text-xs font-black text-amber-950">
            <Sparkles className="h-3.5 w-3.5" />
            今日冷知識
          </span>
          <span className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-bold ${theme.badgeColor}`}>
            <span>{theme.icon}</span>
            <span>{theme.shortTitle}</span>
          </span>
          {!alreadyRewardedToday && !revealed && (
            <span className="rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-black text-emerald-800">
              翻牌 +{TRIVIA_DAILY_REWARD_COINS} 金幣 / +{TRIVIA_DAILY_REWARD_EXP} EXP
            </span>
          )}
          {isCollected && (
            <span className="rounded-full bg-sky-100 px-2.5 py-1 text-xs font-bold text-sky-800">
              已收錄圖鑑
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleSpeak}
            aria-label="朗讀今日冷知識"
            className="inline-flex min-h-[40px] items-center gap-1 rounded-xl border border-amber-200 bg-white px-3 py-1.5 text-xs font-bold text-amber-900 transition hover:bg-amber-50"
          >
            <Volume2 className="h-4 w-4" />
            <span>朗讀</span>
          </button>
          {onOpenEncyclopedia && (
            <button
              type="button"
              onClick={() => {
                playTap();
                onOpenEncyclopedia();
              }}
              className="inline-flex min-h-[40px] items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 transition hover:bg-slate-50"
            >
              <BookOpen className="h-4 w-4" />
              <span>百科館</span>
            </button>
          )}
        </div>
      </div>

      <h3 className={`mt-3 text-base font-black text-slate-900 sm:text-lg ${showZhuyin ? 'leading-[2.2]' : ''}`}>
        <RubyText text={card.title} enabled={showZhuyin} />
      </h3>
      <p className={`mt-1 text-sm font-bold text-slate-700 ${showZhuyin ? 'leading-[2.15]' : 'leading-relaxed'}`}>
        <RubyText text={card.prompt} enabled={showZhuyin} />
      </p>

      {!revealed ? (
        <div className="mt-3 grid gap-2 sm:grid-cols-3">
          {card.options.map((opt, idx) => (
            <button
              key={opt}
              type="button"
              onClick={() => handleGuess(idx)}
              className="min-h-[44px] rounded-2xl border-2 border-amber-200 bg-white px-3.5 py-2.5 text-left text-xs font-black text-slate-800 shadow-xs transition hover:border-amber-400 hover:bg-amber-50 sm:text-sm"
            >
              <RubyText text={opt} enabled={showZhuyin} />
            </button>
          ))}
        </div>
      ) : (
        <div className="mt-3 space-y-2.5 rounded-2xl border border-emerald-200 bg-white/90 p-3.5">
          <div className="flex flex-wrap items-center gap-2 text-xs font-black">
            <span className={selectedIdx === null ? 'text-sky-800' : isCorrect ? 'text-emerald-700' : 'text-amber-700'}>
              {selectedIdx === null
                ? '✨ 解答揭曉'
                : isCorrect
                  ? '🎉 猜對囉！'
                  : '💡 猜錯沒關係，不扣愛心！'}
            </span>
            <span className="rounded-lg bg-emerald-100 px-2 py-0.5 text-emerald-900">
              答案：<RubyText text={card.options[card.answerIndex]} enabled={showZhuyin} />
            </span>
          </div>
          <p className={`text-xs font-semibold text-slate-700 sm:text-sm ${showZhuyin ? 'leading-[2.1]' : 'leading-relaxed'}`}>
            <RubyText text={card.explanationStep1} enabled={showZhuyin} />
          </p>
          <p className={`text-xs font-semibold text-slate-700 sm:text-sm ${showZhuyin ? 'leading-[2.1]' : 'leading-relaxed'}`}>
            <RubyText text={card.explanationStep2} enabled={showZhuyin} />
          </p>
          <div className="rounded-xl bg-amber-50 px-3 py-2 text-xs font-black text-amber-950">
            一句話記住：<RubyText text={card.takeaway} enabled={showZhuyin} />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs text-slate-600">
            <span className="inline-flex items-start gap-1.5 font-semibold text-rose-700">
              <MessageCircleHeart className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              <span>和爸媽聊一聊：{card.parentPrompt}</span>
            </span>
            <a
              href={card.sourceUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 font-bold text-sky-700 underline-offset-2 hover:underline"
            >
              <span>{card.sourceTitle}</span>
              <ExternalLink className="h-3 w-3" />
            </a>
          </div>
        </div>
      )}
    </section>
  );
}
