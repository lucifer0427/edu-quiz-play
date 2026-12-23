import '@testing-library/jest-dom/vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { PlayerProgress } from '../../types/quiz';
import { DEFAULT_PROGRESS } from '../../utils/storage';
import {
  generateAdultChallenge,
  generateResetChallenge,
  ParentGateModal,
} from '../ParentGateModal';

function solveDisplayedChallenge(pattern: RegExp) {
  const el = screen.getByText(pattern);
  const text = el.textContent ?? '';
  const plusMatch = text.match(/(\d+) × (\d+) \+ (\d+)/);
  if (plusMatch) {
    return String(
      Number(plusMatch[1]) * Number(plusMatch[2]) + Number(plusMatch[3]),
    );
  }
  const minusMatch = text.match(/(\d+) × (\d+) - (\d+)/);
  if (minusMatch) {
    return String(
      Number(minusMatch[1]) * Number(minusMatch[2]) - Number(minusMatch[3]),
    );
  }
  const mulMatch = text.match(/(\d+) × (\d+)/);
  if (mulMatch) {
    return String(Number(mulMatch[1]) * Number(mulMatch[2]));
  }
  throw new Error(`Unable to parse challenge from: ${text}`);
}

describe('ParentGateModal P0-2', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('generates varied dynamic adult challenges and avoids repeating previous expression', () => {
    const expressions = new Set<string>();
    let prev: string | undefined;
    for (let i = 0; i < 20; i++) {
      const c = generateAdultChallenge(prev);
      expect(c.expr).not.toBe(prev);
      expect(Number.isFinite(c.answer)).toBe(true);
      expect(c.answer).toBeGreaterThan(0);
      expressions.add(c.expr);
      prev = c.expr;
    }
    expect(expressions.size).toBeGreaterThanOrEqual(15);

    const resetChallenge = generateResetChallenge();
    expect(resetChallenge.expr).toMatch(/\d+ × \d+ \+ \d+/);
    expect(resetChallenge.answer).toBeGreaterThan(1000);
  });

  it('rejects short tap and requires 2-second hold to unlock in non-PIN mode', () => {
    vi.useFakeTimers();
    const onSuccess = vi.fn();
    render(
      <ParentGateModal
        open={true}
        onSuccess={onSuccess}
        onClose={vi.fn()}
      />,
    );

    const answer = solveDisplayedChallenge(/(\d+ × \d+(?: - \d+)?)\s*=\s*\?/);
    fireEvent.change(screen.getByPlaceholderText('輸入計算結果'), {
      target: { value: answer },
    });

    const btn = screen.getByRole('button', { name: '長按 2 秒確認解鎖' });
    fireEvent.pointerDown(btn);
    act(() => {
      vi.advanceTimersByTime(500);
    });
    fireEvent.pointerUp(btn);
    expect(onSuccess).not.toHaveBeenCalled();
    expect(screen.getByText('請長按按鈕 2 秒以確認解鎖。')).toBeInTheDocument();

    fireEvent.pointerDown(btn);
    act(() => {
      vi.advanceTimersByTime(2100);
    });
    expect(onSuccess).toHaveBeenCalledTimes(1);
  });

  it('validates PIN and rejects wrong PIN in PIN mode', () => {
    const onSuccess = vi.fn();
    render(
      <ParentGateModal
        open={true}
        savedPin="2468"
        onSuccess={onSuccess}
        onClose={vi.fn()}
        onResetPin={vi.fn()}
      />,
    );

    const input = screen.getByPlaceholderText('輸入 4 碼數字密碼');
    fireEvent.change(input, { target: { value: '1111' } });
    fireEvent.click(screen.getByRole('button', { name: '確認解鎖' }));
    expect(onSuccess).not.toHaveBeenCalled();
    expect(screen.getByText('家長密碼不正確，請再試一次。')).toBeInTheDocument();

    fireEvent.change(input, { target: { value: '2468' } });
    fireEvent.click(screen.getByRole('button', { name: '確認解鎖' }));
    expect(onSuccess).toHaveBeenCalledTimes(1);
  });

  it('supports forgot-PIN reset via 3-second hold and advanced arithmetic without touching progress', () => {
    vi.useFakeTimers();
    let progress: PlayerProgress = {
      ...DEFAULT_PROGRESS,
      xp: 450,
      wrongQuestionIds: ['q-1', 'q-2'],
      fsrsCards: {
        'q-1': {
          questionId: 'q-1',
          dueAt: '2026-12-30T00:00:00.000Z',
          stability: 2,
          difficulty: 5,
          elapsedDays: 0,
          scheduledDays: 1,
          reps: 1,
          lapses: 0,
          state: 'review',
          learningSteps: 0,
        },
      },
      parentPin: '4321',
    };

    const onResetPin = vi.fn(() => {
      progress = { ...progress, parentPin: undefined };
    });

    render(
      <ParentGateModal
        open={true}
        savedPin={progress.parentPin}
        onSuccess={vi.fn()}
        onClose={vi.fn()}
        onResetPin={onResetPin}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: '忘記密碼？' }));
    expect(
      screen.getByText(/不會刪除任何學習進度、錯題本或記憶樹紀錄/),
    ).toBeInTheDocument();

    const answer = solveDisplayedChallenge(/(\d+ × \d+ \+ \d+)\s*=\s*\?/);
    fireEvent.change(screen.getByPlaceholderText('輸入進階驗證結果'), {
      target: { value: answer },
    });

    const resetBtn = screen.getByRole('button', { name: '長按 3 秒清除密碼' });
    fireEvent.pointerDown(resetBtn);
    act(() => {
      vi.advanceTimersByTime(1000);
    });
    fireEvent.pointerUp(resetBtn);
    expect(onResetPin).not.toHaveBeenCalled();
    expect(screen.getByText('請長按按鈕 3 秒以清除家長密碼。')).toBeInTheDocument();

    fireEvent.pointerDown(resetBtn);
    act(() => {
      vi.advanceTimersByTime(3100);
    });
    expect(onResetPin).toHaveBeenCalledTimes(1);
    expect(progress.parentPin).toBeUndefined();
    expect(progress.xp).toBe(450);
    expect(progress.wrongQuestionIds).toEqual(['q-1', 'q-2']);
    expect(Object.keys(progress.fsrsCards ?? {})).toEqual(['q-1']);
    expect(
      screen.getByText(/已清除舊的家長密碼，所有學習進度、錯題本與記憶樹紀錄皆完整保留/),
    ).toBeInTheDocument();
  });
});
