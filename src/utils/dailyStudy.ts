import type { DailyStudyActivity, PlayerProgress } from '../types/quiz.ts';

export const DEFAULT_DAILY_GOAL_QUESTIONS = 10;

export function getLocalDateKey(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function getPreviousDateKey(dateKey: string): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(Date.UTC(y, (m ?? 1) - 1, (d ?? 1) - 1));
  const year = dt.getUTCFullYear();
  const month = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const day = String(dt.getUTCDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getIsoWeekKey(dateKey: string): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(Date.UTC(y, (m ?? 1) - 1, d ?? 1));
  const dayNum = dt.getUTCDay() || 7;
  dt.setUTCDate(dt.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(dt.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(
    ((dt.getTime() - yearStart.getTime()) / 86_400_000 + 1) / 7,
  );
  return `${dt.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
}

function getDaysBetweenDateKeys(fromKey: string, toKey: string): number {
  const [fy, fm, fd] = fromKey.split('-').map(Number);
  const [ty, tm, td] = toKey.split('-').map(Number);
  if (!fy || !fm || !fd || !ty || !tm || !td) return Number.POSITIVE_INFINITY;
  const fromUtc = Date.UTC(fy, fm - 1, fd);
  const toUtc = Date.UTC(ty, tm - 1, td);
  return Math.round((toUtc - fromUtc) / 86_400_000);
}

export function getTodayStudyStats(
  progress: PlayerProgress,
  now: Date = new Date(),
): {
  todayKey: string;
  answeredToday: number;
  lessonsToday: number;
  reviewsToday: number;
  goal: number;
  goalPercent: number;
  goalReached: boolean;
  streakDays: number;
  studiedToday: boolean;
  graceAvailable: boolean;
} {
  const todayKey = getLocalDateKey(now);
  const yesterdayKey = getPreviousDateKey(todayKey);
  const currentWeekKey = getIsoWeekKey(todayKey);
  const activity =
    progress.dailyActivity?.date === todayKey ? progress.dailyActivity : null;

  const answeredToday = activity?.answeredCount ?? 0;
  const lessonsToday = activity?.lessonsCompleted ?? 0;
  const reviewsToday = activity?.reviewsCompleted ?? 0;
  const goal =
    typeof progress.dailyGoalQuestions === 'number' &&
    progress.dailyGoalQuestions > 0
      ? progress.dailyGoalQuestions
      : DEFAULT_DAILY_GOAL_QUESTIONS;

  const goalPercent = Math.min(100, Math.round((answeredToday / goal) * 100));
  const goalReached = answeredToday >= goal;

  const lastDate = progress.lastStudyDate;
  const rawStreak = progress.studyStreakDays ?? 0;
  const daysSinceLast = lastDate
    ? getDaysBetweenDateKeys(lastDate, todayKey)
    : Number.POSITIVE_INFINITY;
  const canUseGrace =
    daysSinceLast === 2 &&
    rawStreak > 0 &&
    progress.streakGraceUsedWeek !== currentWeekKey;

  const streakDays =
    lastDate === todayKey ||
    lastDate === yesterdayKey ||
    daysSinceLast < 0 ||
    canUseGrace
      ? rawStreak
      : 0;

  return {
    todayKey,
    answeredToday,
    lessonsToday,
    reviewsToday,
    goal,
    goalPercent,
    goalReached,
    streakDays,
    studiedToday: lastDate === todayKey,
    graceAvailable:
      streakDays > 0 && progress.streakGraceUsedWeek !== currentWeekKey,
  };
}

export const MAX_DAILY_HISTORY_DAYS = 14;

export interface WeeklyDayPoint {
  dateKey: string;
  label: string;
  answered: number;
  correct: number;
}

export interface WeeklyHistorySummary {
  days: WeeklyDayPoint[];
  thisWeekAnswered: number;
  thisWeekCorrect: number;
  thisWeekAccuracy: number;
  prevWeekAnswered: number;
  prevWeekCorrect: number;
  prevWeekAccuracy: number;
  answeredDelta: number;
}

function pruneDailyHistory(
  history: Record<string, { answered: number; correct: number }>,
  todayKey: string,
): Record<string, { answered: number; correct: number }> {
  const pruned: Record<string, { answered: number; correct: number }> = {};
  for (const [k, v] of Object.entries(history)) {
    const age = getDaysBetweenDateKeys(k, todayKey);
    if (age >= -1 && age < MAX_DAILY_HISTORY_DAYS && v && typeof v.answered === 'number') {
      pruned[k] = {
        answered: Math.max(0, Math.floor(v.answered)),
        correct: Math.max(0, Math.floor(v.correct ?? 0)),
      };
    }
  }
  return pruned;
}

export function getWeeklyHistorySummary(
  progress: PlayerProgress,
  now: Date = new Date(),
): WeeklyHistorySummary {
  const todayKey = getLocalDateKey(now);
  const history = progress.dailyHistory ?? {};
  const todayActivity =
    progress.dailyActivity?.date === todayKey ? progress.dailyActivity : null;

  const days: WeeklyDayPoint[] = [];
  let cursor = todayKey;
  const recentKeys: string[] = [];
  for (let i = 0; i < 14; i += 1) {
    recentKeys.push(cursor);
    cursor = getPreviousDateKey(cursor);
  }

  // recentKeys[0..6] = this week (today back 6 days), recentKeys[7..13] = prev week
  let thisWeekAnswered = 0;
  let thisWeekCorrect = 0;
  let prevWeekAnswered = 0;
  let prevWeekCorrect = 0;

  for (let i = 6; i >= 0; i -= 1) {
    const key = recentKeys[i];
    const rec = history[key];
    const answered =
      key === todayKey
        ? Math.max(rec?.answered ?? 0, todayActivity?.answeredCount ?? 0)
        : (rec?.answered ?? 0);
    const correct = rec?.correct ?? 0;
    thisWeekAnswered += answered;
    thisWeekCorrect += correct;
    const parts = key.split('-');
    const label = `${Number(parts[1])}/${Number(parts[2])}`;
    days.push({ dateKey: key, label, answered, correct });
  }

  for (let i = 13; i >= 7; i -= 1) {
    const key = recentKeys[i];
    const rec = history[key];
    prevWeekAnswered += rec?.answered ?? 0;
    prevWeekCorrect += rec?.correct ?? 0;
  }

  const thisWeekAccuracy =
    thisWeekAnswered > 0
      ? Math.round((thisWeekCorrect / thisWeekAnswered) * 100)
      : 0;
  const prevWeekAccuracy =
    prevWeekAnswered > 0
      ? Math.round((prevWeekCorrect / prevWeekAnswered) * 100)
      : 0;

  return {
    days,
    thisWeekAnswered,
    thisWeekCorrect,
    thisWeekAccuracy,
    prevWeekAnswered,
    prevWeekCorrect,
    prevWeekAccuracy,
    answeredDelta: thisWeekAnswered - prevWeekAnswered,
  };
}

export function recordDailyStudyActivity(
  progress: PlayerProgress,
  delta: {
    answered?: number;
    correct?: number;
    lessonCompleted?: boolean;
    reviewCompleted?: boolean;
  },
  now: Date = new Date(),
): Pick<
  PlayerProgress,
  | 'dailyActivity'
  | 'dailyHistory'
  | 'lastStudyDate'
  | 'studyStreakDays'
  | 'streakGraceUsedWeek'
> {
  const todayKey = getLocalDateKey(now);
  const yesterdayKey = getPreviousDateKey(todayKey);
  const currentWeekKey = getIsoWeekKey(todayKey);

  const prevActivity: DailyStudyActivity =
    progress.dailyActivity?.date === todayKey
      ? progress.dailyActivity
      : {
          date: todayKey,
          answeredCount: 0,
          lessonsCompleted: 0,
          reviewsCompleted: 0,
        };

  const addedAnswered =
    typeof delta.answered === 'number' && delta.answered > 0
      ? Math.floor(delta.answered)
      : 0;
  const addedCorrect =
    typeof delta.correct === 'number' && delta.correct > 0
      ? Math.min(addedAnswered, Math.floor(delta.correct))
      : 0;
  const addedLessons = delta.lessonCompleted ? 1 : 0;
  const addedReviews = delta.reviewCompleted ? 1 : 0;

  const didStudy =
    addedAnswered > 0 || addedLessons > 0 || addedReviews > 0;

  const nextActivity: DailyStudyActivity = {
    date: todayKey,
    answeredCount: prevActivity.answeredCount + addedAnswered,
    lessonsCompleted: prevActivity.lessonsCompleted + addedLessons,
    reviewsCompleted: prevActivity.reviewsCompleted + addedReviews,
  };

  const prevHistory = pruneDailyHistory(progress.dailyHistory ?? {}, todayKey);
  const prevDayRec = prevHistory[todayKey] ?? { answered: 0, correct: 0 };
  const nextHistory =
    addedAnswered > 0
      ? {
          ...prevHistory,
          [todayKey]: {
            answered:
              Math.max(prevDayRec.answered, prevActivity.answeredCount) +
              addedAnswered,
            correct: prevDayRec.correct + addedCorrect,
          },
        }
      : prevHistory;

  if (!didStudy) {
    return {
      dailyActivity: nextActivity,
      dailyHistory: nextHistory,
      lastStudyDate: progress.lastStudyDate,
      studyStreakDays: progress.studyStreakDays ?? 0,
      streakGraceUsedWeek: progress.streakGraceUsedWeek,
    };
  }

  let nextStreak = progress.studyStreakDays ?? 0;
  let nextGraceWeek = progress.streakGraceUsedWeek;
  const daysSinceLast = progress.lastStudyDate
    ? getDaysBetweenDateKeys(progress.lastStudyDate, todayKey)
    : Number.POSITIVE_INFINITY;

  if (progress.lastStudyDate === todayKey || daysSinceLast < 0) {
    nextStreak = Math.max(1, nextStreak);
  } else if (progress.lastStudyDate === yesterdayKey) {
    nextStreak = Math.max(1, nextStreak) + 1;
  } else if (
    daysSinceLast === 2 &&
    nextStreak > 0 &&
    progress.streakGraceUsedWeek !== currentWeekKey
  ) {
    nextStreak = nextStreak + 1;
    nextGraceWeek = currentWeekKey;
  } else {
    nextStreak = 1;
  }

  return {
    dailyActivity: nextActivity,
    dailyHistory: nextHistory,
    lastStudyDate:
      progress.lastStudyDate && daysSinceLast < 0
        ? progress.lastStudyDate
        : todayKey,
    studyStreakDays: nextStreak,
    streakGraceUsedWeek: nextGraceWeek,
  };
}
