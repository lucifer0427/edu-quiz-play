import { useMemo } from 'react';
import { Flame, Star, Tent, Users } from 'lucide-react';
import type { LocalProfileMeta, PlayerProgress } from '../../types/quiz';
import { loadProgress } from '../../utils/storage';
import { getWeeklyWorldBoss } from '../../utils/weeklyBoss';

const FAMILY_CAMP_CACHE_KEY = 'edu_quiz_play_family_camp_v1';

interface CampTier {
  level: number;
  name: string;
  minStars: number;
  icon: string;
  description: string;
}

const CAMP_TIERS: CampTier[] = [
  { level: 1, name: '營火帳篷', minStars: 0, icon: '⛺', description: '全家人冒險的第一個溫暖小營地。' },
  { level: 2, name: '檜木樹屋', minStars: 15, icon: '🌳', description: '累計 15 顆星星，蓋起飄著木頭香的觀察樹屋！' },
  { level: 3, name: '玉山觀星台', minStars: 45, icon: '🔭', description: '累計 45 顆星星，一起在高山望遠鏡下數星星！' },
  { level: 4, name: '藍鵲溫泉池', minStars: 100, icon: '♨️', description: '累計 100 顆星星，連台灣藍鵲都來營地泡湯囉！' },
];

interface FamilyCampPanelProps {
  profiles: LocalProfileMeta[];
  activeProfileId?: string;
  activeProgress: PlayerProgress;
  unlockedWeeklyBossIds?: string[];
}

export function FamilyCampPanel({
  profiles,
  activeProfileId,
  activeProgress,
  unlockedWeeklyBossIds = [],
}: FamilyCampPanelProps) {
  const campData = useMemo(() => {
    let totalStars = 0;
    const members: Array<{ id: string; nickname: string; stars: number }> = [];

    const effectiveProfiles = profiles.length > 0 ? profiles : [{ id: activeProfileId ?? 'default', nickname: activeProgress.nickname }];

    for (const prof of effectiveProfiles) {
      const p = prof.id === activeProfileId ? activeProgress : loadProgress(prof.id);
      const stars = Object.values(p.stageStars ?? {}).reduce((sum, s) => sum + (Number(s) || 0), 0);
      totalStars += stars;
      members.push({ id: prof.id, nickname: prof.nickname || p.nickname, stars });
    }

    try {
      window.localStorage.setItem(
        FAMILY_CAMP_CACHE_KEY,
        JSON.stringify({ totalStars, updatedAt: new Date().toISOString() }),
      );
    } catch {
      // ignore storage quota errors
    }

    let currentTier = CAMP_TIERS[0];
    let nextTier: CampTier | null = null;
    for (const tier of CAMP_TIERS) {
      if (totalStars >= tier.minStars) currentTier = tier;
      else if (!nextTier) nextTier = tier;
    }

    return { totalStars, members, currentTier, nextTier };
  }, [profiles, activeProfileId, activeProgress]);

  const { boss, weekKey } = useMemo(() => getWeeklyWorldBoss(), []);
  const bossDefeated = unlockedWeeklyBossIds.includes(weekKey);
  const progressPct = campData.nextTier
    ? Math.min(
        100,
        Math.round(
          ((campData.totalStars - campData.currentTier.minStars) /
            Math.max(1, campData.nextTier.minStars - campData.currentTier.minStars)) *
            100,
        ),
      )
    : 100;

  return (
    <section
      aria-label="家族冒險營地"
      className="space-y-4 rounded-3xl border-2 border-amber-200 bg-gradient-to-br from-amber-50 via-white to-emerald-50 p-5 shadow-sm"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-100 text-2xl shadow-xs">
            {campData.currentTier.icon}
          </span>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-200/80 px-2.5 py-0.5 text-xs font-black text-amber-950">
                <Tent className="h-3 w-3" />
                Lv.{campData.currentTier.level} 家族營地
              </span>
              <span className="inline-flex items-center gap-1 text-xs font-black text-emerald-800">
                <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-500" />
                全家人歷史總星星：{campData.totalStars}
              </span>
            </div>
            <h3 className="mt-1 text-lg font-black text-slate-900">
              {campData.currentTier.name}
            </h3>
            <p className="text-xs font-medium text-slate-600">
              {campData.currentTier.description}
            </p>
          </div>
        </div>
      </div>

      {campData.nextTier && (
        <div className="space-y-1.5">
          <div className="flex justify-between text-xs font-bold text-slate-600">
            <span>下一階段：{campData.nextTier.icon} {campData.nextTier.name}</span>
            <span>{campData.totalStars} / {campData.nextTier.minStars} ★</span>
          </div>
          <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-200/80">
            <div
              className="h-full rounded-full bg-gradient-to-r from-amber-400 to-emerald-500 transition-all duration-500"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>
      )}

      <div className="flex flex-wrap gap-2">
        {campData.members.map((m) => (
          <span
            key={m.id}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700"
          >
            <Users className="h-3.5 w-3.5 text-emerald-600" />
            <span>{m.nickname}</span>
            <span className="text-amber-700">★ {m.stars}</span>
          </span>
        ))}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-rose-200 bg-rose-50/70 px-4 py-3 text-xs">
        <div className="flex items-center gap-2 font-bold text-rose-900">
          <Flame className="h-4 w-4 text-rose-600" />
          <span>
            本週世界魔王（{weekKey}）：{boss.name} · 掉落 {boss.campDecoration}
          </span>
        </div>
        <span
          className={`rounded-full px-2.5 py-0.5 font-black ${
            bossDefeated
              ? 'bg-emerald-200 text-emerald-900'
              : 'bg-white text-rose-700'
          }`}
        >
          {bossDefeated ? '已擊敗解鎖！' : '雙人討伐進行中'}
        </span>
      </div>
    </section>
  );
}
