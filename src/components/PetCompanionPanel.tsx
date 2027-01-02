import { Coins, Sparkles } from 'lucide-react';
import {
  PET_FEED_PRICE,
  PET_STAGES,
  resolvePetStage,
} from '../data/mascotCosmetics';
import type { PlayerProgress } from '../types/quiz';
import { playUnlock } from '../utils/sound';

interface PetCompanionPanelProps {
  progress: PlayerProgress;
  onFeedPet: (costCoins: number) => void;
}

export function PetCompanionPanel({
  progress,
  onFeedPet,
}: PetCompanionPanelProps) {
  const pet = progress.petState ?? {
    name: '小藍鵲',
    stage: 'egg' as const,
    exp: 0,
    fedCount: 0,
  };
  const stageMeta = resolvePetStage(pet.exp);
  const currentIdx = PET_STAGES.findIndex((s) => s.stage === stageMeta.stage);
  const nextStage = currentIdx >= 0 ? PET_STAGES[currentIdx + 1] : undefined;
  const pct = nextStage
    ? Math.min(
        100,
        Math.round(
          ((pet.exp - stageMeta.minExp) / (nextStage.minExp - stageMeta.minExp)) * 100,
        ),
      )
    : 100;
  const canAfford = progress.coins >= PET_FEED_PRICE;

  return (
    <section className="grid gap-5 rounded-3xl border-2 border-sky-200 bg-gradient-to-br from-sky-50 via-white to-emerald-50 p-5 sm:p-6 lg:grid-cols-[260px_1fr]">
      <div className="flex flex-col items-center justify-center rounded-2xl border border-sky-200 bg-white p-6 text-center shadow-xs">
        <div
          className={`flex h-28 w-28 items-center justify-center rounded-full bg-sky-50 text-6xl shadow-inner ${
            progress.focusMode ? '' : 'animate-bob'
          }`}
          aria-hidden="true"
        >
          {stageMeta.emoji}
        </div>
        <h3 className="mt-3 text-xl font-black text-slate-800">{stageMeta.label}</h3>
        <span className="mt-1 inline-flex items-center gap-1 rounded-full bg-emerald-100 px-3 py-0.5 text-xs font-black text-emerald-800">
          <Sparkles className="h-3.5 w-3.5" />
          經驗值加成 +{stageMeta.xpBoostPercent}%
        </span>
        <span className="mt-2 inline-flex items-center rounded-xl border border-sky-200 bg-sky-50 px-2.5 py-1 text-xs font-black text-sky-900">
          {stageMeta.battleSkill}
        </span>
      </div>

      <div className="flex flex-col justify-between gap-4">
        <div>
          <h3 className="text-xl font-black text-slate-800">
            小寵養成屋 · 台灣藍鵲夥伴
          </h3>
          <p className="mt-1 text-sm font-medium text-slate-600">
            用答題金幣餵養小藍鵲，從暖暖蛋一路孵蛋、成長、進化成守護台灣藍鵲，解鎖護盾、啄擊刪選項與 Boss 破防等實戰技能！
          </p>

          <div className="mt-4 rounded-2xl border border-slate-200 bg-white p-4">
            <div className="flex items-center justify-between text-xs font-black text-slate-600">
              <span>目前成長經驗：{pet.exp} EXP</span>
              <span>
                {nextStage
                  ? `距離「${nextStage.label}」還差 ${nextStage.minExp - pet.exp} EXP`
                  : '已達最終進化！'}
              </span>
            </div>
            <div className="mt-2 h-3 w-full overflow-hidden rounded-full bg-slate-100">
              <div
                className="progress-shimmer h-full rounded-full bg-sky-500 transition-all duration-500"
                style={{ width: `${pct}%` }}
              />
            </div>
            <div className="mt-3 grid grid-cols-2 gap-2 text-center sm:grid-cols-4">
              {PET_STAGES.map((st, i) => {
                const reached = i <= currentIdx;
                return (
                  <div
                    key={st.stage}
                    className={`rounded-xl border p-2 ${
                      reached
                        ? 'border-sky-300 bg-sky-50 text-sky-900'
                        : 'border-slate-200 bg-slate-50 text-slate-400'
                    }`}
                  >
                    <div className="text-xl" aria-hidden="true">
                      {st.emoji}
                    </div>
                    <div className="mt-0.5 text-xs font-black">
                      +{st.xpBoostPercent}%
                    </div>
                    <div className="mt-1 text-xs font-bold leading-snug">
                      {st.battleSkill.split('：')[0]}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs font-bold text-slate-500">
            已餵食 {pet.fedCount} 次 · {stageMeta.hint}
          </p>
          <button
            type="button"
            disabled={!canAfford}
            onClick={() => {
              playUnlock();
              onFeedPet(PET_FEED_PRICE);
            }}
            className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-2xl px-5 py-2.5 text-sm font-black shadow-xs transition ${
              canAfford
                ? 'bg-amber-400 text-slate-900 hover:bg-amber-300'
                : 'cursor-not-allowed bg-slate-200 text-slate-400'
            }`}
          >
            <Coins className="h-4 w-4" />
            <span>
              {canAfford
                ? `餵食愛心莓果（-${PET_FEED_PRICE} 金幣，+20 EXP）`
                : `金幣不足（需 ${PET_FEED_PRICE} 金幣）`}
            </span>
          </button>
        </div>
      </div>
    </section>
  );
}
