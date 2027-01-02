import { useCallback, useEffect, useMemo, useState } from 'react';
import { formatPublisherBadge } from '../components/world-map/worldMapConstants';
import { loadLessonPack } from '../data/curriculum/lessonLoader';
import { loadStudyNotePack } from '../data/curriculum/studyNoteLoader';
import {
  findCurriculumEntry,
  getCurriculumCatalog,
  loadGradeEntries,
  loadQuizPack,
} from '../data/curriculum/loader';
import { BUILTIN_STAGES } from '../data/quizzes';
import { getGradeSubjects, SUBJECT_META, SUBJECT_ORDER } from '../data/subjects';
import type { LessonPack, LessonScript } from '../types/lesson';
import type {
  CurriculumSubjectEntry,
  Grade,
  MapViewMode,
  PlayerProgress,
  QuizPack,
  Semester,
  Stage,
  SubjectId,
} from '../types/quiz';
import { getTodayStudyStats } from '../utils/dailyStudy';
import { extractSpellingWords } from '../utils/englishSpelling';
import { buildExamSprintSummary } from '../utils/examPlanner';
import { countDueWrongQuestions } from '../utils/fsrs';
import { resolveLessonForStage } from '../utils/lessonSynthesizer';
import { playTap } from '../utils/sound';
import { getLevelFromXp } from '../utils/storage';

export function useWorldMapData(progress: PlayerProgress) {
  const levelInfo = getLevelFromXp(progress.xp);
  const catalog = getCurriculumCatalog();

  const viewMode: MapViewMode = progress.selectedView ?? 'curriculum';
  const activeGrade: Grade = progress.selectedGrade ?? 5;
  const activeSemester: Semester = progress.selectedSemester ?? 1;
  const isLowerGrade = activeGrade <= 2;

  const swCacheVersion =
    typeof __SW_VERSION__ !== 'undefined' ? __SW_VERSION__ : 'v23';
  const [offlineCachedKeys, setOfflineCachedKeys] = useState<Set<string>>(
    () => {
      try {
        const raw = window.localStorage.getItem(
          'edu_offline_cached_grades_v1',
        );
        if (!raw) return new Set();
        const parsed = JSON.parse(raw) as { version?: unknown; keys?: unknown };
        if (parsed.version !== swCacheVersion || !Array.isArray(parsed.keys)) {
          return new Set();
        }
        return new Set(
          parsed.keys.filter((k): k is string => typeof k === 'string'),
        );
      } catch {
        return new Set();
      }
    },
  );
  const [offlineCaching, setOfflineCaching] = useState(false);

  const classicStages = useMemo(
    () => [...progress.customStages, ...BUILTIN_STAGES],
    [progress.customStages],
  );

  const classicSubjectOrder = useMemo(() => {
    const present = new Set(classicStages.map((s) => s.subjectId));
    const ordered: SubjectId[] = [];
    if (present.has('custom')) {
      ordered.push('custom');
    }
    for (const id of SUBJECT_ORDER) {
      if (id !== 'custom' && present.has(id)) {
        ordered.push(id);
      }
    }
    return ordered;
  }, [classicStages]);

  const classicSubjectFilter: SubjectId | 'all' =
    progress.selectedSubject === 'all' ||
    (progress.selectedSubject &&
      classicSubjectOrder.includes(progress.selectedSubject))
      ? progress.selectedSubject
      : 'all';

  const visibleClassicStages = useMemo(
    () =>
      classicSubjectFilter === 'all'
        ? classicStages
        : classicStages.filter((s) => s.subjectId === classicSubjectFilter),
    [classicStages, classicSubjectFilter],
  );

  const gradeSubjects = useMemo(
    () => getGradeSubjects(activeGrade),
    [activeGrade],
  );

  const activeCurriculumSubject: Exclude<SubjectId, 'custom'> =
    progress.selectedSubject &&
    progress.selectedSubject !== 'all' &&
    progress.selectedSubject !== 'custom' &&
    gradeSubjects.includes(progress.selectedSubject)
      ? progress.selectedSubject
      : gradeSubjects.includes('math')
        ? 'math'
        : gradeSubjects[0];

  const packKey = `${catalog.academicYear}-s${activeSemester}-g${activeGrade}-${activeCurriculumSubject}`;
  const [gradeCatalog, setGradeCatalog] = useState<{
    grade: Grade;
    entries: CurriculumSubjectEntry[];
    loaded: boolean;
  }>({ grade: activeGrade, entries: [], loaded: false });

  useEffect(() => {
    let cancelled = false;
    void loadGradeEntries(activeGrade).then((entries) => {
      if (!cancelled) {
        setGradeCatalog({ grade: activeGrade, entries, loaded: true });
      }
    });
    return () => {
      cancelled = true;
    };
  }, [activeGrade]);

  const catalogLoading = !gradeCatalog.loaded || gradeCatalog.grade !== activeGrade;
  const gradeEntries =
    gradeCatalog.grade === activeGrade ? gradeCatalog.entries : [];

  const semesterPublisherBySubject = useMemo(() => {
    const map = new Map<string, string>();
    for (const entry of gradeEntries) {
      if (entry.semester === activeSemester) {
        const badge = formatPublisherBadge(entry.publisher);
        if (badge) map.set(entry.subjectId, badge);
      }
    }
    return map;
  }, [gradeEntries, activeSemester]);

  const [packState, setPackState] = useState<{
    key: string;
    pack: QuizPack | null;
    lessonPack: LessonPack | null;
    loading: boolean;
  }>({ key: '', pack: null, lessonPack: null, loading: false });

  useEffect(() => {
    if (viewMode !== 'curriculum') return;
    let cancelled = false;
    setPackState((prev) =>
      prev.key === packKey
        ? prev
        : { key: packKey, pack: null, lessonPack: null, loading: true },
    );

    void Promise.all([
      loadQuizPack(
        catalog.academicYear,
        activeSemester,
        activeGrade,
        activeCurriculumSubject,
      ),
      loadLessonPack(
        catalog.academicYear,
        activeSemester,
        activeGrade,
        activeCurriculumSubject,
      ),
    ])
      .then(([pack, lessonPack]) => {
        if (!cancelled) {
          setPackState({ key: packKey, pack, lessonPack, loading: false });
        }
      })
      .catch(() => {
        if (!cancelled) {
          setPackState({
            key: packKey,
            pack: null,
            lessonPack: null,
            loading: false,
          });
        }
      });

    return () => {
      cancelled = true;
    };
  }, [
    viewMode,
    packKey,
    catalog.academicYear,
    activeSemester,
    activeGrade,
    activeCurriculumSubject,
  ]);

  const loadedPack = packState.key === packKey ? packState.pack : null;
  const loadedLessonPack =
    packState.key === packKey ? packState.lessonPack : null;
  const packLoading = packState.key !== packKey || packState.loading;

  const [examPlanPacks, setExamPlanPacks] = useState<
    Partial<Record<SubjectId, QuizPack | null>>
  >({});

  useEffect(() => {
    const plan = progress.examPlan;
    if (!plan || plan.subjectIds.length === 0) {
      setExamPlanPacks({});
      return;
    }
    let cancelled = false;
    const planGrade = plan.grade ?? activeGrade;
    const planSemester = plan.semester ?? activeSemester;
    void Promise.all(
      plan.subjectIds.map(async (sid) => {
        if (sid === 'custom') return [sid, null] as const;
        const p = await loadQuizPack(
          catalog.academicYear,
          planSemester,
          planGrade,
          sid,
        ).catch(() => null);
        return [sid, p] as const;
      }),
    ).then((entries) => {
      if (cancelled) return;
      const next: Partial<Record<SubjectId, QuizPack | null>> = {};
      for (const [sid, p] of entries) {
        next[sid] = p;
      }
      setExamPlanPacks(next);
    });
    return () => {
      cancelled = true;
    };
  }, [activeGrade, activeSemester, catalog.academicYear, progress.examPlan]);

  const examSprint = useMemo(() => {
    if (!progress.examPlan) return null;
    return buildExamSprintSummary(progress.examPlan, examPlanPacks, progress);
  }, [examPlanPacks, progress]);

  const curriculumEntry = useMemo(
    () =>
      findCurriculumEntry(
        gradeEntries,
        activeSemester,
        activeCurriculumSubject,
      ),
    [gradeEntries, activeSemester, activeCurriculumSubject],
  );

  const scopedPlayableStages =
    viewMode === 'classic' ? visibleClassicStages : (loadedPack?.stages ?? []);

  const scopedStars = scopedPlayableStages.reduce(
    (sum, s) => sum + (progress.stageStars[s.id] ?? 0),
    0,
  );
  const maxScopedStars = scopedPlayableStages.length * 3;
  const accuracy =
    progress.totalAnswered > 0
      ? Math.round((progress.totalCorrect / progress.totalAnswered) * 100)
      : 0;

  const coreGradeSubjects = gradeSubjects.filter(
    (id) => SUBJECT_META[id].group === 'core',
  );
  const extendedGradeSubjects = gradeSubjects.filter(
    (id) => SUBJECT_META[id].group === 'extended',
  );

  const curriculumMeta = SUBJECT_META[activeCurriculumSubject];

  const stagesByUnit = useMemo(() => {
    const map = new Map<number, Stage[]>();
    const unmapped: Stage[] = [];
    for (const stage of loadedPack?.stages ?? []) {
      const unitNo = stage.curriculum?.unitNo;
      if (typeof unitNo === 'number') {
        const list = map.get(unitNo) ?? [];
        list.push(stage);
        map.set(unitNo, list);
      } else {
        unmapped.push(stage);
      }
    }
    return { map, unmapped };
  }, [loadedPack]);

  const todayStats = useMemo(() => getTodayStudyStats(progress), [progress]);
  const dueWrongCount = useMemo(
    () => countDueWrongQuestions(progress),
    [progress],
  );
  const packSpellingWords = useMemo(() => {
    if (activeCurriculumSubject !== 'english' || !loadedPack) return [];
    return extractSpellingWords(loadedPack.stages.flatMap((s) => s.questions));
  }, [activeCurriculumSubject, loadedPack]);

  const recommendedNext = useMemo(() => {
    const candidates = loadedPack?.stages ?? [];
    let fallbackUnviewedMastered: {
      stage: Stage;
      lesson: LessonScript;
      lessonCompleted: boolean;
      stars: number;
    } | null = null;
    for (const stage of candidates) {
      const unitNo = stage.curriculum?.unitNo;
      const unit =
        typeof unitNo === 'number'
          ? curriculumEntry?.units.find((u) => u.unitNo === unitNo)
          : undefined;
      const { lesson } = resolveLessonForStage(loadedLessonPack, stage, unit);
      const lessonCompleted = Boolean(
        progress.completedLessonIds?.includes(lesson.lessonId),
      );
      const stars = progress.stageStars[stage.id] ?? 0;
      if (stars >= 3) {
        if (!lessonCompleted && !fallbackUnviewedMastered) {
          fallbackUnviewedMastered = { stage, lesson, lessonCompleted, stars };
        }
        continue;
      }
      if (!lessonCompleted || stars < 3) {
        return { stage, lesson, lessonCompleted, stars };
      }
    }
    return fallbackUnviewedMastered;
  }, [
    curriculumEntry,
    loadedLessonPack,
    loadedPack,
    progress.completedLessonIds,
    progress.stageStars,
  ]);

  const handleCacheOfflineGrade = useCallback(async () => {
    playTap();
    const key = `${catalog.academicYear}-g${activeGrade}`;
    setOfflineCaching(true);
    try {
      const semesters: Array<1 | 2> = [1, 2];
      await Promise.allSettled(
        semesters.flatMap((sem) =>
          gradeSubjects.flatMap((subj) => [
            loadQuizPack(catalog.academicYear, sem, activeGrade, subj),
            loadLessonPack(catalog.academicYear, sem, activeGrade, subj),
            loadStudyNotePack(catalog.academicYear, sem, activeGrade, subj),
          ]),
        ),
      );
      setOfflineCachedKeys((prev) => {
        const next = new Set(prev);
        next.add(key);
        try {
          window.localStorage.setItem(
            'edu_offline_cached_grades_v1',
            JSON.stringify({
              version: swCacheVersion,
              keys: Array.from(next),
            }),
          );
        } catch {
          // Ignore storage quota/privacy failures
        }
        return next;
      });
    } finally {
      setOfflineCaching(false);
    }
  }, [activeGrade, catalog.academicYear, gradeSubjects, swCacheVersion]);

  return {
    levelInfo,
    catalog,
    viewMode,
    activeGrade,
    activeSemester,
    isLowerGrade,
    offlineCachedKeys,
    offlineCaching,
    handleCacheOfflineGrade,
    classicStages,
    classicSubjectOrder,
    classicSubjectFilter,
    visibleClassicStages,
    gradeSubjects,
    coreGradeSubjects,
    extendedGradeSubjects,
    activeCurriculumSubject,
    curriculumMeta,
    catalogLoading,
    semesterPublisherBySubject,
    loadedPack,
    loadedLessonPack,
    packLoading,
    examSprint,
    curriculumEntry,
    scopedStars,
    maxScopedStars,
    accuracy,
    stagesByUnit,
    todayStats,
    dueWrongCount,
    packSpellingWords,
    recommendedNext,
  };
}
