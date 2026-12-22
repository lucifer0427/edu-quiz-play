import '@testing-library/jest-dom/vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { LessonScript } from '../../types/lesson';
import type { PlayerProgress, Question, Stage } from '../../types/quiz';
import { shuffleQuestionOptions } from '../../utils/questionUtils';
import { resolveAudioUrl, speakText } from '../../utils/speech';
import { LessonDiagram } from '../lesson-diagrams/LessonDiagram';
import { Spatial2DFallback } from '../lesson-diagrams/Spatial2DFallback';
import { LessonPlayer } from '../LessonPlayer';
import { QuestionVisual } from '../QuestionVisual';
import { WorkedExampleSplit } from '../WorkedExampleSplit';
import { WrongBook } from '../WrongBook';

describe('Phases 1-3 upgrade features', () => {
  it('QuestionVisual renders angle_protractor, bar_line_chart, and circuit_lever_mini SVGs', () => {
    const baseQ: Question = {
      id: 'vis-1',
      prompt: '測試圖解',
      options: ['A', 'B', 'C', 'D'],
      answerIndex: 0,
      explanation: '解析',
    };

    const { rerender } = render(
      <QuestionVisual
        question={{
          ...baseQ,
          visualDiagram: { type: 'angle_protractor', params: { angle: 60, label: '60°' } },
        }}
      />,
    );
    expect(screen.getByRole('img', { name: /量角器圖解 60°/ })).toBeInTheDocument();

    rerender(
      <QuestionVisual
        question={{
          ...baseQ,
          visualDiagram: {
            type: 'bar_line_chart',
            params: { mode: 'bar', labels: '甲|乙', values: '10|20', title: '統計圖' },
          },
        }}
      />,
    );
    expect(screen.getByRole('img', { name: /長條圖 統計圖/ })).toBeInTheDocument();

    rerender(
      <QuestionVisual
        question={{
          ...baseQ,
          visualDiagram: { type: 'circuit_lever_mini', params: { mode: 'circuit', closed: 1 } },
        }}
      />,
    );
    expect(screen.getByRole('img', { name: /簡易電路 通路/ })).toBeInTheDocument();
  });

  it('shuffleQuestionOptions remaps distractorNotes keys accurately', () => {
    const q: Question = {
      id: 'dn-1',
      prompt: '測試錯因映射',
      options: ['正確選項', '錯項一', '錯項二', '錯項三'],
      answerIndex: 0,
      explanation: '解析',
      distractorNotes: {
        1: '這是錯項一的診斷',
        2: '這是錯項二的診斷',
      },
    };
    const shuffled = shuffleQuestionOptions(q, () => 0.37);
    const idx1 = shuffled.options.indexOf('錯項一');
    const idx2 = shuffled.options.indexOf('錯項二');
    expect(shuffled.distractorNotes?.[idx1 as 0 | 1 | 2 | 3]).toBe('這是錯項一的診斷');
    expect(shuffled.distractorNotes?.[idx2 as 0 | 1 | 2 | 3]).toBe('這是錯項二的診斷');
  });

  it('WorkedExampleSplit masks final step with interactiveLastStep until answered correctly', () => {
    render(
      <WorkedExampleSplit
        data={{
          problemStatement: '計算 3 × 4',
          steps: ['第 1 步：確認有 3 組', '第 2 步：每組有 4 個', '第 3 步：3 × 4 = 12'],
          commonErrorContrast: '常見錯誤：誤算成 3 + 4 = 7',
          keepStepCardVisible: true,
          interactiveLastStep: {
            prompt: '最後一步結果是多少？',
            options: ['12', '7', '16'],
            answerIndex: 0,
            feedback: '3 × 4 = 12！',
          },
        }}
      />,
    );

    expect(screen.getByText(/換你完成最後一步/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: '7' }));
    expect(screen.getByText(/再想一下喔/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: '12' }));
    expect(screen.getByText(/完成步驟演練！/)).toBeInTheDocument();
  });

  it('LessonDiagram renders phrase_audio_cards and flips meaning on click', () => {
    render(
      <LessonDiagram
        spec={{
          templateId: 'phrase_audio_cards',
          params: {
            lang: 'en-US',
            cards: [
              { phrase: 'Good morning', pronunciation: 'English', meaning: '早安', lang: 'en-US' },
            ],
          },
          spatialLabels: [{ id: 'l1', text: '點字卡翻面聽發音', anchorPointId: 'bottom' }],
        }}
      />,
    );

    expect(screen.queryByText(/中文意思：早安/)).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Good morning/ }));
    expect(screen.getByText(/中文意思：早安/)).toBeInTheDocument();
  });

  it('Spatial2DFallback renders PRISM_PYRAMID_NET and ANGLE_SYMMETRY_3D diagrams', () => {
    const { rerender } = render(
      <Spatial2DFallback
        modelType="PRISM_PYRAMID_NET"
        lengthVal={5}
        widthVal={3}
        heightVal={4}
        radiusVal={3}
        unitLabel="cm"
        visibleLayers={4}
        unfoldPercent={40}
      />,
    );
    expect(screen.getByRole('img', { name: /5角柱展開/ })).toBeInTheDocument();

    rerender(
      <Spatial2DFallback
        modelType="ANGLE_SYMMETRY_3D"
        lengthVal={4}
        widthVal={4}
        heightVal={4}
        radiusVal={3}
        unitLabel="cm"
        visibleLayers={4}
        unfoldPercent={30}
      />,
    );
    expect(screen.getByRole('img', { name: /線對稱與旋轉角摺疊觀察圖/ })).toBeInTheDocument();
  });

  it('LessonPlayer requires completing both steps of warmupChecks before completing', () => {
    const stage: Stage = {
      id: 'st-2step',
      subjectId: 'math',
      title: '雙題暖身測試',
      description: '測試',
      difficulty: 'medium',
      monsterId: 'slime',
      monsterName: '守關獸',
      monsterHp: 100,
      questions: [],
    };
    const lesson: LessonScript = {
      schemaVersion: '2026.1',
      lessonId: 'les-2step',
      stageId: 'st-2step',
      title: '雙題暖身測試',
      ageBand: 'AGE_9_12_UPPER',
      subject: 'MATH',
      scenes: [
        {
          sceneId: 'w1',
          componentType: 'WARMUP_CHECK',
          title: '暖身小試',
          narrationText: '請依序完成兩題暖身！',
          cognitiveChunks: ['觀念確認'],
          warmupChecks: [
            {
              prompt: '暖身第一題：2 + 2 = ?',
              options: ['4', '5'],
              answerIndex: 0,
              feedbackCorrect: '第一題答對！',
              feedbackRetry: '再算一次',
            },
            {
              prompt: '暖身第二題：3 + 3 = ?',
              options: ['6', '9'],
              answerIndex: 0,
              feedbackCorrect: '第二題也答對！',
              feedbackRetry: '再算一次',
            },
          ],
          factGroundingSourceId: 'test',
        },
      ],
    };

    render(
      <LessonPlayer
        lesson={lesson}
        stage={stage}
        alreadyCompleted={false}
        onCompleteAndStartQuiz={vi.fn()}
        onCompleteAndExit={vi.fn()}
        onExit={vi.fn()}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: /\. 4$/ }));
    expect(screen.getByRole('button', { name: /下一題暖身 \(2\/2\)/ })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /下一題暖身 \(2\/2\)/ }));
    expect(screen.getByText(/暖身第二題/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /\. 6$/ }));
    expect(screen.getByText(/第二題也答對/)).toBeInTheDocument();
  });

  it('WrongBook renders distractorNotes for non-correct options when revealed', () => {
    const progress = {
      nickname: '小勇者',
      avatarId: 'knight',
      xp: 0,
      coins: 0,
      streak: 0,
      stageStars: {},
      ownedItems: [],
      customStages: [],
      wrongQuestionIds: ['wb-dn-1'],
      wrongQuestionSnapshots: {
        'wb-dn-1': {
          id: 'wb-dn-1',
          prompt: '1/2 + 1/4 等於多少？',
          options: ['3/4', '2/6', '1/6', '2/4'],
          answerIndex: 0,
          explanation: '先通分為 2/4 + 1/4 = 3/4。',
          subjectId: 'math',
          stageTitle: '分數加減',
          distractorNotes: {
            0: '不應顯示正解索引的診斷文字',
            1: '把分母與分子直接相加是不正確的，須先通分。',
          },
        },
      },
      wrongQuestionStats: {},
      lessonCompletions: {},
      totalCorrect: 0,
      totalAnswered: 0,
      bestCombo: 0,
      soundEnabled: false,
    } as unknown as PlayerProgress;

    render(
      <WrongBook
        progress={progress}
        onStartWrongReview={vi.fn()}
        onRemoveWrongId={vi.fn()}
      />,
    );

    expect(screen.queryByText(/常見迷思診斷/)).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /查看答案與解析/ }));
    expect(screen.getByText(/常見迷思診斷/)).toBeInTheDocument();
    expect(screen.getByText(/把分母與分子直接相加是不正確的/)).toBeInTheDocument();
    expect(screen.queryByText(/不應顯示正解索引的診斷文字/)).not.toBeInTheDocument();
  });

  it('resolveAudioUrl handles root base, GH Pages base, and external URLs', () => {
    expect(resolveAudioUrl('audio/minnan/test.mp3', '/')).toBe('/audio/minnan/test.mp3');
    expect(resolveAudioUrl('/audio/minnan/test.mp3', '/')).toBe('/audio/minnan/test.mp3');
    expect(resolveAudioUrl('audio/hakka/test.mp3', '/edu-quiz-play/')).toBe(
      '/edu-quiz-play/audio/hakka/test.mp3',
    );
    expect(resolveAudioUrl('/audio/hakka/test.mp3', '/edu-quiz-play')).toBe(
      '/edu-quiz-play/audio/hakka/test.mp3',
    );
    expect(resolveAudioUrl('https://sutian.moe.edu.tw/a.mp3', '/edu-quiz-play/')).toBe(
      'https://sutian.moe.edu.tw/a.mp3',
    );
  });

  it('speakText does not fall back to synthesis when disableSynthesisFallback is true', async () => {
    const speakSpy = vi.fn();
    const cancelSpy = vi.fn();
    Object.defineProperty(window, 'speechSynthesis', {
      configurable: true,
      value: { speak: speakSpy, cancel: cancelSpy, getVoices: () => [] },
    });

    const onEnd = vi.fn();
    speakText('測試本土語', 'zh-TW', {
      audioUrl: undefined,
      disableSynthesisFallback: true,
      onEnd,
    });
    expect(speakSpy).not.toHaveBeenCalled();
    expect(onEnd).toHaveBeenCalledTimes(1);
  });

  it('WrongBook auto-refreshes stale wrongQuestionSnapshots from live curriculum pack', async () => {
    const progress = {
      nickname: '小勇者',
      avatarId: 'knight',
      xp: 0,
      coins: 0,
      streak: 0,
      stageStars: {},
      ownedItems: [],
      customStages: [],
      wrongQuestionIds: ['115-s1-g1-mandarin-u1-l1-q2'],
      wrongQuestionSnapshots: {
        '115-s1-g1-mandarin-u1-l1-q2': {
          id: '115-s1-g1-mandarin-u1-l1-q2',
          prompt: '舊版已過期快取題幹文字',
          options: ['ㄦˋ', 'ㄧ', 'ㄙㄢ', 'ㄖㄣˊ'],
          answerIndex: 1,
          explanation: '舊版解析',
          subjectId: 'mandarin',
          sourceGrade: 1,
          sourceSemester: 1,
        },
      },
      wrongQuestionStats: {},
      lessonCompletions: {},
      totalCorrect: 0,
      totalAnswered: 0,
      bestCombo: 0,
      soundEnabled: false,
    } as unknown as PlayerProgress;

    render(
      <WrongBook
        progress={progress}
        onStartWrongReview={vi.fn()}
        onRemoveWrongId={vi.fn()}
      />,
    );

    const refreshed = await screen.findAllByText(
      /國字「一」（如：一個、第一）的正確注音是哪一個/,
    );
    expect(refreshed.length).toBeGreaterThan(0);
    expect(screen.queryByText(/舊版已過期快取題幹文字/)).not.toBeInTheDocument();
  });
});
