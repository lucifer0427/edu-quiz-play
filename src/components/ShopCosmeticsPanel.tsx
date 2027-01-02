import { Check, Coins, Lock, Map as MapIcon, Sparkles, Ticket } from 'lucide-react';
import { useState } from 'react';
import {
  ANALYSIS_CARD_PRICE,
  MAKEUP_CARD_PRICE,
  MAP_THEMES,
  MASCOT_COSMETICS,
  type CosmeticSlot,
} from '../data/mascotCosmetics';
import type { PlayerProgress } from '../types/quiz';
import { playCoin, playTap, playUnlock } from '../utils/sound';
import { MascotCompanion, type MascotState } from './MascotCompanion';

const SLOT_LABELS: Record<CosmeticSlot, string> = {
  hat: '帽子',
  glasses: '眼鏡',
  outfit: '領巾／披風',
  backdrop: '背景',
};

interface ShopCosmeticsPanelProps {
  progress: PlayerProgress;
  onBuyCosmetic: (itemId: string, slot: CosmeticSlot, price: number) => void;
  onEquipCosmetic: (slot: CosmeticSlot, itemId: string | undefined) => void;
  onBuyMapTheme: (themeId: string, price: number) => void;
  onSelectMapTheme: (themeId: string) => void;
  onBuyConsumable: (kind: 'makeup' | 'analysis', price: number) => void;
}

export function ShopCosmeticsPanel({
  progress,
  onBuyCosmetic,
  onEquipCosmetic,
  onBuyMapTheme,
  onSelectMapTheme,
  onBuyConsumable,
}: ShopCosmeticsPanelProps) {
  const [slotFilter, setSlotFilter] = useState<CosmeticSlot | 'all'>('all');
  const [previewState, setPreviewState] = useState<MascotState>('idle');
  const [previewOverride, setPreviewOverride] = useState<Record<string, string | undefined>>({});

  const unlockedCosmetics = new Set(progress.unlockedCosmeticIds ?? []);
  const equipped = progress.equippedCosmetics ?? {};
  const unlockedThemes = new Set(['theme-grade-auto', ...(progress.unlockedMapThemeIds ?? [])]);
  const selectedTheme = progress.selectedMapThemeId ?? 'theme-grade-auto';

  const previewCosmetics = {
    hat: previewOverride.hat !== undefined ? previewOverride.hat : equipped.hat,
    glasses: previewOverride.glasses !== undefined ? previewOverride.glasses : equipped.glasses,
    outfit: previewOverride.outfit !== undefined ? previewOverride.outfit : equipped.outfit,
    backdrop: previewOverride.backdrop !== undefined ? previewOverride.backdrop : equipped.backdrop,
  };

  const items =
    slotFilter === 'all'
      ? MASCOT_COSMETICS
      : MASCOT_COSMETICS.filter((c) => c.slot === slotFilter);

  return (
    <div className="space-y-6">
      {/* 黑熊即時換裝預覽區 */}
      <section className="grid gap-5 rounded-3xl border-2 border-amber-200 bg-gradient-to-br from-amber-50 via-white to-sky-50 p-5 sm:p-6 lg:grid-cols-[260px_1fr]">
        <div className="flex flex-col items-center justify-center rounded-2xl border border-amber-200/80 bg-white p-4 shadow-xs">
          <MascotCompanion
            state={previewState}
            size={148}
            cosmetics={previewCosmetics}
            focusMode={progress.focusMode}
          />
          <div className="mt-3 flex flex-wrap justify-center gap-1.5">
            {(['idle', 'correct', 'combo', 'victory', 'wrong', 'sleep'] as MascotState[]).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => {
                  playTap();
                  setPreviewState(st);
                }}
                className={`min-h-[40px] rounded-lg px-2.5 py-1 text-xs font-black transition ${
                  previewState === st
                    ? 'bg-amber-400 text-slate-900'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {{
                  idle: '待機',
                  correct: '歡呼',
                  combo: '連擊',
                  victory: '跳舞',
                  wrong: '安慰',
                  sleep: '睡覺',
                }[st]}
              </button>
            ))}
          </div>
          {Object.keys(previewOverride).length > 0 && (
            <button
              type="button"
              onClick={() => setPreviewOverride({})}
              className="mt-2 min-h-[40px] px-2 text-xs font-bold text-slate-500 underline hover:text-slate-700"
            >
              恢復目前穿戴預覽
            </button>
          )}
        </div>

        <div className="flex flex-col justify-between gap-4">
          <div>
            <h3 className="text-xl font-black text-slate-800">
              台灣黑熊阿福 · 裝扮衣帽間
            </h3>
            <p className="mt-1 text-sm font-medium text-slate-600">
              日常配件 50–200 金幣天天買得起，傳說稀有配件 1,000+ 金幣等你存錢挑戰！點卡片可先試穿預覽。
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              {(['all', 'hat', 'glasses', 'outfit', 'backdrop'] as const).map((slot) => (
                <button
                  key={slot}
                  type="button"
                  onClick={() => {
                    playTap();
                    setSlotFilter(slot);
                  }}
                  className={`min-h-[40px] rounded-xl px-3 py-1.5 text-xs font-black transition ${
                    slotFilter === slot
                      ? 'bg-slate-900 text-white'
                      : 'bg-white text-slate-700 ring-1 ring-slate-200 hover:bg-slate-50'
                  }`}
                >
                  {slot === 'all' ? '全部配件' : SLOT_LABELS[slot]}
                </button>
              ))}
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="flex items-center justify-between gap-3 rounded-2xl border border-emerald-200 bg-emerald-50/70 p-3.5">
              <div>
                <div className="flex items-center gap-1.5 text-sm font-black text-emerald-950">
                  <Ticket className="h-4 w-4 text-emerald-700" />
                  <span>補簽卡（持有 {progress.makeupCardCount ?? 0} 張）</span>
                </div>
                <p className="text-xs font-medium text-emerald-800">
                  斷簽時免費補回 1 天連續火焰！
                </p>
              </div>
              <button
                type="button"
                disabled={progress.coins < MAKEUP_CARD_PRICE}
                onClick={() => {
                  playCoin();
                  onBuyConsumable('makeup', MAKEUP_CARD_PRICE);
                }}
                className="inline-flex min-h-[40px] shrink-0 items-center gap-1 rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-black text-white hover:bg-emerald-500 disabled:cursor-not-allowed disabled:bg-slate-300"
              >
                <Coins className="h-3.5 w-3.5" />
                {MAKEUP_CARD_PRICE}
              </button>
            </div>

            <div className="flex items-center justify-between gap-3 rounded-2xl border border-sky-200 bg-sky-50/70 p-3.5">
              <div>
                <div className="flex items-center gap-1.5 text-sm font-black text-sky-950">
                  <Sparkles className="h-4 w-4 text-sky-700" />
                  <span>深度解析卡（持有 {progress.analysisCardCount ?? 0} 張）</span>
                </div>
                <p className="text-xs font-medium text-sky-800">
                  題目提示永遠免費！解析卡用於收藏進階圖解筆記。
                </p>
              </div>
              <button
                type="button"
                disabled={progress.coins < ANALYSIS_CARD_PRICE}
                onClick={() => {
                  playCoin();
                  onBuyConsumable('analysis', ANALYSIS_CARD_PRICE);
                }}
                className="inline-flex min-h-[40px] shrink-0 items-center gap-1 rounded-xl bg-sky-600 px-3 py-1.5 text-xs font-black text-white hover:bg-sky-500 disabled:cursor-not-allowed disabled:bg-slate-300"
              >
                <Coins className="h-3.5 w-3.5" />
                {ANALYSIS_CARD_PRICE}
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* 裝扮清單 */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {items.map((item) => {
          const owned = unlockedCosmetics.has(item.id);
          const isEquipped = equipped[item.slot] === item.id;
          const canAfford = progress.coins >= item.price;

          return (
            <div
              key={item.id}
              className={`flex flex-col justify-between rounded-2xl border-2 bg-white p-4 shadow-xs transition hover:-translate-y-0.5 ${
                isEquipped
                  ? 'border-emerald-400 ring-2 ring-emerald-200'
                  : item.tier === 'rare'
                    ? 'border-violet-300'
                    : 'border-slate-200'
              }`}
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <span className="text-3xl" aria-hidden="true">
                    {item.emoji}
                  </span>
                  <div className="flex flex-col items-end gap-1">
                    <span
                      className={`rounded-full px-2 py-0.5 text-xs font-black ${
                        item.tier === 'rare'
                          ? 'bg-violet-100 text-violet-800'
                          : item.tier === 'uncommon'
                            ? 'bg-sky-100 text-sky-800'
                            : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {item.tier === 'rare' ? '稀有收藏' : item.tier === 'uncommon' ? '進階' : '日常'}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setPreviewOverride((prev) => ({
                          ...prev,
                          [item.slot]: item.id,
                        }))
                      }
                      className="min-h-[40px] rounded-lg bg-amber-50 px-2.5 py-1 text-xs font-black text-amber-900 hover:bg-amber-100"
                    >
                      試穿預覽
                    </button>
                  </div>
                </div>
                <h4 className="mt-2 text-base font-black text-slate-800">
                  {item.name}
                </h4>
                <p className="mt-0.5 text-xs font-medium text-slate-500">
                  {SLOT_LABELS[item.slot]} · {item.description}
                </p>
                {item.perk && (
                  <div
                    className="mt-2 inline-flex items-center rounded-lg border border-amber-200 bg-amber-50 px-2 py-0.5 text-xs font-black text-amber-900"
                    title={item.perk.description}
                  >
                    ⚡ {item.perk.label}
                  </div>
                )}
              </div>

              <div className="mt-3">
                {isEquipped ? (
                  <button
                    type="button"
                    onClick={() => {
                      playTap();
                      onEquipCosmetic(item.slot, undefined);
                    }}
                    className="flex min-h-[40px] w-full items-center justify-center gap-1 rounded-xl bg-emerald-100 text-xs font-black text-emerald-800 hover:bg-emerald-200"
                  >
                    <Check className="h-3.5 w-3.5" />
                    穿戴中（點擊卸下）
                  </button>
                ) : owned ? (
                  <button
                    type="button"
                    onClick={() => {
                      playTap();
                      onEquipCosmetic(item.slot, item.id);
                    }}
                    className="flex min-h-[40px] w-full items-center justify-center rounded-xl bg-slate-900 text-xs font-black text-white hover:bg-slate-700"
                  >
                    立即穿上
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={!canAfford}
                    onClick={() => {
                      playUnlock();
                      onBuyCosmetic(item.id, item.slot, item.price);
                    }}
                    className={`flex min-h-[40px] w-full items-center justify-center gap-1 rounded-xl text-xs font-black transition ${
                      canAfford
                        ? 'bg-amber-400 text-slate-900 hover:bg-amber-300'
                        : 'cursor-not-allowed bg-slate-100 text-slate-400'
                    }`}
                  >
                    {canAfford ? <Coins className="h-3.5 w-3.5" /> : <Lock className="h-3.5 w-3.5" />}
                    {canAfford ? `購買並穿上（${item.price}）` : `還差 ${item.price - progress.coins} 金幣`}
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* 地圖主題 */}
      <section className="space-y-3 rounded-3xl border-2 border-slate-200 bg-white p-5 shadow-xs">
        <div className="flex items-center gap-2">
          <MapIcon className="h-5 w-5 text-sky-600" />
          <h3 className="text-lg font-black text-slate-800">冒險地圖主題</h3>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {MAP_THEMES.map((theme) => {
            const owned = unlockedThemes.has(theme.id);
            const active = selectedTheme === theme.id;
            const canAfford = progress.coins >= theme.price;

            return (
              <div
                key={theme.id}
                className={`flex flex-col justify-between rounded-2xl border-2 bg-gradient-to-br p-4 ${theme.gradientClass} ${
                  active ? 'border-sky-500 ring-2 ring-sky-200' : 'border-slate-200'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="text-2xl" aria-hidden="true">{theme.emoji}</span>
                    <span className="rounded-full bg-white/90 px-2 py-0.5 text-xs font-black text-slate-700">
                      {theme.price === 0 ? '免費' : `${theme.price} 金幣`}
                    </span>
                  </div>
                  <h4 className={`mt-2 text-base font-black ${theme.accentText}`}>
                    {theme.name}
                  </h4>
                  <p className="mt-0.5 text-xs font-medium text-slate-600">
                    {theme.description}
                  </p>
                </div>

                <div className="mt-3">
                  {active ? (
                    <div className="flex min-h-[40px] items-center justify-center gap-1 rounded-xl bg-white/90 text-xs font-black text-sky-800">
                      <Check className="h-3.5 w-3.5" />
                      套用中
                    </div>
                  ) : owned ? (
                    <button
                      type="button"
                      onClick={() => {
                        playTap();
                        onSelectMapTheme(theme.id);
                      }}
                      className="min-h-[40px] w-full rounded-xl bg-slate-900 text-xs font-black text-white hover:bg-slate-700"
                    >
                      套用主題
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={!canAfford}
                      onClick={() => {
                        playUnlock();
                        onBuyMapTheme(theme.id, theme.price);
                      }}
                      className="min-h-[40px] w-full rounded-xl bg-amber-400 text-xs font-black text-slate-900 hover:bg-amber-300 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400"
                    >
                      {canAfford ? `解鎖主題（${theme.price}）` : `還差 ${theme.price - progress.coins} 金幣`}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
