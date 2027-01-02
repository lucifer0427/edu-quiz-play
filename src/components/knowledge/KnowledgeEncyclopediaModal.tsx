import { useEffect, useMemo, useState } from 'react';
import { BookOpen, CheckCircle2, ExternalLink, Lock, MessageCircleHeart, Volume2, X } from 'lucide-react';
import {
  EXTRA_KNOWLEDGE_THEME_MAP,
  EXTRA_KNOWLEDGE_THEMES,
  type ExtraKnowledgeCard,
  type ExtraKnowledgeGradeBand,
  type ExtraKnowledgeThemeId,
} from '../../types/extraKnowledge';
import type { Grade } from '../../types/quiz';
import {
  countCollectedByTheme,
  EXTRA_KNOWLEDGE_CARDS,
  filterTriviaCards,
  gradeToKnowledgeBand,
} from '../../utils/extraKnowledge';
import { playTap } from '../../utils/sound';
import { speakText } from '../../utils/speech';
import { RubyText } from '../RubyText';

interface KnowledgeEncyclopediaModalProps {
  open: boolean;
  defaultGrade?: Grade;
  showZhuyin?: boolean;
  collectedTriviaIds?: string[];
  onCollectTrivia?: (cardId: string) => void;
  onClose: () => void;
}

export function KnowledgeEncyclopediaModal({
  open,
  defaultGrade,
  showZhuyin = false,
  collectedTriviaIds = [],
  onCollectTrivia,
  onClose,
}: KnowledgeEncyclopediaModalProps) {
  const initialBand = defaultGrade ? gradeToKnowledgeBand(defaultGrade) : 'all';
  const [selectedTheme, setSelectedTheme] = useState<ExtraKnowledgeThemeId | 'all'>('all');
  const [selectedBand, setSelectedBand] = useState<ExtraKnowledgeGradeBand | 'all'>(initialBand);
  const [activeCard, setActiveCard] = useState<ExtraKnowledgeCard | null>(null);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  const collectedSet = useMemo(() => new Set(collectedTriviaIds), [collectedTriviaIds]);
  const themeStats = useMemo(() => countCollectedByTheme(collectedTriviaIds), [collectedTriviaIds]);
  const cards = useMemo(
    () => filterTriviaCards({ themeId: selectedTheme, gradeBand: selectedBand }),
    [selectedTheme, selectedBand],
  );

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="課外知識百科館"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 p-3 backdrop-blur-xs sm:p-5"
    >
      <div className="flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-3xl border-2 border-amber-200 bg-white shadow-2xl">
        <div className="flex items-start justify-between gap-3 border-b border-slate-100 bg-gradient-to-r from-amber-50 via-white to-sky-50 px-5 py-4">
          <div className="flex items-center gap-3">
            <span className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-amber-100 text-amber-900">
              <BookOpen className="h-5 w-5" />
            </span>
            <div>
              <h2 className="text-lg font-black text-slate-900 sm:text-xl">
                課外知識百科館
              </h2>
              <p className="text-xs font-bold text-slate-600">
                已收藏 {collectedSet.size} / {EXTRA_KNOWLEDGE_CARDS.length} 則 · 零壓力純探索（不扣愛心、不進考題）
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              playTap();
              onClose();
            }}
            aria-label="關閉百科館"
            className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl bg-slate-100 text-slate-700 hover:bg-slate-200"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-3 border-b border-slate-100 px-5 py-3">
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => {
                playTap();
                setSelectedTheme('all');
              }}
              className={`min-h-[40px] rounded-xl border px-3 text-xs font-black transition ${
                selectedTheme === 'all'
                  ? 'border-amber-500 bg-amber-500 text-white'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              全部主題 ({collectedSet.size}/{EXTRA_KNOWLEDGE_CARDS.length})
            </button>
            {EXTRA_KNOWLEDGE_THEMES.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  playTap();
                  setSelectedTheme(t.id);
                }}
                className={`min-h-[40px] rounded-xl border px-3 text-xs font-black transition ${
                  selectedTheme === t.id
                    ? 'border-amber-500 bg-amber-500 text-white'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                {t.icon} {t.shortTitle} ({themeStats[t.id].collected}/{themeStats[t.id].total})
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-1.5 text-xs">
            <span className="font-bold text-slate-500">適齡年段：</span>
            {(['all', '1-2', '3-4', '5-6'] as const).map((band) => (
              <button
                key={band}
                type="button"
                aria-pressed={selectedBand === band}
                onClick={() => {
                  playTap();
                  setSelectedBand(band);
                }}
                className={`min-h-[40px] rounded-lg border px-3 font-black transition ${
                  selectedBand === band
                    ? 'border-sky-500 bg-sky-100 text-sky-900'
                    : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                }`}
              >
                {band === 'all' ? '看全部' : `${band} 年級`}
              </button>
            ))}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-5">
          {activeCard ? (
            <div className="space-y-3 rounded-2xl border-2 border-sky-200 bg-sky-50/40 p-4 sm:p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className={`rounded-full border px-2.5 py-0.5 text-xs font-black ${EXTRA_KNOWLEDGE_THEME_MAP[activeCard.themeId].badgeColor}`}>
                  {EXTRA_KNOWLEDGE_THEME_MAP[activeCard.themeId].icon}{' '}
                  {EXTRA_KNOWLEDGE_THEME_MAP[activeCard.themeId].title}
                </span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      playTap();
                      speakText(activeCard.speechText, 'zh-TW', { grade: defaultGrade ?? 4 });
                    }}
                    className="inline-flex min-h-[40px] items-center gap-1 rounded-xl border border-sky-200 bg-white px-3 text-xs font-bold text-sky-800 hover:bg-sky-50"
                  >
                    <Volume2 className="h-4 w-4" />
                    朗讀
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      playTap();
                      setActiveCard(null);
                    }}
                    className="min-h-[40px] rounded-xl bg-slate-200 px-3 text-xs font-black text-slate-800 hover:bg-slate-300"
                  >
                    返回列表
                  </button>
                </div>
              </div>
              <h3 className="text-lg font-black text-slate-900">
                <RubyText text={activeCard.title} enabled={showZhuyin} />
              </h3>
              <p className="text-sm font-bold text-slate-700">
                問：<RubyText text={activeCard.prompt} enabled={showZhuyin} />
              </p>
              <div className="rounded-xl bg-emerald-100 px-3 py-2 text-xs font-black text-emerald-950 sm:text-sm">
                正解：<RubyText text={activeCard.options[activeCard.answerIndex]} enabled={showZhuyin} />
              </div>
              <p className="text-xs font-semibold leading-relaxed text-slate-700 sm:text-sm">
                <RubyText text={activeCard.explanationStep1} enabled={showZhuyin} />
              </p>
              <p className="text-xs font-semibold leading-relaxed text-slate-700 sm:text-sm">
                <RubyText text={activeCard.explanationStep2} enabled={showZhuyin} />
              </p>
              <div className="rounded-xl bg-amber-100 px-3 py-2 text-xs font-black text-amber-950">
                一句話記住：{activeCard.takeaway}
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="inline-flex items-start gap-1.5 font-semibold text-rose-700">
                  <MessageCircleHeart className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                  <span>和爸媽聊一聊：{activeCard.parentPrompt}</span>
                </span>
                <a
                  href={activeCard.sourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-bold text-sky-700 hover:underline"
                >
                  {activeCard.sourceTitle}
                  <ExternalLink className="h-3 w-3" />
                </a>
              </div>
            </div>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {cards.map((card) => {
                const collected = collectedSet.has(card.id);
                const theme = EXTRA_KNOWLEDGE_THEME_MAP[card.themeId];
                return (
                  <button
                    key={card.id}
                    type="button"
                    onClick={() => {
                      playTap();
                      onCollectTrivia?.(card.id);
                      setActiveCard(card);
                    }}
                    className={`flex min-h-[112px] flex-col justify-between rounded-2xl border-2 p-3.5 text-left transition hover:-translate-y-0.5 hover:shadow-md ${
                      collected
                        ? 'border-emerald-200 bg-emerald-50/40'
                        : 'border-slate-200 bg-white hover:border-amber-300'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className={`rounded-full border px-2 py-0.5 text-xs font-bold ${theme.badgeColor}`}>
                        {theme.icon} {card.gradeBand}
                      </span>
                      {collected ? (
                        <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                      ) : (
                        <Lock className="h-3.5 w-3.5 text-slate-400" />
                      )}
                    </div>
                    <h4 className="mt-2 text-sm font-black text-slate-900">
                      {card.title}
                    </h4>
                    <p className="mt-1 line-clamp-2 text-xs font-medium text-slate-600">
                      {collected ? card.takeaway : '點開閱讀並收錄到你的百科圖鑑！'}
                    </p>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
