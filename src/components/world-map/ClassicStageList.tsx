import { SUBJECT_META } from '../../data/subjects';
import type { LessonScript } from '../../types/lesson';
import type { PlayerProgress, Stage, SubjectId } from '../../types/quiz';
import { resolveLessonForStage } from '../../utils/lessonSynthesizer';
import { computeUnitMastery } from '../../utils/mastery';
import { StageCard } from '../StageCard';

interface ClassicStageListProps {
  classicSubjectOrder: SubjectId[];
  classicSubjectFilter: SubjectId | 'all';
  visibleClassicStages: Stage[];
  progress: PlayerProgress;
  onStartStage: (stage: Stage) => void;
  onStartAdventurePath?: (stage: Stage) => void;
  onStartLesson?: (lesson: LessonScript, stage: Stage) => void;
  onOpenStudyGuide?: (stage: Stage) => void;
  onGoTeacher: () => void;
}

export function ClassicStageList({
  classicSubjectOrder,
  classicSubjectFilter,
  visibleClassicStages,
  progress,
  onStartStage,
  onStartAdventurePath,
  onStartLesson,
  onOpenStudyGuide,
  onGoTeacher,
}: ClassicStageListProps) {
  return (
    <>
      {classicSubjectOrder
        .filter(
          (subjectId) =>
            classicSubjectFilter === 'all' || classicSubjectFilter === subjectId,
        )
        .map((subjectId) => {
          const meta = SUBJECT_META[subjectId];
          const Icon = meta.icon;
          const stages = visibleClassicStages.filter(
            (s) => s.subjectId === subjectId,
          );
          if (stages.length === 0) return null;

          return (
            <section key={subjectId} className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-3">
                  <div
                    className={`flex h-10 w-10 items-center justify-center rounded-xl text-white shadow-xs ${meta.iconBgClass}`}
                  >
                    <Icon className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="text-xl font-black text-slate-800">
                      {meta.name}
                    </h3>
                    <p className="text-xs font-medium text-slate-500">
                      {meta.subtitle}
                    </p>
                  </div>
                </div>
                {subjectId === 'custom' && (
                  <button
                    type="button"
                    onClick={onGoTeacher}
                    className="text-xs font-bold text-amber-700 underline hover:text-amber-900"
                  >
                    管理或新增自訂題庫
                  </button>
                )}
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                {stages.map((stage) => {
                  const { lesson, isCurated } = resolveLessonForStage(null, stage);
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
                      mastery={mastery}
                      preferredHomeMode={progress.preferredHomeMode}
                      onStartStage={onStartStage}
                      onStartAdventurePath={onStartAdventurePath}
                      onStartLesson={onStartLesson}
                      onOpenStudyGuide={onOpenStudyGuide}
                    />
                  );
                })}
              </div>
            </section>
          );
        })}
    </>
  );
}
