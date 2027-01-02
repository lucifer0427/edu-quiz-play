import { CalendarDays, CheckCircle2, ChevronDown, ChevronUp, Coins, Flame, Gift } from 'lucide-react';
import { useState } from 'react';
import { DIRECT_MAKEUP_CHECKIN_PRICE } from '../../data/mascotCosmetics';
import type { PlayerProgress } from '../../types/quiz';
import { getLocalDateKey, getTodayStudyStats } from '../../utils/dailyStudy';
import { getCheckinCalendar, getDailyThreeTasks } from '../../utils/dailyTasks';
import { playCoin, playTap } from '../../utils/sound';
import { MascotCompanion } from '../MascotCompanion';

interface DailyTasksStripProps {
  progress: PlayerProgress;
  onClaimDailyTask: (taskId: string, rewardCoins: number) => void;
  onMakeupCheckin: (dateKey: string, costCoins: number, useCard: boolean) => void;
}

export function DailyTasksStrip({
  progress,
  onClaimDailyTask,
  onMakeupCheckin,
}: DailyTasksStripProps) {
  const [expanded, setExpanded] = useState(false);
  const tasks = getDailyThreeTasks(progress);
  const completedCount = tasks.filter((t) => t.completed).length;
  const claimableCount = tasks.filter((t) => t.completed && !t.claimed).length;
  const calendar = getCheckinCalendar(progress, 7);
  const makeupCards = progress.makeupCardCount ?? 0;
  const todayStats = getTodayStudyStats(progress);
  const streakDays = todayStats.streakDays;
  const graceUsedInStreak = todayStats.graceUsedInStreak;
  const graceDateKey = graceUsedInStreak ? progress.streakGraceDate : undefined;
  const todayKey = getLocalDateKey();

  const handleMakeup = (dateKey: string) => {
    const useCard = makeupCards > 0;
    const cost = useCard ? 0 : DIRECT_MAKEUP_CHECKIN_PRICE;
    if (!useCard && progress.coins < cost) return;
    playCoin();
    onMakeupCheckin(dateKey, cost, useCard);
  };

  return (
    <section
      aria-label="每日任務與簽到日曆"
      className="overflow-hidden rounded-2xl border border-[var(--border-subtle,#e5e0d5)] bg-white shadow-xs"
    >
      <button
        type="button"
        aria-expanded={expanded}
        onClick={() => {
          playTap();
          setExpanded((prev) => !prev);
        }}
        className="flex min-h-[48px] w-full flex-wrap items-center justify-between gap-2 px-4 py-2.5 text-left transition hover:bg-amber-50/50"
      >
        <div className="flex flex-wrap items-center gap-2">
          <MascotCompanion
            state={claimableCount > 0 ? 'combo' : completedCount === 3 ? 'victory' : 'idle'}
            size={36}
            cosmetics={progress.equippedCosmetics}
            focusMode={progress.focusMode}
          />
          <span className="text-sm font-black text-slate-800">
            今日任務 {completedCount}/3
          </span>
          <span className="inline-flex items-center gap-1 rounded-full bg-orange-100 px-2.5 py-0.5 text-xs font-black text-orange-800">
            <Flame className="h-3.5 w-3.5" />
            連續 {streakDays} 天{graceUsedInStreak ? '（含 1 天寬限保護）' : ''}
          </span>
          {claimableCount > 0 && (
            <span className="inline-flex items-center gap-1 rounded-full bg-amber-400 px-2.5 py-0.5 text-xs font-black text-slate-900">
              <Gift className="h-3.5 w-3.5" />
              {claimableCount} 個獎勵可領
            </span>
          )}
        </div>

        <span className="inline-flex items-center gap-1 text-xs font-bold text-slate-500">
          <CalendarDays className="h-4 w-4" />
          <span>{expanded ? '收合任務與日曆' : '展開簽到與任務'}</span>
          {expanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
        </span>
      </button>

      {expanded && (
        <div className="space-y-4 border-t border-slate-100 p-4 sm:p-5">
          <div className="grid gap-3 md:grid-cols-3">
            {tasks.map((task) => {
              const canClaim = task.completed && !task.claimed;
              return (
                <div
                  key={task.id}
                  className={`flex flex-col justify-between gap-2.5 rounded-2xl border-2 p-3.5 ${
                    task.claimed
                      ? 'border-emerald-200 bg-emerald-50/70'
                      : task.completed
                        ? 'border-amber-300 bg-amber-50'
                        : 'border-slate-200 bg-slate-50/60'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-lg" aria-hidden="true">
                        {task.emoji}
                      </span>
                      <span className="rounded-full bg-white px-2 py-0.5 text-xs font-black text-amber-800">
                        +{task.rewardCoins} 金幣
                      </span>
                    </div>
                    <h4 className="mt-1.5 text-sm font-black text-slate-800">
                      {task.title}
                    </h4>
                    <p className="mt-0.5 text-xs font-medium text-slate-600">
                      {task.description}
                    </p>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-1">
                    <span className="text-xs font-black text-slate-500 tabular-nums">
                      進度 {task.current}/{task.target}
                    </span>
                    {task.claimed ? (
                      <span className="inline-flex items-center gap-1 text-xs font-black text-emerald-700">
                        <CheckCircle2 className="h-4 w-4" />
                        已領取
                      </span>
                    ) : canClaim ? (
                      <button
                        type="button"
                        onClick={() => {
                          playCoin();
                          onClaimDailyTask(task.id, task.rewardCoins);
                        }}
                        className="inline-flex min-h-[40px] items-center gap-1 rounded-xl bg-amber-400 px-3 py-1.5 text-xs font-black text-slate-900 shadow-2xs hover:bg-amber-300"
                      >
                        <Coins className="h-3.5 w-3.5" />
                        領取金幣
                      </button>
                    ) : (
                      <span className="text-xs font-bold text-slate-400">進行中</span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-3.5">
            <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs font-black text-slate-700">
                近 7 天簽到日曆（今日：{todayKey}）
              </div>
              <div className="text-xs font-bold text-slate-500">
                補簽卡：{makeupCards} 張 · 直接補簽 {DIRECT_MAKEUP_CHECKIN_PRICE} 金幣
                {graceUsedInStreak ? ' · 本週寬限保護已使用 1/1' : ''}
              </div>
            </div>

            <div className="grid grid-cols-7 gap-1.5 sm:gap-2">
              {calendar.map((day) => {
                const isGraceProtected = Boolean(
                  graceDateKey && day.dateKey === graceDateKey && !day.active,
                );
                return (
                <div
                  key={day.dateKey}
                  className={`flex flex-col items-center rounded-xl border p-2 text-center ${
                    day.active
                      ? 'border-emerald-300 bg-emerald-50 text-emerald-900'
                      : isGraceProtected
                        ? 'border-sky-300 bg-sky-50 text-sky-900'
                        : day.isToday
                          ? 'border-amber-300 bg-amber-50 text-amber-900'
                          : 'border-slate-200 bg-white text-slate-500'
                  }`}
                >
                  <span className="text-xs font-bold">週{day.weekdayLabel}</span>
                  <span className="text-xs font-black tabular-nums">{day.label}</span>
                  <span className="mt-1 text-base" aria-hidden="true">
                    {day.madeUp ? '🩹' : day.active ? '🔥' : isGraceProtected ? '🛡️' : day.isToday ? '⏳' : '·'}
                  </span>
                  {isGraceProtected && (
                    <span className="mt-0.5 text-xs font-black text-sky-700">
                      寬限保護
                    </span>
                  )}
                  {day.canMakeup && (
                    <button
                      type="button"
                      disabled={makeupCards === 0 && progress.coins < DIRECT_MAKEUP_CHECKIN_PRICE}
                      onClick={() => handleMakeup(day.dateKey)}
                      className="mt-1 min-h-[40px] rounded-lg bg-amber-100 px-2 py-1 text-xs font-black text-amber-900 transition hover:bg-amber-200 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      {makeupCards > 0 ? '用卡補' : '補簽'}
                    </button>
                  )}
                </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
