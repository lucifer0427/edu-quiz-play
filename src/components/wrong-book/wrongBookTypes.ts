import { SUBJECT_META } from '../../data/subjects';
import type {
  FsrsCardState,
  Grade,
  PlayerProgress,
  Question,
  Semester,
  Stage,
  SubjectId,
  WrongReasonTag,
} from '../../types/quiz';
import type { MasteryStageInfo } from '../../utils/fsrs';

export interface WrongBookProps {
  progress: PlayerProgress;
  onRemoveWrongId: (questionId: string) => void;
  onSetWrongReasonTag?: (
    questionId: string,
    tag: WrongReasonTag | undefined,
  ) => void;
  onStartWrongReview: (reviewStage: Stage) => void;
  onOpenLessonForQuestion?: (
    subjectId: SubjectId,
    stageTitle?: string,
    sourceGrade?: Grade,
    sourceSemester?: Semester,
    sourceStageId?: string,
  ) => void;
  onOpenStudyGuideForQuestion?: (
    subjectId: SubjectId,
    stageTitle?: string,
    sourceGrade?: Grade,
    sourceSemester?: Semester,
    sourceStageId?: string,
    tags?: string[],
  ) => void;
}

export interface WrongQuestionItem {
  question: Question;
  subjectId: SubjectId;
  stageTitle?: string;
  sourceGrade?: Grade;
  sourceSemester?: Semester;
  sourceStageId?: string;
  card?: FsrsCardState;
  mistakeCount: number;
  reasonTag?: WrongReasonTag;
  isDue: boolean;
  isMastered: boolean;
  mastery: MasteryStageInfo;
  dueTimestamp: number;
  duplicateCount?: number;
  duplicateIds?: string[];
}

export type FocusFilter = 'all' | 'stubborn' | 'exam';

export interface GardenCounts {
  seeds: number;
  sprouts: number;
  trees: number;
}

export interface StoredWrongBookFilters {
  subjectFilter: SubjectId | 'all';
  focusFilter: FocusFilter;
  reviewCap: number;
}

export const WRONG_BOOK_FILTER_STORAGE_KEY = 'edu_wrongbook_filter_v1';

export const REVIEW_CAP_OPTIONS = [
  { value: 5, label: '日常 5 題' },
  { value: 10, label: '掃雷 10 題' },
  { value: 15, label: '15 題' },
  { value: 999, label: '全部一次清' },
] as const;

export const REASON_TAGS: Array<{ id: WrongReasonTag; label: string }> = [
  { id: 'careless', label: '粗心算錯' },
  { id: 'misread', label: '看錯題意' },
  { id: 'concept', label: '觀念不熟' },
];

export function readStoredWrongBookFilters(): StoredWrongBookFilters {
  const defaults: StoredWrongBookFilters = {
    subjectFilter: 'all',
    focusFilter: 'all',
    reviewCap: 5,
  };
  try {
    const raw = sessionStorage.getItem(WRONG_BOOK_FILTER_STORAGE_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Partial<StoredWrongBookFilters>;
    return {
      subjectFilter: parsed.subjectFilter ?? defaults.subjectFilter,
      focusFilter: parsed.focusFilter ?? defaults.focusFilter,
      reviewCap:
        typeof parsed.reviewCap === 'number' && parsed.reviewCap > 0
          ? parsed.reviewCap
          : defaults.reviewCap,
    };
  } catch {
    return defaults;
  }
}

export function normalizeWrongPrompt(prompt: string): string {
  return prompt
    .replace(/^配合「[^」]+」[^：:]*[：:]\s*/, '')
    .replace(/^【[^】]+】\s*/, '')
    .replace(/^在〈[^〉]+〉[^，：:]*[，：:]\s*/, '')
    .replace(/[\s「」『』《》〈〉（）()，。！？；：、,.!?;:'"`~\-–—]+/g, '')
    .trim();
}

export function buildWrongReviewStage(
  sourceItems: WrongQuestionItem[],
  reviewCap: number,
  effectiveFilter: SubjectId | 'all',
  earlyPractice: boolean,
): Stage | null {
  if (sourceItems.length === 0) return null;
  const seenPrompts = new Set<string>();
  const dedupedItems = sourceItems.filter((item) => {
    const normalized = normalizeWrongPrompt(item.question.prompt);
    if (seenPrompts.has(normalized)) return false;
    seenPrompts.add(normalized);
    return true;
  });
  const effectiveCap = Math.min(dedupedItems.length, reviewCap);
  const reviewQuestions = dedupedItems
    .slice(0, effectiveCap)
    .map((item) => item.question);
  const reviewSubjectId =
    effectiveFilter === 'all' ? 'custom' : effectiveFilter;
  const prefix = earlyPractice ? '提前鞏固' : '今日複習';
  return {
    id: 'wrong-review-stage',
    subjectId: reviewSubjectId,
    title:
      effectiveFilter === 'all'
        ? `${prefix}特訓戰`
        : `${SUBJECT_META[effectiveFilter].shortName}${prefix}戰`,
    description:
      '高效率主動回想複習，答對後記憶樹會自動成長並延長複習間隔！',
    difficulty: 'medium',
    monsterId: 'bookSpirit',
    monsterName: '遺忘曲線魔王',
    monsterHp: reviewQuestions.length * 20,
    questions: reviewQuestions,
  };
}
