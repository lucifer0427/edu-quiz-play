import type { Grade, Semester, SubjectId } from '../../types/quiz';
import type { StudyNotePack, UnitStudyGuide } from '../../types/studyNote';

const studyNoteModules = import.meta.glob<{ default: StudyNotePack }>(
  './study-notes/**/*.json',
);
const studyNoteCache = new Map<string, StudyNotePack | null>();

function getModuleKey(
  academicYear: number,
  semester: Semester,
  grade: Grade,
  subjectId: Exclude<SubjectId, 'custom'>,
): string | null {
  const key = `./study-notes/${academicYear}-s${semester}/g${grade}/${subjectId}.json`;
  return key in studyNoteModules ? key : null;
}

export function hasStudyNotePack(
  academicYear: number,
  semester: Semester,
  grade: Grade,
  subjectId: Exclude<SubjectId, 'custom'>,
): boolean {
  return getModuleKey(academicYear, semester, grade, subjectId) !== null;
}

export async function loadStudyNotePack(
  academicYear: number,
  semester: Semester,
  grade: Grade,
  subjectId: Exclude<SubjectId, 'custom'>,
): Promise<StudyNotePack | null> {
  const cacheKey = `${academicYear}-s${semester}-g${grade}-${subjectId}`;
  if (studyNoteCache.has(cacheKey)) {
    return studyNoteCache.get(cacheKey) ?? null;
  }

  const moduleKey = getModuleKey(academicYear, semester, grade, subjectId);
  if (!moduleKey) {
    studyNoteCache.set(cacheKey, null);
    return null;
  }

  const loader = studyNoteModules[moduleKey];
  const mod = await loader();
  const pack = mod.default;
  studyNoteCache.set(cacheKey, pack);
  return pack;
}

export function findStudyGuideForUnit(
  pack: StudyNotePack | null,
  unitId: string,
): UnitStudyGuide | null {
  if (!pack || !Array.isArray(pack.units)) return null;
  return pack.units.find((u) => u.unitId === unitId) ?? null;
}
