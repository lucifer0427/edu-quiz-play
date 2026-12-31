import type { PlayerProgress } from '../types/quiz.ts';
import { getLocalDateKey, getTodayStudyStats } from './dailyStudy.ts';

export interface DailyTaskItem {
  id: 'daily-unit' | 'daily-fsrs' | 'daily-battle';
  title: string;
  description: string;
  emoji: string;
  current: number;
  target: number;
  completed: boolean;
  claimed: boolean;
  rewardCoins: number;
}

export interface CheckinCalendarDay {
  dateKey: string;
  label: string;
  weekdayLabel: string;
  active: boolean;
  madeUp: boolean;
  isToday: boolean;
  canMakeup: boolean;
}

const WEEKDAY_LABELS = ['日', '一', '二', '三', '四', '五', '六'];

function shiftDateKey(baseKey: string, deltaDays: number): string {
  const [y, m, d] = baseKey.split('-').map(Number);
  const dt = new Date(Date.UTC(y, (m ?? 1) - 1, (d ?? 1) + deltaDays));
  const year = dt.getUTCFullYear();
  const month = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const day = String(dt.getUTCDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getDailyThreeTasks(
  progress: PlayerProgress,
  now: Date = new Date(),
): DailyTaskItem[] {
  const stats = getTodayStudyStats(progress, now);
  const claimedToday = new Set(progress.claimedDailyTaskIds?.[stats.todayKey] ?? []);

  const unitCurrent = stats.lessonsToday > 0 || stats.answeredToday >= 5 ? 1 : 0;
  const fsrsCurrent = Math.min(
    5,
    Math.max(stats.reviewedQuestionsToday, stats.reviewsToday),
  );
  const battleCurrent = Math.min(
    1,
    stats.answeredToday >= stats.goal ||
      ((progress.duoGamesPlayed ?? 0) > 0 && stats.answeredToday >= 3)
      ? 1
      : 0,
  );

  return [
    {
      id: 'daily-unit',
      title: '完成 1 個單元學習',
      description: '看 1 堂微課程或作答滿 5 題',
      emoji: '📘',
      current: unitCurrent,
      target: 1,
      completed: unitCurrent >= 1,
      claimed: claimedToday.has('daily-unit'),
      rewardCoins: 20,
    },
    {
      id: 'daily-fsrs',
      title: '複習 5 題記憶樹',
      description: '用間隔重複消滅到期錯題或強化複習',
      emoji: '🌳',
      current: fsrsCurrent,
      target: 5,
      completed: fsrsCurrent >= 5,
      claimed: claimedToday.has('daily-fsrs'),
      rewardCoins: 25,
    },
    {
      id: 'daily-battle',
      title: '達成今日挑戰目標',
      description: `完成今日目標 ${stats.goal} 題（或對戰並練習 3 題）`,
      emoji: '⚔️',
      current: battleCurrent,
      target: 1,
      completed: battleCurrent >= 1,
      claimed: claimedToday.has('daily-battle'),
      rewardCoins: 30,
    },
  ];
}

export function getCheckinCalendar(
  progress: PlayerProgress,
  daysCount = 7,
  now: Date = new Date(),
): CheckinCalendarDay[] {
  const todayKey = getLocalDateKey(now);
  const history = progress.dailyHistory ?? {};
  const madeUpSet = new Set(progress.makeupCheckinDates ?? []);
  const result: CheckinCalendarDay[] = [];

  for (let offset = -(daysCount - 1); offset <= 0; offset += 1) {
    const dateKey = shiftDateKey(todayKey, offset);
    const [y, m, d] = dateKey.split('-').map(Number);
    const dt = new Date(Date.UTC(y, (m ?? 1) - 1, d ?? 1));
    const rec = history[dateKey];
    const isToday = offset === 0;
    const todayActive =
      isToday &&
      ((progress.dailyActivity?.date === todayKey &&
        ((progress.dailyActivity.answeredCount ?? 0) > 0 ||
          (progress.dailyActivity.lessonsCompleted ?? 0) > 0)) ||
        progress.lastStudyDate === todayKey);
    const madeUp = madeUpSet.has(dateKey);
    const active = Boolean((rec && (rec.answered > 0 || rec.studied)) || todayActive || madeUp);
    result.push({
      dateKey,
      label: `${m}/${d}`,
      weekdayLabel: WEEKDAY_LABELS[dt.getUTCDay()] ?? '',
      active,
      madeUp,
      isToday,
      canMakeup: !active && !isToday,
    });
  }

  return result;
}
