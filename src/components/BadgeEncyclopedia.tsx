import { Award, Check, Copy, Lock, Sparkles } from 'lucide-react';
import { useState } from 'react';
import type { PlayerProgress } from '../types/quiz';
import {
  BADGE_CATEGORY_LABEL,
  evaluateBadges,
  type BadgeCategory,
} from '../utils/badges';
import { playTap } from '../utils/sound';

const CATEGORY_ORDER: Array<BadgeCategory | 'all'> = [
  'all',
  'learning',
  'persistence',
  'exploration',
  'battle',
];

interface BadgeEncyclopediaProps {
  progress: PlayerProgress;
}

export function BadgeEncyclopedia({ progress }: BadgeEncyclopediaProps) {
  const [selectedCategory, setSelectedCategory] = useState<BadgeCategory | 'all'>('all');
  const [copyStatus, setCopyStatus] = useState<'idle' | 'copied' | 'failed'>('idle');

  const badges = evaluateBadges(progress);
  const unlockedCount = badges.filter((b) => b.unlocked).length;
  const visible =
    selectedCategory === 'all'
      ? badges
      : badges.filter((b) => b.category === selectedCategory);

  const handleCopyShareCard = () => {
    playTap();
    const unlockedTitles = badges
      .filter((b) => b.unlocked)
      .map((b) => `${b.emoji} ${b.title}`)
      .join('、');
    const summary = `【知識大冒險 · 徽章成就卡】\n冒險者：${progress.nickname}\n已解鎖：${unlockedCount} / ${badges.length} 枚徽章\n${unlockedTitles || '正準備出發收集第一枚徽章！'}`;
    const show = (status: 'copied' | 'failed') => {
      setCopyStatus(status);
      window.setTimeout(() => setCopyStatus('idle'), 2200);
    };
    const legacyCopy = () => {
      try {
        const ta = document.createElement('textarea');
        ta.value = summary;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        const ok =
          typeof document.execCommand === 'function' &&
          document.execCommand('copy');
        document.body.removeChild(ta);
        return Boolean(ok);
      } catch {
        return false;
      }
    };
    if (navigator.clipboard?.writeText) {
      navigator.clipboard
        .writeText(summary)
        .then(() => show('copied'))
        .catch(() => show(legacyCopy() ? 'copied' : 'failed'));
    } else {
      show(legacyCopy() ? 'copied' : 'failed');
    }
  };

  return (
    <section className="space-y-4 rounded-3xl border-2 border-amber-200 bg-white p-5 shadow-xs sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-amber-100 text-amber-700">
            <Award className="h-5 w-5" />
          </div>
          <div>
            <h3 className="text-lg font-black text-slate-800">
              冒險成就徽章牆 · 徽章圖鑑（已解鎖 {unlockedCount} / {badges.length}）
            </h3>
            <p className="text-xs font-medium text-slate-500">
              灰影徽章完成指定目標就會點亮，並自動發放金幣獎勵！
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleCopyShareCard}
          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-black text-amber-900 hover:bg-amber-100"
        >
          {copyStatus === 'copied' ? (
            <Check className="h-3.5 w-3.5" />
          ) : (
            <Copy className="h-3.5 w-3.5" />
          )}
          <span>
            {copyStatus === 'copied'
              ? '已複製成就卡！'
              : copyStatus === 'failed'
                ? '複製失敗，請手動選取'
                : '複製成就分享卡'}
          </span>
        </button>
      </div>

      <div className="flex flex-wrap gap-2">
        {CATEGORY_ORDER.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => {
              playTap();
              setSelectedCategory(cat);
            }}
            className={`min-h-[40px] rounded-xl px-3 py-1.5 text-xs font-black transition ${
              selectedCategory === cat
                ? 'bg-slate-900 text-white'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            {cat === 'all' ? '全部類別' : BADGE_CATEGORY_LABEL[cat]}
          </button>
        ))}
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {visible.map((badge) => (
          <div
            key={badge.id}
            className={`flex flex-col justify-between rounded-2xl border-2 p-4 transition ${
              badge.unlocked
                ? 'border-amber-300 bg-gradient-to-br from-amber-50/80 to-white'
                : 'border-slate-200 bg-slate-50/90'
            }`}
          >
            <div>
              <div className="flex items-start justify-between gap-2">
                <div
                  className={`flex h-12 w-12 items-center justify-center rounded-2xl text-2xl ${
                    badge.unlocked
                      ? 'bg-amber-100 shadow-2xs'
                      : 'bg-slate-200 opacity-60 grayscale'
                  }`}
                  aria-hidden="true"
                >
                  {badge.emoji}
                </div>
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-black ${
                    badge.unlocked
                      ? 'bg-emerald-100 text-emerald-800'
                      : 'bg-slate-200 text-slate-600'
                  }`}
                >
                  {badge.unlocked ? (
                    <>
                      <Sparkles className="h-3 w-3" />
                      已獲得
                    </>
                  ) : (
                    <>
                      <Lock className="h-3 w-3" />
                      未解鎖
                    </>
                  )}
                </span>
              </div>
              <div className="mt-2.5 flex items-center gap-2">
                <h4 className="text-base font-black text-slate-800">
                  {badge.title}
                </h4>
                <span className="rounded-md bg-white/90 px-1.5 py-0.5 text-xs font-bold text-slate-500">
                  {BADGE_CATEGORY_LABEL[badge.category]}
                </span>
              </div>
              <p className="mt-1 text-xs font-medium text-slate-600">
                {badge.description}
              </p>
            </div>

            <div className="mt-3 space-y-1">
              <div className="flex items-center justify-between text-xs font-bold text-slate-500">
                <span>
                  進度 {badge.current} / {badge.target}
                </span>
                <span>+{badge.rewardCoins} 金幣</span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200">
                <div
                  className={`h-full rounded-full transition-all ${
                    badge.unlocked ? 'bg-amber-500' : 'bg-slate-400'
                  }`}
                  style={{ width: `${badge.percent}%` }}
                />
              </div>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
