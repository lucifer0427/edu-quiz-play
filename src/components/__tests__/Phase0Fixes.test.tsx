import '@testing-library/jest-dom/vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { PlayerProgress, Question, Stage } from '../../types/quiz';
import { getTodayStudyStats, getWeeklyHistorySummary } from '../../utils/dailyStudy';
import { DEFAULT_PROGRESS } from '../../utils/storage';
import { MathToolsModal } from '../MathToolsModal';
import { MockExamArena } from '../MockExamArena';
import { WrongBook } from '../WrongBook';

function makeProgress(overrides: Partial<PlayerProgress> = {}): PlayerProgress {
  return {
    ...DEFAULT_PROGRESS,
    soundEnabled: false,
    selectedGrade: 5,
    selectedSemester: 1,
    ...overrides,
  };
}

describe('Phase 0 remediation tests', () => {
  beforeEach(() => {
    window.sessionStorage.clear();
    window.localStorage.clear();
  });

  it('WrongBook masks correct answer and explanation by default until toggled', () => {
    const q: Question = {
      id: 'p0-wb-q1',
      prompt: '臺灣北回歸線經過下列哪一個縣市？',
      options: ['基隆市', '嘉義縣', '屏東縣', '臺北市'],
      answerIndex: 1,
      explanation: '北回歸線橫經澎湖、嘉義、南投與花蓮。',
    };
    const progress = makeProgress({
      wrongQuestionIds: [q.id],
      wrongQuestionSnapshots: {
        [q.id]: {
          ...q,
          subjectId: 'social',
          stageTitle: '第1課',
        },
      },
    });

    render(
      <WrongBook
        progress={progress}
        onRemoveWrongId={vi.fn()}
        onStartWrongReview={vi.fn()}
      />,
    );

    expect(screen.queryByText(/小老師解析：/)).not.toBeInTheDocument();
    expect(screen.queryByText(/✓ 嘉義縣/)).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /查看答案與解析/ }));
    expect(screen.getByText(/小老師解析：/)).toBeInTheDocument();
    expect(screen.getByText(/✓ 嘉義縣/)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /隱藏答案與解析/ }));
    expect(screen.queryByText(/小老師解析：/)).not.toBeInTheDocument();
  });

  it('MockExamArena save-and-exit preserves session draft for resuming later', () => {
    const stage: Stage = {
      id: 'p0-mock-save-exit',
      subjectId: 'social',
      title: 'Phase 0 模擬考',
      description: '測試暫存並離開',
      difficulty: 'medium',
      monsterId: 'slime',
      monsterName: '守關獸',
      monsterHp: 100,
      questions: [
        {
          id: 'p0-m1',
          prompt: '題目一',
          options: ['選項甲', '選項乙', '選項丙', '選項丁'],
          answerIndex: 0,
          explanation: '解析一',
        },
      ],
    };
    const onExit = vi.fn();

    render(
      <MockExamArena
        stage={stage}
        grade={5}
        semester={1}
        onFinishExam={vi.fn()}
        onRetryWrongOnly={vi.fn()}
        onExit={onExit}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: /選項甲/ }));
    fireEvent.click(screen.getByRole('button', { name: /離開考場/ }));
    fireEvent.click(screen.getByRole('button', { name: '暫存並離開' }));

    expect(onExit).toHaveBeenCalledTimes(1);
    expect(window.sessionStorage.getItem('edu-quiz-mock-draft-p0-mock-save-exit')).not.toBeNull();
  });

  it('dailyStudy keeps getWeeklyHistorySummary today point synced with answeredToday', () => {
    const now = new Date('2026-12-21T10:00:00');
    const progress = makeProgress({
      dailyActivity: {
        date: '2026-12-21',
        answeredCount: 61,
        lessonsCompleted: 1,
        reviewsCompleted: 1,
      },
      dailyHistory: {
        '2026-12-21': { answered: 53, correct: 45 },
      },
    });

    const todayStats = getTodayStudyStats(progress, now);
    const weekly = getWeeklyHistorySummary(progress, now);
    const todayPoint = weekly.days.find((d) => d.dateKey === todayStats.todayKey);

    expect(todayStats.answeredToday).toBe(61);
    expect(todayPoint?.answered).toBe(61);
  });

  it('MathToolsModal clock quiz wrong answer does not leak exact answer', () => {
    render(
      <MathToolsModal open={true} onAwardCoins={vi.fn()} onClose={vi.fn()} />,
    );

    fireEvent.click(screen.getByRole('button', { name: /互動時鐘教具/ }));
    fireEvent.click(screen.getByRole('button', { name: /考考你：現在幾點幾分？/ }));

    const buttons = screen
      .getAllByRole('button')
      .filter((btn) => /^\d{1,2}:\d{2}$/.test(btn.textContent?.trim() ?? ''));
    expect(buttons.length).toBe(4);

    // Click buttons until we trigger wrong feedback (at least 3 of 4 are wrong)
    for (const btn of buttons) {
      fireEvent.click(btn);
      const hint = screen.queryByText(/再試試看！先看短針/);
      if (hint) {
        expect(hint.textContent).not.toMatch(/\(\d+\)/);
        break;
      }
    }
    expect(screen.getByText(/再試試看！先看短針/)).toBeInTheDocument();
  });
});
