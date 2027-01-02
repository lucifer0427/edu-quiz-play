import { BookOpen, Sparkles } from 'lucide-react';
import { useState } from 'react';
import type { SubjectMeta } from '../../data/subjects';
import type { LessonPack, LessonScript } from '../../types/lesson';
import type {
  CurriculumSubjectEntry,
  Grade,
  PlayerProgress,
  QuizPack,
  Semester,
  Stage,
  SubjectId,
} from '../../types/quiz';
import type { SpellingWordItem } from '../../utils/englishSpelling';
import { resolveLessonForStage } from '../../utils/lessonSynthesizer';
import { computeUnitMastery } from '../../utils/mastery';
import { playTap } from '../../utils/sound';
import { StageCard } from '../StageCard';
import { AdventureJourneyStrip } from './AdventureJourneyStrip';
import { Grade1StoryModal } from './Grade1StoryModal';
import { GRADE_LABELS } from './worldMapConstants';

interface CurriculumStageListProps {
  activeGrade: Grade;
  activeSemester: Semester;
  activeCurriculumSubject: Exclude<SubjectId, 'custom'>;
  curriculumMeta: SubjectMeta;
  curriculumEntry?: CurriculumSubjectEntry;
  catalogLoading: boolean;
  packLoading: boolean;
  loadedPack: QuizPack | null;
  loadedLessonPack: LessonPack | null;
  stagesByUnit: { map: Map<number, Stage[]>; unmapped: Stage[] };
  packSpellingWords: SpellingWordItem[];
  progress: PlayerProgress;
  onOpenPackSpelling: (title: string, words: SpellingWordItem[]) => void;
  onPracticeStageSpelling: (stage: Stage) => void;
  onStartStage: (stage: Stage) => void;
  onStartAdventurePath?: (stage: Stage) => void;
  onStartLesson?: (lesson: LessonScript, stage: Stage) => void;
  onOpenStudyGuide?: (stage: Stage) => void;
  onPracticeHanzi?: (stage: Stage) => void;
}

export function CurriculumStageList({
  activeGrade,
  activeSemester,
  activeCurriculumSubject,
  curriculumMeta,
  curriculumEntry,
  catalogLoading,
  packLoading,
  loadedPack,
  loadedLessonPack,
  stagesByUnit,
  packSpellingWords,
  progress,
  onOpenPackSpelling,
  onPracticeStageSpelling,
  onStartStage,
  onStartAdventurePath,
  onStartLesson,
  onOpenStudyGuide,
  onPracticeHanzi,
}: CurriculumStageListProps) {
  const CurriculumIcon = curriculumMeta.icon;
  const [storyOpen, setStoryOpen] = useState(false);
  const allLoadedStages = loadedPack?.stages ?? [];
  const bossStage =
    allLoadedStages.length > 0 ? allLoadedStages[allLoadedStages.length - 1] : null;

  return (
    <section className="space-y-5">
      {!packLoading && allLoadedStages.length > 0 && (
        <AdventureJourneyStrip
          activeGrade={activeGrade}
          subjectShortName={curriculumMeta.shortName}
          stages={allLoadedStages}
          progress={progress}
          onStartStage={onStartStage}
          onOpenStory={activeGrade === 1 ? () => setStoryOpen(true) : undefined}
        />
      )}

      <Grade1StoryModal
        open={storyOpen}
        progress={progress}
        bossStage={bossStage}
        onClose={() => setStoryOpen(false)}
        onStartBoss={onStartStage}
      />

      <div className="overflow-hidden rounded-2xl border border-[var(--border-subtle,#e5e0d5)] bg-[var(--surface-card,#ffffff)] shadow-[0_1px_3px_rgba(15,23,42,0.06)]">
        <div className={`h-1 w-full ${curriculumMeta.topBarClass}`} />
        <div className="p-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div
              className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl text-white shadow-xs ${curriculumMeta.iconBgClass}`}
            >
              <CurriculumIcon className="h-6 w-6" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-white/90 px-2.5 py-0.5 text-xs font-black text-slate-700">
                  {GRADE_LABELS[activeGrade]}
                  {activeSemester === 1 ? '上學期' : '下學期'}
                </span>
                {curriculumEntry && (
                  <>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-black ${curriculumMeta.badgeClass}`}
                    >
                      {curriculumEntry.publisher}
                    </span>
                    {curriculumEntry.bookSeries && (
                      <span className="rounded-full bg-white/80 px-2.5 py-0.5 text-xs font-bold text-slate-600">
                        {curriculumEntry.bookSeries}
                      </span>
                    )}
                  </>
                )}
              </div>
              <h3 className="mt-1.5 text-xl font-black text-slate-800">
                {curriculumMeta.name}
                {curriculumEntry ? ` · ${curriculumEntry.subjectLabel}` : ''}
              </h3>
              <p className="mt-0.5 text-xs font-medium text-slate-600">
                {curriculumMeta.subtitle}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {curriculumEntry && (
              <span className="rounded-2xl bg-white/90 px-3.5 py-2 text-xs font-black text-slate-700 shadow-xs">
                {curriculumEntry.unitCount} 單元 · {curriculumEntry.lessonCount} 課次
              </span>
            )}
            {packLoading ? (
              <span className="rounded-2xl bg-amber-100 px-3.5 py-2 text-xs font-black text-amber-800">
                載入題庫中...
              </span>
            ) : loadedPack && loadedPack.stages.length > 0 ? (
              <span className="inline-flex items-center gap-1 rounded-2xl bg-emerald-100 px-3.5 py-2 text-xs font-black text-emerald-800">
                <Sparkles className="h-3.5 w-3.5" />
                已有可挑戰題庫 ({loadedPack.stages.length} 關)
              </span>
            ) : (
              <span className="rounded-2xl bg-slate-200/80 px-3.5 py-2 text-xs font-black text-slate-600">
                題庫建置中（課綱預覽）
              </span>
            )}
            {activeCurriculumSubject === 'english' &&
              !packLoading &&
              packSpellingWords.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    playTap();
                    onOpenPackSpelling(
                      `${GRADE_LABELS[activeGrade]}${activeSemester === 1 ? '上' : '下'}學期 英語聽音拼字練習`,
                      packSpellingWords,
                    );
                  }}
                  className="btn-3d inline-flex min-h-[44px] items-center gap-1.5 rounded-2xl bg-violet-600 px-4 py-2 text-xs font-black text-white shadow-[0_3px_0_#5b21b6] hover:bg-violet-500"
                >
                  <span>🔤 英語聽音拼字練習 ({packSpellingWords.length} 詞)</span>
                </button>
              )}
          </div>
        </div>
        </div>
      </div>

      {!catalogLoading && !packLoading && stagesByUnit.unmapped.length > 0 && (
        <div className="grid gap-4 md:grid-cols-2">
          {stagesByUnit.unmapped.map((stage) => {
            const { lesson, isCurated } = resolveLessonForStage(
              loadedLessonPack,
              stage,
            );
            const lessonCompleted = Boolean(
              progress.completedLessonIds?.includes(lesson.lessonId),
            );
            const mastery = computeUnitMastery(
              stage.id,
              lesson.lessonId,
              progress,
            );
            return (
              <StageCard
                key={stage.id}
                stage={stage}
                earnedStars={progress.stageStars[stage.id] ?? 0}
                lesson={lesson}
                isCuratedLesson={isCurated}
                lessonCompleted={lessonCompleted}
                studyGuideRead={Boolean(
                  progress.readStudyGuideUnitIds?.includes(stage.id),
                )}
                mastery={mastery}
                preferredHomeMode={progress.preferredHomeMode}
                onStartStage={onStartStage}
                onStartAdventurePath={onStartAdventurePath}
                onStartLesson={onStartLesson}
                onOpenStudyGuide={onOpenStudyGuide}
                onPracticeHanzi={onPracticeHanzi}
                onPracticeSpelling={
                  activeCurriculumSubject === 'english'
                    ? onPracticeStageSpelling
                    : undefined
                }
              />
            );
          })}
        </div>
      )}

      {catalogLoading || packLoading ? (
        <div
          className="grid min-h-[420px] gap-4 md:grid-cols-2"
          role="status"
          aria-label="載入課綱與關卡中"
        >
          {[0, 1, 2, 3].map((idx) => (
            <div
              key={idx}
              className="flex min-h-[196px] animate-pulse flex-col justify-between rounded-3xl border-2 border-slate-200 bg-white p-5 shadow-xs"
            >
              <div className="space-y-3">
                <div className="flex gap-2">
                  <div className="h-5 w-16 rounded-full bg-slate-200" />
                  <div className="h-5 w-14 rounded-full bg-slate-100" />
                </div>
                <div className="h-6 w-2/3 rounded-xl bg-slate-200" />
                <div className="h-4 w-5/6 rounded-lg bg-slate-100" />
              </div>
              <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4">
                <div className="h-5 w-24 rounded-lg bg-slate-100" />
                <div className="h-11 w-28 rounded-2xl bg-slate-200" />
              </div>
            </div>
          ))}
        </div>
      ) : curriculumEntry ? (
        <div className="grid gap-4 md:grid-cols-2">
          {curriculumEntry.units.map((unit) => {
            const unitStages = stagesByUnit.map.get(unit.unitNo) ?? [];
            if (unitStages.length > 0) {
              return unitStages.map((stage) => {
                const { lesson, isCurated } = resolveLessonForStage(
                  loadedLessonPack,
                  stage,
                  unit,
                );
                const lessonCompleted = Boolean(
                  progress.completedLessonIds?.includes(lesson.lessonId),
                );
                const mastery = computeUnitMastery(
                  stage.id,
                  lesson.lessonId,
                  progress,
                );
                return (
                  <StageCard
                    key={stage.id}
                    stage={stage}
                    earnedStars={progress.stageStars[stage.id] ?? 0}
                    lesson={lesson}
                    isCuratedLesson={isCurated}
                    lessonCompleted={lessonCompleted}
                    studyGuideRead={Boolean(
                      progress.readStudyGuideUnitIds?.includes(stage.id),
                    )}
                    mastery={mastery}
                    preferredHomeMode={progress.preferredHomeMode}
                    onStartStage={onStartStage}
                    onStartAdventurePath={onStartAdventurePath}
                    onStartLesson={onStartLesson}
                    onOpenStudyGuide={onOpenStudyGuide}
                    onPracticeHanzi={onPracticeHanzi}
                    onPracticeSpelling={
                      activeCurriculumSubject === 'english'
                        ? onPracticeStageSpelling
                        : undefined
                    }
                  />
                );
              });
            }

            return (
              <div
                key={unit.unitNo}
                className="flex flex-col justify-between rounded-3xl border-2 border-slate-200 bg-white p-5 shadow-xs"
              >
                <div className="space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-black ${curriculumMeta.badgeClass}`}
                    >
                      單元 {unit.unitNo}
                    </span>
                    <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-bold text-slate-500">
                      題庫建置中
                    </span>
                  </div>
                  <h4 className="text-lg font-black text-slate-800">
                    {unit.title}
                  </h4>
                  {unit.lessonTitles.length > 0 && (
                    <ul className="space-y-1 text-xs font-medium text-slate-600">
                      {unit.lessonTitles.slice(0, 4).map((title, idx) => (
                        <li key={idx} className="flex items-start gap-1.5">
                          <BookOpen className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
                          <span className="line-clamp-1">{title}</span>
                        </li>
                      ))}
                      {unit.lessonTitles.length > 4 && (
                        <li className="pl-5 text-xs font-bold text-slate-400">
                          另有 {unit.lessonTitles.length - 4} 課次⋯
                        </li>
                      )}
                    </ul>
                  )}
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs font-bold text-slate-400">
                  <span>收錄 {unit.lessonCount} 課次進度</span>
                  <span>敬請期待關卡上線</span>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="rounded-3xl border-2 border-dashed border-slate-300 bg-white p-10 text-center text-sm font-bold text-slate-500">
          此年級與學期暫無此科目的課綱紀錄。
        </div>
      )}
    </section>
  );
}
