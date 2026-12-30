import type { LessonScript } from '../../types/lesson';
import type { Grade, Semester, Stage, SubjectId } from '../../types/quiz';
import manifestData from './papermorphManifest.json';

export type InteractiveExplainerTier = 'flagship' | 'universal';

export interface InteractiveExplainerEntry {
  stageId: string;
  slug: string;
  title: string;
  format: 'lesson' | 'scroll' | 'explore' | 'picture-book';
  stepCount: number;
  supportsZhuyin: boolean;
  academicYear: number;
  grade: Grade;
  semester: Semester;
  subjectId: Exclude<SubjectId, 'custom'>;
  defaultZhuyin?: boolean;
}

export interface ResolvedInteractiveExplainer
  extends InteractiveExplainerEntry {
  tier: InteractiveExplainerTier;
}

interface InteractiveExplainerManifest {
  schemaVersion: string;
  chapters: InteractiveExplainerEntry[];
}

const CURRICULUM_STAGE_ID_RE = /^\d{3}-s[12]-g[1-6]-/;
const GRADE_1_STAGE_ID_RE = /^\d{3}-s[12]-g1-/;

const CLASSIC_ADVENTURE_STAGE_IDS = new Set([
  'math-add-sub',
  'math-multiply',
  'mandarin-idioms',
  'mandarin-words',
  'english-animals-fruits',
  'english-daily',
  'science-bio',
  'science-space',
]);

const typedManifest = manifestData as InteractiveExplainerManifest;

const explainerByStageId = new Map<string, InteractiveExplainerEntry>(
  typedManifest.chapters.map((chapter) => [chapter.stageId, chapter]),
);

export function findInteractiveExplainer(
  stageId: string,
): InteractiveExplainerEntry | null {
  return explainerByStageId.get(stageId) ?? null;
}

export function getAllInteractiveExplainers(): InteractiveExplainerEntry[] {
  return typedManifest.chapters;
}

export function isUniversalExplainerEligible(
  stage: Stage,
  lesson?: LessonScript | null,
): boolean {
  if (!lesson || !Array.isArray(lesson.scenes) || lesson.scenes.length === 0) {
    return false;
  }
  if (stage.subjectId === 'custom') {
    return false;
  }
  return (
    CURRICULUM_STAGE_ID_RE.test(stage.id) ||
    CLASSIC_ADVENTURE_STAGE_IDS.has(stage.id)
  );
}

export function resolveInteractiveExplainer(
  stage: Stage,
  lesson?: LessonScript | null,
): ResolvedInteractiveExplainer | null {
  const flagship = findInteractiveExplainer(stage.id);
  if (flagship) {
    return { ...flagship, tier: 'flagship' };
  }
  if (!isUniversalExplainerEligible(stage, lesson) || !lesson) {
    return null;
  }
  const grade = (stage.curriculum?.grade ??
    (GRADE_1_STAGE_ID_RE.test(stage.id)
      ? 1
      : lesson.ageBand === 'AGE_6_8_LOWER'
        ? 2
        : 5)) as Grade;
  const semester = (stage.curriculum?.semester ??
    (stage.id.startsWith('115-s2-') ? 2 : 1)) as Semester;
  const defaultZhuyin = grade === 1 || GRADE_1_STAGE_ID_RE.test(stage.id);
  return {
    stageId: stage.id,
    slug: 'universal',
    title: lesson.title || stage.title,
    format: 'lesson',
    stepCount: lesson.scenes.length,
    supportsZhuyin: true,
    academicYear: stage.curriculum?.academicYear ?? 115,
    grade,
    semester,
    subjectId: stage.subjectId as Exclude<SubjectId, 'custom'>,
    defaultZhuyin,
    tier: 'universal',
  };
}

