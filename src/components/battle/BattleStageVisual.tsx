import type { MonsterId } from '../../types/quiz';
import { HeroSprite, MonsterSprite } from '../GameSprites';
import {
  MascotCompanion,
  type EquippedCosmetics,
  type MascotState,
} from '../MascotCompanion';
import type { FloatingDamage } from './battleTypes';

interface BattleStageVisualProps {
  selectedAvatarId: string;
  monsterId: MonsterId;
  monsterName: string;
  monsterHp: number;
  maxMonsterHp: number;
  hpPercent: number;
  monsterHit: boolean;
  heroAnimClass: string;
  monsterAnimClass: string;
  focusMode: boolean;
  floatingDmg: FloatingDamage | null;
  mascotState?: MascotState;
  equippedCosmetics?: EquippedCosmetics;
  adaptiveLabel?: string;
  comboGauge?: number;
  shield?: number;
  ultReady?: boolean;
  petBadge?: { emoji: string; skillName: string; usedCount: number };
  activePerkLabels?: string[];
  bossEnraged?: boolean;
}

export function BattleStageVisual({
  selectedAvatarId,
  monsterId,
  monsterName,
  monsterHp,
  maxMonsterHp,
  hpPercent,
  monsterHit,
  heroAnimClass,
  monsterAnimClass,
  focusMode,
  floatingDmg,
  mascotState = 'idle',
  equippedCosmetics,
  adaptiveLabel,
  comboGauge = 0,
  shield = 0,
  ultReady = false,
  petBadge,
  activePerkLabels = [],
  bossEnraged = false,
}: BattleStageVisualProps) {
  return (
    <section
      className={`relative rounded-3xl border-2 bg-gradient-to-b from-sky-100 via-sky-50 to-emerald-100 p-5 shadow-sm transition-colors ${
        bossEnraged && !focusMode ? 'border-amber-400 ring-2 ring-amber-200' : 'border-sky-200'
      }`}
    >
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          {adaptiveLabel && (
            <span className="rounded-full bg-white/90 px-2.5 py-0.5 text-xs font-black text-indigo-800 shadow-2xs">
              {adaptiveLabel}
            </span>
          )}
          {activePerkLabels.length > 0 && (
            <span
              data-testid="active-perks-badge"
              className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-black text-amber-900 shadow-2xs"
            >
              ✨ 祝福：{activePerkLabels.join(' · ')}
            </span>
          )}
        </div>
        {petBadge && (
          <span
            data-testid="pet-skill-badge"
            className="rounded-full bg-sky-100 px-2.5 py-0.5 text-xs font-black text-sky-900 shadow-2xs"
          >
            {petBadge.emoji} {petBadge.skillName}
            {petBadge.usedCount > 0 ? ` ×${petBadge.usedCount}` : ''}
          </span>
        )}
      </div>

      <div className="grid grid-cols-2 items-center gap-4">
        <div className="flex flex-col items-center">
          <div className="flex items-end gap-2">
            <div className="hidden sm:block">
              <MascotCompanion
                state={mascotState}
                size={52}
                cosmetics={equippedCosmetics}
                focusMode={focusMode}
              />
            </div>
            <div className={heroAnimClass}>
              <HeroSprite avatarId={selectedAvatarId} size={96} />
            </div>
          </div>
          <span className="mt-1 rounded-full bg-white/85 px-3 py-0.5 text-xs font-black text-slate-700 shadow-2xs">
            我方勇者
          </span>
          <div className="mt-1.5 flex flex-wrap items-center justify-center gap-2">
            <div
              className="flex items-center gap-1 rounded-full bg-white/90 px-2 py-0.5 text-xs font-black text-amber-900 shadow-2xs"
              aria-label={`連擊能量 ${comboGauge} / 3`}
            >
              <span>⚡</span>
              {[0, 1, 2].map((slot) => (
                <span
                  key={slot}
                  className={`inline-block h-2.5 w-3.5 rounded-sm border ${
                    slot < comboGauge
                      ? ultReady
                        ? 'border-orange-500 bg-amber-400'
                        : 'border-sky-500 bg-sky-400'
                      : 'border-slate-300 bg-slate-100'
                  }`}
                />
              ))}
              {ultReady && <span className="ml-0.5 text-orange-600">必殺!</span>}
            </div>
            {shield > 0 && (
              <span
                data-testid="battle-shield-badge"
                className="rounded-full border border-emerald-300 bg-emerald-50 px-2 py-0.5 text-xs font-black text-emerald-800 shadow-2xs"
              >
                🛡️ ×{shield}
              </span>
            )}
          </div>
        </div>

        <div className="relative flex flex-col items-center">
          {!focusMode && floatingDmg && (
            <div
              key={floatingDmg.id}
              className={`animate-float-up pointer-events-none absolute -top-1 z-20 whitespace-nowrap text-2xl font-black drop-shadow-sm ${
                floatingDmg.isCrit ? 'text-amber-500' : 'text-rose-600'
              }`}
            >
              {floatingDmg.text}
            </div>
          )}

          {bossEnraged && monsterHp > 0 && (
            <div className="mb-1 rounded-full border border-rose-300 bg-rose-50 px-2.5 py-0.5 text-xs font-black text-rose-800">
              唔！迷霧正在消散…
            </div>
          )}

          <div className={monsterAnimClass}>
            <MonsterSprite
              monsterId={monsterId}
              size={98}
              isHit={monsterHit}
              isDefeated={monsterHp <= 0}
            />
          </div>

          <div className="mt-1 w-full max-w-[200px] rounded-xl bg-white/90 p-2 shadow-2xs">
            <div className="flex flex-wrap items-center justify-between gap-1 text-xs font-black text-slate-700">
              <span className="leading-tight break-words">{monsterName}</span>
              <span className="shrink-0">
                {monsterHp}/{maxMonsterHp}
              </span>
            </div>
            <div className="mt-1 h-2.5 w-full overflow-hidden rounded-full bg-slate-200">
              <div
                className={`h-full rounded-full transition-all duration-300 ${
                  bossEnraged ? 'bg-amber-500' : 'bg-rose-500'
                }`}
                style={{ width: `${hpPercent}%` }}
              />
            </div>
            <p
              className="mt-1 text-center text-xs font-bold text-slate-500"
              title="每題答對依剩餘血量平均扣血；倍率優先序：必殺技 > 首擊 ×2.0 > 連擊 3+ 暴擊 ×1.2"
            >
              依剩餘血量扣血 · 連擊 3+ 暴擊 ×1.2
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
