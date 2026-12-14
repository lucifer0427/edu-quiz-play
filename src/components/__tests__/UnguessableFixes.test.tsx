import '@testing-library/jest-dom/vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { Question, Stage } from '../../types/quiz';
import * as speechModule from '../../utils/speech';
import { buildHintLevels } from '../../utils/workedExample';
import { BattleArena } from '../BattleArena';

function createEnglishStage(): Stage {
  return {
    id: 'unguessable-en-stage',
    subjectId: 'english',
    title: '一年級英語測試關',
    description: '防猜引擎測試',
    difficulty: 'easy',
    monsterId: 'parrotKing',
    monsterName: '英語鸚鵡',
    monsterHp: 100,
    curriculum: {
      academicYear: 115,
      semester: 1,
      grade: 1,
    },
    questions: [
      {
        id: 'ug-en-q1',
        prompt: '見面打招呼說「你好」的英文是哪一個？',
        options: ['Hello!', 'Goodbye!', 'Thank you!', 'Sorry!'],
        answerIndex: 0,
        explanation: '見面打招呼要說 Hello!。',
        hint: '想想見面打招呼常用的 Hello! 喔！',
        speechText: '見面打招呼說「你好」的英文是哪一個？',
        answerSpeechText: 'Hello!',
      },
    ],
  };
}

describe('Unguessable Engine Fixes (Sprint 1)', () => {
  it('buildHintLevels masks the correct answer inside Level 1 specificHint and Level 3', () => {
    const q: Question = {
      id: 'ug-hint-q1',
      subjectId: 'english',
      prompt: '見面打招呼說「你好」的英文是哪一個？',
      options: ['Hello!', 'Goodbye!', 'Thank you!', 'Sorry!'],
      answerIndex: 0,
      explanation: '見面打招呼要說 Hello! 喔。',
      hint: '想想常用的 Hello! 打招呼用語！',
    };

    const [level1, , level3] = buildHintLevels(q);
    expect(level1).not.toContain('Hello!');
    expect(level1).toContain('（？）');
    expect(level3).not.toContain('Hello!');
  });

  it('BattleArena renders all 4 options for G1-G2 by default and provides manual 1-option elimination', () => {
    render(
      <BattleArena
        stage={createEnglishStage()}
        selectedAvatarId="hero-knight"
        currentXp={0}
        onFinishBattle={vi.fn()}
        onExit={vi.fn()}
      />,
    );

    // All 4 options visible by default (no automatic 3-choice elimination)
    expect(screen.getByRole('button', { name: /Hello!/ })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Goodbye!/ })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Thank you!/ })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Sorry!/ })).toBeInTheDocument();

    // Manual 1-option elimination button is available for lower grades
    const elimBtn = screen.getByRole('button', { name: '刪去 1 個干擾項' });
    fireEvent.click(elimBtn);
    expect(screen.getByRole('button', { name: '已刪去 1 項' })).toBeDisabled();
  });

  it('BattleArena reads prompt before answering (never answerSpeechText) and offers demo pronunciation button after answering', () => {
    const isSupportedSpy = vi.spyOn(speechModule, 'isSpeechSupported').mockReturnValue(true);
    const speakSpy = vi.spyOn(speechModule, 'speakText').mockImplementation(() => {});

    try {
      render(
        <BattleArena
          stage={createEnglishStage()}
          selectedAvatarId="hero-knight"
          currentXp={0}
          onFinishBattle={vi.fn()}
          onExit={vi.fn()}
        />,
      );

      // Before answering: clicking 朗讀 must read Chinese prompt, NOT answerSpeechText "Hello!"
      fireEvent.click(screen.getByRole('button', { name: /朗讀/ }));
      expect(speakSpy).toHaveBeenCalledWith(
        '見面打招呼說「你好」的英文是哪一個？',
        'zh-TW',
        expect.any(Object),
      );
      expect(speakSpy).not.toHaveBeenCalledWith('Hello!', expect.any(String), expect.any(Object));

      // Answer the question
      fireEvent.click(screen.getByRole('button', { name: /Hello!/ }));

      // After answering: post-answer demo pronunciation button appears and plays answerSpeechText
      const demoBtn = screen.getByRole('button', { name: /聽示範發音/ });
      fireEvent.click(demoBtn);
      expect(speakSpy).toHaveBeenCalledWith('Hello!', 'en-US', expect.any(Object));
    } finally {
      isSupportedSpy.mockRestore();
      speakSpy.mockRestore();
    }
  });
});

describe('shuffleQuestionOptions V6 unbiased distribution & order-sensitive guard', () => {
  const baseQuestion: Question = {
    id: 'shuffle-stat-q1',
    prompt: '下列哪一個是正確敘述？',
    options: ['選項一（正解）', '選項二', '選項三', '選項四'],
    answerIndex: 0,
    explanation: '選項一正確。',
  };

  it('skips shuffling for order-sensitive options like 以上皆是 / 以上皆非', async () => {
    const { shuffleQuestionOptions } = await import('../../utils/questionUtils');
    const orderSensitiveQ: Question = {
      ...baseQuestion,
      id: 'shuffle-order-sensitive',
      options: ['敘述甲', '敘述乙', '敘述丙', '以上皆是'],
      answerIndex: 3,
    };
    const result = shuffleQuestionOptions(orderSensitiveQ, () => 0.1);
    expect(result).toBe(orderSensitiveQ);
    expect(result.options).toEqual(['敘述甲', '敘述乙', '敘述丙', '以上皆是']);
    expect(result.answerIndex).toBe(3);
  });

  it('distributes answerIndex uniformly (~25% each) by default over 4,000 runs', async () => {
    const { shuffleQuestionOptions } = await import('../../utils/questionUtils');
    let seed = 123456789;
    const prng = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };

    const runs = 4000;
    const counts = [0, 0, 0, 0];
    for (let i = 0; i < runs; i++) {
      const shuffled = shuffleQuestionOptions(baseQuestion, prng);
      expect(shuffled.options[shuffled.answerIndex]).toBe('選項一（正解）');
      counts[shuffled.answerIndex]++;
    }

    for (const c of counts) {
      const rate = c / runs;
      expect(rate).toBeGreaterThanOrEqual(0.22);
      expect(rate).toBeLessThanOrEqual(0.28);
    }
  });

  it('avoids original position uniformly (~33.3% each on other 3 slots) when avoidSamePosition is true', async () => {
    const { shuffleQuestionOptions } = await import('../../utils/questionUtils');
    let seed = 987654321;
    const prng = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };

    const runs = 4000;
    const counts = [0, 0, 0, 0];
    for (let i = 0; i < runs; i++) {
      const shuffled = shuffleQuestionOptions(baseQuestion, prng, {
        avoidSamePosition: true,
      });
      expect(shuffled.options[shuffled.answerIndex]).toBe('選項一（正解）');
      counts[shuffled.answerIndex]++;
    }

    expect(counts[0]).toBe(0);
    for (let idx = 1; idx <= 3; idx++) {
      const rate = counts[idx] / runs;
      expect(rate).toBeGreaterThanOrEqual(0.293);
      expect(rate).toBeLessThanOrEqual(0.373);
    }
  });
});

describe('V7 Quality & Trustworthiness Fixes', () => {
  it('BattleArena shows visible non-native TTS warning banner for Hakka questions without audioUrl', () => {
    const hakkaStage: Stage = {
      ...createEnglishStage(),
      id: 'v7-hakka-stage',
      subjectId: 'hakka',
      title: '客語測試關',
      questions: [
        {
          id: 'v7-hakka-q1',
          subjectId: 'hakka',
          prompt: '客語「細妹仔」是指什麼？',
          options: ['小女孩', '小男孩', '老爺爺', '大公雞'],
          answerIndex: 0,
          explanation: '「細妹仔」在客語中是指小女孩。',
          speechText: '客語「細妹仔」是指什麼？',
          speechLang: 'zh-TW',
        },
      ],
    };

    const isSupportedSpy = vi.spyOn(speechModule, 'isSpeechSupported').mockReturnValue(true);
    try {
      render(
        <BattleArena
          stage={hakkaStage}
          selectedAvatarId="hero-knight"
          currentXp={0}
          onFinishBattle={vi.fn()}
          onExit={vi.fn()}
        />,
      );
      expect(screen.getByRole('note')).toHaveTextContent('目前瀏覽器無原生客語語音引擎');
      expect(screen.getByRole('button', { name: /華語讀題（非母語原音）/ })).toBeInTheDocument();
    } finally {
      isSupportedSpy.mockRestore();
    }
  });

  it('Navbar focus mode substantially reduces visible navigation entries to map and wrong book only', async () => {
    const { Navbar } = await import('../Navbar');
    const { DEFAULT_PROGRESS } = await import('../../utils/storage');

    render(
      <Navbar
        activeTab="map"
        onChangeTab={vi.fn()}
        progress={{ ...DEFAULT_PROGRESS, nickname: '測試勇者', focusMode: true }}
        profiles={[]}
        activeProfileId="p1"
        onSwitchProfile={vi.fn()}
        onCreateProfile={vi.fn()}
        onDeleteProfile={vi.fn()}
        onToggleSound={vi.fn()}
        onToggleFocusMode={vi.fn()}
        onOpenDuoMode={vi.fn()}
      />,
    );

    expect(screen.getByRole('button', { name: '冒險地圖' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /錯題本/ })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: '英雄商店' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: '老師出題' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: '對戰模式' })).not.toBeInTheDocument();
  });

  it('WrongBook pre-answer TTS reads prompt without leaking speechText answer and honors grade/slowMode', async () => {
    const { WrongBook } = await import('../WrongBook');
    const { DEFAULT_PROGRESS } = await import('../../utils/storage');
    const isSupportedSpy = vi.spyOn(speechModule, 'isSpeechSupported').mockReturnValue(true);
    const speakSpy = vi.spyOn(speechModule, 'speakText').mockImplementation(() => {});

    try {
      const qId = '115-s2-g1-english-u5-q1';
      render(
        <WrongBook
          progress={{
            ...DEFAULT_PROGRESS,
            selectedGrade: 1,
            speechRateMode: 'normal',
            wrongQuestionIds: [qId],
            wrongQuestionSnapshots: {
              [qId]: {
                id: qId,
                subjectId: 'english',
                sourceGrade: 1,
                prompt: '選出小寫 t 對應的大寫字母？',
                options: ['T', 'F', 'L', 'I'],
                answerIndex: 0,
                explanation: 't 的大寫是 T。',
                speechText: 'T',
                speechLang: 'en-US',
              },
            },
          }}
          onRemoveWrongId={vi.fn()}
          onStartWrongReview={vi.fn()}
        />,
      );

      fireEvent.click(screen.getByRole('button', { name: '朗讀題目' }));
      expect(speakSpy).toHaveBeenCalledWith(
        '選出小寫 t 對應的大寫字母？',
        'zh-TW',
        expect.objectContaining({ grade: 1, slowMode: true }),
      );
      expect(speakSpy).not.toHaveBeenCalledWith('T', expect.any(String), expect.any(Object));
    } finally {
      isSupportedSpy.mockRestore();
      speakSpy.mockRestore();
    }
  });

  it('shuffleOptionsWithIndex handles non-4 options and protects extended order-sensitive keywords', async () => {
    const { shuffleOptionsWithIndex, resolvePreAnswerSpeech } = await import('../../utils/questionUtils');

    const threeOpts = shuffleOptionsWithIndex(['甲', '乙', '丙'], 1, () => 0.1);
    expect(threeOpts.options).toHaveLength(3);
    expect(threeOpts.options[threeOpts.answerIndex]).toBe('乙');

    const fiveOpts = shuffleOptionsWithIndex(['A', 'B', 'C', 'D', 'E'], 4, () => 0.2);
    expect(fiveOpts.options).toHaveLength(5);
    expect(fiveOpts.options[fiveOpts.answerIndex]).toBe('E');

    const guarded = shuffleOptionsWithIndex(['甲', '乙', '（A）與（B）'], 2, () => 0.1);
    expect(guarded.options).toEqual(['甲', '乙', '（A）與（B）']);
    expect(guarded.answerIndex).toBe(2);

    const listening = resolvePreAnswerSpeech({
      prompt: '請聽英文句子',
      speechText: 'Good morning!',
      speechLang: 'en-US',
      isListeningQuestion: true,
      subjectId: 'english',
    });
    expect(listening).toEqual({ text: 'Good morning!', lang: 'en-US' });
  });
});
