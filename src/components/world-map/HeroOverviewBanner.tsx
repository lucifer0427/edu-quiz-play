import { Award, Star } from 'lucide-react';
import { SUBJECT_META } from '../../data/subjects';
import type { MapViewMode, SubjectId } from '../../types/quiz';
import { HeroSprite } from '../GameSprites';

interface HeroOverviewBannerProps {
  selectedAvatarId: string;
  nickname: string;
  focusMode?: boolean;
  level: number;
  levelTitle: string;
  viewMode: MapViewMode;
  classicSubjectFilter: SubjectId | 'all';
  curriculumShortName: string;
  scopedStars: number;
  maxScopedStars: number;
  accuracy: number;
  totalCorrect: number;
}

export function HeroOverviewBanner({
  selectedAvatarId,
  nickname,
  focusMode,
  level,
  levelTitle,
  viewMode,
  classicSubjectFilter,
  curriculumShortName,
  scopedStars,
  maxScopedStars,
  accuracy,
  totalCorrect,
}: HeroOverviewBannerProps) {
  return (
    <section className="relative overflow-hidden rounded-3xl border-2 border-amber-200 bg-gradient-to-r from-amber-100 via-yellow-50 to-orange-100 p-6 shadow-sm">
      <div className="flex flex-col items-start justify-between gap-6 lg:flex-row lg:items-center">
        <div className="flex items-center gap-4">
          <div
            className={`${focusMode ? '' : 'animate-bob '}rounded-3xl bg-white/90 p-2 shadow-sm ring-2 ring-amber-300`}
          >
            <HeroSprite avatarId={selectedAvatarId} size={76} />
          </div>
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full bg-amber-400/30 px-3 py-1 text-xs font-black text-amber-900">
              <Award className="h-3.5 w-3.5" />
              <span>
                Lv.{level} {levelTitle}
              </span>
            </div>
            <h2 className="mt-1.5 text-2xl font-black text-slate-800 sm:text-3xl">
              哈囉，{nickname}！準備好學習與複習了嗎？
            </h2>
            <p className="mt-1 text-sm font-medium text-slate-600">
              先學觀念再闖關測驗，答錯的題目會由記憶樹幫你安排跨日複習！
            </p>
          </div>
        </div>

        <div className="grid w-full shrink-0 grid-cols-3 gap-2.5 lg:w-auto">
          <div className="rounded-2xl bg-white/90 px-3 py-3 text-center shadow-xs sm:px-4">
            <div className="whitespace-nowrap text-xs font-bold text-slate-500">
              {viewMode === 'classic'
                ? classicSubjectFilter === 'all'
                  ? '綜合星星'
                  : `${SUBJECT_META[classicSubjectFilter].shortName}星星`
                : `${curriculumShortName}星星`}
            </div>
            <div className="mt-0.5 flex items-center justify-center gap-1 whitespace-nowrap text-lg font-black text-amber-500 sm:text-xl">
              <Star className="h-5 w-5 shrink-0 fill-amber-400" />
              <span>
                {maxScopedStars > 0 ? `${scopedStars}/${maxScopedStars}` : '—'}
              </span>
            </div>
          </div>
          <div className="rounded-2xl bg-white/90 px-3 py-3 text-center shadow-xs sm:px-4">
            <div className="whitespace-nowrap text-xs font-bold text-slate-500">
              答題正確率
            </div>
            <div className="mt-0.5 whitespace-nowrap text-lg font-black text-emerald-600 sm:text-xl">
              {accuracy}%
            </div>
          </div>
          <div className="rounded-2xl bg-white/90 px-3 py-3 text-center shadow-xs sm:px-4">
            <div className="whitespace-nowrap text-xs font-bold text-slate-500">
              累計答對
            </div>
            <div className="mt-0.5 whitespace-nowrap text-lg font-black text-sky-600 sm:text-xl">
              {totalCorrect} 題
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
