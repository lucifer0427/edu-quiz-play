import '@testing-library/jest-dom/vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { PlayerProgress, Question, Stage } from '../../types/quiz';
import { isStubbornQuestion, scheduleCardFor24hRetry } from '../../utils/fsrs';
import { applyBattleResultToProgress } from '../../utils/learningMutations';
import {
  createDefaultProgress,
  parseImportedProgressJson,
} from '../../utils/progressImport';
import {
  shouldShowScratchpadForQuestion,
  shuffleQuestionOptions,
} from '../../utils/questionUtils';
import { getBackupReminderStatus } from '../../utils/storage';
import {
  buildHintLevels,
  resolveHintEliminatedIndices,
} from '../../utils/workedExample';
import { BattleArena } from '../BattleArena';
import { MathScratchpad } from '../MathScratchpad';
import { Navbar } from '../Navbar';
import { ParentCenterModal } from '../ParentCenterModal';

function makeProgress(overrides: Partial<PlayerProgress> = {}): PlayerProgress {
  return {
    ...createDefaultProgress(),
    soundEnabled: false,
    ...overrides,
  };
}

const SAMPLE_MATH_QUESTION: Question = {
  id: 'v42-math-q1',
  prompt: '一盒餅乾有 24 片，平分給 6 位同學，每人分到幾片？',
  options: ['3 片', '4 片', '5 片', '6 片'],
  answerIndex: 1,
  explanation: '用除法計算 24 ÷ 6 = 4，所以每人分到 4 片。',
  hints: {
    conceptCue: '「平分」要使用除法，把 24 片分成 6 份（不要把 4 片先說出來）',
    eliminateOptionIdx: [0, 3],
    papermorphSlug: 'g3-math-two-step',
  },
  subjectId: 'math',
};

const SAMPLE_MATH_STAGE: Stage = {
  id: 'v42-math-stage',
  title: '除法入門',
  description: '測試用',
  difficulty: 'easy',
  subjectId: 'math',
  monsterId: 'slime',
  monsterName: '史萊姆',
  monsterHp: 60,
  questions: [SAMPLE_MATH_QUESTION],
  curriculum: {
    academicYear: 115,
    grade: 3,
    semester: 1,
    publisher: '康軒',
    unitNo: 1,
  },
};

describe('v42 Phase 1 upgrades', () => {
  it('detects math and science calculation questions for scratchpad entry', () => {
    expect(shouldShowScratchpadForQuestion('math', SAMPLE_MATH_QUESTION)).toBe(true);
    expect(
      shouldShowScratchpadForQuestion('science', {
        subjectId: 'science',
        prompt: '物體 10 秒內移動了 50 公尺，平均每秒移動幾公尺？',
        explanation: '50 ÷ 10 = 5 公尺。',
      }),
    ).toBe(true);
    expect(
      shouldShowScratchpadForQuestion('science', {
        subjectId: 'science',
        prompt: '下列哪一種植物屬於蕨類？',
        explanation: '腎蕨屬於蕨類植物。',
      }),
    ).toBe(false);
    expect(
      shouldShowScratchpadForQuestion('mandarin', {
        subjectId: 'mandarin',
        prompt: '選出正確的國字。',
        explanation: '詳解。',
      }),
    ).toBe(false);
  });

  it('MathScratchpad supports undo, overlay mode, and releases canvas memory on unmount', () => {
    const onLayoutChange = vi.fn();
    const { rerender, unmount, container } = render(
      <MathScratchpad
        questionKey="q1"
        layout="inline"
        onLayoutChange={onLayoutChange}
      />,
    );

    expect(screen.getByRole('button', { name: '復原一步' })).toBeDisabled();
    fireEvent.click(screen.getByRole('button', { name: '切換為半透明疊題計算' }));
    expect(onLayoutChange).toHaveBeenCalledWith('overlay');

    rerender(
      <MathScratchpad
        questionKey="q1"
        layout="overlay"
        onLayoutChange={onLayoutChange}
      />,
    );
    const region = screen.getByRole('region', { name: '半透明疊題計算草稿板' });
    expect(region).toHaveStyle({ backgroundColor: 'rgba(255, 253, 247, 0.72)' });
    const canvas = region.querySelector('canvas')!;
    expect(canvas).toHaveStyle({ touchAction: 'none' });

    unmount();
    expect(canvas.width).toBe(0);
    expect(canvas.height).toBe(0);
    expect(container.firstChild).toBeNull();
  });

  it('remaps hints.eliminateOptionIdx on shuffle and resolves hints safely', () => {
    const shuffled = shuffleQuestionOptions(SAMPLE_MATH_QUESTION, () => 0.15);
    expect(shuffled.hints?.eliminateOptionIdx?.length).toBe(2);
    for (const idx of shuffled.hints!.eliminateOptionIdx!) {
      expect(idx).not.toBe(shuffled.answerIndex);
    }

    const levels = buildHintLevels(SAMPLE_MATH_QUESTION);
    expect(levels[0]).toContain('平分');
    expect(levels[0]).not.toContain('4 片');

    expect(resolveHintEliminatedIndices(SAMPLE_MATH_QUESTION, 2)).toEqual([0, 3]);
    expect(
      resolveHintEliminatedIndices(
        {
          ...SAMPLE_MATH_QUESTION,
          hints: { eliminateOptionIdx: [1, 99, 2] }, // 1 is answer, 99 invalid
        },
        2,
      ),
    ).toEqual([2]);
  });

  it('identifies stubborn questions and schedules 24h retry without losing history', () => {
    expect(isStubbornQuestion(undefined, 1)).toBe(false);
    expect(isStubbornQuestion(undefined, 2)).toBe(true);
    const now = new Date('2026-12-31T08:00:00.000Z');
    const scheduled = scheduleCardFor24hRetry(
      {
        questionId: 'q1',
        stability: 1.5,
        difficulty: 6.2,
        elapsedDays: 0,
        scheduledDays: 0,
        dueAt: now.toISOString(),
        reps: 3,
        lapses: 2,
        state: 'relearning',
      },
      'q1',
      now,
    );
    expect(isStubbornQuestion(scheduled, 0)).toBe(true);
    expect(scheduled.reps).toBe(3);
    expect(scheduled.lapses).toBe(2);
    expect(scheduled.scheduledDays).toBe(1);
    expect(new Date(scheduled.dueAt).getTime() - now.getTime()).toBe(86_400_000);
  });

  it('BattleArena auto-opens Hint 1 for stubborn wrongs, keeps Hint 2 text-only until manual 50/50, and offers 24h retry + papermorph link', () => {
    const onScheduleRetry24h = vi.fn();
    render(
      <BattleArena
        stage={SAMPLE_MATH_STAGE}
        selectedAvatarId="hero-knight"
        currentXp={0}
        battleMode="wrong-review"
        focusMode={true}
        wrongMistakeCounts={{ [SAMPLE_MATH_QUESTION.id]: 2 }}
        onScheduleRetry24h={onScheduleRetry24h}
        onFinishBattle={vi.fn()}
        onExit={vi.fn()}
      />,
    );

    // Hint 1 auto-opened with stubborn badge
    expect(screen.getByText(/頑固錯題階梯引導/)).toBeInTheDocument();
    expect(screen.getByText(/「平分」要使用除法/)).toBeInTheDocument();

    // Advance to Hint 2 → stays pure text clue without auto-eliminating options (v61 / V60 P3-1)
    fireEvent.click(screen.getByRole('button', { name: /再提示 \(剩 2 次\)/ }));
    expect(screen.queryByText(/已協助淡化 2 個干擾選項/)).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /3 片/ })).not.toBeDisabled();
    expect(screen.getByRole('button', { name: /6 片/ })).not.toBeDisabled();

    // Manual 50/50 button dims configured distractors [0, 3]
    fireEvent.click(screen.getByRole('button', { name: '50/50 減壓' }));
    expect(screen.getByText(/已協助淡化 2 個干擾選項/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /3 片/ })).toBeDisabled();
    expect(screen.getByRole('button', { name: /6 片/ })).toBeDisabled();

    // Answer wrong (option 2 = "5 片")
    fireEvent.click(screen.getByRole('button', { name: /5 片/ }));
    expect(screen.getByRole('link', { name: /看互動圖解/ })).toHaveAttribute(
      'href',
      expect.stringContaining('papermorph/g3-math-two-step/index.html'),
    );

    const retryBtn = screen.getByRole('button', { name: '24 小時後重測' });
    fireEvent.click(retryBtn);
    expect(onScheduleRetry24h).toHaveBeenCalledTimes(1);
    expect(
      screen.getByRole('button', { name: '已排入 24 小時後重測' }),
    ).toBeDisabled();
  });

  it('tracks backup reminder status across Navbar dot, ParentCenterModal banner, mutations, and v41 JSON import', () => {
    const now = new Date('2026-12-31T10:00:00.000Z');
    const fresh = makeProgress({ totalAnswered: 12 });
    expect(getBackupReminderStatus(fresh, undefined, now).shouldRemind).toBe(false);

    const overdueDays = makeProgress({
      totalAnswered: 40,
      lastExportedAt: '2026-12-20T10:00:00.000Z',
      answeredSinceBackup: 5,
    });
    expect(getBackupReminderStatus(overdueDays, undefined, now).shouldRemind).toBe(true);

    const overdueCount = makeProgress({
      totalAnswered: 60,
      lastExportedAt: '2026-12-30T10:00:00.000Z',
      answeredSinceBackup: 50,
    });
    expect(getBackupReminderStatus(overdueCount, undefined, now).shouldRemind).toBe(true);

    const { rerender } = render(
      <Navbar
        progress={overdueCount}
        activeTab="map"
        onChangeTab={vi.fn()}
        onToggleSound={vi.fn()}
      />,
    );
    expect(screen.getByTestId('backup-reminder-dot')).toBeInTheDocument();

    rerender(
      <Navbar
        progress={fresh}
        activeTab="map"
        onChangeTab={vi.fn()}
        onToggleSound={vi.fn()}
      />,
    );
    expect(screen.queryByTestId('backup-reminder-dot')).not.toBeInTheDocument();

    const onExport = vi.fn();
    render(
      <ParentCenterModal
        open={true}
        progress={overdueCount}
        profiles={[]}
        activeProfileId="default"
        onClose={vi.fn()}
        onOpenWeeklyReport={vi.fn()}
        onOpenTeacherPanel={vi.fn()}
        onOpenProfileSelector={vi.fn()}
        onOpenLegalModal={vi.fn()}
        onSwitchProfile={vi.fn()}
        onCreateProfile={vi.fn()}
        onDeleteProfile={vi.fn()}
        onExportBackup={onExport}
        onToggleFocusMode={vi.fn()}
        onToggleEyeCare={vi.fn()}
      />,
    );
    expect(screen.getByText(/距上次備份已新增 50 題紀錄/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: '立即備份' }));
    expect(onExport).toHaveBeenCalledTimes(1);

    // Battle mutation increments answeredSinceBackup
    const afterBattle = applyBattleResultToProgress(
      makeProgress({ totalAnswered: 10, answeredSinceBackup: 10 }),
      {
        stageId: 's1',
        stageTitle: '測試關',
        subjectId: 'math',
        battleMode: 'stage',
        isReviewMode: false,
        stars: 3,
        correctCount: 5,
        totalCount: 6,
        xpEarned: 30,
        coinsEarned: 15,
        wrongQuestions: [],
        solvedWrongIds: [],
        attemptOutcomes: [],
        repairedCount: 0,
      },
      now,
    );
    expect(afterBattle.answeredSinceBackup).toBe(16);

    // Backward compatibility with v41 JSON backup (missing answeredSinceBackup)
    const v41Json = JSON.stringify({
      progress: {
        nickname: '舊版勇者',
        xp: 120,
        coins: 80,
        totalAnswered: 25,
        totalCorrect: 20,
        wrongQuestionIds: [],
        stageStars: {},
        customStages: [],
      },
    });
    const imported = parseImportedProgressJson(v41Json);
    expect(imported.ok).toBe(true);
    if (imported.ok) {
      expect(imported.progress.coins).toBe(80);
      expect(imported.progress.answeredSinceBackup).toBeUndefined();
    }
  });
});
