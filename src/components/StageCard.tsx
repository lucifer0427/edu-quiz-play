import { BookMarked, BookOpen, Compass, PenTool, Play, Sparkles, Star, Swords, Zap } from 'lucide-react';
import { resolveInteractiveExplainer } from '../data/curriculum/papermorphManifest';
import { SUBJECT_META } from '../data/subjects';
import type { LessonScript } from '../types/lesson';
import type { Stage } from '../types/quiz';
import { extractSpellingWords } from '../utils/englishSpelling';
import {
  getStageQuestionCount,
  isDynamicStage,
} from '../utils/generators/registry';
import type { UnitMasteryResult } from '../utils/mastery';
import { MonsterSprite } from './GameSprites';

const DIFFICULTY_BADGE: Record<
  Stage['difficulty'],
  { label: string; className: string }
> = {
  easy: { label: '基礎', className: 'bg-emerald-50 text-emerald-800 border-emerald-200' },
  medium: { label: '進階', className: 'bg-amber-50 text-amber-900 border-amber-200' },
  hard: { label: '挑戰', className: 'bg-rose-50 text-rose-800 border-rose-200' },
};

export interface StageCardProps {
  stage: Stage;
  earnedStars: number;
  lesson?: LessonScript | null;
  isCuratedLesson?: boolean;
  lessonCompleted?: boolean;
  studyGuideRead?: boolean;
  mastery?: UnitMasteryResult;
  gradeContextLabel?: string;
  preferredHomeMode?: 'adventure' | 'study';
  onStartStage: (stage: Stage) => void;
  onStartAdventurePath?: (stage: Stage) => void;
  onStartLesson?: (lesson: LessonScript, stage: Stage) => void;
  onOpenStudyGuide?: (stage: Stage) => void;
  onPracticeHanzi?: (stage: Stage) => void;
  onPracticeSpelling?: (stage: Stage) => void;
}

export function StageCard({
  stage,
  earnedStars,
  lesson,
  isCuratedLesson = false,
  lessonCompleted = false,
  studyGuideRead = false,
  mastery,
  gradeContextLabel,
  preferredHomeMode = 'study',
  onStartStage,
  onStartAdventurePath,
  onStartLesson,
  onOpenStudyGuide,
  onPracticeHanzi,
  onPracticeSpelling,
}: StageCardProps) {
  const meta = SUBJECT_META[stage.subjectId];
  const diff = DIFFICULTY_BADGE[stage.difficulty];
  const dynamic = isDynamicStage(stage);
  const questionCount = getStageQuestionCount(stage);
  const hasLesson = Boolean(lesson && onStartLesson);
  const resolvedExplainer = resolveInteractiveExplainer(stage, lesson);
  const isFlagshipExplainer = resolvedExplainer?.tier === 'flagship';
  const hasInteractiveExplainer = Boolean(resolvedExplainer);
  const hasSpatial3D = Boolean(
    isCuratedLesson &&
      lesson?.scenes.some((s) => s.componentType === 'SPATIAL_3D_SCENE'),
  );
  const explainerLabel = isFlagshipExplainer
    ? '旗艦互動解說'
    : hasSpatial3D
      ? '附互動解說·3D'
      : '附互動解說';

  const masteryScore = mastery?.score ?? (earnedStars >= 3 ? 100 : earnedStars >= 1 || lessonCompleted ? 60 : 0);
  const masteryLabel = mastery?.label ?? (masteryScore === 100 ? '已精熟' : masteryScore === 60 ? '練習中' : '未開始');
  const masteryBarClass =
    mastery?.barClass ??
    (masteryScore === 100
      ? 'bg-[var(--status-success,#059669)]'
      : masteryScore === 60
        ? 'bg-[var(--status-warning,#d97706)]'
        : 'bg-slate-300');
  const masteryBadgeClass =
    mastery?.badgeClass ??
    (masteryScore === 100
      ? 'bg-emerald-100 text-emerald-800'
      : masteryScore === 60
        ? 'bg-amber-100 text-amber-900'
        : 'bg-slate-100 text-slate-600');

  return (
    <article
      className="flex flex-col justify-between overflow-hidden rounded-[var(--card-radius,1rem)] border border-[var(--border-subtle,#e5e0d5)] bg-[var(--surface-card,#ffffff)] shadow-[0_1px_3px_rgba(15,23,42,0.06)] transition hover:-translate-y-0.5 hover:border-[var(--border-strong,#cbd5e1)] hover:shadow-md"
    >
      {/* 4px 學科識別色條 */}
      <div className={`h-1 w-full ${meta.topBarClass}`} />

      <div className="flex flex-1 flex-col justify-between p-5">
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0 flex-1 space-y-2">
            <div className="flex flex-wrap items-center gap-1.5">
              {gradeContextLabel && (
                <span className="rounded-md bg-slate-800 px-2 py-0.5 text-xs font-bold text-white">
                  {gradeContextLabel}
                </span>
              )}
              <span
                className={`rounded-md border px-2 py-0.5 text-xs font-bold ${diff.className}`}
              >
                {diff.label}
              </span>
              {dynamic && (
                <span className="inline-flex items-center gap-1 rounded-md bg-indigo-50 px-2 py-0.5 text-xs font-bold text-indigo-800">
                  <Zap className="h-3 w-3" />
                  動態出題
                </span>
              )}
              <span className="rounded-md bg-[var(--surface-subtle,#f3f0e8)] px-2 py-0.5 text-xs font-bold text-slate-600 tabular-nums">
                {dynamic ? `每回 ${questionCount} 題` : `${questionCount} 題`}
              </span>
              {hasInteractiveExplainer && (
                <span
                  className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-xs font-bold ${
                    isFlagshipExplainer
                      ? 'bg-violet-100 text-violet-900'
                      : 'bg-sky-50 text-sky-900'
                  }`}
                >
                  <Sparkles className="h-3 w-3" />
                  {explainerLabel}
                </span>
              )}
            </div>
            <h4 className="text-lg font-black text-[var(--text-primary,#1e293b)]">
              {stage.title}
            </h4>
            <p className="text-sm leading-relaxed text-[var(--text-secondary,#475569)]">
              {stage.description}
            </p>
          </div>

          <div className="shrink-0 rounded-xl bg-[var(--surface-subtle,#f3f0e8)]/60 p-1.5">
            <MonsterSprite monsterId={stage.monsterId} size={64} />
          </div>
        </div>

        {/* 單元精熟度追蹤條 */}
        <div className="mt-4 space-y-1.5">
          <div className="flex items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-1" aria-label={`獲得 ${earnedStars} 顆星`}>
              {[1, 2, 3].map((starNum) => (
                <Star
                  key={starNum}
                  className={`h-4 w-4 ${
                    starNum <= earnedStars
                      ? 'fill-amber-400 text-amber-500'
                      : 'fill-slate-200 text-slate-300'
                  }`}
                />
              ))}
              <span className="ml-1 font-medium text-[var(--text-muted,#64748b)]">
                {stage.monsterName}
              </span>
            </div>
            <div className="flex flex-wrap items-center justify-end gap-1.5">
              {studyGuideRead && (
                <span className="rounded-md bg-teal-50 px-2 py-0.5 text-xs font-bold text-teal-800">
                  ✓ 已讀重點
                </span>
              )}
              <span
                title="精熟里程碑：讀重點 25% → 練習／微課 60% → 達 3 星且清完到期錯題 100%"
                className={`rounded-md px-2 py-0.5 text-xs font-bold ${masteryBadgeClass}`}
              >
                {masteryLabel} · {masteryScore}%
              </span>
            </div>
          </div>
          <div
            className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100"
            role="progressbar"
            aria-valuenow={masteryScore}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label={`${stage.title} 精熟度`}
          >
            <div
              className={`h-full rounded-full transition-all duration-300 ${masteryBarClass}`}
              style={{ width: `${masteryScore}%` }}
            />
          </div>
        </div>

        {/* 行動列：重點整理 → 微課程 → 測驗 */}
        <div className="mt-4 flex flex-wrap items-center justify-end gap-2 border-t border-slate-100 pt-3.5">
          {onOpenStudyGuide && stage.subjectId !== 'custom' && (
            <button
              type="button"
              onClick={() => onOpenStudyGuide(stage)}
              className="inline-flex min-h-[44px] shrink-0 items-center gap-1 rounded-xl border border-[var(--border-subtle,#e5e0d5)] bg-white px-3 py-2 text-xs font-black text-slate-700 transition hover:bg-[var(--surface-subtle,#f3f0e8)]"
            >
              <BookMarked className="h-3.5 w-3.5" />
              <span>重點整理</span>
            </button>
          )}

          {hasLesson && lesson && onStartLesson ? (
            <>
              <button
                type="button"
                onClick={() => onStartLesson(lesson, stage)}
                className={`inline-flex min-h-[44px] shrink-0 items-center gap-1 rounded-xl px-3.5 py-2 text-xs font-black transition ${
                  earnedStars === 0
                    ? 'border border-sky-200 bg-sky-50 text-sky-900 hover:bg-sky-100'
                    : 'border border-[var(--border-subtle,#e5e0d5)] bg-white text-sky-800 hover:bg-sky-50'
                }`}
              >
                <BookOpen className="h-3.5 w-3.5" />
                <span>{earnedStars === 0 ? '先學觀念' : '複習觀念'}</span>
              </button>
              {onStartAdventurePath && (
                <button
                  type="button"
                  onClick={() => onStartAdventurePath(stage)}
                  className={`inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-black transition ${
                    preferredHomeMode === 'adventure'
                      ? 'bg-[var(--brand-primary,#d97706)] text-sm text-white shadow-xs hover:bg-[var(--brand-primary-hover,#b45309)]'
                      : 'border border-emerald-300 bg-emerald-50 text-emerald-900 hover:bg-emerald-100'
                  }`}
                >
                  <Compass className="h-3.5 w-3.5" />
                  <span>進入探險路徑</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => onStartStage(stage)}
                className={`inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-xl px-4 py-2 text-sm font-black transition ${
                  preferredHomeMode === 'adventure' && onStartAdventurePath
                    ? 'border border-[var(--border-subtle,#e5e0d5)] bg-white text-slate-700 hover:bg-slate-50'
                    : 'bg-[var(--brand-primary,#d97706)] text-white shadow-xs hover:bg-[var(--brand-primary-hover,#b45309)]'
                }`}
              >
                {earnedStars === 0 ? (
                  <>
                    <Swords className="h-4 w-4" />
                    <span>直接測驗</span>
                  </>
                ) : (
                  <>
                    <Play className="h-4 w-4 fill-white" />
                    <span>開始挑戰</span>
                  </>
                )}
              </button>
            </>
          ) : (
            <>
              {onStartAdventurePath && (
                <button
                  type="button"
                  onClick={() => onStartAdventurePath(stage)}
                  className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-xl border border-emerald-300 bg-emerald-50 px-3.5 py-2 text-xs font-black text-emerald-900 transition hover:bg-emerald-100"
                >
                  <Compass className="h-3.5 w-3.5" />
                  <span>進入探險路徑</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => onStartStage(stage)}
                className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-xl bg-[var(--brand-primary,#d97706)] px-4 py-2 text-sm font-black text-white shadow-xs transition hover:bg-[var(--brand-primary-hover,#b45309)]"
              >
                <Play className="h-4 w-4 fill-white" />
                <span>開始挑戰</span>
              </button>
            </>
          )}
        </div>

        {(stage.subjectId === 'mandarin' && onPracticeHanzi) ||
        (stage.subjectId === 'english' &&
          onPracticeSpelling &&
          extractSpellingWords(stage.questions).length > 0) ? (
          <div className="mt-2 flex flex-wrap justify-end gap-2">
            {stage.subjectId === 'mandarin' && onPracticeHanzi && (
              <button
                type="button"
                onClick={() => onPracticeHanzi(stage)}
                className="inline-flex min-h-[40px] items-center gap-1 rounded-xl border border-orange-200 bg-orange-50/60 px-3 py-1.5 text-xs font-bold text-orange-900 hover:bg-orange-100"
              >
                <PenTool className="h-3.5 w-3.5" />
                <span>練寫本單元國字</span>
              </button>
            )}
            {stage.subjectId === 'english' &&
              onPracticeSpelling &&
              (() => {
                const spellingCount = extractSpellingWords(stage.questions).length;
                if (spellingCount === 0) return null;
                return (
                  <button
                    type="button"
                    onClick={() => onPracticeSpelling(stage)}
                    className="inline-flex min-h-[40px] items-center gap-1 rounded-xl border border-violet-200 bg-violet-50/60 px-3 py-1.5 text-xs font-bold text-violet-900 hover:bg-violet-100"
                  >
                    <span>拼寫本單元單字 ({spellingCount} 詞)</span>
                  </button>
                );
              })()}
          </div>
        ) : null}
      </div>
    </article>
  );
}
