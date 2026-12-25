import { Users } from 'lucide-react';
import type { LocalProfileMeta, PlayerProgress } from '../../types/quiz';
import { getTodayStudyStats } from '../../utils/dailyStudy';
import { loadProgress } from '../../utils/storage';
import { HeroSprite } from '../GameSprites';

interface FamilyEffortWallProps {
  profiles: LocalProfileMeta[];
  activeProfileId?: string;
  activeProgress?: PlayerProgress;
}

export function FamilyEffortWall({
  profiles,
  activeProfileId,
  activeProgress,
}: FamilyEffortWallProps) {
  if (profiles.length < 2) return null;

  return (
    <section className="rounded-3xl border-2 border-emerald-200 bg-gradient-to-r from-emerald-50/70 to-teal-50/70 p-4 shadow-xs sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Users className="h-5 w-5 text-emerald-700" />
          <h3 className="text-sm font-black text-slate-800 sm:text-base">
            家庭努力牆（不比分數、比堅持！大家一起加油）
          </h3>
        </div>
        <span className="rounded-full bg-white px-3 py-0.5 text-xs font-black text-emerald-800">
          共 {profiles.length} 位家庭成員
        </span>
      </div>
      <div className="mt-3 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
        {profiles.map((prof) => {
          const profProgress =
            activeProfileId && activeProgress && prof.id === activeProfileId
              ? activeProgress
              : loadProgress(prof.id);
          const profStats = getTodayStudyStats(profProgress);
          const lessonCount = profProgress.completedLessonIds?.length ?? 0;
          const hanziCount = Object.keys(
            profProgress.practicedHanzi ?? {},
          ).length;
          return (
            <div
              key={prof.id}
              className="flex items-center gap-3 rounded-2xl border border-emerald-200 bg-white px-3.5 py-2.5 shadow-2xs"
            >
              <HeroSprite avatarId={prof.selectedAvatarId} size={40} />
              <div className="min-w-0 flex-1">
                <div className="truncate text-sm font-black text-slate-800">
                  {prof.nickname}
                </div>
                <div className="mt-0.5 flex flex-wrap gap-x-2.5 text-xs font-bold text-slate-500">
                  <span>🔥 連續 {profStats.streakDays} 天</span>
                  <span>
                    📝 今日 {profStats.answeredToday}/{profStats.goal} 題
                  </span>
                  <span>📖 {lessonCount} 堂課</span>
                  {hanziCount > 0 && <span>✍️ {hanziCount} 字</span>}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
