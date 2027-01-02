import { BookOpen, Gamepad2, PenTool, ShoppingBag, Swords, Wrench, Zap } from 'lucide-react';
import type { Grade } from '../types/quiz';
import { playTap } from '../utils/sound';

interface ToolkitHubProps {
  coins: number;
  activeGrade?: Grade;
  focusMode?: boolean;
  collectedTriviaCount?: number;
  onOpenHanzi: () => void;
  onOpenMathTools: () => void;
  onOpenDuoMode: () => void;
  onOpenShop: () => void;
  onOpenInteractivePractice?: () => void;
  onOpenEncyclopedia?: () => void;
}

function getMathToolsCopy(activeGrade?: Grade): {
  badge?: string;
  description: string;
} {
  if (!activeGrade) {
    return {
      description:
        '內建九九乘法閃電戰、互動時鐘教具、分數視覺條、面積切割板與速率數線，隨開隨練培養數感與幾何概念。',
    };
  }
  if (activeGrade <= 2) {
    return {
      badge: `推薦給 ${activeGrade} 年級`,
      description:
        '低年級優先試玩互動時鐘教具與九九乘法暖身；另附分數視覺條、面積切割板與速率數線，可依進度進階探索。',
    };
  }
  if (activeGrade <= 4) {
    return {
      badge: `推薦給 ${activeGrade} 年級`,
      description:
        '中年級首推九九乘法 60 秒閃電戰、分數視覺條與面積切割板；也提供互動時鐘教具與速率數線隨時複習。',
    };
  }
  return {
    badge: `推薦給 ${activeGrade} 年級`,
    description:
      '高年級首推分數視覺條、面積切割板與速率數線；並保留九九乘法閃電戰與互動時鐘教具作為基礎快練。',
  };
}

export function ToolkitHub({
  coins,
  activeGrade,
  focusMode = false,
  collectedTriviaCount = 0,
  onOpenHanzi,
  onOpenMathTools,
  onOpenDuoMode,
  onOpenShop,
  onOpenInteractivePractice,
  onOpenEncyclopedia,
}: ToolkitHubProps) {
  const mathToolsCopy = getMathToolsCopy(activeGrade);

  const cards: Array<{
    id: string;
    title: string;
    description: string;
    badge?: string;
    cta: string;
    icon: typeof BookOpen;
    topBar: string;
    iconBg: string;
    onClick: () => void;
    hiddenInFocus?: boolean;
  }> = [
    ...(onOpenEncyclopedia
      ? [
          {
            id: 'encyclopedia',
            title: '課外知識百科館',
            description: `已收錄 ${collectedTriviaCount} / 48 則臺灣生態、太空科學、地理文化、防詐理財、成語故事與防災急救冷知識！零壓力純探索。`,
            cta: '翻閱百科',
            icon: BookOpen,
            topBar: 'bg-emerald-600',
            iconBg: 'bg-emerald-100 text-emerald-800',
            onClick: onOpenEncyclopedia,
          },
        ]
      : []),
    ...(onOpenInteractivePractice
      ? [
          {
            id: 'interactive-modes',
            title: '互動多元題型練習館',
            description: '跳脫純四選一！支援配對題、聽音選字、排序重組與植物構造圖形點選，390px 手機也能順暢操作。',
            cta: '開始挑戰',
            icon: Gamepad2,
            topBar: 'bg-indigo-600',
            iconBg: 'bg-indigo-100 text-indigo-800',
            onClick: onOpenInteractivePractice,
          },
        ]
      : []),
    {
      id: 'hanzi',
      title: '手寫國字練字坊',
      description: '1–6 年級生字筆順動畫示範、描紅書寫與即時筆畫評分，支援離線練習。',
      cta: '開始練字',
      icon: PenTool,
      topBar: 'bg-[var(--subject-mandarin,#c2410c)]',
      iconBg: 'bg-orange-100 text-orange-800',
      onClick: onOpenHanzi,
    },
    {
      id: 'math-tools',
      title: '數學互動教具',
      badge: mathToolsCopy.badge,
      description: mathToolsCopy.description,
      cta: '開啟教具',
      icon: Zap,
      topBar: 'bg-[var(--subject-math,#1d4ed8)]',
      iconBg: 'bg-blue-100 text-blue-800',
      onClick: onOpenMathTools,
    },
    {
      id: 'duo',
      title: '雙人同機對戰',
      description: '支援合作打魔王、跨年級公平競速與同題即時搶答，平板面對面 180° 旋轉同樂。',
      cta: '進入對戰',
      icon: Swords,
      topBar: 'bg-[var(--subject-english,#6d28d9)]',
      iconBg: 'bg-violet-100 text-violet-800',
      onClick: onOpenDuoMode,
      hiddenInFocus: true,
    },
    {
      id: 'shop',
      title: '英雄商店與獎勵',
      description: `目前持有 ${coins} 冒險金幣，可解鎖勇者造型、黑熊裝扮、小藍鵲養成或兌換家庭獎勵。`,
      cta: '逛逛商店',
      icon: ShoppingBag,
      topBar: 'bg-[var(--brand-primary,#d97706)]',
      iconBg: 'bg-amber-100 text-amber-800',
      onClick: onOpenShop,
    },
  ].filter((c) => !(focusMode && c.hiddenInFocus));

  return (
    <div className="mx-auto max-w-5xl space-y-6 px-4 py-6">
      <section className="rounded-2xl border border-[var(--border-subtle,#e5e0d5)] bg-[var(--surface-card,#ffffff)] p-5 shadow-[0_1px_3px_rgba(15,23,42,0.06)] sm:p-6">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-700">
            <Wrench className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-xl font-black text-[var(--text-primary,#1e293b)] sm:text-2xl">
              學習工具箱
            </h2>
            <p className="mt-0.5 text-xs font-medium text-[var(--text-secondary,#475569)] sm:text-sm">
              集中管理筆順、數學教具、雙人互動與獎勵商店，不干擾日常學習主線。
            </p>
          </div>
        </div>
      </section>

      <div className="grid gap-4 sm:grid-cols-2">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.id}
              className="flex flex-col justify-between overflow-hidden rounded-2xl border border-[var(--border-subtle,#e5e0d5)] bg-[var(--surface-card,#ffffff)] shadow-[0_1px_3px_rgba(15,23,42,0.06)] transition hover:border-slate-300 hover:shadow-md"
            >
              <div className={`h-1 w-full ${card.topBar}`} />
              <div className="flex flex-1 flex-col justify-between p-5">
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-3">
                      <div
                        className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${card.iconBg}`}
                      >
                        <Icon className="h-5 w-5" />
                      </div>
                      <h3 className="text-lg font-black text-slate-800">
                        {card.title}
                      </h3>
                    </div>
                    {card.badge && (
                      <span className="rounded-full bg-blue-50 px-2.5 py-1 text-xs font-black text-blue-700 ring-1 ring-blue-200">
                        {card.badge}
                      </span>
                    )}
                  </div>
                  <p className="mt-3 text-sm leading-relaxed text-slate-600">
                    {card.description}
                  </p>
                </div>
                <div className="mt-5">
                  <button
                    type="button"
                    onClick={() => {
                      playTap();
                      card.onClick();
                    }}
                    className="inline-flex min-h-[44px] w-full items-center justify-center rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-black text-white transition hover:bg-slate-800 sm:w-auto"
                  >
                    {card.cta}
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default ToolkitHub;
