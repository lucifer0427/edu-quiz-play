import '@testing-library/jest-dom/vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { Question, Stage } from '../../types/quiz';
import * as speechModule from '../../utils/speech';
import { buildHintLevels } from '../../utils/workedExample';
import { BattleArena } from '../BattleArena';
import { LessonDiagram } from '../lesson-diagrams/LessonDiagram';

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

describe('Bilingual TTS & Local Language Auto-Read Guards', () => {
  it('resolveTextSpeechLang detects pure English vs mixed text and splitBilingualSegments queues segments canceled cleanly by stopSpeech', () => {
    expect(speechModule.resolveTextSpeechLang('Good morning everyone!', 'english')).toBe('en-US');
    expect(speechModule.resolveTextSpeechLang('打招呼說 Good morning', 'english')).toBe('zh-TW');

    const segments = speechModule.splitBilingualSegments(
      '打招呼說 "Good morning!" 很有禮貌',
      'zh-TW',
    );
    expect(segments.length).toBeGreaterThanOrEqual(3);
    expect(segments.some((s) => s.lang === 'en-US' && s.text.includes('Good morning'))).toBe(true);
    expect(segments.some((s) => s.lang === 'zh-TW' && s.text.includes('打招呼說'))).toBe(true);

    const spoken: Array<{ text: string; lang: string; onend?: () => void }> = [];
    const hadSynth = 'speechSynthesis' in window;
    const origSynth = window.speechSynthesis;
    const origUtter = globalThis.SpeechSynthesisUtterance;
    try {
      class MockUtterance {
        text: string;
        lang = '';
        rate = 1;
        pitch = 1;
        onend?: () => void;
        onerror?: () => void;
        constructor(t: string) {
          this.text = t;
        }
      }
      globalThis.SpeechSynthesisUtterance =
        MockUtterance as unknown as typeof SpeechSynthesisUtterance;
      Object.defineProperty(window, 'speechSynthesis', {
        configurable: true,
        value: {
          cancel: vi.fn(),
          getVoices: vi.fn(() => []),
          speak: vi.fn((u: MockUtterance) => {
            spoken.push(u);
          }),
          paused: false,
          speaking: false,
          pending: false,
        },
      });

      speechModule.speakText('Hello world! 你好嗎', 'zh-TW', { bilingual: true });
      expect(spoken).toHaveLength(1);
      expect(spoken[0].lang).toBe('en-US');

      // Stopping speech clears the queued remaining segment
      speechModule.stopSpeech();
      spoken[0].onend?.();
      expect(spoken).toHaveLength(1);
    } finally {
      if (hadSynth) {
        Object.defineProperty(window, 'speechSynthesis', {
          configurable: true,
          value: origSynth,
        });
      } else {
        delete (window as { speechSynthesis?: unknown }).speechSynthesis;
      }
      globalThis.SpeechSynthesisUtterance = origUtter;
    }
  });

  it('LessonPlayer speaks pure English scene narration with dynamic en-US lang rather than hardcoded zh-TW', async () => {
    const { LessonPlayer } = await import('../LessonPlayer');
    const isSupportedSpy = vi.spyOn(speechModule, 'isSpeechSupported').mockReturnValue(true);
    const speakSpy = vi.spyOn(speechModule, 'speakText').mockImplementation(() => {});

    const enStage: Stage = {
      ...createEnglishStage(),
      id: 'stage-en-tts',
      subjectId: 'english',
      title: 'English Unit 1',
    };
    const enLesson: import('../../types/lesson').LessonScript = {
      schemaVersion: '2026.1',
      lessonId: 'lesson-en-tts',
      stageId: 'stage-en-tts',
      subject: 'LANGUAGE',
      ageBand: 'AGE_6_8_LOWER',
      title: 'Greetings',
      scenes: [
        {
          sceneId: 's1',
          componentType: 'ANCHOR_SCENE',
          title: 'Hello Song',
          narrationText: 'Hello my friend! Good morning to you!',
          cognitiveChunks: ['Hello!'],
          factGroundingSourceId: '115-s1/g1/english#u1',
        },
      ],
    };

    try {
      render(
        <LessonPlayer
          lesson={enLesson}
          stage={enStage}
          alreadyCompleted={false}
          autoReadQuestion={true}
          onCompleteAndStartQuiz={vi.fn()}
          onCompleteAndExit={vi.fn()}
          onExit={vi.fn()}
        />,
      );

      expect(speakSpy).toHaveBeenCalled();
      const firstCall = speakSpy.mock.calls[0];
      expect(firstCall[0]).toContain('Hello my friend!');
      expect(firstCall[1]).toBe('en-US');
    } finally {
      isSupportedSpy.mockRestore();
      speakSpy.mockRestore();
    }
  });

  it('BattleArena and LessonPlayer skip auto-read on minnan/hakka without audioUrl while keeping manual read button', async () => {
    const { LessonPlayer } = await import('../LessonPlayer');
    const isSupportedSpy = vi.spyOn(speechModule, 'isSpeechSupported').mockReturnValue(true);
    const speakSpy = vi.spyOn(speechModule, 'speakText').mockImplementation(() => {});

    const minnanStage: Stage = {
      ...createEnglishStage(),
      id: 'stage-minnan-guard',
      subjectId: 'minnan',
      title: '閩南語測試',
      questions: [
        {
          id: 'minnan-q1',
          subjectId: 'minnan',
          prompt: '「冊包」是指什麼？',
          options: ['書包', '水壺', '橡皮擦', '黑板'],
          answerIndex: 0,
          explanation: '閩南語的「冊包」就是書包。',
          speechText: '「冊包」是指什麼？',
          speechLang: 'zh-TW',
        },
      ],
    };

    const minnanLesson: import('../../types/lesson').LessonScript = {
      schemaVersion: '2026.1',
      lessonId: 'lesson-minnan-guard',
      stageId: 'stage-minnan-guard',
      subject: 'LANGUAGE',
      ageBand: 'AGE_6_8_LOWER',
      title: '來去讀冊',
      scenes: [
        {
          sceneId: 's1',
          componentType: 'ANCHOR_SCENE',
          title: '認識冊包',
          narrationText: '一起來學「冊包」這句生活用語！',
          cognitiveChunks: ['冊包就是書包'],
          factGroundingSourceId: '115-s1/g1/minnan#u2',
        },
      ],
    };

    try {
      const { unmount } = render(
        <BattleArena
          stage={minnanStage}
          selectedAvatarId="hero-knight"
          currentXp={0}
          autoReadQuestion={true}
          focusMode={true}
          onFinishBattle={vi.fn()}
          onExit={vi.fn()}
        />,
      );

      // Should NOT auto-read for minnan without audioUrl
      expect(speakSpy).not.toHaveBeenCalled();

      const battleReadBtn = screen.getByRole('button', { name: /華語讀題/ });
      fireEvent.click(battleReadBtn);
      expect(speakSpy).toHaveBeenCalledTimes(1);

      unmount();
      speakSpy.mockClear();

      render(
        <LessonPlayer
          lesson={minnanLesson}
          stage={minnanStage}
          alreadyCompleted={false}
          autoReadQuestion={true}
          onCompleteAndStartQuiz={vi.fn()}
          onCompleteAndExit={vi.fn()}
          onExit={vi.fn()}
        />,
      );

      // LessonPlayer should NOT auto-read for minnan either
      expect(speakSpy).not.toHaveBeenCalled();

      const lessonBtns = screen
        .getAllByRole('button')
        .map((b) => b.textContent?.trim() || '');
      const lessonReadBtn = screen
        .getAllByRole('button')
        .find((b) => /(?:朗讀|念|唸|語音)/.test(b.textContent || '') && !/自動|慢速|標準/.test(b.textContent || ''));
      if (!lessonReadBtn) {
        throw new Error(`No lesson read button found in: ${JSON.stringify(lessonBtns)}`);
      }
      fireEvent.click(lessonReadBtn);
      expect(speakSpy).toHaveBeenCalledTimes(1);
    } finally {
      isSupportedSpy.mockRestore();
      speakSpy.mockRestore();
    }
  });

  it('LessonDiagram renders Science templates, updates interactive state on + button, and triggers onNodeSpeak', () => {
    const speakSpy = vi.fn();

    const { rerender, unmount } = render(
      <LessonDiagram
        spec={{
          templateId: 'plant_anatomy',
          params: { mode: 'plant' },
          spatialLabels: [{ id: 'l1', text: '點構造認識植物', anchorPointId: 'p1' }],
        }}
        onNodeSpeak={speakSpy}
      />,
    );
    expect(screen.getByRole('img', { name: '生物構造與棲地特徵互動圖解' })).toBeInTheDocument();
    const plantZones = screen.getAllByRole('button');
    fireEvent.click(plantZones[0]);
    expect(speakSpy).toHaveBeenCalledTimes(1);

    rerender(
      <LessonDiagram
        spec={{
          templateId: 'magnet_force',
          params: { mode: 'poles', state: 0 },
          spatialLabels: [{ id: 'l1', text: '切換磁極狀態', anchorPointId: 'p1' }],
        }}
        onNodeSpeak={speakSpy}
      />,
    );
    expect(screen.getByRole('img', { name: /異極相吸/ })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: '增加 切換實驗情境 (0 / 1)' }));
    expect(screen.getByRole('img', { name: /同極相斥/ })).toBeInTheDocument();

    rerender(
      <LessonDiagram
        spec={{
          templateId: 'light_optics',
          params: { mode: 'reflection', angle: 45 },
          spatialLabels: [{ id: 'l1', text: '調整入射角', anchorPointId: 'p1' }],
        }}
        onNodeSpeak={speakSpy}
      />,
    );
    expect(screen.getByText('45 °')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: '增加 調整角度／力度' }));
    expect(screen.getByText('60 °')).toBeInTheDocument();

    rerender(
      <LessonDiagram
        spec={{
          templateId: 'water_states',
          params: { mode: 'states', level: 0 },
          spatialLabels: [{ id: 'l1', text: '切換水的三態', anchorPointId: 'p1' }],
        }}
        onNodeSpeak={speakSpy}
      />,
    );
    expect(screen.getByRole('img', { name: '物質與水現象科學圖解' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: '增加 切換現象焦點' }));
    expect(screen.getByText('1')).toBeInTheDocument();

    unmount();
  });

  it('BattleArena renders prominent 朗讀給我聽 CTA with min-h-[48px] for Grade 1-2 non-local-language stages', () => {
    const isSupportedSpy = vi.spyOn(speechModule, 'isSpeechSupported').mockReturnValue(true);
    const speakSpy = vi.spyOn(speechModule, 'speakText').mockImplementation(() => {});

    const g1LifeStage: Stage = {
      ...createEnglishStage(),
      id: 'stage-g1-life-read',
      subjectId: 'life',
      title: '一年級生活課',
      questions: [
        {
          id: 'g1-life-read-q1',
          prompt: '早上進校門見到師長時應該怎麼做？',
          options: ['微笑問好', '低頭走過', '大聲尖叫', '吐舌頭'],
          answerIndex: 0,
          explanation: '見到師長要親切微笑問好，做個有禮貌的好寶寶。',
          hint: '想想早上見面最溫暖有禮貌的互動！',
          speechText: '早上進校門見到師長時應該怎麼做？',
        },
      ],
    };

    try {
      render(
        <BattleArena
          stage={g1LifeStage}
          selectedAvatarId="hero-knight"
          currentXp={0}
          focusMode={true}
          onFinishBattle={vi.fn()}
          onExit={vi.fn()}
        />,
      );

      const readBtn = screen.getByRole('button', { name: /朗讀給我聽/ });
      expect(readBtn).toBeInTheDocument();
      expect(readBtn.className).toContain('min-h-[48px]');
    } finally {
      isSupportedSpy.mockRestore();
      speakSpy.mockRestore();
    }
  });

  it('LessonPlayer renders shuffled WARMUP_CHECK options, gives retry feedback on wrong choice, and unlocks on correct choice', async () => {
    const { LessonPlayer } = await import('../LessonPlayer');
    const sciStage: Stage = {
      ...createEnglishStage(),
      id: 'stage-warmup-check',
      subjectId: 'science',
      curriculum: { academicYear: 115, semester: 1, grade: 3 },
      title: '植物的部位',
    };
    const sciLesson: import('../../types/lesson').LessonScript = {
      schemaVersion: '2026.1',
      lessonId: 'lesson-warmup-check',
      stageId: 'stage-warmup-check',
      subject: 'SCIENCE_SOCIAL',
      ageBand: 'AGE_9_12_UPPER',
      title: '植物身體的分工',
      scenes: [
        {
          sceneId: 's1',
          componentType: 'WARMUP_CHECK',
          title: '暖身小試',
          narrationText: '植物的各個部位分工合作讓植株健康成長。',
          cognitiveChunks: ['根能抓土吸水', '葉能進行光合作用'],
          factGroundingSourceId: '115-s1/g3/science#u1',
          warmupCheck: {
            prompt: '植物的哪一個部位主要深入泥土吸收水分並固定植物？',
            options: ['根部', '花瓣', '種子', '葉緣'],
            answerIndex: 0,
            feedbackCorrect: '答對了！根部抓緊土壤並吸收水分與礦物質。',
            feedbackRetry: '再想想喔！長在地底下負責抓土與吸水的是哪個部位？',
          },
        },
      ],
    };

    render(
      <LessonPlayer
        lesson={sciLesson}
        stage={sciStage}
        alreadyCompleted={false}
        onCompleteAndStartQuiz={vi.fn()}
        onCompleteAndExit={vi.fn()}
        onExit={vi.fn()}
      />,
    );

    expect(screen.getByText(/請先答對上方暖身小試/)).toBeDisabled();

    // Pick a wrong option first
    fireEvent.click(screen.getByRole('button', { name: /花瓣/ }));
    expect(screen.getByText(/再想想喔！/)).toBeInTheDocument();

    // Pick the correct option by text (handles shuffled option order)
    fireEvent.click(screen.getByRole('button', { name: /根部/ }));
    expect(screen.getByText(/答對了！根部抓緊土壤/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /完成學習，進入實戰驗證/ })).toBeEnabled();
  });
});


