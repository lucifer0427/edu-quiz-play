import LZString from 'lz-string';
import type {
  Grade,
  HanziPracticeRecord,
  MapViewMode,
  MonsterId,
  PlayerProgress,
  Question,
  RewardVoucherStatus,
  Semester,
  Stage,
  SubjectId,
  VisualDiagramType,
} from '../types/quiz.ts';
import { migrateWrongIdsToFsrs } from './fsrs.ts';

const VALID_SUBJECT_IDS = new Set<string>([
  'mandarin',
  'math',
  'english',
  'life',
  'science',
  'social',
  'arts',
  'health-pe',
  'integrative',
  'computer',
  'minnan',
  'hakka',
  'custom',
]);

const VALID_MONSTER_IDS = new Set<MonsterId>([
  'slime',
  'mathCube',
  'bookSpirit',
  'parrotKing',
  'treeGuardian',
  'flameDragon',
]);

const VALID_VISUAL_DIAGRAM_TYPES = new Set<VisualDiagramType>([
  'fraction_bar',
  'rect_geometry',
  'clock_face',
  'number_line',
]);

export function isSafeObjectKey(key: string): boolean {
  return (
    typeof key === 'string' &&
    key.trim() !== '' &&
    key !== '__proto__' &&
    key !== 'constructor' &&
    key !== 'prototype'
  );
}

export function createDefaultProgress(): PlayerProgress {
  return {
    schemaVersion: 4,
    nickname: '小勇者',
    selectedAvatarId: 'hero-knight',
    unlockedAvatarIds: ['hero-knight'],
    xp: 0,
    coins: 50,
    stageStars: {},
    wrongQuestionIds: [],
    wrongQuestionSnapshots: {},
    totalCorrect: 0,
    totalAnswered: 0,
    soundEnabled: true,
    focusMode: false,
    speechRateMode: 'normal',
    fsrsCards: {},
    completedLessonIds: [],
    customStages: [],
    selectedView: 'curriculum',
    selectedGrade: 5,
    selectedSemester: 1,
    selectedSubject: 'math',
  };
}

export const DEFAULT_PROGRESS: PlayerProgress = createDefaultProgress();

function normalizeView(value: unknown): MapViewMode {
  return value === 'curriculum' || value === 'classic' ? value : 'curriculum';
}

function normalizeGrade(value: unknown): Grade {
  const n = Number(value);
  return Number.isInteger(n) && n >= 1 && n <= 6 ? (n as Grade) : 5;
}

function normalizeSemester(value: unknown): Semester {
  return value === 1 || value === 2 ? value : 1;
}

function normalizeSubject(value: unknown): SubjectId | 'all' {
  if (value === 'all') return 'all';
  if (typeof value === 'string' && VALID_SUBJECT_IDS.has(value)) {
    return value as SubjectId;
  }
  return 'math';
}

function nonNegativeInt(value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0
    ? Math.floor(value)
    : fallback;
}

function validateVisualDiagram(raw: unknown): Question['visualDiagram'] {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return undefined;
  const obj = raw as { type?: unknown; params?: unknown };
  if (
    typeof obj.type !== 'string' ||
    !VALID_VISUAL_DIAGRAM_TYPES.has(obj.type as VisualDiagramType) ||
    !obj.params ||
    typeof obj.params !== 'object' ||
    Array.isArray(obj.params)
  ) {
    return undefined;
  }
  const safeParams: Record<string, number | string> = {};
  for (const [k, v] of Object.entries(obj.params)) {
    if (!isSafeObjectKey(k)) continue;
    if (typeof v === 'string' || (typeof v === 'number' && Number.isFinite(v))) {
      safeParams[k] = v;
    }
  }
  return {
    type: obj.type as VisualDiagramType,
    params: safeParams,
  };
}

export function validateImportedQuestion(
  raw: unknown,
  fallbackId?: string,
): Question | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const q = raw as Partial<Question>;
  const id =
    typeof q.id === 'string' && q.id.trim() !== '' ? q.id.trim() : fallbackId;
  if (!id || !isSafeObjectKey(id)) return null;
  if (typeof q.prompt !== 'string' || q.prompt.trim() === '') return null;
  if (!Array.isArray(q.options) || q.options.length !== 4) return null;
  const trimmedOpts = q.options.map((opt) =>
    typeof opt === 'string' ? opt.trim() : '',
  );
  if (trimmedOpts.some((opt) => opt === '')) return null;
  if (
    typeof q.answerIndex !== 'number' ||
    !Number.isInteger(q.answerIndex) ||
    q.answerIndex < 0 ||
    q.answerIndex > 3
  ) {
    return null;
  }

  const out: Question = {
    id,
    prompt: q.prompt.trim(),
    options: [
      trimmedOpts[0],
      trimmedOpts[1],
      trimmedOpts[2],
      trimmedOpts[3],
    ],
    answerIndex: q.answerIndex,
    explanation:
      typeof q.explanation === 'string' && q.explanation.trim() !== ''
        ? q.explanation.trim()
        : `正確答案是「${trimmedOpts[q.answerIndex]}」。`,
  };

  if (typeof q.hint === 'string' && q.hint.trim() !== '') {
    out.hint = q.hint.trim();
  }
  if (typeof q.speechText === 'string' && q.speechText.trim() !== '') {
    out.speechText = q.speechText.trim();
  }
  if (typeof q.speechLang === 'string' && q.speechLang.trim() !== '') {
    out.speechLang = q.speechLang.trim();
  }
  if (
    typeof q.imageUrl === 'string' &&
    /^(\.?\/|https:\/\/)/.test(q.imageUrl.trim())
  ) {
    out.imageUrl = q.imageUrl.trim();
  }
  if (
    typeof q.audioUrl === 'string' &&
    /^(audio\/|\.?\/|https:\/\/)/.test(q.audioUrl.trim())
  ) {
    out.audioUrl = q.audioUrl.trim();
  }
  if (
    typeof q.answerAudioUrl === 'string' &&
    /^(audio\/|\.?\/|https:\/\/)/.test(q.answerAudioUrl.trim())
  ) {
    out.answerAudioUrl = q.answerAudioUrl.trim();
  }
  const visualDiagram = validateVisualDiagram(q.visualDiagram);
  if (visualDiagram) out.visualDiagram = visualDiagram;
  if (Array.isArray(q.tags)) {
    const validTags = q.tags.filter(
      (t): t is string => typeof t === 'string' && t.trim() !== '',
    );
    if (validTags.length > 0) out.tags = validTags;
  }
  if (typeof q.subjectId === 'string' && VALID_SUBJECT_IDS.has(q.subjectId)) {
    out.subjectId = q.subjectId as SubjectId;
  }
  if (typeof q.stageTitle === 'string' && q.stageTitle.trim() !== '') {
    out.stageTitle = q.stageTitle.trim();
  }
  if (
    typeof q.sourceGrade === 'number' &&
    Number.isInteger(q.sourceGrade) &&
    q.sourceGrade >= 1 &&
    q.sourceGrade <= 6
  ) {
    out.sourceGrade = q.sourceGrade as Grade;
  }
  if (q.sourceSemester === 1 || q.sourceSemester === 2) {
    out.sourceSemester = q.sourceSemester;
  }
  if (typeof q.sourceStageId === 'string' && q.sourceStageId.trim() !== '') {
    out.sourceStageId = q.sourceStageId.trim();
  }
  return out;
}

function validateImportedCustomStage(raw: unknown): Stage | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const st = raw as Partial<Stage>;
  if (typeof st.title !== 'string' || st.title.trim() === '') return null;
  if (!Array.isArray(st.questions) || st.questions.length === 0) return null;

  const validQuestions: Question[] = [];
  st.questions.forEach((q, idx) => {
    const validated = validateImportedQuestion(q, `custom-q-${idx + 1}`);
    if (validated) validQuestions.push(validated);
  });
  if (validQuestions.length === 0) return null;

  const id =
    typeof st.id === 'string' &&
    st.id.trim() !== '' &&
    isSafeObjectKey(st.id.trim())
      ? st.id.trim()
      : `custom-stage-${Date.now()}`;
  const monsterId: MonsterId =
    typeof st.monsterId === 'string' &&
    VALID_MONSTER_IDS.has(st.monsterId as MonsterId)
      ? (st.monsterId as MonsterId)
      : 'slime';

  return {
    id,
    subjectId: 'custom',
    title: st.title.trim().slice(0, 60),
    description:
      typeof st.description === 'string' && st.description.trim() !== ''
        ? st.description.trim()
        : '自訂測驗關卡',
    difficulty:
      st.difficulty === 'medium' || st.difficulty === 'hard'
        ? st.difficulty
        : 'easy',
    monsterId,
    monsterName:
      typeof st.monsterName === 'string' && st.monsterName.trim() !== ''
        ? st.monsterName.trim()
        : '自訂題庫史萊姆',
    monsterHp:
      typeof st.monsterHp === 'number' &&
      Number.isFinite(st.monsterHp) &&
      st.monsterHp > 0
        ? Math.floor(st.monsterHp)
        : Math.max(100, validQuestions.length * 20),
    questions: validQuestions,
  };
}

export function normalizeProgress(
  parsed: Partial<PlayerProgress>,
): PlayerProgress {
  const defaults = createDefaultProgress();

  const wrongQuestionIds = Array.isArray(parsed.wrongQuestionIds)
    ? Array.from(
        new Set(
          parsed.wrongQuestionIds.filter(
            (id): id is string =>
              typeof id === 'string' && isSafeObjectKey(id),
          ),
        ),
      )
    : [];
  const fsrsCards = migrateWrongIdsToFsrs(wrongQuestionIds, parsed.fsrsCards);
  const completedLessonIds = Array.isArray(parsed.completedLessonIds)
    ? Array.from(
        new Set(
          parsed.completedLessonIds.filter(
            (id): id is string =>
              typeof id === 'string' && isSafeObjectKey(id),
          ),
        ),
      )
    : [];
  const readStudyGuideUnitIds = Array.isArray(parsed.readStudyGuideUnitIds)
    ? Array.from(
        new Set(
          parsed.readStudyGuideUnitIds.filter(
            (id): id is string =>
              typeof id === 'string' && isSafeObjectKey(id),
          ),
        ),
      )
    : [];
  const studyGuideReadAt: Record<string, string> = {};
  if (
    parsed.studyGuideReadAt &&
    typeof parsed.studyGuideReadAt === 'object' &&
    !Array.isArray(parsed.studyGuideReadAt)
  ) {
    for (const [k, v] of Object.entries(parsed.studyGuideReadAt)) {
      if (isSafeObjectKey(k) && typeof v === 'string' && v.trim() !== '') {
        studyGuideReadAt[k] = v;
      }
    }
  }

  const unlockedAvatarIdsRaw = Array.isArray(parsed.unlockedAvatarIds)
    ? Array.from(
        new Set(
          parsed.unlockedAvatarIds.filter(
            (id): id is string =>
              typeof id === 'string' && isSafeObjectKey(id),
          ),
        ),
      )
    : [];
  const unlockedAvatarIds =
    unlockedAvatarIdsRaw.length > 0
      ? unlockedAvatarIdsRaw
      : defaults.unlockedAvatarIds;

  const totalCorrect = nonNegativeInt(parsed.totalCorrect, defaults.totalCorrect);
  const totalAnswered = Math.max(
    totalCorrect,
    nonNegativeInt(parsed.totalAnswered, defaults.totalAnswered),
  );

  const stageStars: Record<string, number> = {};
  if (
    parsed.stageStars &&
    typeof parsed.stageStars === 'object' &&
    !Array.isArray(parsed.stageStars)
  ) {
    for (const [k, v] of Object.entries(parsed.stageStars)) {
      if (
        isSafeObjectKey(k) &&
        typeof v === 'number' &&
        Number.isFinite(v) &&
        v >= 0
      ) {
        stageStars[k] = Math.min(3, Math.floor(v));
      }
    }
  }

  const wrongQuestionSnapshots: Record<string, Question> = {};
  if (
    parsed.wrongQuestionSnapshots &&
    typeof parsed.wrongQuestionSnapshots === 'object' &&
    !Array.isArray(parsed.wrongQuestionSnapshots)
  ) {
    for (const [k, v] of Object.entries(parsed.wrongQuestionSnapshots)) {
      if (!isSafeObjectKey(k)) continue;
      const validQ = validateImportedQuestion(v, k);
      if (validQ) wrongQuestionSnapshots[k] = validQ;
    }
  }

  let practicedHanzi: Record<string, HanziPracticeRecord> | undefined;
  if (
    parsed.practicedHanzi &&
    typeof parsed.practicedHanzi === 'object' &&
    !Array.isArray(parsed.practicedHanzi)
  ) {
    const entries: Array<[string, HanziPracticeRecord]> = [];
    for (const [k, v] of Object.entries(parsed.practicedHanzi)) {
      if (
        !isSafeObjectKey(k) ||
        !v ||
        typeof v !== 'object' ||
        Array.isArray(v)
      ) {
        continue;
      }
      const rec = v as Partial<HanziPracticeRecord>;
      if (
        typeof rec.count === 'number' &&
        Number.isFinite(rec.count) &&
        rec.count >= 1
      ) {
        const clean: HanziPracticeRecord = { count: Math.floor(rec.count) };
        if (typeof rec.masteredAt === 'string' && rec.masteredAt.trim() !== '') {
          clean.masteredAt = rec.masteredAt;
        }
        entries.push([k, clean]);
      }
    }
    if (entries.length > 0) practicedHanzi = Object.fromEntries(entries);
  }

  const customStages: Stage[] = Array.isArray(parsed.customStages)
    ? parsed.customStages
        .map(validateImportedCustomStage)
        .filter((s): s is Stage => s !== null)
    : [];

  return {
    schemaVersion: 4,
    nickname:
      typeof parsed.nickname === 'string' && parsed.nickname.trim() !== ''
        ? parsed.nickname.trim().slice(0, 20)
        : defaults.nickname,
    selectedAvatarId:
      typeof parsed.selectedAvatarId === 'string' &&
      parsed.selectedAvatarId.trim() !== ''
        ? parsed.selectedAvatarId
        : defaults.selectedAvatarId,
    xp: nonNegativeInt(parsed.xp, defaults.xp),
    coins: nonNegativeInt(parsed.coins, defaults.coins),
    totalCorrect,
    totalAnswered,
    totalRepairedCount: nonNegativeInt(parsed.totalRepairedCount, 0),
    soundEnabled:
      typeof parsed.soundEnabled === 'boolean'
        ? parsed.soundEnabled
        : defaults.soundEnabled,
    focusMode:
      typeof parsed.focusMode === 'boolean' ? parsed.focusMode : false,
    speechRateMode: parsed.speechRateMode === 'slow' ? 'slow' : 'normal',
    autoReadQuestion:
      typeof parsed.autoReadQuestion === 'boolean'
        ? parsed.autoReadQuestion
        : undefined,
    lowerGradeNudgeDismissed:
      typeof parsed.lowerGradeNudgeDismissed === 'boolean'
        ? parsed.lowerGradeNudgeDismissed
        : false,
    streakGraceUsedWeek:
      typeof parsed.streakGraceUsedWeek === 'string'
        ? parsed.streakGraceUsedWeek
        : undefined,
    streakGraceDate:
      typeof parsed.streakGraceDate === 'string' &&
      /^\d{4}-\d{2}-\d{2}$/.test(parsed.streakGraceDate)
        ? parsed.streakGraceDate
        : undefined,
    unlockedAvatarIds,
    stageStars,
    wrongQuestionIds,
    wrongQuestionSnapshots,
    wrongMistakeCounts:
      parsed.wrongMistakeCounts &&
      typeof parsed.wrongMistakeCounts === 'object' &&
      !Array.isArray(parsed.wrongMistakeCounts)
        ? Object.fromEntries(
            Object.entries(parsed.wrongMistakeCounts)
              .filter(
                ([k, v]) =>
                  isSafeObjectKey(k) &&
                  typeof v === 'number' &&
                  Number.isFinite(v) &&
                  v >= 1,
              )
              .map(([k, v]) => [k, Math.floor(v)]),
          )
        : undefined,
    wrongReasonTags:
      parsed.wrongReasonTags &&
      typeof parsed.wrongReasonTags === 'object' &&
      !Array.isArray(parsed.wrongReasonTags)
        ? Object.fromEntries(
            Object.entries(parsed.wrongReasonTags).filter(
              ([k, v]) =>
                isSafeObjectKey(k) &&
                (v === 'careless' || v === 'misread' || v === 'concept'),
            ),
          )
        : undefined,
    fsrsCards,
    completedLessonIds,
    readStudyGuideUnitIds,
    studyGuideReadAt,
    practicedHanzi,
    unlockedBadgeIds: Array.isArray(parsed.unlockedBadgeIds)
      ? Array.from(
          new Set(
            parsed.unlockedBadgeIds.filter(
              (id): id is string =>
                typeof id === 'string' && isSafeObjectKey(id),
            ),
          ),
        )
      : undefined,
    familyRewards: Array.isArray(parsed.familyRewards)
      ? parsed.familyRewards
          .filter(
            (item) =>
              item &&
              typeof item === 'object' &&
              !Array.isArray(item) &&
              typeof item.id === 'string' &&
              item.id.trim() !== '' &&
              typeof item.title === 'string' &&
              item.title.trim() !== '' &&
              typeof item.costCoins === 'number' &&
              Number.isFinite(item.costCoins) &&
              item.costCoins > 0,
          )
          .map((item) => ({
            id: item.id.trim(),
            title: item.title.trim().slice(0, 40),
            costCoins: Math.floor(item.costCoins),
            emoji:
              typeof item.emoji === 'string' && item.emoji.trim() !== ''
                ? item.emoji.trim()
                : '🎁',
            weeklyLimit:
              typeof item.weeklyLimit === 'number' &&
              Number.isInteger(item.weeklyLimit) &&
              item.weeklyLimit >= 1
                ? item.weeklyLimit
                : undefined,
            enabled: typeof item.enabled === 'boolean' ? item.enabled : undefined,
          }))
      : undefined,
    redeemedRewards: Array.isArray(parsed.redeemedRewards)
      ? parsed.redeemedRewards
          .filter(
            (item) =>
              item &&
              typeof item === 'object' &&
              !Array.isArray(item) &&
              typeof item.id === 'string' &&
              item.id.trim() !== '' &&
              typeof item.title === 'string' &&
              item.title.trim() !== '',
          )
          .map((item) => {
            const rawStatus = item.status;
            const status: RewardVoucherStatus | undefined =
              rawStatus === 'PENDING_PARENT' ||
              rawStatus === 'FULFILLED' ||
              rawStatus === 'REFUNDED'
                ? rawStatus
                : undefined;
            return {
              id: item.id.trim(),
              rewardId:
                typeof item.rewardId === 'string' ? item.rewardId.trim() : item.id.trim(),
              title: item.title.trim(),
              emoji:
                typeof item.emoji === 'string' && item.emoji.trim() !== ''
                  ? item.emoji.trim()
                  : '🎁',
              costCoins: nonNegativeInt(item.costCoins, 0),
              redeemedAt:
                typeof item.redeemedAt === 'string'
                  ? item.redeemedAt
                  : new Date(0).toISOString(),
              used: Boolean(item.used),
              status,
              fulfilledAt: typeof item.fulfilledAt === 'string' ? item.fulfilledAt : undefined,
              refundedAt: typeof item.refundedAt === 'string' ? item.refundedAt : undefined,
              profileId: typeof item.profileId === 'string' ? item.profileId : undefined,
            };
          })
      : undefined,
    parentPin:
      typeof parsed.parentPin === 'string' && /^\d{4}$/.test(parsed.parentPin)
        ? parsed.parentPin
        : undefined,
    customStages,
    selectedView: normalizeView(parsed.selectedView),
    selectedGrade: normalizeGrade(parsed.selectedGrade),
    selectedSemester: normalizeSemester(parsed.selectedSemester),
    selectedSubject: normalizeSubject(parsed.selectedSubject),
    dailyGoalQuestions:
      typeof parsed.dailyGoalQuestions === 'number' &&
      Number.isFinite(parsed.dailyGoalQuestions) &&
      parsed.dailyGoalQuestions >= 1
        ? Math.floor(parsed.dailyGoalQuestions)
        : undefined,
    studyStreakDays:
      typeof parsed.studyStreakDays === 'number' &&
      Number.isFinite(parsed.studyStreakDays) &&
      parsed.studyStreakDays >= 0
        ? Math.floor(parsed.studyStreakDays)
        : undefined,
    lastStudyDate:
      typeof parsed.lastStudyDate === 'string' &&
      /^\d{4}-\d{2}-\d{2}$/.test(parsed.lastStudyDate)
        ? parsed.lastStudyDate
        : undefined,
    defaultGrade:
      parsed.defaultGrade !== undefined
        ? normalizeGrade(parsed.defaultGrade)
        : undefined,
    eyeCareEnabled:
      typeof parsed.eyeCareEnabled === 'boolean' ? parsed.eyeCareEnabled : true,
    showZhuyin:
      typeof parsed.showZhuyin === 'boolean' ? parsed.showZhuyin : undefined,
    lowerGradeSimpleHome:
      typeof parsed.lowerGradeSimpleHome === 'boolean'
        ? parsed.lowerGradeSimpleHome
        : undefined,
    lastExportedAt:
      typeof parsed.lastExportedAt === 'string' &&
      !Number.isNaN(Date.parse(parsed.lastExportedAt))
        ? parsed.lastExportedAt
        : undefined,
    answeredSinceBackup:
      typeof parsed.answeredSinceBackup === 'number' &&
      Number.isInteger(parsed.answeredSinceBackup) &&
      parsed.answeredSinceBackup >= 0
        ? parsed.answeredSinceBackup
        : undefined,
    customHanziLists: Array.isArray(parsed.customHanziLists)
      ? parsed.customHanziLists
          .filter(
            (item) =>
              item &&
              typeof item === 'object' &&
              !Array.isArray(item) &&
              typeof item.id === 'string' &&
              item.id.trim() !== '' &&
              typeof item.title === 'string' &&
              item.title.trim() !== '' &&
              Array.isArray(item.chars),
          )
          .map((item) => ({
            id: item.id.trim(),
            title: item.title.trim().slice(0, 40),
            chars: item.chars.filter(
              (c): c is string => typeof c === 'string' && c.trim() !== '',
            ),
            createdAt:
              typeof item.createdAt === 'string'
                ? item.createdAt
                : new Date(0).toISOString(),
          }))
          .filter((item) => item.chars.length > 0)
      : undefined,
    examPlan:
      parsed.examPlan &&
      typeof parsed.examPlan === 'object' &&
      !Array.isArray(parsed.examPlan) &&
      typeof parsed.examPlan.title === 'string' &&
      typeof parsed.examPlan.examDate === 'string' &&
      /^\d{4}-\d{2}-\d{2}$/.test(parsed.examPlan.examDate) &&
      Array.isArray(parsed.examPlan.subjectIds)
        ? {
            title: parsed.examPlan.title.trim().slice(0, 40) || '段考衝刺計畫',
            examDate: parsed.examPlan.examDate,
            grade:
              parsed.examPlan.grade !== undefined
                ? normalizeGrade(parsed.examPlan.grade)
                : undefined,
            semester:
              parsed.examPlan.semester === 1 || parsed.examPlan.semester === 2
                ? parsed.examPlan.semester
                : undefined,
            preset:
              parsed.examPlan.preset === 'midterm' ||
              parsed.examPlan.preset === 'final' ||
              parsed.examPlan.preset === 'all' ||
              parsed.examPlan.preset === 'custom'
                ? parsed.examPlan.preset
                : undefined,
            subjectIds: parsed.examPlan.subjectIds.filter(
              (s): s is SubjectId =>
                typeof s === 'string' && VALID_SUBJECT_IDS.has(s),
            ),
            stageIdsBySubject:
              parsed.examPlan.stageIdsBySubject &&
              typeof parsed.examPlan.stageIdsBySubject === 'object' &&
              !Array.isArray(parsed.examPlan.stageIdsBySubject)
                ? Object.fromEntries(
                    Object.entries(parsed.examPlan.stageIdsBySubject)
                      .filter(
                        ([k, v]) =>
                          isSafeObjectKey(k) &&
                          VALID_SUBJECT_IDS.has(k) &&
                          Array.isArray(v),
                      )
                      .map(([k, v]) => [
                        k,
                        v.filter(
                          (id): id is string =>
                            typeof id === 'string' && isSafeObjectKey(id),
                        ),
                      ]),
                  )
                : undefined,
          }
        : undefined,
    mockExamHistory: Array.isArray(parsed.mockExamHistory)
      ? parsed.mockExamHistory
          .filter(
            (r) =>
              r &&
              typeof r === 'object' &&
              !Array.isArray(r) &&
              typeof r.id === 'string' &&
              typeof r.takenAt === 'string' &&
              typeof r.score === 'number' &&
              Number.isFinite(r.score) &&
              typeof r.totalCount === 'number' &&
              Number.isFinite(r.totalCount) &&
              r.totalCount > 0,
          )
          .slice(0, 30)
          .map((r) => ({
            id: r.id,
            takenAt: r.takenAt,
            grade: normalizeGrade(r.grade),
            semester: normalizeSemester(r.semester),
            subjectId: VALID_SUBJECT_IDS.has(r.subjectId)
              ? r.subjectId
              : 'custom',
            title:
              typeof r.title === 'string' && r.title.trim() !== ''
                ? r.title.trim()
                : '模擬考',
            score: Math.max(0, Math.min(100, Math.round(r.score))),
            correctCount: nonNegativeInt(r.correctCount, 0),
            totalCount: Math.max(1, Math.floor(r.totalCount)),
            durationSec: nonNegativeInt(r.durationSec, 1),
            timeLimitSec:
              typeof r.timeLimitSec === 'number' &&
              Number.isFinite(r.timeLimitSec) &&
              r.timeLimitSec > 0
                ? Math.floor(r.timeLimitSec)
                : undefined,
            unitBreakdown: Array.isArray(r.unitBreakdown)
              ? r.unitBreakdown
                  .filter(
                    (u) =>
                      u &&
                      typeof u === 'object' &&
                      !Array.isArray(u) &&
                      typeof u.stageTitle === 'string' &&
                      typeof u.total === 'number' &&
                      Number.isFinite(u.total) &&
                      u.total > 0,
                  )
                  .map((u) => ({
                    stageTitle: u.stageTitle,
                    correct: nonNegativeInt(u.correct, 0),
                    total: Math.max(1, Math.floor(u.total)),
                  }))
              : [],
          }))
      : undefined,
    dailyActivity:
      parsed.dailyActivity &&
      typeof parsed.dailyActivity === 'object' &&
      !Array.isArray(parsed.dailyActivity) &&
      typeof parsed.dailyActivity.date === 'string' &&
      /^\d{4}-\d{2}-\d{2}$/.test(parsed.dailyActivity.date)
        ? {
            date: parsed.dailyActivity.date,
            answeredCount: nonNegativeInt(
              parsed.dailyActivity.answeredCount,
              0,
            ),
            lessonsCompleted: nonNegativeInt(
              parsed.dailyActivity.lessonsCompleted,
              0,
            ),
            reviewsCompleted: nonNegativeInt(
              parsed.dailyActivity.reviewsCompleted,
              0,
            ),
            ...(typeof parsed.dailyActivity.reviewedQuestionsCount === 'number'
              ? {
                  reviewedQuestionsCount: nonNegativeInt(
                    parsed.dailyActivity.reviewedQuestionsCount,
                    0,
                  ),
                }
              : {}),
          }
        : undefined,
    dailyHistory:
      parsed.dailyHistory &&
      typeof parsed.dailyHistory === 'object' &&
      !Array.isArray(parsed.dailyHistory)
        ? (() => {
            const entries: Array<
              [string, { answered: number; correct: number; studied?: boolean }]
            > = [];
            for (const [k, v] of Object.entries(parsed.dailyHistory)) {
              if (
                !isSafeObjectKey(k) ||
                !/^\d{4}-\d{2}-\d{2}$/.test(k) ||
                !v ||
                typeof v !== 'object' ||
                Array.isArray(v)
              ) {
                continue;
              }
              const rec = v as {
                answered?: unknown;
                correct?: unknown;
                studied?: unknown;
              };
              const entry: {
                answered: number;
                correct: number;
                studied?: boolean;
              } = {
                answered: nonNegativeInt(rec.answered, 0),
                correct: nonNegativeInt(rec.correct, 0),
              };
              if (rec.studied === true) {
                entry.studied = true;
              }
              entries.push([k, entry]);
            }
            return entries.length > 0 ? Object.fromEntries(entries) : undefined;
          })()
        : undefined,
    unlockedCosmeticIds: Array.isArray(parsed.unlockedCosmeticIds)
      ? Array.from(
          new Set(
            parsed.unlockedCosmeticIds.filter(
              (id): id is string =>
                typeof id === 'string' && isSafeObjectKey(id),
            ),
          ),
        )
      : undefined,
    equippedCosmetics:
      parsed.equippedCosmetics &&
      typeof parsed.equippedCosmetics === 'object' &&
      !Array.isArray(parsed.equippedCosmetics)
        ? {
            ...(typeof parsed.equippedCosmetics.hat === 'string' &&
            isSafeObjectKey(parsed.equippedCosmetics.hat)
              ? { hat: parsed.equippedCosmetics.hat }
              : {}),
            ...(typeof parsed.equippedCosmetics.glasses === 'string' &&
            isSafeObjectKey(parsed.equippedCosmetics.glasses)
              ? { glasses: parsed.equippedCosmetics.glasses }
              : {}),
            ...(typeof parsed.equippedCosmetics.outfit === 'string' &&
            isSafeObjectKey(parsed.equippedCosmetics.outfit)
              ? { outfit: parsed.equippedCosmetics.outfit }
              : {}),
            ...(typeof parsed.equippedCosmetics.backdrop === 'string' &&
            isSafeObjectKey(parsed.equippedCosmetics.backdrop)
              ? { backdrop: parsed.equippedCosmetics.backdrop }
              : {}),
          }
        : undefined,
    unlockedMapThemeIds: Array.isArray(parsed.unlockedMapThemeIds)
      ? Array.from(
          new Set(
            parsed.unlockedMapThemeIds.filter(
              (id): id is string =>
                typeof id === 'string' && isSafeObjectKey(id),
            ),
          ),
        )
      : undefined,
    selectedMapThemeId:
      typeof parsed.selectedMapThemeId === 'string' &&
      isSafeObjectKey(parsed.selectedMapThemeId)
        ? parsed.selectedMapThemeId
        : undefined,
    makeupCardCount:
      typeof parsed.makeupCardCount === 'number'
        ? nonNegativeInt(parsed.makeupCardCount, 0)
        : undefined,
    analysisCardCount:
      typeof parsed.analysisCardCount === 'number'
        ? nonNegativeInt(parsed.analysisCardCount, 0)
        : undefined,
    claimedDailyTaskIds:
      parsed.claimedDailyTaskIds &&
      typeof parsed.claimedDailyTaskIds === 'object' &&
      !Array.isArray(parsed.claimedDailyTaskIds)
        ? (() => {
            const entries: Array<[string, string[]]> = [];
            for (const [dateKey, list] of Object.entries(
              parsed.claimedDailyTaskIds,
            )) {
              if (
                !isSafeObjectKey(dateKey) ||
                !/^\d{4}-\d{2}-\d{2}$/.test(dateKey) ||
                !Array.isArray(list)
              ) {
                continue;
              }
              const valid = Array.from(
                new Set(
                  list.filter(
                    (id): id is string =>
                      typeof id === 'string' && isSafeObjectKey(id),
                  ),
                ),
              );
              if (valid.length > 0) entries.push([dateKey, valid]);
            }
            return entries.length > 0 ? Object.fromEntries(entries) : undefined;
          })()
        : undefined,
    makeupCheckinDates: Array.isArray(parsed.makeupCheckinDates)
      ? Array.from(
          new Set(
            parsed.makeupCheckinDates.filter(
              (d): d is string =>
                typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d),
            ),
          ),
        )
      : undefined,
    petState:
      parsed.petState &&
      typeof parsed.petState === 'object' &&
      !Array.isArray(parsed.petState) &&
      typeof parsed.petState.name === 'string' &&
      ['egg', 'baby', 'junior', 'evolved'].includes(parsed.petState.stage)
        ? {
            name: parsed.petState.name.slice(0, 20),
            stage: parsed.petState.stage,
            exp: nonNegativeInt(parsed.petState.exp, 0),
            fedCount: nonNegativeInt(parsed.petState.fedCount, 0),
            ...(typeof parsed.petState.lastFedAt === 'string' &&
            !Number.isNaN(Date.parse(parsed.petState.lastFedAt))
              ? { lastFedAt: parsed.petState.lastFedAt }
              : {}),
          }
        : undefined,
    duoGamesPlayed:
      typeof parsed.duoGamesPlayed === 'number'
        ? nonNegativeInt(parsed.duoGamesPlayed, 0)
        : undefined,
    duoWinsCount:
      typeof parsed.duoWinsCount === 'number'
        ? nonNegativeInt(parsed.duoWinsCount, 0)
        : undefined,
    perfectStageCount:
      typeof parsed.perfectStageCount === 'number'
        ? nonNegativeInt(parsed.perfectStageCount, 0)
        : undefined,
    dailyGoalMinutes:
      typeof parsed.dailyGoalMinutes === 'number' &&
      Number.isFinite(parsed.dailyGoalMinutes) &&
      parsed.dailyGoalMinutes > 0
        ? Math.floor(parsed.dailyGoalMinutes)
        : undefined,
    eyeCareIntervalMinutes:
      parsed.eyeCareIntervalMinutes === 15 ||
      parsed.eyeCareIntervalMinutes === 20 ||
      parsed.eyeCareIntervalMinutes === 25 ||
      parsed.eyeCareIntervalMinutes === 30
        ? parsed.eyeCareIntervalMinutes
        : undefined,
    fontScale:
      parsed.fontScale === 'sm' ||
      parsed.fontScale === 'md' ||
      parsed.fontScale === 'lg'
        ? parsed.fontScale
        : undefined,
    highContrastFeedback:
      typeof parsed.highContrastFeedback === 'boolean'
        ? parsed.highContrastFeedback
        : undefined,
    roundedFont:
      typeof parsed.roundedFont === 'boolean' ? parsed.roundedFont : undefined,
    unlockedStoryPanelIds: Array.isArray(parsed.unlockedStoryPanelIds)
      ? Array.from(
          new Set(
            parsed.unlockedStoryPanelIds.filter(
              (id): id is string =>
                typeof id === 'string' && isSafeObjectKey(id),
            ),
          ),
        )
      : undefined,
    collectedTriviaIds: Array.isArray(parsed.collectedTriviaIds)
      ? Array.from(
          new Set(
            parsed.collectedTriviaIds.filter(
              (id): id is string =>
                typeof id === 'string' && isSafeObjectKey(id),
            ),
          ),
        )
      : undefined,
    lastTriviaRewardDate:
      typeof parsed.lastTriviaRewardDate === 'string' &&
      /^\d{4}-\d{2}-\d{2}$/.test(parsed.lastTriviaRewardDate)
        ? parsed.lastTriviaRewardDate
        : undefined,
    preferredHomeMode:
      parsed.preferredHomeMode === 'adventure' ||
      parsed.preferredHomeMode === 'study'
        ? parsed.preferredHomeMode
        : undefined,
    purifiedMonsterIds: Array.isArray(parsed.purifiedMonsterIds)
      ? Array.from(
          new Set(
            parsed.purifiedMonsterIds.filter(
              (id): id is string =>
                typeof id === 'string' && isSafeObjectKey(id),
            ),
          ),
        )
      : undefined,
    activeAdventureRun: validateImportedAdventureRun(parsed.activeAdventureRun),
    bountyClearedCount: nonNegativeInt(parsed.bountyClearedCount, 0),
    unlockedWeeklyBossIds: Array.isArray(parsed.unlockedWeeklyBossIds)
      ? Array.from(
          new Set(
            parsed.unlockedWeeklyBossIds.filter(
              (id): id is string =>
                typeof id === 'string' && isSafeObjectKey(id),
            ),
          ),
        )
      : undefined,
  };
}

const VALID_ADVENTURE_NODE_TYPES = new Set([
  'monument',
  'battle',
  'puzzle_chest',
  'event',
  'campfire',
  'boss',
]);
const VALID_ADVENTURE_BUFFS = new Set([
  'armor_break_2x',
  'bonus_coins_15',
  'campfire_shield_2',
]);

function validateImportedAdventureRun(
  raw: unknown,
): PlayerProgress['activeAdventureRun'] {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return undefined;
  const obj = raw as Record<string, unknown>;
  if (
    typeof obj.stageId !== 'string' ||
    !isSafeObjectKey(obj.stageId) ||
    !Array.isArray(obj.nodes) ||
    obj.nodes.length === 0 ||
    obj.nodes.length > 10
  ) {
    return undefined;
  }
  const nodes = [];
  for (let i = 0; i < obj.nodes.length; i += 1) {
    const n = obj.nodes[i] as Record<string, unknown> | null;
    if (
      !n ||
      typeof n !== 'object' ||
      typeof n.type !== 'string' ||
      !VALID_ADVENTURE_NODE_TYPES.has(n.type) ||
      typeof n.label !== 'string' ||
      typeof n.description !== 'string'
    ) {
      return undefined;
    }
    nodes.push({
      index: i,
      type: n.type as NonNullable<PlayerProgress['activeAdventureRun']>['nodes'][number]['type'],
      label: n.label.slice(0, 40),
      description: n.description.slice(0, 120),
      cleared: Boolean(n.cleared),
      unlocked: Boolean(n.unlocked),
      questionOffset:
        typeof n.questionOffset === 'number' && Number.isFinite(n.questionOffset) && n.questionOffset >= 0
          ? Math.floor(n.questionOffset)
          : undefined,
      questionCount:
        typeof n.questionCount === 'number' && Number.isFinite(n.questionCount) && n.questionCount >= 1
          ? Math.min(50, Math.floor(n.questionCount))
          : undefined,
      eventId: typeof n.eventId === 'string' && isSafeObjectKey(n.eventId) ? n.eventId : undefined,
      triviaCardId:
        typeof n.triviaCardId === 'string' && isSafeObjectKey(n.triviaCardId)
          ? n.triviaCardId
          : undefined,
    });
  }
  const maxHearts = Math.max(1, Math.min(5, nonNegativeInt(obj.maxHearts, 3)));
  const hearts = Math.max(1, Math.min(maxHearts, nonNegativeInt(obj.hearts, maxHearts)));
  const shield = Math.min(2, nonNegativeInt(obj.shield, 0));
  const buffs = Array.isArray(obj.buffs)
    ? Array.from(
        new Set(
          obj.buffs.filter(
            (b): b is NonNullable<PlayerProgress['activeAdventureRun']>['buffs'][number] =>
              typeof b === 'string' && VALID_ADVENTURE_BUFFS.has(b),
          ),
        ),
      )
    : [];
  return {
    runId:
      typeof obj.runId === 'string' && obj.runId.trim() !== ''
        ? obj.runId.slice(0, 80)
        : `run-${obj.stageId}`,
    stageId: obj.stageId,
    stageTitle:
      typeof obj.stageTitle === 'string' ? obj.stageTitle.slice(0, 60) : obj.stageId,
    seed: typeof obj.seed === 'number' && Number.isFinite(obj.seed) ? Math.floor(Math.abs(obj.seed)) : 0,
    currentNodeIndex: Math.min(nodes.length - 1, nonNegativeInt(obj.currentNodeIndex, 0)),
    nodes,
    hearts,
    maxHearts,
    shield,
    buffs,
    coinsEarned: Math.min(999, nonNegativeInt(obj.coinsEarned, 0)),
    startedAt:
      typeof obj.startedAt === 'string' && !Number.isNaN(Date.parse(obj.startedAt))
        ? obj.startedAt
        : new Date().toISOString(),
    completed: Boolean(obj.completed),
  };
}

export type ImportProgressResult =
  | { ok: true; progress: PlayerProgress }
  | { ok: false; error: string };

/**
 * 解析並驗證匯入的學習紀錄 JSON（同時相容 exportProgressJson 外層格式與舊版 v2 格式）。
 */
export function parseImportedProgressJson(
  rawText: string,
): ImportProgressResult {
  if (!rawText || !rawText.trim()) {
    return { ok: false, error: '匯入的檔案內容是空的。' };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    return {
      ok: false,
      error: 'JSON 格式不正確，請確認選擇的是學習紀錄備份檔。',
    };
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return { ok: false, error: '檔案結構無效，無法解析學習紀錄。' };
  }

  const wrapper = parsed as { progress?: unknown };
  const candidateRaw =
    wrapper.progress && typeof wrapper.progress === 'object'
      ? wrapper.progress
      : parsed;

  if (
    !candidateRaw ||
    typeof candidateRaw !== 'object' ||
    Array.isArray(candidateRaw)
  ) {
    return { ok: false, error: '檔案中找不到有效的 progress 學習紀錄物件。' };
  }

  const candidate = candidateRaw as Partial<PlayerProgress>;
  if (
    typeof candidate.nickname !== 'string' ||
    typeof candidate.xp !== 'number' ||
    !Number.isFinite(candidate.xp) ||
    typeof candidate.coins !== 'number' ||
    !Number.isFinite(candidate.coins)
  ) {
    return {
      ok: false,
      error: '檔案缺少學習紀錄必要欄位（nickname / xp / coins），無法匯入。',
    };
  }

  return {
    ok: true,
    progress: normalizeProgress(candidate),
  };
}

const SYNC_CODE_PREFIX_V1 = 'EQP1:';
const SYNC_CODE_PREFIX_V2 = 'EQP2:';
export const QR_SAFE_MAX_BYTES = 2200;

export function encodeProgressSyncCode(progress: PlayerProgress): string {
  const json = JSON.stringify({
    exportedAt: new Date().toISOString(),
    progress,
  });
  return `${SYNC_CODE_PREFIX_V2}${LZString.compressToEncodedURIComponent(json)}`;
}

/**
 * 產生適合靜態 QR Code 傳輸的精簡壓縮同步碼（略去大型錯題題幹快照，完整保留星數、FSRS、金幣、徽章、進度與獎勵券）。
 */
export function encodeCompactSyncCode(progress: PlayerProgress): string {
  const compact: PlayerProgress = {
    ...progress,
    wrongQuestionSnapshots: undefined,
    mockExamHistory: progress.mockExamHistory?.slice(0, 5),
    customStages: progress.customStages?.slice(0, 3),
  };
  return encodeProgressSyncCode(compact);
}

export function decodeProgressSyncCode(code: string): ImportProgressResult {
  const trimmed = code.trim();
  if (!trimmed) {
    return { ok: false, error: '請先貼上同步碼。' };
  }
  if (trimmed.startsWith(SYNC_CODE_PREFIX_V2)) {
    try {
      const payload = trimmed.slice(SYNC_CODE_PREFIX_V2.length).replace(/\s+/g, '');
      const json = LZString.decompressFromEncodedURIComponent(payload);
      if (!json) {
        return { ok: false, error: '壓縮同步碼無法解壓縮，請確認是否複製完整。' };
      }
      return parseImportedProgressJson(json);
    } catch {
      return { ok: false, error: '同步碼格式無效或已損毀，請重新複製。' };
    }
  }
  if (!trimmed.startsWith(SYNC_CODE_PREFIX_V1)) {
    return parseImportedProgressJson(trimmed);
  }
  try {
    const b64 = trimmed.slice(SYNC_CODE_PREFIX_V1.length).replace(/\s+/g, '');
    const binary = atob(b64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    const json = new TextDecoder().decode(bytes);
    return parseImportedProgressJson(json);
  } catch {
    return { ok: false, error: '同步碼格式無效或已損毀，請重新複製。' };
  }
}

/**
 * 智慧合併兩份學習紀錄：取較高星數、聯集徽章與已讀／已完成單元、依較新時間戳合併 FSRS 卡片與核銷狀態。
 */
export function mergePlayerProgress(
  local: PlayerProgress,
  incoming: PlayerProgress,
): PlayerProgress {
  const stageStars: Record<string, number> = { ...local.stageStars };
  for (const [k, v] of Object.entries(incoming.stageStars ?? {})) {
    if (!isSafeObjectKey(k)) continue;
    stageStars[k] = Math.max(stageStars[k] ?? 0, v);
  }

  const wrongMistakeCounts: Record<string, number> = { ...(local.wrongMistakeCounts ?? {}) };
  for (const [k, v] of Object.entries(incoming.wrongMistakeCounts ?? {})) {
    if (!isSafeObjectKey(k)) continue;
    wrongMistakeCounts[k] = Math.max(wrongMistakeCounts[k] ?? 0, v);
  }

  const fsrsCards: NonNullable<PlayerProgress['fsrsCards']> = { ...(local.fsrsCards ?? {}) };
  for (const [id, incCard] of Object.entries(incoming.fsrsCards ?? {})) {
    if (!isSafeObjectKey(id)) continue;
    const locCard = fsrsCards[id];
    if (!locCard) {
      fsrsCards[id] = incCard;
      continue;
    }
    const locTime = locCard.lastReviewedAt ? Date.parse(locCard.lastReviewedAt) : 0;
    const incTime = incCard.lastReviewedAt ? Date.parse(incCard.lastReviewedAt) : 0;
    if (incTime > locTime || (incTime === locTime && incCard.reps > locCard.reps)) {
      fsrsCards[id] = incCard;
    }
  }

  const dailyHistory: NonNullable<PlayerProgress['dailyHistory']> = { ...(local.dailyHistory ?? {}) };
  for (const [day, incDay] of Object.entries(incoming.dailyHistory ?? {})) {
    if (!isSafeObjectKey(day)) continue;
    const locDay = dailyHistory[day];
    dailyHistory[day] = locDay
      ? {
          answered: Math.max(locDay.answered, incDay.answered),
          correct: Math.max(locDay.correct, incDay.correct),
          studied: Boolean(locDay.studied || incDay.studied),
        }
      : incDay;
  }

  const practicedHanzi: NonNullable<PlayerProgress['practicedHanzi']> = { ...(local.practicedHanzi ?? {}) };
  for (const [ch, incRec] of Object.entries(incoming.practicedHanzi ?? {})) {
    if (!isSafeObjectKey(ch)) continue;
    const locRec = practicedHanzi[ch];
    practicedHanzi[ch] = locRec
      ? {
          count: Math.max(locRec.count, incRec.count),
          masteredAt: locRec.masteredAt || incRec.masteredAt,
        }
      : incRec;
  }

  const studyGuideReadAt: NonNullable<PlayerProgress['studyGuideReadAt']> = {
    ...(local.studyGuideReadAt ?? {}),
  };
  for (const [uid, ts] of Object.entries(incoming.studyGuideReadAt ?? {})) {
    if (!isSafeObjectKey(uid)) continue;
    if (!studyGuideReadAt[uid] || Date.parse(ts) > Date.parse(studyGuideReadAt[uid])) {
      studyGuideReadAt[uid] = ts;
    }
  }

  const rewardMap = new Map<string, NonNullable<PlayerProgress['redeemedRewards']>[number]>();
  for (const r of [...(local.redeemedRewards ?? []), ...(incoming.redeemedRewards ?? [])]) {
    const prev = rewardMap.get(r.id);
    if (!prev) {
      rewardMap.set(r.id, r);
      continue;
    }
    const prevDone = prev.used || prev.status === 'FULFILLED' || prev.status === 'REFUNDED';
    const nextDone = r.used || r.status === 'FULFILLED' || r.status === 'REFUNDED';
    if (!prevDone && nextDone) {
      rewardMap.set(r.id, r);
    }
  }

  const stageMap = new Map<string, Stage>();
  for (const s of [...local.customStages, ...incoming.customStages]) {
    if (!stageMap.has(s.id)) stageMap.set(s.id, s);
  }

  const hanziListMap = new Map<string, NonNullable<PlayerProgress['customHanziLists']>[number]>();
  for (const list of [...(local.customHanziLists ?? []), ...(incoming.customHanziLists ?? [])]) {
    if (!hanziListMap.has(list.id)) hanziListMap.set(list.id, list);
  }

  const latestExportCandidates = [local.lastExportedAt, incoming.lastExportedAt].filter(
    (x): x is string => typeof x === 'string' && !Number.isNaN(Date.parse(x)),
  );
  const lastExportedAt = latestExportCandidates.sort((a, b) => Date.parse(b) - Date.parse(a))[0];

  const wrongSet = new Set([...local.wrongQuestionIds, ...incoming.wrongQuestionIds]);
  const union = (a?: string[], b?: string[]) => Array.from(new Set([...(a ?? []), ...(b ?? [])]));

  const claimedDailyTaskIds: NonNullable<PlayerProgress['claimedDailyTaskIds']> = {};
  const allClaimDates = new Set([
    ...Object.keys(local.claimedDailyTaskIds ?? {}),
    ...Object.keys(incoming.claimedDailyTaskIds ?? {}),
  ]);
  for (const dateKey of allClaimDates) {
    if (!isSafeObjectKey(dateKey)) continue;
    claimedDailyTaskIds[dateKey] = union(
      local.claimedDailyTaskIds?.[dateKey],
      incoming.claimedDailyTaskIds?.[dateKey],
    );
  }

  const mergedPet =
    local.petState && incoming.petState
      ? incoming.petState.exp > local.petState.exp
        ? incoming.petState
        : local.petState
      : local.petState ?? incoming.petState;

  return {
    ...local,
    xp: Math.max(local.xp, incoming.xp),
    coins: Math.max(local.coins, incoming.coins),
    totalCorrect: Math.max(local.totalCorrect, incoming.totalCorrect),
    totalAnswered: Math.max(local.totalAnswered, incoming.totalAnswered),
    totalRepairedCount: Math.max(local.totalRepairedCount ?? 0, incoming.totalRepairedCount ?? 0),
    studyStreakDays: Math.max(local.studyStreakDays ?? 0, incoming.studyStreakDays ?? 0),
    stageStars,
    wrongQuestionIds: Array.from(wrongSet),
    wrongQuestionSnapshots: {
      ...(incoming.wrongQuestionSnapshots ?? {}),
      ...(local.wrongQuestionSnapshots ?? {}),
    },
    wrongMistakeCounts,
    wrongReasonTags: {
      ...(incoming.wrongReasonTags ?? {}),
      ...(local.wrongReasonTags ?? {}),
    },
    fsrsCards,
    unlockedAvatarIds: union(local.unlockedAvatarIds, incoming.unlockedAvatarIds),
    unlockedBadgeIds: union(local.unlockedBadgeIds, incoming.unlockedBadgeIds),
    unlockedCosmeticIds: union(local.unlockedCosmeticIds, incoming.unlockedCosmeticIds),
    unlockedMapThemeIds: union(local.unlockedMapThemeIds, incoming.unlockedMapThemeIds),
    unlockedStoryPanelIds: union(local.unlockedStoryPanelIds, incoming.unlockedStoryPanelIds),
    collectedTriviaIds: union(local.collectedTriviaIds, incoming.collectedTriviaIds),
    lastTriviaRewardDate:
      local.lastTriviaRewardDate && incoming.lastTriviaRewardDate
        ? local.lastTriviaRewardDate >= incoming.lastTriviaRewardDate
          ? local.lastTriviaRewardDate
          : incoming.lastTriviaRewardDate
        : local.lastTriviaRewardDate ?? incoming.lastTriviaRewardDate,
    preferredHomeMode: local.preferredHomeMode ?? incoming.preferredHomeMode,
    purifiedMonsterIds: union(local.purifiedMonsterIds, incoming.purifiedMonsterIds),
    activeAdventureRun: local.activeAdventureRun ?? incoming.activeAdventureRun,
    bountyClearedCount: Math.max(local.bountyClearedCount ?? 0, incoming.bountyClearedCount ?? 0),
    unlockedWeeklyBossIds: union(local.unlockedWeeklyBossIds, incoming.unlockedWeeklyBossIds),
    makeupCheckinDates: union(local.makeupCheckinDates, incoming.makeupCheckinDates),
    claimedDailyTaskIds:
      Object.keys(claimedDailyTaskIds).length > 0 ? claimedDailyTaskIds : undefined,
    equippedCosmetics: local.equippedCosmetics ?? incoming.equippedCosmetics,
    selectedMapThemeId: local.selectedMapThemeId ?? incoming.selectedMapThemeId,
    makeupCardCount: Math.max(local.makeupCardCount ?? 0, incoming.makeupCardCount ?? 0),
    analysisCardCount: Math.max(local.analysisCardCount ?? 0, incoming.analysisCardCount ?? 0),
    petState: mergedPet,
    duoGamesPlayed: Math.max(local.duoGamesPlayed ?? 0, incoming.duoGamesPlayed ?? 0),
    duoWinsCount: Math.max(local.duoWinsCount ?? 0, incoming.duoWinsCount ?? 0),
    perfectStageCount: Math.max(local.perfectStageCount ?? 0, incoming.perfectStageCount ?? 0),
    completedLessonIds: union(local.completedLessonIds, incoming.completedLessonIds),
    readStudyGuideUnitIds: union(local.readStudyGuideUnitIds, incoming.readStudyGuideUnitIds),
    studyGuideReadAt,
    practicedHanzi,
    dailyHistory,
    redeemedRewards: Array.from(rewardMap.values()),
    customStages: Array.from(stageMap.values()),
    customHanziLists: Array.from(hanziListMap.values()),
    examPlan: local.examPlan ?? incoming.examPlan,
    lastExportedAt,
    answeredSinceBackup: Math.min(local.answeredSinceBackup ?? 0, incoming.answeredSinceBackup ?? 0),
  };
}
