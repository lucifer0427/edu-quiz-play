import '@testing-library/jest-dom/vitest';
import { act, fireEvent, render, renderHook, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { BadgeEncyclopedia } from '../BadgeEncyclopedia';
import { BattleFeedbackPanel } from '../battle/BattleFeedbackPanel';
import { EyeCareModal } from '../EyeCareModal';
import { InteractivePracticeModal } from '../InteractivePracticeModal';
import { MascotCompanion, type MascotState } from '../MascotCompanion';
import { PetCompanionPanel } from '../PetCompanionPanel';
import { ShopCosmeticsPanel } from '../ShopCosmeticsPanel';
import { DailyTasksStrip } from '../world-map/DailyTasksStrip';
import { Grade1StoryModal } from '../world-map/Grade1StoryModal';
import { useEyeCareTimer } from '../../hooks/useEyeCareTimer';
import {
  createAdaptiveState,
  updateAdaptiveState,
} from '../../utils/adaptiveDifficulty';
import { BADGE_DEFINITIONS, evaluateBadges } from '../../utils/badges';
import { getLocalDateKey, recomputeStudyStreak } from '../../utils/dailyStudy';
import { getCheckinCalendar, getDailyThreeTasks } from '../../utils/dailyTasks';
import { applyBattleResultToProgress } from '../../utils/learningMutations';
import {
  getAnalyticsSummary,
  LOCAL_ANALYTICS_KEY,
  trackCosmeticBought,
  trackDailyOpen,
  trackInteractiveModeCompleted,
  trackPetFed,
  trackSummaryDwell,
  trackTaskCompleted,
  trackUnitCompleted,
} from '../../utils/localAnalytics';
import { mergePlayerProgress, normalizeProgress } from '../../utils/progressImport';
import { DEFAULT_PROGRESS } from '../../utils/storage';
import type { PlayerProgress, Question } from '../../types/quiz';

function makeProgress(overrides: Partial<PlayerProgress> = {}): PlayerProgress {
  return {
    ...DEFAULT_PROGRESS,
    ...overrides,
  };
}

describe('Roadmap v47 features', () => {
  it('renders MascotCompanion across all 6 states with cosmetics', () => {
    const states: MascotState[] = [
      'idle',
      'correct',
      'wrong',
      'combo',
      'victory',
      'sleep',
    ];
    for (const st of states) {
      const { container, unmount } = render(
        <MascotCompanion
          state={st}
          cosmetics={{
            hat: 'hat-crown',
            glasses: 'glasses-sun',
            outfit: 'outfit-scarf',
            backdrop: 'backdrop-aurora',
          }}
        />,
      );
      expect(container.querySelector(`[data-mascot-state="${st}"]`)).toBeInTheDocument();
      unmount();
    }
  });

  it('adjusts adaptive difficulty on 3-right up and 2-wrong down, fixed in MockExam', () => {
    let st = createAdaptiveState('medium');
    st = updateAdaptiveState(st, true);
    st = updateAdaptiveState(st, true);
    expect(st.currentDifficulty).toBe('medium');
    st = updateAdaptiveState(st, true);
    expect(st.currentDifficulty).toBe('hard');
    expect(st.lastShift).toBe('up');

    st = updateAdaptiveState(st, false);
    expect(st.currentDifficulty).toBe('hard');
    st = updateAdaptiveState(st, false);
    expect(st.currentDifficulty).toBe('medium');
    expect(st.lastShift).toBe('down');

    // MockExam fixed difficulty
    const fixed = updateAdaptiveState(
      updateAdaptiveState(
        updateAdaptiveState(createAdaptiveState('medium'), true, { isFixed: true }),
        true,
        { isFixed: true },
      ),
      true,
      { isFixed: true },
    );
    expect(fixed.currentDifficulty).toBe('medium');
    expect(fixed.lastShift).toBeNull();
  });

  it('evaluates 3 daily tasks and 7-day check-in calendar makeup eligibility', () => {
    const todayKey = getLocalDateKey();
    const progress = makeProgress({
      coins: 120,
      dailyGoalQuestions: 10,
      dailyActivity: {
        date: todayKey,
        answeredCount: 10,
        lessonsCompleted: 1,
        reviewsCompleted: 5,
      },
      claimedDailyTaskIds: {},
    });
    const tasks = getDailyThreeTasks(progress);
    expect(tasks).toHaveLength(3);
    expect(tasks.every((t) => t.completed)).toBe(true);

    const cal = getCheckinCalendar(progress, 7);
    expect(cal).toHaveLength(7);
    expect(cal[6].isToday).toBe(true);
    expect(cal[6].active).toBe(true);
    expect(cal[0].canMakeup).toBe(true);
  });

  it('renders DailyTasksStrip and triggers claim and makeup callbacks', () => {
    const todayKey = getLocalDateKey();
    const onClaim = vi.fn();
    const onMakeup = vi.fn();
    const progress = makeProgress({
      coins: 100,
      makeupCardCount: 1,
      dailyActivity: {
        date: todayKey,
        answeredCount: 6,
        lessonsCompleted: 1,
        reviewsCompleted: 0,
      },
    });
    render(
      <DailyTasksStrip
        progress={progress}
        onClaimDailyTask={onClaim}
        onMakeupCheckin={onMakeup}
      />,
    );
    fireEvent.click(screen.getByRole('button', { name: /今日任務/ }));
    fireEvent.click(screen.getByRole('button', { name: /領取金幣/ }));
    expect(onClaim).toHaveBeenCalledWith('daily-unit', 20);

    fireEvent.click(screen.getAllByRole('button', { name: '用卡補' })[0]);
    expect(onMakeup).toHaveBeenCalledWith(expect.any(String), 0, true);
  });

  it('tracks zero-PII local retention analytics counters', () => {
    window.localStorage.removeItem(LOCAL_ANALYTICS_KEY);
    trackDailyOpen();
    trackUnitCompleted();
    trackSummaryDwell(2500);
    trackTaskCompleted();
    trackCosmeticBought();
    trackPetFed();
    trackInteractiveModeCompleted();
    const summary = getAnalyticsSummary();
    expect(summary.activeDaysTotal).toBe(1);
    expect(summary.unitsCompleted).toBe(1);
    expect(summary.avgSummaryDwellSec).toBe(2.5);
    expect(summary.tasksCompleted).toBe(1);
    expect(summary.cosmeticsBought).toBe(1);
    expect(summary.petFedCount).toBe(1);
    expect(summary.interactiveModesCompleted).toBe(1);
  });

  it('categorizes all badges across 4 categories and renders BadgeEncyclopedia', () => {
    const categories = new Set(BADGE_DEFINITIONS.map((b) => b.category));
    expect(categories.has('learning')).toBe(true);
    expect(categories.has('persistence')).toBe(true);
    expect(categories.has('exploration')).toBe(true);
    expect(categories.has('battle')).toBe(true);

    const progress = makeProgress({
      duoGamesPlayed: 1,
      perfectStageCount: 3,
    });
    const evaluated = evaluateBadges(progress);
    expect(evaluated.find((b) => b.id === 'duo-champion')?.unlocked).toBe(true);
    expect(evaluated.find((b) => b.id === 'perfect-scholar')?.unlocked).toBe(true);

    render(<BadgeEncyclopedia progress={progress} />);
    expect(screen.getByText(/冒險成就徽章牆/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: '對戰' }));
    expect(screen.getByText('對戰小達人')).toBeInTheDocument();
  });

  it('renders PetCompanionPanel and calls onFeedPet when affordable', () => {
    const onFeedPet = vi.fn();
    render(
      <PetCompanionPanel
        progress={makeProgress({ coins: 100 })}
        onFeedPet={onFeedPet}
      />,
    );
    expect(screen.getByText('藍鵲暖暖蛋')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /餵食愛心莓果/ }));
    expect(onFeedPet).toHaveBeenCalledWith(40);
  });

  it('renders Grade1StoryModal unlocking panels with cleared Grade 1 units', () => {
    render(
      <Grade1StoryModal
        open
        progress={makeProgress({
          stageStars: {
            '115-s1-g1-mandarin-u1-l1': 3,
            '115-s1-g1-math-u1-l1': 2,
          },
        })}
        onClose={vi.fn()}
      />,
    );
    expect(screen.getByText(/已完成 2 個一年級單元/)).toBeInTheDocument();
    expect(screen.getByText(/再過 1 關解鎖/)).toBeInTheDocument();
  });

  it('renders InteractivePracticeModal and switches between all 4 question modes', () => {
    const onReward = vi.fn();
    render(
      <InteractivePracticeModal
        open
        onClose={vi.fn()}
        onReward={onReward}
      />,
    );
    expect(screen.getByText('國字與注音')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /聽音選字/ }));
    expect(screen.getByRole('button', { name: /播放題目聲音/ })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /排序重組/ }));
    expect(screen.getByRole('button', { name: /檢查順序/ })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /圖形點選/ }));
    expect(screen.getByRole('img', { name: '植物構造互動點選圖' })).toBeInTheDocument();
  });

  it('shows encouraging targeted wrong feedback even without distractorNotes', () => {
    const q: Question = {
      id: 'q-test-fb',
      prompt: '哪一個是偶數？',
      options: ['3', '4', '5', '7'],
      answerIndex: 1,
      explanation: '偶數能被 2 整除。',
      hint: '想想看 2 的倍數。',
    };
    render(
      <BattleFeedbackPanel
        stageSubjectId="math"
        currentQuestion={q}
        isRetry={false}
        isAnswerCorrect={false}
        selectedOption={0}
        combo={0}
        hearts={2}
        allowHeartElimination
        currentIndex={0}
        queueLength={5}
        focusMode={false}
        speechSlowMode={false}
        canPlayQuestionAudio={false}
        isNextLocked={false}
        readLockRemainingMs={0}
        onOpenConceptDrawer={vi.fn()}
        onNext={vi.fn()}
      />,
    );
    expect(screen.getByText(/差一點！/)).toBeInTheDocument();
    expect(screen.getByText(/你剛選了「3」/)).toBeInTheDocument();
    expect(screen.getByText(/想想看 2 的倍數/)).toBeInTheDocument();
  });

  it('shows configurable 25-minute interval and mascot in EyeCareModal', () => {
    render(
      <EyeCareModal
        open
        intervalMinutes={25}
        onComplete={vi.fn()}
        onSkip={vi.fn()}
      />,
    );
    expect(screen.getByText(/25 分鐘/)).toBeInTheDocument();
    expect(screen.getByRole('img', { name: /黑熊阿福/ })).toBeInTheDocument();
  });

  it('P1-1 regression: normalizeProgress and mergePlayerProgress preserve all v47 fields', () => {
    const todayKey = getLocalDateKey();
    const raw = makeProgress({
      unlockedCosmeticIds: ['hat-crown', 'glasses-sun'],
      equippedCosmetics: { hat: 'hat-crown', glasses: 'glasses-sun' },
      unlockedMapThemeIds: ['theme-space'],
      selectedMapThemeId: 'theme-space',
      makeupCardCount: 2,
      analysisCardCount: 1,
      claimedDailyTaskIds: { [todayKey]: ['daily-unit'] },
      makeupCheckinDates: ['2026-12-29'],
      petState: { name: '小藍鵲', stage: 'junior', exp: 90, fedCount: 4 },
      duoGamesPlayed: 3,
      duoWinsCount: 2,
      perfectStageCount: 5,
      dailyGoalMinutes: 20,
      eyeCareIntervalMinutes: 30,
      fontScale: 'lg',
      highContrastFeedback: true,
      roundedFont: true,
      unlockedStoryPanelIds: ['g1-story-1'],
      dailyActivity: {
        date: todayKey,
        answeredCount: 8,
        lessonsCompleted: 1,
        reviewsCompleted: 1,
        reviewedQuestionsCount: 5,
      },
    });
    const roundTripped = normalizeProgress(JSON.parse(JSON.stringify(raw)));
    expect(roundTripped.unlockedCosmeticIds).toEqual(['hat-crown', 'glasses-sun']);
    expect(roundTripped.equippedCosmetics).toEqual({ hat: 'hat-crown', glasses: 'glasses-sun' });
    expect(roundTripped.unlockedMapThemeIds).toEqual(['theme-space']);
    expect(roundTripped.selectedMapThemeId).toBe('theme-space');
    expect(roundTripped.makeupCardCount).toBe(2);
    expect(roundTripped.analysisCardCount).toBe(1);
    expect(roundTripped.claimedDailyTaskIds?.[todayKey]).toEqual(['daily-unit']);
    expect(roundTripped.makeupCheckinDates).toEqual(['2026-12-29']);
    expect(roundTripped.petState?.stage).toBe('junior');
    expect(roundTripped.petState?.exp).toBe(90);
    expect(roundTripped.duoGamesPlayed).toBe(3);
    expect(roundTripped.duoWinsCount).toBe(2);
    expect(roundTripped.perfectStageCount).toBe(5);
    expect(roundTripped.eyeCareIntervalMinutes).toBe(30);
    expect(roundTripped.fontScale).toBe('lg');
    expect(roundTripped.roundedFont).toBe(true);
    expect(roundTripped.dailyActivity?.reviewedQuestionsCount).toBe(5);

    const merged = mergePlayerProgress(
      makeProgress({ unlockedCosmeticIds: ['hat-cap'], makeupCardCount: 1 }),
      roundTripped,
    );
    expect(merged.unlockedCosmeticIds).toContain('hat-cap');
    expect(merged.unlockedCosmeticIds).toContain('hat-crown');
    expect(merged.makeupCardCount).toBe(2);
    expect(merged.petState?.exp).toBe(90);
  });

  it('P1-2 regression: recomputeStudyStreak restores streak after makeup check-in', () => {
    const now = new Date(2026, 11, 31, 12, 0, 0);
    const broken = makeProgress({
      dailyHistory: {
        '2026-12-31': { answered: 5, correct: 5 },
        '2026-12-29': { answered: 5, correct: 5 },
      },
      lastStudyDate: '2026-12-31',
      studyStreakDays: 1,
    });
    expect(recomputeStudyStreak(broken, now)).toBe(1);
    const repaired = {
      ...broken,
      dailyHistory: {
        ...broken.dailyHistory,
        '2026-12-30': { answered: 0, correct: 0, studied: true },
      },
    };
    expect(recomputeStudyStreak(repaired, now)).toBe(3);
  });

  it('P1-4 & P2-1 regression: applyBattleResultToProgress tracks reviewedQuestionsCount, pet XP boost, and perfectStageCount', () => {
    const now = new Date(2026, 11, 31, 12, 0, 0);
    const start = makeProgress({
      xp: 0,
      coins: 0,
      petState: { name: '小藍鵲', stage: 'evolved', exp: 200, fedCount: 10 },
    });
    const afterReview = applyBattleResultToProgress(
      start,
      {
        stageId: 'wrong-review',
        subjectId: 'math',
        stageTitle: '錯題複習',
        stars: 3,
        xpEarned: 100,
        coinsEarned: 20,
        correctCount: 5,
        totalCount: 5,
        wrongQuestions: [],
        solvedWrongIds: [],
        isReviewMode: true,
        battleMode: 'wrong-review',
        attemptOutcomes: [],
        repairedCount: 0,
      },
      now,
    );
    expect(afterReview.xp).toBe(115); // +15% evolved pet boost
    expect(afterReview.dailyActivity?.reviewedQuestionsCount).toBe(5);
    const fsrsTask = getDailyThreeTasks(afterReview, now).find(
      (t) => t.id === 'daily-fsrs',
    );
    expect(fsrsTask?.completed).toBe(true);

    const afterStage = applyBattleResultToProgress(
      afterReview,
      {
        stageId: '115-s1-g5-math-u1-l1',
        subjectId: 'math',
        stageTitle: '第一課',
        stars: 3,
        xpEarned: 100,
        coinsEarned: 30,
        correctCount: 5,
        totalCount: 5,
        wrongQuestions: [],
        solvedWrongIds: [],
        isReviewMode: false,
        battleMode: 'stage',
        attemptOutcomes: [],
        repairedCount: 0,
      },
      now,
    );
    expect(afterStage.perfectStageCount).toBe(1);
  });

  it('P2-7 regression: useEyeCareTimer preserves accumulated time when paused during battle', () => {
    vi.useFakeTimers();
    try {
      const { result, rerender } = renderHook(
        ({ paused }) =>
          useEyeCareTimer({
            enabled: true,
            paused,
            resetKey: 'p1',
            intervalSeconds: 25,
          }),
        { initialProps: { paused: false } },
      );

      act(() => {
        vi.advanceTimersByTime(10_000);
      });
      expect(result.current.eyeCareOpen).toBe(false);

      // Pause during battle for 30s — must NOT open AND must NOT reset active seconds
      rerender({ paused: true });
      act(() => {
        vi.advanceTimersByTime(30_000);
      });
      expect(result.current.eyeCareOpen).toBe(false);

      // Resume — only 15s left should trigger reminder
      rerender({ paused: false });
      act(() => {
        vi.advanceTimersByTime(14_000);
      });
      expect(result.current.eyeCareOpen).toBe(false);
      act(() => {
        vi.advanceTimersByTime(1_000);
      });
      expect(result.current.eyeCareOpen).toBe(true);
    } finally {
      vi.useRealTimers();
    }
  });

  it('P2-3 & P2-4 regression: ShopCosmeticsPanel exposes keyboard preview buttons and InteractivePracticeModal avoids simple reverse order', () => {
    render(
      <ShopCosmeticsPanel
        progress={makeProgress({ coins: 500 })}
        onBuyCosmetic={vi.fn()}
        onEquipCosmetic={vi.fn()}
        onBuyMapTheme={vi.fn()}
        onSelectMapTheme={vi.fn()}
        onBuyConsumable={vi.fn()}
      />,
    );
    expect(screen.getAllByRole('button', { name: '試穿預覽' }).length).toBeGreaterThan(0);

    const { unmount } = render(
      <InteractivePracticeModal open onClose={vi.fn()} onReward={vi.fn()} />,
    );
    // Right column first item is index 2 ('ㄏㄨˊ ㄉㄧㄝˊ'), not reverse index 3 ('ㄨㄣ ㄋㄨㄢˇ')
    const rightButtons = screen.getAllByRole('button', {
      name: /ㄇㄠˋ ㄒㄧㄢˇ|ㄊㄞˊ ㄨㄢ|ㄏㄨˊ ㄉㄧㄝˊ|ㄨㄣ ㄋㄨㄢˇ/,
    });
    expect(rightButtons[0]).toHaveTextContent('ㄏㄨˊ ㄉㄧㄝˊ');
    unmount();
  });
});
