import '@testing-library/jest-dom/vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Stage } from '../../types/quiz';
import { DEFAULT_PROGRESS } from '../../utils/storage';
import { BattleSummary, type BattleResult } from '../BattleSummary';
import { HanziPractice } from '../HanziPractice';
import { MockExamArena } from '../MockExamArena';

vi.mock('canvas-confetti', () => ({ default: vi.fn() }));
vi.mock('hanzi-writer', () => ({
  default: {
    create: () => ({
      animateCharacter: vi.fn(),
      quiz: vi.fn(),
      cancelQuiz: vi.fn(),
      showOutline: vi.fn(),
      hideOutline: vi.fn(),
      showCharacter: vi.fn(),
      hideCharacter: vi.fn(),
    }),
  },
}));

const sampleStage: Stage = {
  id: 'v46-mock-stage',
  subjectId: 'math',
  title: 'V46 模擬考測試卷',
  description: '測試第 1 題離開確認',
  difficulty: 'easy',
  monsterId: 'slime',
  monsterName: '小史萊姆',
  monsterHp: 40,
  questions: [
    {
      id: 'v46-q1',
      prompt: '6 + 4 等於多少？',
      options: ['9', '10', '11', '12'],
      answerIndex: 1,
      explanation: '6 + 4 = 10。',
    },
  ],
};

describe('V46 report fixes', () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
  });

  it('P2: MockExamArena confirms exit even on Q1 when answeredCount === 0 and supports cancel', () => {
    const onExit = vi.fn();
    render(
      <MockExamArena
        stage={sampleStage}
        grade={3}
        semester={1}
        timeLimitSec={600}
        onFinishExam={vi.fn()}
        onRetryWrongOnly={vi.fn()}
        onExit={onExit}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: /離開考場/ }));
    expect(onExit).not.toHaveBeenCalled();
    expect(screen.getByRole('dialog', { name: '離開考場確認' })).toBeInTheDocument();
    expect(screen.getByText(/目前尚未作答。確定要現在離開考場嗎？/)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: '暫存並離開' })).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: '繼續作答' }));
    expect(screen.queryByRole('dialog', { name: '離開考場確認' })).not.toBeInTheDocument();
    expect(onExit).not.toHaveBeenCalled();
  });

  it('P3: HanziPractice shows inline error when submitting blank custom hanzi and clears on edit', () => {
    render(
      <HanziPractice
        progress={DEFAULT_PROGRESS}
        onCompleteHanzi={vi.fn()}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: '自訂練字' }));
    expect(screen.getByRole('alert')).toHaveTextContent('請先輸入至少一個國字再按「自訂練字」喔！');

    const input = screen.getByLabelText('自訂聯絡簿生字');
    fireEvent.change(input, { target: { value: '春' } });
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('P3: BattleSummary clarifies thinking time average label distinct from total durationSec', () => {
    const result: BattleResult = {
      stageId: sampleStage.id,
      subjectId: 'math',
      stageTitle: sampleStage.title,
      stars: 3,
      xpEarned: 45,
      coinsEarned: 25,
      correctCount: 1,
      totalCount: 1,
      wrongQuestions: [],
      solvedWrongIds: [],
      isReviewMode: false,
      battleMode: 'stage',
      attemptOutcomes: [
        {
          question: sampleStage.questions[0],
          wasCorrect: true,
          responseTimeMs: 3000,
          usedHint: false,
        },
      ],
      repairedCount: 0,
      durationSec: 12,
    };

    render(
      <BattleSummary
        result={result}
        stage={sampleStage}
        selectedAvatarId="hero"
        initialXp={0}
        maxCombo={1}
        focusMode={true}
        speechSlowMode={false}
        onRetry={vi.fn()}
        onExit={vi.fn()}
      />,
    );

    expect(screen.getByText('12 秒')).toBeInTheDocument();
    expect(screen.getByText('平均作答思考 3 秒')).toBeInTheDocument();
  });
});
