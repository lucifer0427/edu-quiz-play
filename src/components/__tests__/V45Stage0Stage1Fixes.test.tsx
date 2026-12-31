import '@testing-library/jest-dom/vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { FsrsCardState, PlayerProgress, Stage } from '../../types/quiz';
import {
  BGM_STORAGE_KEY,
  isBgmEnabled,
  playBuzzer,
  playCoin,
  playFanfare,
  playStarChime,
  setBgmEnabled,
  setBgmFocusMuted,
  setSoundEnabled,
  toggleBgm,
} from '../../utils/sound';
import { DEFAULT_PROGRESS } from '../../utils/storage';
import { BattleArena } from '../BattleArena';
import { BattleSummary, type BattleResult } from '../BattleSummary';
import { MockExamArena } from '../MockExamArena';
import { WrongBook } from '../WrongBook';

vi.mock('canvas-confetti', () => ({ default: vi.fn() }));

const sampleStage: Stage = {
  id: 'v45-test-stage',
  subjectId: 'math',
  title: '測試通關關卡',
  description: '驗證結算畫面不會重設回第一題',
  difficulty: 'easy',
  monsterId: 'slime',
  monsterName: '小史萊姆',
  monsterHp: 40,
  questions: [
    {
      id: 'v45-q1',
      prompt: '1 + 1 等於多少？',
      options: ['1', '2', '3', '4'],
      answerIndex: 1,
      explanation: '1 加 1 等於 2。',
    },
  ],
};

function makeBaseProgress(): PlayerProgress {
  return {
    ...DEFAULT_PROGRESS,
    nickname: '小冒險家',
    selectedAvatarId: 'hero',
    selectedGrade: 3,
    xp: 50,
    coins: 100,
    totalAnswered: 5,
    totalCorrect: 4,
    soundEnabled: true,
    stageStars: {},
    wrongQuestionIds: [],
    wrongQuestionSnapshots: {},
    wrongMistakeCounts: {},
    fsrsCards: {},
  };
}

function makeCard(questionId: string, lapses = 0): FsrsCardState {
  const nowIso = new Date().toISOString();
  return {
    questionId,
    stability: 1,
    difficulty: 5,
    elapsedDays: 0,
    scheduledDays: 1,
    dueAt: nowIso,
    lastReviewedAt: nowIso,
    reps: 1,
    lapses,
    state: lapses > 0 ? 'relearning' : 'review',
  };
}

describe('V45 Stage 0 & Stage 1.2 / 1.4 fixes', () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    setSoundEnabled(true);
    setBgmFocusMuted(false);
    setBgmEnabled(false);
  });

  it('0.1: BattleArena stays on BattleSummary when onFinishBattle returns fresh fsrsCards & wrongMistakeCounts (stage mode)', () => {
    function StatefulParent() {
      const [fsrsCards, setFsrsCards] = useState<Record<string, FsrsCardState>>({});
      const [wrongMistakeCounts, setWrongMistakeCounts] = useState<Record<string, number>>({});
      const [finishCount, setFinishCount] = useState(0);

      const handleFinish = (_res: BattleResult) => {
        setFinishCount((c) => c + 1);
        setFsrsCards((prev) => ({ ...prev, 'v45-q1': makeCard('v45-q1') }));
        setWrongMistakeCounts((prev) => ({ ...prev, 'v45-q1': 0 }));
      };

      return (
        <div>
          <span data-testid="finish-count">{finishCount}</span>
          <BattleArena
            stage={sampleStage}
            selectedAvatarId="hero"
            currentXp={50}
            battleMode="stage"
            isWrongReviewMode={false}
            focusMode={true}
            speechSlowMode={false}
            autoReadQuestion={false}
            isOverlayOpen={false}
            fsrsCards={fsrsCards}
            wrongMistakeCounts={wrongMistakeCounts}
            onFinishBattle={handleFinish}
            onExit={vi.fn()}
          />
        </div>
      );
    }

    render(<StatefulParent />);
    fireEvent.click(screen.getByRole('button', { name: /2$/ }));
    fireEvent.click(screen.getByRole('button', { name: /查看結算/ }));

    expect(screen.getByTestId('finish-count')).toHaveTextContent('1');
    expect(screen.getByTestId('battle-summary-card')).toBeInTheDocument();
    expect(screen.getByText('冒險大勝利！')).toBeInTheDocument();
    expect(screen.getByText(/本回合 100% 全對通關/)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /2$/ })).not.toBeInTheDocument();
  });

  it('0.1: BattleArena stays on BattleSummary in wrong-review mode when parent updates fsrsCards', () => {
    const reviewStage: Stage = {
      ...sampleStage,
      id: 'wrong-review-stage',
      questions: [
        ...sampleStage.questions,
        {
          id: 'v45-q2',
          prompt: '2 + 2 等於多少？',
          options: ['3', '4', '5', '6'],
          answerIndex: 1,
          explanation: '2 加 2 等於 4。',
        },
      ],
    };

    function StatefulReviewParent() {
      const [fsrsCards, setFsrsCards] = useState<Record<string, FsrsCardState>>({});
      const [wrongMistakeCounts, setWrongMistakeCounts] = useState<Record<string, number>>({});
      return (
        <BattleArena
          stage={reviewStage}
          selectedAvatarId="hero"
          currentXp={80}
          battleMode="wrong-review"
          isWrongReviewMode={true}
          focusMode={true}
          speechSlowMode={false}
          autoReadQuestion={false}
          isOverlayOpen={false}
          fsrsCards={fsrsCards}
          wrongMistakeCounts={wrongMistakeCounts}
          onFinishBattle={() => {
            setFsrsCards({ 'v45-q1': makeCard('v45-q1') });
            setWrongMistakeCounts({ 'v45-q1': 1 });
          }}
          onExit={vi.fn()}
        />
      );
    }

    render(<StatefulReviewParent />);
    // Answer Q1 (could be shuffled so match exact answer text)
    const firstOpt = screen.queryByRole('button', { name: /2$/ });
    if (screen.getByText(/1 \+ 1/).textContent) {
      fireEvent.click(firstOpt!);
    } else {
      fireEvent.click(screen.getByRole('button', { name: /4$/ }));
    }
    fireEvent.click(screen.getByRole('button', { name: /下一題/ }));
    // Answer Q2
    if (screen.queryByText(/2 \+ 2/)) {
      fireEvent.click(screen.getByRole('button', { name: /4$/ }));
    } else {
      fireEvent.click(screen.getByRole('button', { name: /2$/ }));
    }
    fireEvent.click(screen.getByRole('button', { name: /查看結算/ }));

    expect(screen.getByTestId('battle-summary-card')).toBeInTheDocument();
  });

  it('0.6: MockExamArena always shows confirmation modal on submit even when 0 unanswered and 0 flagged', () => {
    const onFinishExam = vi.fn();
    render(
      <MockExamArena
        stage={sampleStage}
        grade={3}
        semester={1}
        timeLimitSec={600}
        onFinishExam={onFinishExam}
        onRetryWrongOnly={vi.fn()}
        onExit={vi.fn()}
      />,
    );

    // Answer the only question
    fireEvent.click(screen.getByRole('button', { name: /2$/ }));
    // Request submit
    fireEvent.click(screen.getAllByRole('button', { name: /交卷/ })[0]);

    // Must NOT submit immediately; confirmation dialog must appear
    expect(onFinishExam).not.toHaveBeenCalled();
    expect(screen.getByText(/所有 1 題都已作答完成（未答 0 題），確定要現在交卷嗎？/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /確定.*交卷/ }));
    expect(onFinishExam).toHaveBeenCalledTimes(1);
  });

  it('0.7: WrongBook deduplicates identical normalized prompts in displayed list and removes all merged IDs', () => {
    const onRemoveWrongId = vi.fn();
    const progress: PlayerProgress = {
      ...makeBaseProgress(),
      wrongQuestionIds: ['dup-a', 'dup-b', 'uniq-c'],
      wrongQuestionSnapshots: {
        'dup-a': {
          id: 'dup-a',
          subjectId: 'social',
          stageTitle: '單元一',
          prompt: '配合「第一課」課文內容：臺灣四面環海帶來什麼特色？',
          options: ['海洋資源豐富', '全年無雨', '全是平原', '位於寒帶'],
          answerIndex: 0,
          explanation: '四面環海帶來豐富漁業與航運資源。',
        },
        'dup-b': {
          id: 'dup-b',
          subjectId: 'social',
          stageTitle: '單元二',
          prompt: '配合「第二課」課文內容：臺灣四面環海帶來什麼特色？',
          options: ['海洋資源豐富', '全年無雨', '全是平原', '位於寒帶'],
          answerIndex: 0,
          explanation: '四面環海帶來豐富漁業與航運資源。',
        },
        'uniq-c': {
          id: 'uniq-c',
          subjectId: 'math',
          stageTitle: '單元三',
          prompt: '3 × 4 等於多少？',
          options: ['10', '11', '12', '13'],
          answerIndex: 2,
          explanation: '3 × 4 = 12。',
        },
      },
      wrongMistakeCounts: { 'dup-a': 1, 'dup-b': 3, 'uniq-c': 1 },
      fsrsCards: {
        'dup-a': makeCard('dup-a', 1),
        'dup-b': makeCard('dup-b', 3),
        'uniq-c': makeCard('uniq-c', 1),
      },
    };

    render(
      <WrongBook
        progress={progress}
        onRemoveWrongId={onRemoveWrongId}
        onStartWrongReview={vi.fn()}
      />,
    );

    expect(screen.getAllByRole('heading', { name: /臺灣四面環海帶來什麼特色？/ })).toHaveLength(1);
    expect(screen.getByText(/已合併 2 筆同題/)).toBeInTheDocument();
    expect(screen.getByText(/錯 3 次/)).toBeInTheDocument();
    expect(progress.wrongQuestionIds).toHaveLength(3);

    const removeButtons = screen.getAllByRole('button', { name: /移出錯題本|移除/ });
    fireEvent.click(removeButtons[0]);
    expect(onRemoveWrongId).toHaveBeenCalledTimes(2);
    expect(onRemoveWrongId).toHaveBeenCalledWith('dup-a');
    expect(onRemoveWrongId).toHaveBeenCalledWith('dup-b');
  });

  it('1.2: BattleSummary shows durationSec, XP remaining to next level, and click-to-skip animation completes immediately', () => {
    vi.useFakeTimers();
    const result: BattleResult = {
      stageId: sampleStage.id,
      subjectId: 'math',
      stageTitle: sampleStage.title,
      stars: 3,
      xpEarned: 60,
      coinsEarned: 40,
      correctCount: 5,
      totalCount: 5,
      wrongQuestions: [],
      solvedWrongIds: [],
      isReviewMode: false,
      battleMode: 'stage',
      attemptOutcomes: [],
      repairedCount: 0,
      durationSec: 75,
    };

    render(
      <BattleSummary
        result={result}
        stage={sampleStage}
        selectedAvatarId="hero"
        initialXp={20}
        maxCombo={5}
        focusMode={false}
        speechSlowMode={false}
        onRetry={vi.fn()}
        onExit={vi.fn()}
      />,
    );

    expect(screen.getByText('1 分 15 秒')).toBeInTheDocument();
    expect(screen.getByText(/距離 Lv\.2 還差 20 XP/)).toBeInTheDocument();
    expect(screen.getByText(/點擊卡片可立即跳過慶祝動畫/)).toBeInTheDocument();

    act(() => {
      fireEvent.click(screen.getByTestId('battle-summary-card'));
    });

    expect(screen.getByText('+60 XP')).toBeInTheDocument();
    expect(screen.getByText('+40')).toBeInTheDocument();
    expect(screen.queryByText(/點擊卡片可立即跳過慶祝動畫/)).not.toBeInTheDocument();
    vi.useRealTimers();
  });

  it('1.4: sound.ts exposes new WebAudio SFX helpers and persists optional BGM toggle', () => {
    expect(isBgmEnabled()).toBe(false);
    expect(toggleBgm()).toBe(true);
    expect(isBgmEnabled()).toBe(true);
    expect(localStorage.getItem(BGM_STORAGE_KEY)).toBe('1');
    expect(() => {
      playCoin();
      playStarChime(0);
      playStarChime(2);
      playFanfare();
      playBuzzer();
      setBgmFocusMuted(true);
      setSoundEnabled(false);
    }).not.toThrow();
    expect(toggleBgm()).toBe(false);
    expect(localStorage.getItem(BGM_STORAGE_KEY)).toBe('0');
  });
});
