import '@testing-library/jest-dom/vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { PlayerProgress } from '../../types/quiz';
import {
  getWeeklyHistorySummary,
  recordDailyStudyActivity,
} from '../../utils/dailyStudy';
import HeroShop from '../HeroShop';
import ParentWeeklyReportModal from '../ParentWeeklyReportModal';

function createBaseProgress(overrides: Partial<PlayerProgress> = {}): PlayerProgress {
  return {
    nickname: '小冒險家',
    selectedAvatarId: 'hero-knight',
    unlockedAvatarIds: ['hero-knight'],
    xp: 240,
    coins: 500,
    stageStars: { '115-s1-g5-math-u1': 3 },
    wrongQuestionIds: [],
    wrongQuestionSnapshots: {},
    wrongMistakeCounts: {},
    totalCorrect: 24,
    totalAnswered: 30,
    soundEnabled: false,
    customStages: [],
    selectedGrade: 5,
    selectedSemester: 1,
    ...overrides,
  };
}

describe('Audit V2 Fixes', () => {
  it('HeroShop requires confirmation before unlocking a hero and does not deduct coins on cancel', () => {
    const onUnlockAvatar = vi.fn();
    render(
      <HeroShop
        progress={createBaseProgress({ coins: 500 })}
        onSelectAvatar={vi.fn()}
        onUnlockAvatar={onUnlockAvatar}
        onUpdateNickname={vi.fn()}
      />,
    );

    const unlockButtons = screen.getAllByRole('button', { name: /花費 \d+ 金幣解鎖/ });
    expect(unlockButtons.length).toBeGreaterThan(0);

    fireEvent.click(unlockButtons[0]);
    expect(onUnlockAvatar).not.toHaveBeenCalled();
    expect(screen.getByText(/確定要兌換/)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: '先不要' }));
    expect(onUnlockAvatar).not.toHaveBeenCalled();
    expect(screen.queryByText(/確定要兌換/)).not.toBeInTheDocument();

    fireEvent.click(unlockButtons[0]);
    fireEvent.click(screen.getByRole('button', { name: '確定兌換' }));
    expect(onUnlockAvatar).toHaveBeenCalledTimes(1);
  });

  it('HeroShop shows role=alert and blocks blank nickname submission', () => {
    const onUpdateNickname = vi.fn();
    render(
      <HeroShop
        progress={createBaseProgress()}
        onSelectAvatar={vi.fn()}
        onUnlockAvatar={vi.fn()}
        onUpdateNickname={onUpdateNickname}
      />,
    );

    const input = screen.getByLabelText('冒險者暱稱：');
    fireEvent.change(input, { target: { value: '   ' } });
    fireEvent.click(screen.getByRole('button', { name: '儲存暱稱' }));

    expect(onUpdateNickname).not.toHaveBeenCalled();
    expect(screen.getByRole('alert')).toHaveTextContent('請輸入至少 1 個字的冒險者暱稱喔！');

    fireEvent.change(input, { target: { value: '小勇者' } });
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: '儲存暱稱' }));
    expect(onUpdateNickname).toHaveBeenCalledWith('小勇者');
  });

  it('ParentWeeklyReportModal validates today date, infers missing snapshot subjects without defaulting to mandarin, and closes on backdrop click', async () => {
    const onClose = vi.fn();
    const origClipboard = navigator.clipboard;
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText: vi.fn().mockResolvedValue(undefined) },
    });
    const progress = createBaseProgress({
      dailyActivity: {
        date: '2020-01-01', // stale date should display 0 answered today
        answeredCount: 15,
        lessonsCompleted: 1,
        reviewsCompleted: 1,
      },
      wrongQuestionIds: ['115-s1-g5-science-u1-q1', 'legacy-orphan-q99'],
      wrongQuestionSnapshots: {}, // simulate trimmed snapshots
    });

    try {
      render(
        <ParentWeeklyReportModal
          open={true}
          progress={progress}
          onClose={onClose}
        />,
      );

      // Stale dailyActivity must show 0 today
      expect(screen.getByText('今日已答 0 題')).toBeInTheDocument();
      // Missing snapshot with parseable ID infers science, unknown falls back to 未分類 (never 國語)
      expect(screen.getAllByText(/自然/).length).toBeGreaterThan(0);
      expect(screen.getAllByText(/未分類/).length).toBeGreaterThan(0);
      expect(screen.queryByText('國語')).not.toBeInTheDocument();

      // Copy LINE summary button works when clipboard succeeds
      fireEvent.click(screen.getByRole('button', { name: /複製 LINE 摘要/ }));
      expect(await screen.findByText('已複製 LINE 摘要！')).toBeInTheDocument();

      // Backdrop click closes modal
      const dialog = screen.getByRole('dialog');
      fireEvent.click(dialog);
      expect(onClose).toHaveBeenCalledTimes(1);
    } finally {
      Object.defineProperty(navigator, 'clipboard', {
        configurable: true,
        value: origClipboard,
      });
    }
  });

  it('recordDailyStudyActivity maintains 14-day dailyHistory sliding window and computes weekly delta', () => {
    const now = new Date('2026-12-13T10:00:00');
    const progress = createBaseProgress({
      dailyHistory: {
        '2026-11-01': { answered: 99, correct: 90 }, // > 14 days old, should be pruned
        '2026-12-03': { answered: 8, correct: 6 }, // prev week
        '2026-12-12': { answered: 10, correct: 9 }, // this week
      },
    });

    const patch = recordDailyStudyActivity(
      progress,
      { answered: 6, correct: 5 },
      now,
    );

    expect(patch.dailyHistory?.['2026-11-01']).toBeUndefined();
    expect(patch.dailyHistory?.['2026-12-13']).toEqual({ answered: 6, correct: 5 });

    const weekly = getWeeklyHistorySummary(
      { ...progress, ...patch },
      now,
    );
    expect(weekly.days).toHaveLength(7);
    expect(weekly.thisWeekAnswered).toBe(16);
    expect(weekly.thisWeekCorrect).toBe(14);
    expect(weekly.prevWeekAnswered).toBe(8);
    expect(weekly.answeredDelta).toBe(8);
  });
});
