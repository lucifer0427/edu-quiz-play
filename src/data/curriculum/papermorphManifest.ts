import type { Grade, Semester, SubjectId } from '../../types/quiz';
import manifestData from './papermorphManifest.json';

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

interface InteractiveExplainerManifest {
  schemaVersion: string;
  chapters: InteractiveExplainerEntry[];
}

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
