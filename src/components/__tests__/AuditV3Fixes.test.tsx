import '@testing-library/jest-dom/vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { PlayerProgress, Question, Stage } from '../../types/quiz';
import { buildHintLevels } from '../../utils/workedExample';
import HanziPractice from '../HanziPractice';
import MockExamArena from '../MockExamArena';
import { ParentGateModal } from '../ParentGateModal';
import ParentWeeklyReportModal from '../ParentWeeklyReportModal';

function createBaseProgress(overrides: Partial<PlayerProgress> = {}): PlayerProgress {
  return {
    nickname: '小勇者',
    selectedAvatarId: 'hero-knight',
    unlockedAvatarIds: ['hero-knight'],
    xp: 200,
    coins: 300,
    stageStars: {},
    wrongQuestionIds: [],
    wrongQuestionSnapshots: {},
    wrongMistakeCounts: {},
    totalCorrect: 15,
    totalAnswered: 20,
    soundEnabled: false,
    customStages: [],
    selectedGrade: 3,
    selectedSemester: 1,
    ...overrides,
  };
}

function createMockExamStage(id = 'mock-v3-test'): Stage {
  return {
    id,
    subjectId: 'science',
    title: '三年級上學期自然模擬考',
    description: 'V3 測試模擬考',
    difficulty: 'medium',
    monsterId: 'slime',
    monsterName: '自然試煉王',
    monsterHp: 100,
    questions: [
      {
        id: 'mock-v3-q1',
        prompt: '植物的根主要負責哪一項功能？',
        options: ['吸收水分與養分', '進行光合作用', '吸引蜜蜂授粉', '散播種子'],
        answerIndex: 0,
        explanation: '植物的根主要負責吸收水分與礦物質並固定植株。',
      },
      {
        id: 'mock-v3-q2',
        prompt: '水在 1 大氣壓下幾度會沸騰？',
        options: ['0 度', '50 度', '100 度', '200 度'],
        answerIndex: 2,
        explanation: '水在 1 大氣壓下的沸點是攝氏 100 度。',
      },
    ],
  };
}

describe('Audit V3 Fixes', () => {
  beforeEach(() => {
    window.sessionStorage.clear();
  });

  it('MockExamArena requires exit confirmation after answering and persists/restores draft in sessionStorage', () => {
    const onExit = vi.fn();
    const stage = createMockExamStage('mock-v3-draft-stage');

    const { unmount } = render(
      <MockExamArena
        stage={stage}
        grade={3}
        semester={1}
        onFinishExam={vi.fn()}
        onRetryWrongOnly={vi.fn()}
        onExit={onExit}
      />,
    );

    // Answer Q1
    fireEvent.click(screen.getByRole('button', { name: /吸收水分與養分/ }));

    // Draft should be saved in sessionStorage with shuffled optionOrders mapping back to original index 0
    const savedRaw = window.sessionStorage.getItem('edu-quiz-mock-draft-mock-v3-draft-stage');
    expect(savedRaw).not.toBeNull();
    const savedDraft = JSON.parse(savedRaw as string) as {
      answers: Record<number, number>;
      optionOrders: number[][];
    };
    const chosenShuffledIdx = savedDraft.answers[0];
    expect(typeof chosenShuffledIdx).toBe('number');
    expect(savedDraft.optionOrders[0][chosenShuffledIdx]).toBe(0);

    // Clicking 離開考場 should open confirmation dialog instead of exiting immediately
    fireEvent.click(screen.getByRole('button', { name: /離開考場/ }));
    expect(onExit).not.toHaveBeenCalled();
    expect(screen.getByRole('dialog', { name: '離開考場確認' })).toBeInTheDocument();

    // Cancel keeps exam open
    fireEvent.click(screen.getByRole('button', { name: '繼續作答' }));
    expect(screen.queryByRole('dialog', { name: '離開考場確認' })).not.toBeInTheDocument();

    // Simulate reload: unmount and remount should restore draft & show notice
    unmount();
    render(
      <MockExamArena
        stage={stage}
        grade={3}
        semester={1}
        onFinishExam={vi.fn()}
        onRetryWrongOnly={vi.fn()}
        onExit={onExit}
      />,
    );
    expect(screen.getByText(/已為你恢復上次未完成的模擬考進度/)).toBeInTheDocument();
    expect(screen.getByText(/已作答 1\/2/)).toBeInTheDocument();

    // Confirmed exit clears draft and calls onExit
    fireEvent.click(screen.getByRole('button', { name: /離開考場/ }));
    fireEvent.click(screen.getByRole('button', { name: '確定離開' }));
    expect(onExit).toHaveBeenCalledTimes(1);
    expect(window.sessionStorage.getItem('edu-quiz-mock-draft-mock-v3-draft-stage')).toBeNull();
  });

  it('ParentGateModal renders dynamic adult math challenge (3-digit x 2-digit or 2-step mixed)', () => {
    render(
      <ParentGateModal
        open={true}
        onSuccess={vi.fn()}
        onClose={vi.fn()}
      />,
    );

    const expr = screen.getByText(/(\d+ × \d+(?: - \d+)?)\s*=\s*\?/);
    const twoStepMatch = expr.textContent?.match(/(\d+) × (\d+) - (\d+)/);
    const mulMatch = expr.textContent?.match(/(\d+) × (\d+)\s*=\s*\?/);
    if (twoStepMatch) {
      expect(Number(twoStepMatch[1])).toBeGreaterThanOrEqual(24);
      expect(Number(twoStepMatch[2])).toBeGreaterThanOrEqual(13);
      expect(Number(twoStepMatch[3])).toBeGreaterThanOrEqual(45);
    } else {
      expect(mulMatch).not.toBeNull();
      expect(Number(mulMatch?.[1])).toBeGreaterThanOrEqual(100);
      expect(Number(mulMatch?.[2])).toBeGreaterThanOrEqual(13);
    }
  });

  it('buildHintLevels never outputs math-specific equation prompts for non-math questions', () => {
    const nonMathQ: Question = {
      id: 'v3-non-math-hint',
      subjectId: 'science',
      prompt: '下列哪一種動物是哺乳類？',
      options: ['海豚', '青蛙', '麻雀', '蝴蝶'],
      answerIndex: 0,
      explanation: '海豚是胎生且以母乳哺育幼獸的海洋哺乳類動物。',
    };

    const [level1, level2, level3] = buildHintLevels(nonMathQ);
    expect(level1).toBeTruthy();
    expect(level2).not.toContain('寫成算式');
    expect(level3).not.toContain('寫成算式');
    expect(level2).not.toContain('乘除');
  });

  it('HanziPractice displays Taiwan MOE stroke-order notice and 1-click freehand switch for 火', () => {
    render(
      <HanziPractice
        progress={createBaseProgress({ selectedGrade: 1 })}
        initialChars={['火']}
        onCompleteHanzi={vi.fn()}
      />,
    );

    expect(screen.getByText(/開源描紅字庫筆順與臺灣教育部國字標準筆順略有差異/)).toBeInTheDocument();
    const switchBtn = screen.getByRole('button', { name: '改用自由手寫畫布' });
    fireEvent.click(switchBtn);
    expect(screen.getByText(/已為「火」切換為自由手寫畫布/)).toBeInTheDocument();
  });

  it('ParentWeeklyReportModal shows failure message when clipboard API and execCommand both fail', async () => {
    const origClipboard = navigator.clipboard;
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: {
        writeText: vi.fn().mockRejectedValue(new Error('Clipboard denied')),
      },
    });
    const origExecCommand = document.execCommand;
    document.execCommand = vi.fn().mockReturnValue(false);

    try {
      render(
        <ParentWeeklyReportModal
          open={true}
          progress={createBaseProgress()}
          onClose={vi.fn()}
        />,
      );

      fireEvent.click(screen.getByRole('button', { name: /複製 LINE 摘要/ }));
      await waitFor(() => {
        expect(screen.getByText('複製失敗，請手動截圖')).toBeInTheDocument();
      });
    } finally {
      Object.defineProperty(navigator, 'clipboard', {
        configurable: true,
        value: origClipboard,
      });
      document.execCommand = origExecCommand;
    }
  });
});
