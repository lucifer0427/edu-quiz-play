import { ArrowLeft, Sparkles } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { loadLessonPack } from '../../data/curriculum/lessonLoader';
import { loadQuizPack } from '../../data/curriculum/loader';
import {
  getAllInteractiveExplainers,
  type InteractiveExplainerEntry,
} from '../../data/curriculum/papermorphManifest';
import { SUBJECT_META } from '../../data/subjects';
import type { LessonPack, LessonScript } from '../../types/lesson';
import type { PlayerProgress, QuizPack, Stage } from '../../types/quiz';
import { resolveLessonForStage } from '../../utils/lessonSynthesizer';
import { computeUnitMastery } from '../../utils/mastery';
import { playTap } from '../../utils/sound';
import { StageCard } from '../StageCard';
import { GRADE_LABELS } from './worldMapConstants';

interface InteractiveExplainerListProps {
  progress: PlayerProgress;
  onStartStage: (stage: Stage) => void;
  onStartLesson?: (lesson: LessonScript, stage: Stage) => void;
  onPracticeHanzi?: (stage: Stage) => void;
  onExitInteractiveOnly: () => void;
}

interface ResolvedExplainerItem {
  entry: InteractiveExplainerEntry;
  stage: Stage;
  lesson: LessonScript;
  isCurated: boolean;
}

export function InteractiveExplainerList({
  progress,
  onStartStage,
  onStartLesson,
  onPracticeHanzi,
  onExitInteractiveOnly,
}: InteractiveExplainerListProps) {
  const entries = useMemo(() => getAllInteractiveExplainers(), []);
  const [loading, setLoading] = useState(true);
  const [items, setItems] = useState<ResolvedExplainerItem[]>([]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);

    const uniquePackMeta = new Map<
      string,
      Pick<
        InteractiveExplainerEntry,
        'academicYear' | 'semester' | 'grade' | 'subjectId'
      >
    >();
    for (const entry of entries) {
      const key = `${entry.academicYear}-s${entry.semester}-g${entry.grade}-${entry.subjectId}`;
      if (!uniquePackMeta.has(key)) {
        uniquePackMeta.set(key, {
          academicYear: entry.academicYear,
          semester: entry.semester,
          grade: entry.grade,
          subjectId: entry.subjectId,
        });
      }
    }

    const packPromises = Array.from(uniquePackMeta.entries()).map(
      async ([key, meta]) => {
        const [pack, lessonPack] = await Promise.all([
          loadQuizPack(
            meta.academicYear,
            meta.semester,
            meta.grade,
            meta.subjectId,
          ).catch(() => null),
          loadLessonPack(
            meta.academicYear,
            meta.semester,
            meta.grade,
            meta.subjectId,
          ).catch(() => null),
        ]);
        return [key, { pack, lessonPack }] as const;
      },
    );

    void Promise.all(packPromises).then((pairs) => {
      if (cancelled) return;
      const byKey = new Map<
        string,
        { pack: QuizPack | null; lessonPack: LessonPack | null }
      >(pairs);
      const resolved: ResolvedExplainerItem[] = [];
      for (const entry of entries) {
        const key = `${entry.academicYear}-s${entry.semester}-g${entry.grade}-${entry.subjectId}`;
        const loaded = byKey.get(key);
        const stage = loaded?.pack?.stages.find((s) => s.id === entry.stageId);
        if (!stage) continue;
        const { lesson, isCurated } = resolveLessonForStage(
          loaded?.lessonPack ?? null,
          stage,
        );
        resolved.push({ entry, stage, lesson, isCurated });
      }
      setItems(resolved);
      setLoading(false);
    });

    return () => {
      cancelled = true;
    };
  }, [entries]);

  return (
    <section className="space-y-5" aria-label="純 HTML 互動解說總覽">
      <div className="rounded-3xl border-2 border-violet-200 bg-gradient-to-br from-violet-50 via-white to-sky-50 p-5 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-violet-600 text-white shadow-xs">
              <Sparkles className="h-6 w-6" />
            </div>
            <div>
              <h3 className="text-xl font-black text-slate-800">
                精選旗艦互動解說（共 {entries.length} 單元）
              </h3>
              <p className="mt-0.5 text-xs font-medium text-slate-600">
                跨年級總覽客製精雕的旗艦互動單元；其餘全站課綱單元也都已內建通用純 HTML 互動解說，點「先學觀念」即可動手玩！
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              playTap();
              onExitInteractiveOnly();
            }}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-2xl border-2 border-violet-200 bg-white px-4 py-2 text-xs font-black text-violet-800 hover:bg-violet-50"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>返回一般課綱地圖</span>
          </button>
        </div>
      </div>

      {loading ? (
        <div
          className="grid min-h-[420px] gap-4 md:grid-cols-2"
          role="status"
          aria-label="載入互動解說關卡中"
        >
          {entries.map((entry) => (
            <div
              key={entry.stageId}
              className="flex min-h-[196px] animate-pulse flex-col justify-between rounded-3xl border-2 border-slate-200 bg-white p-5 shadow-xs"
            >
              <div className="space-y-3">
                <div className="flex gap-2">
                  <div className="h-5 w-20 rounded-full bg-violet-100" />
                  <div className="h-5 w-16 rounded-full bg-slate-200" />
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
      ) : items.length === 0 ? (
        <div className="rounded-3xl border-2 border-dashed border-slate-300 bg-white p-10 text-center text-sm font-bold text-slate-500">
          目前暫無可載入的互動解說關卡，請稍後再試。
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {items.map(({ entry, stage, lesson, isCurated }) => {
            const subjShort = SUBJECT_META[entry.subjectId].shortName;
            const semLabel = entry.semester === 1 ? '上' : '下';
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
                gradeContextLabel={`${GRADE_LABELS[entry.grade]}${semLabel}學期 · ${subjShort}`}
                onStartStage={onStartStage}
                onStartLesson={onStartLesson}
                onPracticeHanzi={onPracticeHanzi}
              />
            );
          })}
        </div>
      )}
    </section>
  );
}
