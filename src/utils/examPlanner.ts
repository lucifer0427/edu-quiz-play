import type {
  ExamPlan,
  PlayerProgress,
  QuizPack,
  Stage,
  SubjectId,
} from '../types/quiz.ts';
import { getLocalDateKey } from './dailyStudy.ts';
import { isCardDue, isStubbornQuestion } from './fsrs.ts';

export type ExamSprintPhase =
  | 'foundation'
  | 'wrong-clear'
  | 'final-mock'
  | 'today'
  | 'expired';

export interface DailyPrescriptionSlot {
  id: 'warmup' | 'focus' | 'cooldown';
  label: string;
  minutes: number;
  description: string;
  action: 'wrong-book' | 'stage' | 'mock-exam';
  subjectId?: SubjectId;
  stage?: Stage;
}

export interface SubjectReadinessSummary {
  subjectId: SubjectId;
  unitCount: number;
  threeStarCount: number;
  attemptedCount: number;
  wrongInScopeCount: number;
  readinessPercent: number;
  weakStages: Stage[];
  daysLeft?: number;
}

export interface ExamSprintSummary {
  title: string;
  examDate: string;
  daysLeft: number;
  phase: ExamSprintPhase;
  phaseLabel: string;
  recommendationText: string;
  overallReadinessPercent: number;
  totalWrongInScope: number;
  dailyTargetUnits: number;
  dailyMinutes: number;
  priorityTask: {
    subjectId: SubjectId;
    stage: Stage;
    reason: string;
    priorityScore: number;
  } | null;
  dailyPrescription: DailyPrescriptionSlot[];
  subjectReadiness: SubjectReadinessSummary[];
}

/**
 * 考前單元優先權分數公式：
 * (1.5 × DueFSRS + 2.0 × StubbornCount + (1 - Mastery)) / max(1, DaysUntilExam)
 */
export function computeUnitPriorityScore(input: {
  dueFsrsCount: number;
  stubbornCount: number;
  mastery: number;
  daysUntilExam: number;
}): number {
  const clampedMastery = Math.max(0, Math.min(1, input.mastery));
  const denominator = Math.max(1, input.daysUntilExam);
  const numerator =
    1.5 * Math.max(0, input.dueFsrsCount) +
    2.0 * Math.max(0, input.stubbornCount) +
    (1 - clampedMastery);
  return Number((numerator / denominator).toFixed(4));
}

export function getDaysUntilExam(
  examDate: string,
  now: Date = new Date(),
): number {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(examDate.trim());
  if (!m) return -1;
  const y = Number(m[1]);
  const month = Number(m[2]);
  const day = Number(m[3]);
  const targetUtc = new Date(Date.UTC(y, month - 1, day));
  if (
    targetUtc.getUTCFullYear() !== y ||
    targetUtc.getUTCMonth() !== month - 1 ||
    targetUtc.getUTCDate() !== day
  ) {
    return -1;
  }

  const todayKey = getLocalDateKey(now);
  const [ty, tm, td] = todayKey.split('-').map(Number);
  const todayMs = Date.UTC(ty, (tm ?? 1) - 1, td ?? 1);
  return Math.round((targetUtc.getTime() - todayMs) / 86_400_000);
}

export function selectPresetStages(
  stages: Stage[],
  preset: ExamPlan['preset'] = 'midterm',
  customIds?: string[],
): Stage[] {
  if (customIds && customIds.length > 0) {
    const idSet = new Set(customIds);
    const matched = stages.filter((s) => idSet.has(s.id));
    if (matched.length > 0) return matched;
  }
  if (stages.length <= 1) return stages;
  const distinctUnits = Array.from(
    new Set(
      stages
        .map((s) => s.curriculum?.unitNo)
        .filter((u): u is number => typeof u === 'number' && Number.isFinite(u)),
    ),
  ).sort((a, b) => a - b);
  if (distinctUnits.length >= 3) {
    // Keep odd 5-unit courses balanced by thematic semester break (e.g. U1–U2 vs U3–U5)
    const cutCount =
      distinctUnits.length >= 5
        ? Math.floor(distinctUnits.length / 2)
        : Math.ceil(distinctUnits.length / 2);
    const midtermUnits = new Set(distinctUnits.slice(0, cutCount));
    const midtermStages = stages.filter(
      (s) => s.curriculum?.unitNo !== undefined && midtermUnits.has(s.curriculum.unitNo),
    );
    const finalStages = stages.filter(
      (s) => s.curriculum?.unitNo === undefined || !midtermUnits.has(s.curriculum.unitNo),
    );
    if (midtermStages.length > 0 && finalStages.length > 0) {
      if (preset === 'midterm') return midtermStages;
      if (preset === 'final') return finalStages;
      return stages;
    }
  }
  const half = Math.ceil(stages.length / 2);
  if (preset === 'midterm') return stages.slice(0, half);
  if (preset === 'final') return stages.slice(half);
  return stages;
}

export function buildExamSprintSummary(
  examPlan: ExamPlan,
  packsBySubject: Partial<Record<SubjectId, QuizPack | null>>,
  progress: PlayerProgress,
  now: Date = new Date(),
): ExamSprintSummary {
  const daysLeft = getDaysUntilExam(examPlan.examDate, now);
  const dailyMinutes = Math.max(5, Math.min(90, Math.round(examPlan.dailyMinutes ?? 15)));
  const wrongSet = new Set(progress.wrongQuestionIds);
  const snapshots = Object.values(progress.wrongQuestionSnapshots ?? {});

  let phase: ExamSprintPhase = 'foundation';
  let phaseLabel = '基礎補強期';
  if (daysLeft < 0) {
    phase = 'expired';
    phaseLabel = '已過期計畫';
  } else if (daysLeft === 0) {
    phase = 'today';
    phaseLabel = '今日上考場';
  } else if (daysLeft === 1) {
    phase = 'final-mock';
    phaseLabel = '考前最後衝刺';
  } else if (daysLeft <= 3) {
    phase = 'wrong-clear';
    phaseLabel = '錯題清零期';
  }

  const subjectReadiness: SubjectReadinessSummary[] = [];
  let totalUnits = 0;
  let totalWeakUnits = 0;
  let totalWrongInScope = 0;
  let totalDueFsrsInScope = 0;
  let priorityTask: ExamSprintSummary['priorityTask'] = null;
  let bestScore = -1;

  for (const subjectId of examPlan.subjectIds) {
    const pack = packsBySubject[subjectId];
    if (!pack || pack.stages.length === 0) continue;

    const scopedStages = selectPresetStages(
      pack.stages,
      examPlan.preset ?? 'midterm',
      examPlan.stageIdsBySubject?.[subjectId],
    );
    if (scopedStages.length === 0) continue;

    const subjectDate = examPlan.subjectExamDates?.[subjectId];
    const subjectDaysLeft = subjectDate ? getDaysUntilExam(subjectDate, now) : daysLeft;

    let threeStarCount = 0;
    let attemptedCount = 0;
    let wrongInScopeCount = 0;
    let starPoints = 0;
    const weakStages: Stage[] = [];

    for (const stage of scopedStages) {
      const stars = progress.stageStars[stage.id] ?? 0;
      if (stars >= 3) threeStarCount += 1;
      if (stars > 0) attemptedCount += 1;
      starPoints += Math.min(3, stars);

      const stageWrongIds = new Set<string>();
      for (const q of stage.questions) {
        if (wrongSet.has(q.id)) stageWrongIds.add(q.id);
      }
      for (const snap of snapshots) {
        if (!wrongSet.has(snap.id) || stage.questions.some((q) => q.id === snap.id)) {
          continue;
        }
        const matchedById = snap.sourceStageId
          ? snap.sourceStageId === stage.id
          : false;
        const matchedLegacy =
          !snap.sourceStageId &&
          snap.subjectId === stage.subjectId &&
          snap.stageTitle === stage.title &&
          (snap.sourceGrade === undefined ||
            stage.curriculum?.grade === undefined ||
            snap.sourceGrade === stage.curriculum.grade) &&
          (snap.sourceSemester === undefined ||
            stage.curriculum?.semester === undefined ||
            snap.sourceSemester === stage.curriculum.semester);
        if (matchedById || matchedLegacy) {
          stageWrongIds.add(snap.id);
        }
      }
      const stageWrong = stageWrongIds.size;
      let dueFsrsCount = 0;
      let stubbornCount = 0;
      for (const qid of stageWrongIds) {
        const card = progress.fsrsCards?.[qid];
        if (isCardDue(card, now)) dueFsrsCount += 1;
        if (isStubbornQuestion(card, progress.wrongMistakeCounts?.[qid])) {
          stubbornCount += 1;
        }
      }
      wrongInScopeCount += stageWrong;
      totalDueFsrsInScope += dueFsrsCount;

      const mastery = Math.min(1, stars / 3);
      const priorityScore = computeUnitPriorityScore({
        dueFsrsCount,
        stubbornCount,
        mastery,
        daysUntilExam: Math.max(1, subjectDaysLeft >= 0 ? subjectDaysLeft : daysLeft),
      });

      if (stars < 3 || stageWrong > 0) {
        weakStages.push(stage);
        if (priorityScore > bestScore) {
          bestScore = priorityScore;
          priorityTask = {
            subjectId,
            stage,
            priorityScore,
            reason:
              stubbornCount > 0
                ? `有 ${stubbornCount} 題頑固錯題、${dueFsrsCount} 題今日到期`
                : stageWrong > 0
                  ? `有 ${stageWrong} 題錯題待補強`
                  : stars === 0
                    ? '尚未挑戰過此單元'
                    : `目前 ${stars} 顆星，衝刺滿星`,
          };
        }
      }
    }

    const maxPoints = scopedStages.length * 3;
    const starRatio = maxPoints > 0 ? starPoints / maxPoints : 0;
    const wrongPenalty = Math.min(0.25, wrongInScopeCount * 0.04);
    const readinessPercent = Math.max(
      0,
      Math.min(100, Math.round((starRatio - wrongPenalty) * 100)),
    );

    totalUnits += scopedStages.length;
    totalWeakUnits += weakStages.length;
    totalWrongInScope += wrongInScopeCount;

    subjectReadiness.push({
      subjectId,
      unitCount: scopedStages.length,
      threeStarCount,
      attemptedCount,
      wrongInScopeCount,
      readinessPercent,
      weakStages,
      daysLeft: subjectDaysLeft,
    });
  }

  const overallReadinessPercent =
    subjectReadiness.length > 0
      ? Math.round(
          subjectReadiness.reduce((s, r) => s + r.readinessPercent, 0) /
            subjectReadiness.length,
        )
      : 0;

  const effectiveDays = Math.max(1, daysLeft);
  const dailyTargetUnits =
    totalWeakUnits > 0
      ? Math.max(1, Math.ceil(totalWeakUnits / effectiveDays))
      : Math.max(1, Math.ceil(totalUnits / effectiveDays));

  const warmupMin = Math.max(2, Math.round((dailyMinutes * 3) / 15));
  const focusMin = Math.max(3, Math.round((dailyMinutes * 7) / 15));
  const cooldownMin = Math.max(2, dailyMinutes - warmupMin - focusMin);

  const dailyPrescription: DailyPrescriptionSlot[] = [
    {
      id: 'warmup',
      label: '熱身',
      minutes: warmupMin,
      description:
        totalDueFsrsInScope > 0
          ? `先清空今日到期記憶樹錯題（上限 5 題，目前 ${totalDueFsrsInScope} 題到期）`
          : '快速複習錯題本暖身，喚醒記憶',
      action: 'wrong-book',
    },
    {
      id: 'focus',
      label: '攻堅',
      minutes: focusMin,
      description: priorityTask
        ? `優先補強《${priorityTask.stage.title}》（${priorityTask.reason}）`
        : '挑選 1 個單元看紅綠易錯對照並練習核心題',
      action: priorityTask ? 'stage' : 'mock-exam',
      subjectId: priorityTask?.subjectId,
      stage: priorityTask?.stage,
    },
    {
      id: 'cooldown',
      label: '收尾',
      minutes: cooldownMin,
      description: '跨單元混題小測或模擬考分段練習，保持考場手感',
      action: 'mock-exam',
    },
  ];

  let recommendationText = '先瀏覽核心重點，再挑弱點單元練題！';
  if (phase === 'expired') {
    recommendationText = '這次段考日期已過，可以清除或設定下一次段考計畫。';
  } else if (phase === 'today') {
    recommendationText = '今天就是考試日！快速掃過錯題與口訣，保持自信上場！';
  } else if (phase === 'final-mock') {
    recommendationText =
      totalWrongInScope > 0
        ? `考前倒數 1 天：優先做真實模擬考，並清空剩餘 ${totalWrongInScope} 題範圍錯題！`
        : '考前倒數 1 天：做一份真實限時模擬考驗收手感！';
  } else if (phase === 'wrong-clear') {
    recommendationText =
      totalWrongInScope > 0
        ? `倒數 ${daysLeft} 天進入錯題清零期：今天把範圍內 ${totalWrongInScope} 題錯題練熟！`
        : `倒數 ${daysLeft} 天：範圍錯題已清空，建議做一份模擬考維持手感！`;
  } else if (priorityTask) {
    recommendationText = `建議每天複習 ${dailyTargetUnits} 個弱點單元（目前還有 ${totalWeakUnits} 個單元未滿 3 星）`;
  } else if (totalUnits > 0) {
    recommendationText = '太強了！範圍內單元都已 3 星通關，做份真實模擬考檢核吧！';
  }

  return {
    title: examPlan.title,
    examDate: examPlan.examDate,
    daysLeft,
    phase,
    phaseLabel,
    recommendationText,
    overallReadinessPercent,
    totalWrongInScope,
    dailyTargetUnits,
    dailyMinutes,
    priorityTask,
    dailyPrescription,
    subjectReadiness,
  };
}
