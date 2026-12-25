import type { FsrsCardState, Question, Stage } from '../types/quiz.ts';
import { getMasteryStage, isCardDue } from './fsrs.ts';

export type DiagnosticTagStatus = 'mastered' | 'growing' | 'weak' | 'unseen';

export interface TagDiagnosticSummary {
  tag: string;
  totalQuestions: number;
  wrongCount: number;
  dueCount: number;
  masteredCount: number;
  growingCount: number;
  status: DiagnosticTagStatus;
}

export interface UnitDiagnosticSummary {
  stageId: string;
  title: string;
  stars: number;
  questionCount: number;
  wrongCount: number;
  dueCount: number;
  masteredCount: number;
  needsAttention: boolean;
}

export interface SubjectDiagnosticReport {
  totalQuestions: number;
  masteredCount: number;
  growingCount: number;
  dueCount: number;
  wrongCount: number;
  weakUnits: UnitDiagnosticSummary[];
  tagSummaries: TagDiagnosticSummary[];
}

const CURRICULUM_CODE_RE = /^[A-Za-z]-\d+-\d+$|^[a-z]-[IVX]+-\d+$/i;
const INTERNAL_META_TAG_RE =
  /^(?:g[1-6]|mandarin|math|english|science|social|life|health|art|integrated|hakka|minnan|informatics)$/i;

const TAG_DISPLAY_LABELS: Record<string, string> = {
  'reading-passage': '閱讀理解',
  'experiment-passage': '實驗探究',
  listening: '聽力理解',
};

export function formatKnowledgeTagLabel(tag: string): string {
  const trimmed = tag.trim();
  return TAG_DISPLAY_LABELS[trimmed.toLowerCase()] ?? trimmed;
}

export function isReadableKnowledgeTag(tag: string): boolean {
  const trimmed = tag.trim();
  if (!trimmed) return false;
  if (CURRICULUM_CODE_RE.test(trimmed)) return false;
  if (INTERNAL_META_TAG_RE.test(trimmed)) return false;
  return true;
}

export function buildSubjectDiagnostics(
  stages: Stage[],
  fsrsCards: Record<string, FsrsCardState> | undefined,
  stageStars: Record<string, number>,
  wrongQuestionIds: string[],
  now: Date = new Date(),
  wrongQuestionSnapshots?: Record<string, Question>,
): SubjectDiagnosticReport {
  const wrongSet = new Set(wrongQuestionIds);
  const snapshots = Object.values(wrongQuestionSnapshots ?? {});
  let totalQuestions = 0;
  let masteredCount = 0;
  let growingCount = 0;
  let dueCount = 0;
  let wrongCount = 0;

  const tagMap = new Map<
    string,
    {
      totalQuestions: number;
      wrongCount: number;
      dueCount: number;
      masteredCount: number;
      growingCount: number;
    }
  >();

  const unitSummaries: UnitDiagnosticSummary[] = [];

  for (const stage of stages) {
    const stars = stageStars[stage.id] ?? 0;
    let unitWrong = 0;
    let unitDue = 0;
    let unitMastered = 0;

    const staticIds = new Set(stage.questions.map((q) => q.id));
    const dynamicSnapshotsForStage = snapshots.filter(
      (snap) => !staticIds.has(snap.id) && snap.sourceStageId === stage.id,
    );
    const stageQuestions = [...stage.questions, ...dynamicSnapshotsForStage];

    for (const q of stageQuestions) {
      totalQuestions += 1;
      const card = fsrsCards?.[q.id];
      const isWrong = wrongSet.has(q.id);
      const due = card ? isCardDue(card, now) : isWrong;
      const mastery = card ? getMasteryStage(card) : null;
      const isMastered = mastery?.level === 'mastered';
      const isGrowing = mastery?.level === 'growing';

      if (isWrong) {
        wrongCount += 1;
        unitWrong += 1;
      }
      if (due) {
        dueCount += 1;
        unitDue += 1;
      }
      if (isMastered) {
        masteredCount += 1;
        unitMastered += 1;
      } else if (isGrowing) {
        growingCount += 1;
      }

      const rawTags = Array.isArray(q.tags) ? q.tags : [];
      const readableTags = rawTags.filter(isReadableKnowledgeTag);
      const effectiveTags = readableTags.length > 0 ? readableTags : rawTags;
      const normalizedTags = new Set(
        effectiveTags.map(formatKnowledgeTagLabel).filter(Boolean),
      );

      for (const tag of normalizedTags) {
        const entry = tagMap.get(tag) ?? {
          totalQuestions: 0,
          wrongCount: 0,
          dueCount: 0,
          masteredCount: 0,
          growingCount: 0,
        };
        entry.totalQuestions += 1;
        if (isWrong) entry.wrongCount += 1;
        if (due) entry.dueCount += 1;
        if (isMastered) entry.masteredCount += 1;
        else if (isGrowing) entry.growingCount += 1;
        tagMap.set(tag, entry);
      }
    }

    const needsAttention = unitWrong > 0 || unitDue > 0 || (stars > 0 && stars < 2);
    unitSummaries.push({
      stageId: stage.id,
      title: stage.title,
      stars,
      questionCount: stageQuestions.length,
      wrongCount: unitWrong,
      dueCount: unitDue,
      masteredCount: unitMastered,
      needsAttention,
    });
  }

  const tagSummaries: TagDiagnosticSummary[] = Array.from(tagMap.entries())
    .map(([tag, stats]) => {
      let status: DiagnosticTagStatus = 'unseen';
      const mostlyMastered =
        stats.masteredCount > 0 &&
        stats.masteredCount >= stats.totalQuestions * 0.5;
      if (stats.wrongCount > 0 || (stats.dueCount > 0 && !mostlyMastered)) {
        status = 'weak';
      } else if (mostlyMastered) {
        status = 'mastered';
      } else if (stats.masteredCount > 0 || stats.growingCount > 0) {
        status = 'growing';
      }
      return {
        tag,
        ...stats,
        status,
      };
    })
    .sort((a, b) => {
      const rank: Record<DiagnosticTagStatus, number> = {
        weak: 0,
        growing: 1,
        mastered: 2,
        unseen: 3,
      };
      if (rank[a.status] !== rank[b.status]) {
        return rank[a.status] - rank[b.status];
      }
      const chA = /^第\s*(\d+)\s*章/.exec(a.tag);
      const chB = /^第\s*(\d+)\s*章/.exec(b.tag);
      if (chA && chB) {
        return Number(chA[1]) - Number(chB[1]);
      }
      if (b.wrongCount !== a.wrongCount) return b.wrongCount - a.wrongCount;
      return b.totalQuestions - a.totalQuestions;
    });

  const weakUnits = unitSummaries
    .filter((u) => u.needsAttention)
    .sort((a, b) => b.wrongCount + b.dueCount - (a.wrongCount + a.dueCount));

  return {
    totalQuestions,
    masteredCount,
    growingCount,
    dueCount,
    wrongCount,
    weakUnits,
    tagSummaries,
  };
}
