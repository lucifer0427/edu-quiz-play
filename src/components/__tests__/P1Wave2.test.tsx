import '@testing-library/jest-dom/vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { LessonScript } from '../../types/lesson';
import type { PlayerProgress, Stage } from '../../types/quiz';
import { DEFAULT_PROGRESS } from '../../utils/storage';
import {
  annotateToRubySegments,
  loadZhuyinDict,
  shouldSuppressZhuyinForQuestion,
} from '../../utils/zhuyinRuby';
import { BattleArena } from '../BattleArena';
import { LessonPlayer } from '../LessonPlayer';
import { WorldMap } from '../WorldMap';

function makeProgress(overrides: Partial<PlayerProgress> = {}): PlayerProgress {
  return {
    ...DEFAULT_PROGRESS,
    nickname: '小低年級',
    selectedView: 'curriculum',
    selectedGrade: 1,
    selectedSemester: 1,
    selectedSubject: 'mandarin',
    ...overrides,
  };
}

function makeG1Stage(overrides: Partial<Stage> = {}): Stage {
  return {
    id: 'p1w2-g1-stage',
    subjectId: 'life',
    title: '一年級音樂與生活',
    description: '注音測試關卡',
    difficulty: 'easy',
    monsterId: 'slime',
    monsterName: '史萊姆',
    monsterHp: 100,
    curriculum: { academicYear: 115, semester: 1, grade: 1 },
    questions: [
      {
        id: 'p1w2-q1',
        prompt: '我們快樂地聽音樂並挑喜歡的歌',
        options: ['唱歌', '睡覺', '運動', '寫字'],
        answerIndex: 0,
        explanation: '快樂地聽音樂。',
        speechText: '我們快樂地聽音樂並挑喜歡的歌',
      },
    ],
    ...overrides,
  };
}

function makeZhuyinQuizStage(): Stage {
  return makeG1Stage({
    id: 'p1w2-zhuyin-quiz',
    subjectId: 'mandarin',
    questions: [
      {
        id: 'p1w2-zy-q1',
        prompt: '國字「挑」（如：挑選）的正確注音是哪一個？',
        options: ['ㄊㄧㄠ', 'ㄊㄧㄠˇ', 'ㄉㄧㄠ', 'ㄊㄧㄠˋ'],
        answerIndex: 0,
        explanation: '挑選的挑讀作 ㄊㄧㄠ。',
        speechText: '挑選的挑讀音是哪一個？',
      },
    ],
  });
}

function makeG1Lesson(): LessonScript {
  return {
    schemaVersion: '2026.1',
    lessonId: 'p1w2-lesson-1',
    stageId: 'p1w2-g1-stage',
    title: '一年級音樂與生活',
    subject: 'SCIENCE_SOCIAL',
    ageBand: 'AGE_6_8_LOWER',
    scenes: [
      {
        sceneId: 'sc-1',
        title: '快樂長大的音樂課',
        componentType: 'ANCHOR_SCENE',
        narrationText: '我們快樂地聽音樂，也慢慢長大。',
        analogyAnchor: '就像小種子在土地裡長大一樣。',
        cognitiveChunks: ['音樂的樂讀作 ㄩㄝˋ'],
        factGroundingSourceId: 'test-g1-life',
      },
    ],
  };
}

describe('P1 Wave 2: MOE Zhuyin Ruby & Low-Grade Focus Home', () => {
  it('annotates critical Taiwan MOE heteronyms accurately and skips inline zhuyin', async () => {
    const dict = await loadZhuyinDict();
    const joinPair = (text: string) =>
      annotateToRubySegments(text, dict)
        .filter((s) => s.zhuyin)
        .map((s) => `${s.text}:${s.zhuyin}`);

    expect(joinPair('音樂')).toContain('樂:ㄩㄝˋ');
    expect(joinPair('快樂')).toContain('樂:ㄌㄜˋ');
    expect(joinPair('長大')).toContain('長:ㄓㄤˇ');
    expect(joinPair('長度')).toContain('長:ㄔㄤˊ');
    expect(joinPair('睡覺')).toContain('覺:ㄐㄧㄠˋ');
    expect(joinPair('覺得')).toContain('覺:ㄐㄩㄝˊ');
    expect(joinPair('銀行')).toContain('行:ㄏㄤˊ');
    expect(joinPair('挑選')).toContain('挑:ㄊㄧㄠ');
    expect(joinPair('挑戰')).toContain('挑:ㄊㄧㄠˇ');
    expect(joinPair('縫補')).toContain('縫:ㄈㄥˊ');
    expect(joinPair('裂縫')).toContain('縫:ㄈㄥˋ');
    expect(joinPair('數數')).toEqual(['數:ㄕㄨˇ', '數:ㄕㄨˋ']);
    expect(joinPair('一個')).toEqual(['一:ㄧ', '個:˙ㄍㄜ']);
    expect(joinPair('不要')).toEqual(['不:ㄅㄨˋ', '要:ㄧㄠˋ']);
    expect(joinPair('ABC 123')).toEqual([]);

    // Do not double-annotate characters already followed by inline zhuyin
    const inlineSegs = annotateToRubySegments('樂（ㄩㄝˋ）', dict);
    expect(inlineSegs.find((s) => s.text === '樂')?.zhuyin).toBeUndefined();

    // Anti-spoiler guard
    expect(
      shouldSuppressZhuyinForQuestion({
        prompt: '國字「挑」的注音是什麼？',
        options: ['ㄊㄧㄠ', 'ㄊㄧㄠˇ', 'ㄉㄧㄠ', 'ㄊㄧㄠˋ'],
      }),
    ).toBe(true);
    expect(
      shouldSuppressZhuyinForQuestion({
        prompt: '早上見到老師應該說什麼？',
        options: ['早安', '晚安', '再見', '謝謝'],
      }),
    ).toBe(false);
  });

  it('BattleArena defaults zhuyin ON for Grade 1, renders <ruby>/<rt>, toggles OFF, and suppresses on pronunciation questions', async () => {
    const { container, rerender } = render(
      <BattleArena
        stage={makeG1Stage()}
        selectedAvatarId="hero-knight"
        currentXp={0}
        onFinishBattle={vi.fn()}
        onExit={vi.fn()}
      />,
    );

    const toggleBtn = screen.getByRole('button', { name: '注音：開' });
    expect(toggleBtn).toHaveAttribute('aria-pressed', 'true');

    await waitFor(() => {
      expect(container.querySelectorAll('ruby').length).toBeGreaterThan(0);
      expect(container.querySelectorAll('rt').length).toBeGreaterThan(0);
    });

    fireEvent.click(toggleBtn);
    expect(screen.getByRole('button', { name: '注音：關' })).toHaveAttribute(
      'aria-pressed',
      'false',
    );
    expect(container.querySelectorAll('ruby').length).toBe(0);

    // Anti-spoiler suppression on zhuyin pronunciation question
    rerender(
      <BattleArena
        key="zy"
        stage={makeZhuyinQuizStage()}
        selectedAvatarId="hero-knight"
        currentXp={0}
        showZhuyin={true}
        onFinishBattle={vi.fn()}
        onExit={vi.fn()}
      />,
    );
    expect(screen.getByText('本題測驗讀音，已自動暫停注音標註')).toBeInTheDocument();
    expect(container.querySelectorAll('ruby').length).toBe(0);
  });

  it('LessonPlayer toggles <ruby> annotations for Grade 1 micro-lessons', async () => {
    const { container } = render(
      <LessonPlayer
        lesson={makeG1Lesson()}
        stage={makeG1Stage()}
        alreadyCompleted={false}
        onCompleteAndStartQuiz={vi.fn()}
        onCompleteAndExit={vi.fn()}
        onExit={vi.fn()}
      />,
    );

    const toggleBtn = screen.getByRole('button', { name: '注音：開' });
    expect(toggleBtn).toHaveAttribute('aria-pressed', 'true');

    await waitFor(() => {
      expect(container.querySelectorAll('ruby').length).toBeGreaterThan(0);
    });

    fireEvent.click(toggleBtn);
    expect(screen.getByRole('button', { name: '注音：關' })).toBeInTheDocument();
    expect(container.querySelectorAll('ruby').length).toBe(0);
  });

  it('WorldMap defaults Grade 1-2 to Low-Grade Focus Home with 3 core buttons, More Tools drawer, and toggle to full home', () => {
    render(
      <WorldMap
        progress={makeProgress({ selectedGrade: 1 })}
        onStartStage={vi.fn()}
        onGoWrongBook={vi.fn()}
        onGoHanzi={vi.fn()}
        onGoExamReview={vi.fn()}
        onGoShop={vi.fn()}
        onOpenDuoMode={vi.fn()}
        onOpenMathTools={vi.fn()}
        onOpenWeeklyReport={vi.fn()}
        onGoTeacher={vi.fn()}
        onUpdateMapFilter={vi.fn()}
      />,
    );

    expect(screen.getByLabelText('低年級專注首頁')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /今日任務/ })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /開始闖關/ })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /錯題本/ })).toBeInTheDocument();
    expect(screen.queryByText('今日學習任務')).not.toBeInTheDocument();

    const drawerBtn = screen.getByRole('button', { name: /更多工具/ });
    expect(drawerBtn).toHaveAttribute('aria-expanded', 'false');
    fireEvent.click(drawerBtn);
    expect(drawerBtn).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByRole('button', { name: /國字筆順/ })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /英雄商店/ })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /老師出題/ })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: '切換完整首頁' }));
    expect(screen.getByText('今日學習任務')).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: /切回低年級專注首頁/ }),
    ).toBeInTheDocument();
  });
});
