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
    expect(joinPair('一個一個點著數才不會漏掉')).toEqual(
      expect.arrayContaining(['點:ㄉㄧㄢˇ', '著:˙ㄓㄜ', '數:ㄕㄨˇ']),
    );
    expect(joinPair('數數看，有幾顆糖果？')).toEqual(
      expect.arrayContaining(['數:ㄕㄨˇ', '數:ㄕㄨˇ', '看:ㄎㄢˋ']),
    );
    expect(joinPair('接著數')).toEqual(['接:ㄐㄧㄝ', '著:˙ㄓㄜ', '數:ㄕㄨˇ']);
    expect(joinPair('倒著數')).toEqual(['倒:ㄉㄠˋ', '著:˙ㄓㄜ', '數:ㄕㄨˇ']);
    expect(joinPair('阿婆摸著孫子的頭')).toEqual(
      expect.arrayContaining(['摸:ㄇㄛ', '著:˙ㄓㄜ']),
    );
    expect(joinPair('跟著數字歌')).toEqual(
      expect.arrayContaining(['跟:ㄍㄣ', '著:˙ㄓㄜ', '數:ㄕㄨˋ', '字:ㄗˋ']),
    );
    expect(joinPair('一個')).toEqual(['一:ㄧ', '個:˙ㄍㄜ']);
    expect(joinPair('不要')).toEqual(['不:ㄅㄨˋ', '要:ㄧㄠˋ']);
    expect(joinPair('小鳥有六隻，共有幾顆糖果？')).toEqual(
      expect.arrayContaining(['鳥:ㄋㄧㄠˇ', '六:ㄌㄧㄡˋ', '幾:ㄐㄧˇ']),
    );
    expect(joinPair('吹泡泡')).toEqual(['吹:ㄔㄨㄟ', '泡:ㄆㄠˋ', '泡:ㄆㄠˋ']);
    expect(joinPair('它們最重要的是每天都要和同學一起玩')).toEqual(
      expect.arrayContaining(['它:ㄊㄚ', '的:˙ㄉㄜ', '都:ㄉㄡ', '和:ㄏㄢˋ']),
    );
    expect(joinPair('看起來穿著制服的姊姊騎車去坐公車')).toEqual(
      expect.arrayContaining([
        '看:ㄎㄢˋ',
        '穿:ㄔㄨㄢ',
        '著:˙ㄓㄜ',
        '姊:ㄐㄧㄝˇ',
        '騎:ㄑㄧˊ',
        '公:ㄍㄨㄥ',
        '車:ㄔㄜ',
      ]),
    );
    expect(joinPair('暖暖的生日快樂歌')).toEqual(
      expect.arrayContaining(['暖:ㄋㄨㄢˇ', '樂:ㄌㄜˋ']),
    );
    expect(joinPair('五百零九')).toEqual(
      expect.arrayContaining(['五:ㄨˇ', '百:ㄅㄞˇ']),
    );
    expect(joinPair('客家傳統深色長袖')).toEqual(
      expect.arrayContaining(['傳:ㄔㄨㄢˊ', '長:ㄔㄤˊ']),
    );
    expect(
      joinPair('閉著眼睛看著書本戴著手套').filter((p) => p.startsWith('著:')),
    ).toEqual(['著:˙ㄓㄜ', '著:˙ㄓㄜ', '著:˙ㄓㄜ']);
    expect(joinPair('雙腳怎麼著地')).toEqual(
      expect.arrayContaining(['怎:ㄗㄣˇ', '麼:˙ㄇㄜ', '著:ㄓㄨㄛˊ', '地:ㄉㄧˋ']),
    );
    expect(joinPair('輕輕點著地')).toEqual(
      expect.arrayContaining(['點:ㄉㄧㄢˇ', '著:˙ㄓㄜ', '地:ㄉㄧˋ']),
    );
    expect(joinPair('把線拉長成圓形')).toEqual(
      expect.arrayContaining(['拉:ㄌㄚ', '長:ㄔㄤˊ']),
    );
    expect(joinPair('鸚鵡站在橋樑上')).toEqual(
      expect.arrayContaining(['鸚:ㄧㄥ', '鵡:ㄨˇ', '樑:ㄌㄧㄤˊ']),
    );
    expect(joinPair('用力把球丟出去')).toEqual(
      expect.arrayContaining(['力:ㄌㄧˋ', '把:ㄅㄚˇ', '丟:ㄉㄧㄡ']),
    );
    expect(joinPair('雨過天晴看上下文')).toEqual(
      expect.arrayContaining(['過:ㄍㄨㄛˋ', '天:ㄊㄧㄢ', '看:ㄎㄢˋ', '上:ㄕㄤˋ']),
    );
    expect(joinPair('玉米和蝸牛')).toEqual(
      expect.arrayContaining(['玉:ㄩˋ', '米:ㄇㄧˇ', '蝸:ㄨㄛ']),
    );
    expect(joinPair('胖嘟嘟的咳嗽')).toEqual(
      expect.arrayContaining(['胖:ㄆㄤˋ', '咳:ㄎㄜˊ', '嗽:ㄙㄡˋ']),
    );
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
    expect(screen.queryByRole('region', { name: '今日學習建議' })).not.toBeInTheDocument();

    const drawerBtn = screen.getByRole('button', { name: /更多工具/ });
    expect(drawerBtn).toHaveAttribute('aria-expanded', 'false');
    fireEvent.click(drawerBtn);
    expect(drawerBtn).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByRole('button', { name: /國字筆順/ })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /英雄商店/ })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /老師出題/ })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: '切換完整首頁' }));
    expect(screen.getByRole('region', { name: '今日學習建議' })).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: /切回低年級專注首頁/ }),
    ).toBeInTheDocument();
  });
});
