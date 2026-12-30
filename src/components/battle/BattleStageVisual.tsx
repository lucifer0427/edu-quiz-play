import type { MonsterId } from '../../types/quiz';
import { HeroSprite, MonsterSprite } from '../GameSprites';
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
}: BattleStageVisualProps) {
  return (
    <section className="relative rounded-3xl border-2 border-sky-200 bg-gradient-to-b from-sky-100 via-sky-50 to-emerald-100 p-5 shadow-sm">
      <div className="grid grid-cols-2 items-center gap-4">
        <div className="flex flex-col items-center">
          <div className={heroAnimClass}>
            <HeroSprite avatarId={selectedAvatarId} size={96} />
          </div>
          <span className="mt-1 rounded-full bg-white/85 px-3 py-0.5 text-xs font-black text-slate-700 shadow-2xs">
            我方勇者
          </span>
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
                className="h-full rounded-full bg-rose-500 transition-all duration-300"
                style={{ width: `${hpPercent}%` }}
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
