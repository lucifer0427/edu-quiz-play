import '@testing-library/jest-dom/vitest';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { PlayerProgress, Stage } from '../../types/quiz';
import { DailyMissionCard } from '../DailyMissionCard';
import { StageCard } from '../StageCard';
import { TeacherPanel } from '../TeacherPanel';
import { WorldMap } from '../WorldMap';

vi.mock('three', async () => {
  const actual = await vi.importActual<typeof import('three')>('three');
  return {
    ...actual,
    WebGLRenderer: vi.fn(function () {
      throw new Error('WebGL unavailable in test');
    }),
  };
});

import Spatial3DScene from '../lesson-diagrams/Spatial3DScene';

function createBaseProgress(overrides: Partial<PlayerProgress> = {}): PlayerProgress {
  return {
    nickname: '測試寶貝',
    selectedAvatarId: 'hero-knight',
    unlockedAvatarIds: ['hero-knight'],
    xp: 120,
    coins: 200,
    stageStars: {},
    wrongQuestionIds: [],
    wrongQuestionSnapshots: {},
    wrongMistakeCounts: {},
    totalCorrect: 10,
    totalAnswered: 12,
    soundEnabled: false,
    customStages: [],
    selectedView: 'curriculum',
    selectedGrade: 3,
    selectedSemester: 1,
    selectedSubject: 'english',
    ...overrides,
  };
}

function createSampleCustomStage(): Stage {
  return {
    id: 'custom-v4-1',
    subjectId: 'custom',
    title: '老師的英文小測驗',
    description: '自訂測試關卡',
    difficulty: 'easy',
    monsterId: 'slime',
    monsterName: '知識史萊姆',
    monsterHp: 100,
    questions: [
      {
        id: 'cv4-q1',
        prompt: 'Apple 的中文是什麼？',
        options: ['蘋果', '香蕉', '橘子', '西瓜'],
        answerIndex: 0,
        explanation: 'Apple 是蘋果。',
      },
    ],
  };
}

function solveCurrentChallenge() {
  const expr = screen.getByText(/(\d+ × \d+(?: - \d+)?)\s*=\s*\?/);
  const twoStep = expr.textContent?.match(/(\d+) × (\d+) - (\d+)/);
  if (twoStep) {
    return String(Number(twoStep[1]) * Number(twoStep[2]) - Number(twoStep[3]));
  }
  const mul = expr.textContent?.match(/(\d+) × (\d+)/);
  if (!mul) throw new Error('Adult math challenge not found');
  return String(Number(mul[1]) * Number(mul[2]));
}

function holdUnlockButton(label = '長按 2 秒確認解鎖', ms = 2100) {
  vi.useFakeTimers();
  try {
    const btn = screen.getByRole('button', { name: label });
    act(() => {
      fireEvent.pointerDown(btn);
      vi.advanceTimersByTime(ms);
    });
  } finally {
    vi.useRealTimers();
  }
}

describe('Audit V4 Fixes', () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.sessionStorage.clear();
  });

  it('TeacherPanel gates custom stage deletion behind ParentGateModal (multiplication and PIN)', () => {
    const onDeleteCustomStage = vi.fn();
    const customStage = createSampleCustomStage();

    const { rerender } = render(
      <TeacherPanel
        progress={createBaseProgress({ customStages: [customStage] })}
        onAddCustomStage={vi.fn()}
        onDeleteCustomStage={onDeleteCustomStage}
        onImportProgress={vi.fn()}
        onStartStage={vi.fn()}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: '刪除關卡 老師的英文小測驗' }));
    expect(screen.getByRole('dialog', { name: '家長身份驗證' })).toBeInTheDocument();
    expect(screen.getByText(/即將永久刪除自訂關卡/)).toBeInTheDocument();
    expect(onDeleteCustomStage).not.toHaveBeenCalled();

    // Wrong answer must not delete
    const input = screen.getByPlaceholderText('輸入計算結果');
    fireEvent.change(input, { target: { value: '1' } });
    holdUnlockButton();
    expect(screen.getByText(/答案不對喔/)).toBeInTheDocument();
    expect(onDeleteCustomStage).not.toHaveBeenCalled();

    // Close must not delete
    fireEvent.click(screen.getByRole('button', { name: '關閉家長驗證' }));
    expect(onDeleteCustomStage).not.toHaveBeenCalled();

    // Correct adult math answer + 2s hold unlocks deletion
    fireEvent.click(screen.getByRole('button', { name: '刪除關卡 老師的英文小測驗' }));
    const correctAnswer = solveCurrentChallenge();
    fireEvent.change(screen.getByPlaceholderText('輸入計算結果'), {
      target: { value: correctAnswer },
    });
    holdUnlockButton();
    expect(onDeleteCustomStage).toHaveBeenCalledWith('custom-v4-1');

    // PIN mode
    onDeleteCustomStage.mockClear();
    rerender(
      <TeacherPanel
        progress={createBaseProgress({ customStages: [customStage], parentPin: '4321' })}
        onAddCustomStage={vi.fn()}
        onDeleteCustomStage={onDeleteCustomStage}
        onImportProgress={vi.fn()}
        onStartStage={vi.fn()}
      />,
    );
    fireEvent.click(screen.getByRole('button', { name: '刪除關卡 老師的英文小測驗' }));
    fireEvent.change(screen.getByPlaceholderText('輸入 4 碼數字密碼'), {
      target: { value: '4321' },
    });
    fireEvent.click(screen.getByRole('button', { name: '確認解鎖' }));
    expect(onDeleteCustomStage).toHaveBeenCalledWith('custom-v4-1');
  });

  it('TeacherPanel gates valid progress JSON import behind ParentGateModal', async () => {
    const onImportProgress = vi.fn();
    const { container } = render(
      <TeacherPanel
        progress={createBaseProgress()}
        onAddCustomStage={vi.fn()}
        onDeleteCustomStage={vi.fn()}
        onImportProgress={onImportProgress}
        onStartStage={vi.fn()}
      />,
    );

    const backupPayload = JSON.stringify({
      version: 1,
      progress: createBaseProgress({ nickname: '備份小勇者', xp: 999, wrongQuestionIds: ['q1'] }),
    });
    const fileInput = container.querySelector('input[accept=".json,application/json"]') as HTMLInputElement;
    expect(fileInput).not.toBeNull();
    const file = new File([backupPayload], 'backup.json', { type: 'application/json' });
    Object.defineProperty(file, 'text', { value: async () => backupPayload });

    fireEvent.change(fileInput, { target: { files: [file] } });

    await waitFor(() => {
      expect(screen.getByRole('dialog', { name: '家長身份驗證' })).toBeInTheDocument();
    });
    expect(screen.getByText(/即將以「備份小勇者」的備份/)).toBeInTheDocument();
    expect(onImportProgress).not.toHaveBeenCalled();

    const correctAnswer = solveCurrentChallenge();
    fireEvent.change(screen.getByPlaceholderText('輸入計算結果'), {
      target: { value: correctAnswer },
    });
    holdUnlockButton();

    expect(onImportProgress).toHaveBeenCalledTimes(1);
    expect(screen.getByText(/已成功還原「備份小勇者」的學習紀錄/)).toBeInTheDocument();
  });

  it('DailyMissionCard clarifies cumulative daily goal vs recommended stage question count', () => {
    const dynamicStage: Stage = {
      id: '115-s1-g3-math-u1',
      subjectId: 'math',
      title: '10000 以內的數',
      description: '動態數學單元',
      difficulty: 'easy',
      monsterId: 'mathCube',
      monsterName: '魔方守衛',
      monsterHp: 120,
      isDynamicMath: true,
      generatorId: 'g3s1-math-u1',
      questions: [],
    };

    render(
      <DailyMissionCard
        todayStats={{
          answeredToday: 0,
          lessonsToday: 0,
          goal: 5,
          goalPercent: 0,
          goalReached: false,
          streakDays: 1,
        }}
        activeGradeLabel="三年級"
        activeSemester={1}
        subjectShortName="數學"
        dueWrongCount={0}
        totalWrongCount={0}
        recommendedNext={{
          stage: dynamicStage,
          lesson: {
            schemaVersion: '2026.1',
            lessonId: 'l-test',
            stageId: dynamicStage.id,
            title: '測試課',
            ageBand: 'AGE_9_12_UPPER',
            subject: 'MATH',
            scenes: [],
          },
          lessonCompleted: false,
          stars: 0,
        }}
        onStartStage={vi.fn()}
        onGoWrongBook={vi.fn()}
        onUpdateDailyGoal={vi.fn()}
      />,
    );

    expect(screen.getByText('今日累計目標：')).toBeInTheDocument();
    expect(screen.getByText('本關 6 題')).toBeInTheDocument();
  });

  it('StageCard and WorldMap expose English spelling shortcuts and open EnglishSpellingModal', async () => {
    const engStage: Stage = {
      id: '115-s1-g3-english-u1',
      subjectId: 'english',
      title: 'Unit 1 Animals',
      description: '英文動物單字',
      difficulty: 'easy',
      monsterId: 'parrotKing',
      monsterName: '英語鸚鵡王',
      monsterHp: 100,
      questions: [
        {
          id: 'e1',
          prompt: '哪個字是貓？',
          options: ['cat', 'dog', 'bird', 'fish'],
          answerIndex: 0,
          explanation: 'cat 是貓。',
        },
        {
          id: 'e2',
          prompt: '哪個字是狗？',
          options: ['cat', 'dog', 'bird', 'fish'],
          answerIndex: 1,
          explanation: 'dog 是狗。',
        },
      ],
    };
    const onPracticeSpelling = vi.fn();
    const { unmount } = render(
      <StageCard
        stage={engStage}
        earnedStars={0}
        onStartStage={vi.fn()}
        onPracticeSpelling={onPracticeSpelling}
      />,
    );
    const unitBtn = screen.getByRole('button', { name: /拼寫本單元單字 \(2 詞\)/ });
    fireEvent.click(unitBtn);
    expect(onPracticeSpelling).toHaveBeenCalledWith(engStage);
    unmount();

    render(
      <WorldMap
        progress={createBaseProgress({
          selectedView: 'curriculum',
          selectedGrade: 3,
          selectedSemester: 1,
          selectedSubject: 'english',
        })}
        onStartStage={vi.fn()}
        onGoWrongBook={vi.fn()}
        onGoTeacher={vi.fn()}
        onUpdateMapFilter={vi.fn()}
      />,
    );

    const headerBtn = await screen.findByRole('button', {
      name: /英語聽音拼字練習 \(\d+ 詞\)/,
    });
    expect(headerBtn).toBeInTheDocument();
    fireEvent.click(headerBtn);
    expect(
      await screen.findByRole('dialog', { name: '英語聽音拼字積木' }),
    ).toBeInTheDocument();
  });

  it('Spatial3DScene falls back to interactive 2D SVG for all four model types when WebGL fails', () => {
    const { rerender } = render(
      <Spatial3DScene
        spec={{
          modelType: 'CUBOID_BLOCKS',
          params: { length: 4, width: 3, height: 3, unit: 'cm' },
          allowedControls: ['LAYER_SLICE', 'ORBIT_RESET'],
        }}
      />,
    );

    expect(screen.getByText(/已自動切換 2D 圖解模式/)).toBeInTheDocument();
    expect(screen.getByRole('img', { name: /2D 等角分層積木圖解/ })).toBeInTheDocument();
    const slider = screen.getByRole('slider');
    fireEvent.change(slider, { target: { value: '1' } });
    expect(screen.getAllByText(/1 \/ 3 層/)).toHaveLength(2);
    expect(screen.getByRole('img', { name: /目前顯示 1 層/ })).toBeInTheDocument();

    rerender(
      <Spatial3DScene
        spec={{
          modelType: 'NET_UNFOLD',
          params: { length: 4, width: 3, height: 2, unit: 'cm' },
          allowedControls: ['UNFOLD_SLIDER', 'ORBIT_RESET'],
        }}
      />,
    );
    expect(screen.getByRole('img', { name: /2D 長方體示意圖/ })).toBeInTheDocument();
    fireEvent.change(screen.getByRole('slider'), { target: { value: '100' } });
    expect(screen.getByRole('img', { name: /2D 長方體十字展開圖/ })).toBeInTheDocument();

    rerender(
      <Spatial3DScene
        spec={{
          modelType: 'CYLINDER_UNFOLD',
          params: { radius: 3, height: 6, unit: 'cm' },
          allowedControls: ['UNFOLD_SLIDER', 'ORBIT_RESET'],
        }}
      />,
    );
    expect(screen.getByRole('img', { name: /2D 圓柱示意圖/ })).toBeInTheDocument();
    fireEvent.change(screen.getByRole('slider'), { target: { value: '80' } });
    expect(screen.getByRole('img', { name: /2D 圓柱展開圖/ })).toBeInTheDocument();

    rerender(
      <Spatial3DScene
        spec={{
          modelType: 'EARTH_MOON_SUN',
          params: {},
          allowedControls: ['ORBIT_RESET'],
        }}
      />,
    );
    expect(screen.getByRole('img', { name: /2D 日地月軌道平面示意圖/ })).toBeInTheDocument();
  });
});
