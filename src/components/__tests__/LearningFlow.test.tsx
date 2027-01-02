import '@testing-library/jest-dom/vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { LessonScript } from '../../types/lesson';
import type { Stage } from '../../types/quiz';
import { extractHanziCharacters } from '../../data/hanziVocab';
import {
  evaluateBadges,
  findNewlyEarnedBadges,
} from '../../utils/badges';
import {
  getTodayStudyStats,
  recordDailyStudyActivity,
} from '../../utils/dailyStudy';
import { buildSubjectDiagnostics } from '../../utils/learningDiagnostics';
import {
  decodeProgressSyncCode,
  DEFAULT_PROGRESS,
  encodeProgressSyncCode,
} from '../../utils/progressImport';
import { shuffleQuestionOptions } from '../../utils/questionUtils';
import {
  decodeCustomStageFromHash,
  encodeCustomStageToHash,
} from '../../utils/storage';
import { BattleArena } from '../BattleArena';
import { BattleSummary, type BattleResult } from '../BattleSummary';
import { CertificateModal } from '../CertificateModal';
import { DailyMissionCard } from '../DailyMissionCard';
import { ErrorBoundary } from '../ErrorBoundary';
import { EyeCareModal } from '../EyeCareModal';
import { HeroShop } from '../HeroShop';
import { ParentCenterModal } from '../ParentCenterModal';
import { ToolkitHub } from '../ToolkitHub';
import { LessonDiagram } from '../lesson-diagrams/LessonDiagram';
import { LessonPlayer } from '../LessonPlayer';
import { MathToolsModal } from '../MathToolsModal';
import { ProfileSelectorModal } from '../ProfileSelectorModal';
import { SiblingDuoArena } from '../SiblingDuoArena';
import { StageCard } from '../StageCard';
import { WrongBook } from '../WrongBook';

vi.mock('canvas-confetti', () => ({
  default: vi.fn().mockResolvedValue(undefined),
}));

afterEach(() => {
  cleanup();
});

const SAMPLE_STAGE: Stage = {
  id: 'test-stage-1',
  subjectId: 'math',
  title: '單元一：整數加法',
  description: '練習二位數加法',
  difficulty: 'easy',
  monsterId: 'slime',
  monsterName: '加法史萊姆',
  monsterHp: 40,
  questions: [
    {
      id: 'q1',
      prompt: '12 + 8 = ?',
      options: ['18', '20', '21', '22'],
      answerIndex: 1,
      explanation: '12 + 8 = 20。',
    },
    {
      id: 'q2',
      prompt: '15 + 5 = ?',
      options: ['19', '20', '21', '25'],
      answerIndex: 1,
      explanation: '15 + 5 = 20。',
    },
  ],
};

const SAMPLE_LESSON: LessonScript = {
  schemaVersion: '2026.1',
  lessonId: 'lesson-test-1',
  stageId: 'test-stage-1',
  subject: 'MATH',
  ageBand: 'AGE_9_12_UPPER',
  title: '整數加法微課程',
  scenes: [
    {
      sceneId: 's1',
      componentType: 'ANCHOR_SCENE',
      title: '進位概念',
      narrationText: '滿十要進位到十位。',
      cognitiveChunks: ['滿十進一'],
      factGroundingSourceId: 'test-source',
    },
  ],
};

describe('DailyMissionCard', () => {
  it('displays streak, daily goal progress, and allows changing daily goal', () => {
    const onUpdateDailyGoal = vi.fn();
    const onStartLesson = vi.fn();
    const onGoWrongBook = vi.fn();

    render(
      <DailyMissionCard
        todayStats={{
          answeredToday: 6,
          lessonsToday: 1,
          goal: 10,
          goalPercent: 60,
          goalReached: false,
          streakDays: 3,
        }}
        activeGradeLabel="五年級"
        activeSemester={1}
        subjectShortName="數學"
        dueWrongCount={2}
        totalWrongCount={4}
        recommendedNext={{
          stage: SAMPLE_STAGE,
          lesson: SAMPLE_LESSON,
          lessonCompleted: false,
          stars: 0,
        }}
        onStartStage={vi.fn()}
        onStartLesson={onStartLesson}
        onGoWrongBook={onGoWrongBook}
        onGoExamReview={vi.fn()}
        onUpdateDailyGoal={onUpdateDailyGoal}
      />,
    );

    expect(screen.getByText('連續學習 3 天')).toBeInTheDocument();
    expect(screen.getByText(/今日已練習 6 \/ 10 題/)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: '15題' }));
    expect(onUpdateDailyGoal).toHaveBeenCalledWith(15);

    fireEvent.click(screen.getByRole('button', { name: '先學觀念' }));
    expect(onStartLesson).toHaveBeenCalledWith(SAMPLE_LESSON, SAMPLE_STAGE);

    fireEvent.click(
      screen.getByRole('button', { name: '立即複習（最多 5 題）' }),
    );
    expect(onGoWrongBook).toHaveBeenCalledTimes(1);
  });
});

describe('BattleSummary', () => {
  const baseResult: BattleResult = {
    stageId: SAMPLE_STAGE.id,
    subjectId: 'math',
    stageTitle: SAMPLE_STAGE.title,
    stars: 2,
    xpEarned: 60,
    coinsEarned: 35,
    correctCount: 1,
    totalCount: 2,
    wrongQuestions: [SAMPLE_STAGE.questions[1]],
    solvedWrongIds: [],
    isReviewMode: false,
    battleMode: 'stage',
    attemptOutcomes: [],
    repairedCount: 0,
  };

  it('renders mock-exam messaging, retry button, and wrong question review', () => {
    vi.useFakeTimers();
    try {
      const onRetry = vi.fn();
      render(
        <BattleSummary
          result={{ ...baseResult, battleMode: 'mock-exam' }}
          stage={SAMPLE_STAGE}
          selectedAvatarId="hero-knight"
          initialXp={0}
          maxCombo={1}
          focusMode={true}
          speechSlowMode={false}
          onRetry={onRetry}
          onExit={vi.fn()}
        />,
      );

      expect(screen.getByText('模擬考完成！')).toBeInTheDocument();
      expect(screen.getByText('15 + 5 = ?')).toBeInTheDocument();
      expect(screen.getByText('✓ 正確答案：20')).toBeInTheDocument();

      const retryBtn = screen.getByRole('button', { name: '再練一次同份試卷' });
      fireEvent.click(retryBtn);
      expect(onRetry).toHaveBeenCalledTimes(0);

      act(() => {
        vi.advanceTimersByTime(520);
      });
      fireEvent.click(retryBtn);
      expect(onRetry).toHaveBeenCalledTimes(1);
    } finally {
      vi.useRealTimers();
    }
  });

  it('hides retry button and shows FSRS advancement in wrong-review mode', () => {
    render(
      <BattleSummary
        result={{
          ...baseResult,
          battleMode: 'wrong-review',
          isReviewMode: true,
          wrongQuestions: [],
          solvedWrongIds: ['q1'],
        }}
        stage={SAMPLE_STAGE}
        selectedAvatarId="hero-knight"
        initialXp={0}
        maxCombo={2}
        focusMode={true}
        speechSlowMode={false}
        onRetry={vi.fn()}
        onExit={vi.fn()}
      />,
    );

    expect(screen.getByText('冒險大勝利！')).toBeInTheDocument();
    expect(
      screen.getByText(/FSRS 記憶引擎已自動推進下一次複習排程/),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: /再挑戰一次|再練一次/ }),
    ).not.toBeInTheDocument();
  });
});

describe('BattleArena', () => {
  it('completes a stage battle and reports battleMode and outcomes', () => {
    const onFinishBattle = vi.fn();
    render(
      <BattleArena
        stage={SAMPLE_STAGE}
        selectedAvatarId="hero-knight"
        currentXp={0}
        battleMode="stage"
        focusMode={true}
        onFinishBattle={onFinishBattle}
        onExit={vi.fn()}
      />,
    );

    // Answer Q1 correctly
    fireEvent.click(screen.getByRole('button', { name: /20/ }));
    expect(screen.getByText('12 + 8 = 20。')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /下一題/ }));

    // Answer Q2 correctly
    fireEvent.click(screen.getByRole('button', { name: /20/ }));
    fireEvent.click(screen.getByRole('button', { name: /查看結算/ }));

    expect(onFinishBattle).toHaveBeenCalledTimes(1);
    const result = onFinishBattle.mock.calls[0][0] as BattleResult;
    expect(result.battleMode).toBe('stage');
    expect(result.correctCount).toBe(2);
    expect(result.stars).toBe(3);
    expect(screen.getByText('冒險大勝利！')).toBeInTheDocument();
  });

  it('does not eliminate player in mock-exam mode even after 3 wrong answers', () => {
    vi.useFakeTimers();
    const fourQuestionStage: Stage = {
      ...SAMPLE_STAGE,
      id: 'mock-exam-4',
      questions: [
        ...SAMPLE_STAGE.questions,
        {
          id: 'q3',
          prompt: '3 + 4 = ?',
          options: ['6', '7', '8', '9'],
          answerIndex: 1,
          explanation: '3 + 4 = 7。',
        },
        {
          id: 'q4',
          prompt: '9 + 1 = ?',
          options: ['9', '10', '11', '12'],
          answerIndex: 1,
          explanation: '9 + 1 = 10。',
        },
      ],
    };

    const onFinishBattle = vi.fn();
    render(
      <BattleArena
        stage={fourQuestionStage}
        selectedAvatarId="hero-knight"
        currentXp={0}
        battleMode="mock-exam"
        focusMode={true}
        onFinishBattle={onFinishBattle}
        onExit={vi.fn()}
      />,
    );

    expect(screen.getByText('完整診斷（不淘汰）')).toBeInTheDocument();

    // Answer first 3 questions incorrectly
    const wrongOptionNames = [/18/, /19/, /6/];
    for (const wrongName of wrongOptionNames) {
      fireEvent.click(screen.getByRole('button', { name: wrongName }));
      act(() => {
        vi.advanceTimersByTime(1600);
      });
      fireEvent.click(screen.getByRole('button', { name: /下一題/ }));
    }

    // Should not terminate at 3 wrong answers; instead proceeds to 4th item (retry of Q1)
    expect(screen.getByText('錯題再挑戰（主線 3 / 4 題）')).toBeInTheDocument();
    expect(
      screen.getByText(/即時修復重測（不扣愛心，再想一次就能記牢！）/),
    ).toBeInTheDocument();
    expect(screen.getByText('12 + 8 = ?')).toBeInTheDocument();
    vi.useRealTimers();
  });

  it('requires retreat confirmation after answering and persists wrong questions on confirm', () => {
    const onRetreatWithWrongs = vi.fn();
    const onExit = vi.fn();

    render(
      <BattleArena
        stage={SAMPLE_STAGE}
        selectedAvatarId="hero-knight"
        currentXp={0}
        focusMode={true}
        onFinishBattle={vi.fn()}
        onRetreatWithWrongs={onRetreatWithWrongs}
        onExit={onExit}
      />,
    );

    // Answer Q1 incorrectly (correct is 20)
    fireEvent.click(screen.getByRole('button', { name: /18/ }));
    fireEvent.click(screen.getByRole('button', { name: /撤退/ }));

    // Retreat dialog should appear instead of exiting immediately
    expect(onExit).not.toHaveBeenCalled();
    expect(screen.getByText('確定要先離開這場冒險嗎？')).toBeInTheDocument();
    expect(screen.getByText(/已答錯的 1 題會自動收進「錯題本」/)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: '確定撤退' }));
    expect(onRetreatWithWrongs).toHaveBeenCalledTimes(1);
    expect(onRetreatWithWrongs.mock.calls[0][0]).toHaveLength(1);
    expect(onExit).toHaveBeenCalledTimes(1);
  });
});

describe('Pedagogical Refinements Utilities', () => {
  it('shuffleQuestionOptions preserves options, updates answerIndex, and avoids same position when enabled', () => {
    const q = SAMPLE_STAGE.questions[0];
    const shuffled = shuffleQuestionOptions(q, () => 0.42, {
      avoidSamePosition: true,
    });
    expect(shuffled.options).toHaveLength(4);
    expect(new Set(shuffled.options)).toEqual(new Set(q.options));
    expect(shuffled.options[shuffled.answerIndex]).toBe(q.options[q.answerIndex]);
    expect(shuffled.answerIndex).not.toBe(q.answerIndex);
  });

  it('buildSubjectDiagnostics aggregates tag mastery and handles empty fsrsCards', () => {
    const taggedStage: Stage = {
      ...SAMPLE_STAGE,
      questions: [
        { ...SAMPLE_STAGE.questions[0], tags: ['D-5-1', '整數加法'] },
        { ...SAMPLE_STAGE.questions[1], tags: ['D-5-1', '進位概念'] },
      ],
    };
    const report = buildSubjectDiagnostics(
      [taggedStage],
      undefined,
      { [taggedStage.id]: 1 },
      ['q2'],
    );
    expect(report.totalQuestions).toBe(2);
    expect(report.wrongCount).toBe(1);
    expect(report.dueCount).toBe(1);
    expect(report.weakUnits).toHaveLength(1);
    expect(report.tagSummaries.find((t) => t.tag === '進位概念')?.status).toBe(
      'weak',
    );
  });

  it('dailyStudy protects streak once per week on a 1-day gap and resets on 2+ days', () => {
    const baseProgress = {
      ...DEFAULT_PROGRESS,
      studyStreakDays: 5,
      lastStudyDate: '2026-11-23', // Monday
    };

    // Wednesday (1-day gap): grace applies
    const wednesday = new Date(2026, 10, 25, 10, 0, 0);
    const statsWed = getTodayStudyStats(baseProgress, wednesday);
    expect(statsWed.streakDays).toBe(5);
    expect(statsWed.graceAvailable).toBe(true);

    const recordedWed = recordDailyStudyActivity(
      baseProgress,
      { answered: 1 },
      wednesday,
    );
    expect(recordedWed.studyStreakDays).toBe(6);
    expect(recordedWed.streakGraceUsedWeek).toBeDefined();

    // Friday (another 1-day gap in the same week): grace already used -> resets to 1
    const friday = new Date(2026, 10, 27, 10, 0, 0);
    const recordedFri = recordDailyStudyActivity(
      { ...baseProgress, ...recordedWed },
      { answered: 1 },
      friday,
    );
    expect(recordedFri.studyStreakDays).toBe(1);
  });

  it('decodeCustomStageFromHash validates per-question structure and rejects invalid payloads', () => {
    const validHash = encodeCustomStageToHash(SAMPLE_STAGE);
    const decoded = decodeCustomStageFromHash(`#${validHash}`);
    expect(decoded).not.toBeNull();
    expect(decoded?.questions).toHaveLength(2);

    // Payload with invalid answerIndex and malformed options should be rejected
    const badStage = {
      title: '壞掉的題庫',
      questions: [
        { prompt: 'Q1', options: ['A', 'B'], answerIndex: 0 },
        { prompt: 'Q2', options: ['A', 'B', 'C', 'D'], answerIndex: 9 },
      ],
    };
    const badJson = JSON.stringify(badStage);
    const badB64 = btoa(unescape(encodeURIComponent(badJson)))
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
      .replace(/=+$/g, '');
    expect(decodeCustomStageFromHash(`#quiz=${badB64}`)).toBeNull();
  });
});

describe('LessonPlayer & WrongBook', () => {
  it('LessonPlayer renders scene content and triggers onCompleteAndStartQuiz on the last scene', () => {
    const onCompleteAndStartQuiz = vi.fn();
    render(
      <LessonPlayer
        lesson={SAMPLE_LESSON}
        stage={SAMPLE_STAGE}
        alreadyCompleted={false}
        onCompleteAndStartQuiz={onCompleteAndStartQuiz}
        onCompleteAndExit={vi.fn()}
        onExit={vi.fn()}
      />,
    );

    expect(screen.getByText('進位概念')).toBeInTheDocument();
    expect(screen.getByText('第 1 / 1 幕')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /進入實戰驗證/ }));
    expect(onCompleteAndStartQuiz).toHaveBeenCalledTimes(1);
  });

  it('LessonPlayer gates +10 XP completion until WARMUP_CHECK is answered correctly, supports tutor elimination hint and skip without reward', () => {
    const onCompleteAndStartQuiz = vi.fn();
    const onSkipToQuizWithoutReward = vi.fn();
    const warmupLesson: typeof SAMPLE_LESSON = {
      ...SAMPLE_LESSON,
      lessonId: 'lesson-warmup-test',
      scenes: [
        {
          sceneId: 's-warmup',
          componentType: 'WARMUP_CHECK',
          title: '暖身小試',
          narrationText: '先答對這題暖身題再上場！',
          cognitiveChunks: ['看清題幹條件'],
          warmupCheck: {
            prompt: '3 + 5 等於多少？',
            options: ['7', '8', '9'],
            answerIndex: 1,
            feedbackCorrect: '答對了！3 + 5 = 8。',
            feedbackRetry: '再數一次看看喔！',
          },
          factGroundingSourceId: '115-s1/g1/math#u1',
        },
      ],
    };

    render(
      <LessonPlayer
        lesson={warmupLesson}
        stage={SAMPLE_STAGE}
        alreadyCompleted={false}
        onCompleteAndStartQuiz={onCompleteAndStartQuiz}
        onCompleteAndExit={vi.fn()}
        onSkipToQuizWithoutReward={onSkipToQuizWithoutReward}
        onExit={vi.fn()}
      />,
    );

    // Before answering correctly, completion button is disabled
    expect(
      screen.getByRole('button', { name: /請先答對上方暖身小試/ }),
    ).toBeDisabled();

    // Asking tutor for help highlights 1 wrong option to eliminate
    fireEvent.click(
      screen.getByRole('button', { name: /這頁有點卡？點這裡請小智老師換個說法/ }),
    );
    expect(screen.getByText('可先排除')).toBeInTheDocument();

    // Wrong answer keeps completion locked and shows retry message
    fireEvent.click(screen.getByRole('button', { name: /^\d+\s*\.\s*7(?:\s|可先排除|$)/ }));
    expect(screen.getByText(/小智老師陪你再想想/)).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: /請先答對上方暖身小試/ }),
    ).toBeDisabled();

    // Skipping without reward invokes onSkipToQuizWithoutReward, NOT onCompleteAndStartQuiz
    fireEvent.click(
      screen.getByRole('button', { name: /跳過暖身，直接挑戰測驗/ }),
    );
    expect(onSkipToQuizWithoutReward).toHaveBeenCalledTimes(1);
    expect(onCompleteAndStartQuiz).not.toHaveBeenCalled();

    // Selecting the right answer unlocks +10 XP completion
    fireEvent.click(screen.getByRole('button', { name: /^\d+\s*\.\s*8(?:\s|可先排除|$)/ }));
    expect(screen.getByText(/答對了！3 \+ 5 = 8/)).toBeInTheDocument();
    fireEvent.click(
      screen.getByRole('button', { name: /完成學習，進入實戰驗證/ }),
    );
    expect(onCompleteAndStartQuiz).toHaveBeenCalledTimes(1);
  });

  it('WrongBook caps micro-quiz review at 5 due questions', () => {
    const onStartWrongReview = vi.fn();
    const snapshots: Record<string, Stage['questions'][number] & { subjectId?: 'math'; stageTitle?: string }> = {};
    const wrongIds: string[] = [];
    for (let i = 1; i <= 7; i++) {
      const id = `wrong-q-${i}`;
      wrongIds.push(id);
      snapshots[id] = {
        id,
        prompt: `錯題 ${i}`,
        options: ['1', '2', '3', '4'],
        answerIndex: 0,
        explanation: '解析',
        subjectId: 'math',
        stageTitle: '單元一',
      };
    }

    render(
      <WrongBook
        progress={{
          ...DEFAULT_PROGRESS,
          wrongQuestionIds: wrongIds,
          wrongQuestionSnapshots: snapshots,
        }}
        onRemoveWrongId={vi.fn()}
        onStartWrongReview={onStartWrongReview}
      />,
    );

    fireEvent.click(
      screen.getByRole('button', { name: /啟動今日複習戰 \(5 題\)/ }),
    );
    expect(onStartWrongReview).toHaveBeenCalledTimes(1);
    const reviewStage = onStartWrongReview.mock.calls[0][0] as Stage;
    expect(reviewStage.questions).toHaveLength(5);
  });
});

describe('Engagement, Hanzi & Deep Teaching Features', () => {
  it('extractHanziCharacters filters punctuation/ASCII and deduplicates CJK characters', () => {
    expect(extractHanziCharacters('春、風123 abc 春雨花草！')).toEqual([
      '春',
      '風',
      '雨',
      '花',
      '草',
    ]);
  });

  it('evaluateBadges and findNewlyEarnedBadges work on empty and progressed saves', () => {
    const emptyBadges = evaluateBadges(DEFAULT_PROGRESS);
    expect(emptyBadges.length).toBeGreaterThanOrEqual(10);
    expect(emptyBadges.every((b) => !b.unlocked)).toBe(true);

    const progressed = {
      ...DEFAULT_PROGRESS,
      completedLessonIds: ['l1'],
      practicedHanzi: {
        春: { count: 1 },
        風: { count: 1 },
        雨: { count: 1 },
        花: { count: 1 },
        草: { count: 1 },
      },
    };
    const newlyEarned = findNewlyEarnedBadges(progressed).map((b) => b.id);
    expect(newlyEarned).toContain('first-lesson');
    expect(newlyEarned).toContain('hanzi-starter');
  });

  it('HeroShop renders Badges Wall and allows redeeming affordable Family Rewards', () => {
    const onRedeem = vi.fn();
    render(
      <HeroShop
        progress={{ ...DEFAULT_PROGRESS, coins: 180 }}
        onSelectAvatar={vi.fn()}
        onUnlockAvatar={vi.fn()}
        onUpdateNickname={vi.fn()}
        onRedeemFamilyReward={onRedeem}
      />,
    );

    expect(
      screen.getByText(/冒險成就徽章牆/),
    ).toBeInTheDocument();
    const redeemBtn = screen.getByRole('button', { name: '花費 150 金幣兌換' });
    fireEvent.click(redeemBtn);
    // Must require parent gate verification before deducting coins for family rewards
    expect(onRedeem).not.toHaveBeenCalled();
    expect(screen.getByText('家長管理驗證')).toBeInTheDocument();

    // 200 coin reward should be disabled when coins = 180
    expect(
      screen.getByRole('button', { name: /需要 200 金幣（還差 20）/ }),
    ).toBeDisabled();
  });

  it('BattleArena offers Just-In-Time concept review button when answered wrong', () => {
    render(
      <BattleArena
        stage={SAMPLE_STAGE}
        selectedAvatarId="hero-knight"
        currentXp={0}
        battleMode="stage"
        focusMode={true}
        onFinishBattle={vi.fn()}
        onExit={vi.fn()}
      />,
    );

    // Pick wrong option '18'
    fireEvent.click(screen.getByRole('button', { name: /18/ }));
    expect(
      screen.getByRole('button', { name: /查看對應重點與圖解/ }),
    ).toBeInTheDocument();
  });

  it('BattleArena opens MathScratchpad when toggled on a math stage', () => {
    render(
      <BattleArena
        stage={SAMPLE_STAGE}
        selectedAvatarId="hero-knight"
        currentXp={0}
        battleMode="stage"
        focusMode={true}
        onFinishBattle={vi.fn()}
        onExit={vi.fn()}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: /計算草稿板/ }));
    expect(
      screen.getByText(/數學計算草稿板（支援平板手指／Apple Pencil/),
    ).toBeInTheDocument();
  });

  it('BattleArena supports English listening mode by hiding prompt text until revealed', () => {
    const englishStage: Stage = {
      ...SAMPLE_STAGE,
      id: 'en-stage-1',
      subjectId: 'english',
      questions: [
        {
          id: 'en-q1',
          prompt: 'What color is the apple?',
          options: ['Red', 'Blue', 'Green', 'Yellow'],
          answerIndex: 0,
          explanation: 'Apples are often red.',
          speechText: 'What color is the apple?',
          speechLang: 'en-US',
        },
      ],
    };

    render(
      <BattleArena
        stage={englishStage}
        selectedAvatarId="hero-knight"
        currentXp={0}
        battleMode="stage"
        focusMode={true}
        onFinishBattle={vi.fn()}
        onExit={vi.fn()}
      />,
    );

    expect(
      screen.queryByRole('button', { name: /聽力模式/ }),
    ).not.toBeInTheDocument();
    cleanup();

    const origSpeechDesc = Object.getOwnPropertyDescriptor(
      window,
      'speechSynthesis',
    );
    const origUtteranceDesc = Object.getOwnPropertyDescriptor(
      globalThis,
      'SpeechSynthesisUtterance',
    );

    class MockUtterance {
      text: string;
      lang = 'zh-TW';
      rate = 1;
      pitch = 1;
      voice: SpeechSynthesisVoice | null = null;
      onend: ((ev: SpeechSynthesisEvent) => void) | null = null;
      onerror: ((ev: SpeechSynthesisErrorEvent) => void) | null = null;
      constructor(text: string) {
        this.text = text;
      }
    }

    try {
      Object.defineProperty(window, 'speechSynthesis', {
        configurable: true,
        value: {
          cancel: vi.fn(),
          speak: vi.fn(),
          getVoices: () => [],
          addEventListener: vi.fn(),
        },
      });
      Object.defineProperty(globalThis, 'SpeechSynthesisUtterance', {
        configurable: true,
        writable: true,
        value: MockUtterance,
      });

      render(
        <BattleArena
          stage={englishStage}
          selectedAvatarId="hero-knight"
          currentXp={0}
          battleMode="stage"
          focusMode={true}
          onFinishBattle={vi.fn()}
          onExit={vi.fn()}
        />,
      );

      expect(screen.getByText('What color is the apple?')).toBeInTheDocument();
      fireEvent.click(screen.getByRole('button', { name: /聽力模式/ }));
      expect(
        screen.queryByText('What color is the apple?'),
      ).not.toBeInTheDocument();
      expect(screen.getByText(/英語聽力挑戰中/)).toBeInTheDocument();

      fireEvent.click(screen.getByRole('button', { name: '偷看題目文字' }));
      expect(screen.getByText('What color is the apple?')).toBeInTheDocument();
    } finally {
      if (origSpeechDesc) {
        Object.defineProperty(window, 'speechSynthesis', origSpeechDesc);
      } else {
        delete (window as unknown as Record<string, unknown>).speechSynthesis;
      }
      if (origUtteranceDesc) {
        Object.defineProperty(
          globalThis,
          'SpeechSynthesisUtterance',
          origUtteranceDesc,
        );
      } else {
        delete (globalThis as unknown as Record<string, unknown>)
          .SpeechSynthesisUtterance;
      }
    }
  });

  it('HeroShop gates parent reward creation behind ParentGateModal', () => {
    render(
      <HeroShop
        progress={{ ...DEFAULT_PROGRESS, parentPin: '2468' }}
        onSelectAvatar={vi.fn()}
        onUnlockAvatar={vi.fn()}
        onUpdateNickname={vi.fn()}
        onRedeemFamilyReward={vi.fn()}
        onUpdateFamilyRewards={vi.fn()}
      />,
    );

    expect(screen.queryByText('家長新增獎勵：')).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /家長管理鎖/ }));
    expect(screen.getByText('家長管理驗證')).toBeInTheDocument();

    fireEvent.change(screen.getByPlaceholderText('輸入 4 碼數字密碼'), {
      target: { value: '2468' },
    });
    fireEvent.click(screen.getByRole('button', { name: '確認解鎖' }));
    expect(screen.getByText('家長新增獎勵：')).toBeInTheDocument();
  });

  it('StageCard renders Hanzi practice button for Mandarin stages', () => {
    const onPracticeHanzi = vi.fn();
    const mandarinStage: Stage = {
      ...SAMPLE_STAGE,
      id: 'mandarin-u1',
      subjectId: 'mandarin',
    };
    render(
      <StageCard
        stage={mandarinStage}
        earnedStars={0}
        onStartStage={vi.fn()}
        onPracticeHanzi={onPracticeHanzi}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: /練寫本單元國字/ }));
    expect(onPracticeHanzi).toHaveBeenCalledWith(mandarinStage);
  });

  it('encodeProgressSyncCode & decodeProgressSyncCode round-trips Chinese nicknames cleanly', () => {
    const sample = {
      ...DEFAULT_PROGRESS,
      nickname: '五年級大寶',
      defaultGrade: 5 as const,
      coins: 320,
    };
    const code = encodeProgressSyncCode(sample);
    expect(code.startsWith('EQP2:')).toBe(true);
    const decoded = decodeProgressSyncCode(code);
    expect(decoded.ok).toBe(true);
    if (decoded.ok) {
      expect(decoded.progress.nickname).toBe('五年級大寶');
      expect(decoded.progress.defaultGrade).toBe(5);
      expect(decoded.progress.coins).toBe(320);
    }
  });

  it('ProfileSelectorModal displays dual-child grades and creates grade-bound profile', () => {
    const onCreate = vi.fn();
    render(
      <ProfileSelectorModal
        open={true}
        profiles={[
          {
            id: 'default',
            nickname: '大寶',
            selectedAvatarId: 'hero-knight',
            defaultGrade: 5,
            createdAt: '2026-01-01T00:00:00.000Z',
          },
          {
            id: 'p2',
            nickname: '二寶',
            selectedAvatarId: 'hero-mage',
            defaultGrade: 2,
            createdAt: '2026-01-01T00:00:00.000Z',
          },
        ]}
        activeProfileId="default"
        onSelectProfile={vi.fn()}
        onCreateProfile={onCreate}
        onClose={vi.fn()}
      />,
    );

    expect(screen.getByText('5 年級專屬')).toBeInTheDocument();
    expect(screen.getByText('2 年級專屬')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /新增孩子學習檔案/ }));
    fireEvent.change(
      screen.getByPlaceholderText('輸入暱稱（例如：弟弟、姊姊）'),
      { target: { value: '小寶' } },
    );
    fireEvent.click(screen.getByRole('button', { name: '建立並進入' }));
    expect(onCreate).toHaveBeenCalledWith('小寶', 2);
  });

  it('MathToolsModal switches between 9x9 blitz and interactive clock', () => {
    render(
      <MathToolsModal open={true} onAwardCoins={vi.fn()} onClose={vi.fn()} />,
    );
    expect(screen.getByText('九九乘法 60 秒快閃挑戰')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /互動時鐘教具/ }));
    expect(screen.getByText('3 點 15 分')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: '+15 分' }));
    expect(screen.getByText('3 點 30 分')).toBeInTheDocument();
  });

  it('SiblingDuoArena renders setup with co-op and versus modes', () => {
    render(
      <SiblingDuoArena open={true} onAwardCoins={vi.fn()} onClose={vi.fn()} />,
    );
    expect(screen.getByText('雙人對戰模式')).toBeInTheDocument();
    expect(screen.getByText('合作打魔王')).toBeInTheDocument();
    expect(screen.getByText('公平競速賽')).toBeInTheDocument();
    expect(screen.getByText('同題即時搶答')).toBeInTheDocument();
  });

  it('EyeCareModal renders countdown and skip action', () => {
    const onSkip = vi.fn();
    render(
      <EyeCareModal open={true} onComplete={vi.fn()} onSkip={onSkip} />,
    );
    expect(screen.getByText('護眼休息時間到囉！')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: '先略過這次提醒' }));
    expect(onSkip).toHaveBeenCalledTimes(1);
  });

  it('WrongBook renders print A4 button and Review Lesson button', () => {
    const onOpenLesson = vi.fn();
    render(
      <WrongBook
        progress={{
          ...DEFAULT_PROGRESS,
          wrongQuestionIds: [SAMPLE_STAGE.questions[0].id],
          wrongQuestionSnapshots: {
            [SAMPLE_STAGE.questions[0].id]: {
              ...SAMPLE_STAGE.questions[0],
              subjectId: 'math',
              stageTitle: '單元一：整數加法',
            },
          },
        }}
        onRemoveWrongId={vi.fn()}
        onStartWrongReview={vi.fn()}
        onOpenLessonForQuestion={onOpenLesson}
      />,
    );

    expect(
      screen.getByRole('button', { name: /列印 A4 錯題卷/ }),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /回看微課/ }));
    expect(onOpenLesson).toHaveBeenCalledWith('math', '單元一：整數加法');
  });

  it('ParentCenterModal lists profiles and submits new child name', () => {
    const onCreateProfile = vi.fn();
    render(
      <ParentCenterModal
        open={true}
        progress={{ ...DEFAULT_PROGRESS, nickname: '小二寶' }}
        profiles={[
          {
            id: 'default',
            nickname: '小二寶',
            selectedAvatarId: 'hero-knight',
            createdAt: '2026-11-26T00:00:00Z',
            defaultGrade: 2,
          },
        ]}
        activeProfileId="default"
        onClose={vi.fn()}
        onOpenWeeklyReport={vi.fn()}
        onOpenTeacherPanel={vi.fn()}
        onOpenProfileSelector={vi.fn()}
        onOpenLegalModal={vi.fn()}
        onSwitchProfile={vi.fn()}
        onCreateProfile={onCreateProfile}
        onDeleteProfile={vi.fn()}
        onExportBackup={vi.fn()}
        onToggleFocusMode={vi.fn()}
        onToggleEyeCare={vi.fn()}
      />,
    );

    expect(screen.getByRole('dialog', { name: '家長與教師中心' })).toBeInTheDocument();
    const input = screen.getByPlaceholderText('新增學童暱稱（如：妹妹）');
    fireEvent.change(input, { target: { value: '二年級弟弟' } });
    fireEvent.click(screen.getByRole('button', { name: '新增' }));
    expect(onCreateProfile).toHaveBeenCalledWith('二年級弟弟');
  });

  it('ToolkitHub opens duo mode and SiblingDuoArena supports all subjects and speed duel mode', async () => {
    const onOpenDuoMode = vi.fn();
    render(
      <ToolkitHub
        coins={100}
        onOpenHanzi={vi.fn()}
        onOpenMathTools={vi.fn()}
        onOpenDuoMode={onOpenDuoMode}
        onOpenShop={vi.fn()}
      />,
    );

    const battleBtn = screen.getByRole('button', { name: '進入對戰' });
    fireEvent.click(battleBtn);
    expect(onOpenDuoMode).toHaveBeenCalledTimes(1);

    cleanup();

    render(
      <SiblingDuoArena
        open
        profiles={[
          {
            id: 'p1',
            nickname: '小宇',
            selectedAvatarId: 'hero-knight',
            defaultGrade: 5,
            createdAt: '2026-11-26T00:00:00Z',
          },
          {
            id: 'p2',
            nickname: '小晴',
            selectedAvatarId: 'hero-mage',
            defaultGrade: 2,
            createdAt: '2026-11-26T00:00:00Z',
          },
        ]}
        onAwardCoins={vi.fn()}
        onClose={vi.fn()}
      />,
    );

    expect(screen.getByText('合作打魔王')).toBeInTheDocument();
    expect(screen.getByText('公平競速賽')).toBeInTheDocument();
    expect(screen.getByText('同題即時搶答')).toBeInTheDocument();
    expect(screen.getByText('生活／自然')).toBeInTheDocument();
    expect(screen.getByText('社會')).toBeInTheDocument();
    expect(screen.getByText('全科綜合')).toBeInTheDocument();

    fireEvent.click(screen.getByText('同題即時搶答'));
    expect(screen.getByRole('button', { name: '開始即時搶答賽！' })).toBeInTheDocument();
  });

  it('LessonPlayer renders visual diagrams in both ANCHOR_SCENE and WORKED_EXAMPLE_SPLIT', () => {
    const richLesson: LessonScript = {
      schemaVersion: '2026.1',
      lessonId: 'lesson-rich-diagram-test',
      stageId: 'test-stage-1',
      subject: 'MATH',
      ageBand: 'AGE_9_12_UPPER',
      title: '圖解教學測試微課程',
      scenes: [
        {
          sceneId: 's1-anchor',
          componentType: 'ANCHOR_SCENE',
          title: '核心觀念對照',
          narrationText: '先用對照圖比較兩個重點。',
          cognitiveChunks: ['重點一', '重點二'],
          visualSpec: {
            templateId: 'concept_compare',
            params: {
              leftTitle: '分子',
              leftPoints: ['代表取了幾份'],
              rightTitle: '分母',
              rightPoints: ['代表平分成幾份'],
            },
            spatialLabels: [
              { id: 'l1', text: '分子', anchorPointId: 'left' },
              { id: 'l2', text: '分母', anchorPointId: 'right' },
            ],
          },
          factGroundingSourceId: 'test-source',
        },
        {
          sceneId: 's1b-map',
          componentType: 'ANCHOR_SCENE',
          title: '植物構造心智圖',
          narrationText: '用知識心智圖記住四大器官功能。',
          cognitiveChunks: ['根吸水', '莖輸送', '葉製造養分'],
          visualSpec: {
            templateId: 'concept_map',
            params: {
              center: '認識植物',
              branches: [
                '根部功能：吸收水分養分',
                '莖部功能：支撐與輸送',
                '葉片功能：進行光合作用',
              ],
            },
            spatialLabels: [
              { id: 'l1', text: '植物構造心智圖', anchorPointId: 'bottom' },
            ],
          },
          factGroundingSourceId: 'test-source',
        },
        {
          sceneId: 's2-example',
          componentType: 'WORKED_EXAMPLE_SPLIT',
          title: '示範拆解與流程圖',
          narrationText: '看圖照著步驟做一次。',
          cognitiveChunks: ['照步驟算'],
          visualSpec: {
            templateId: 'flow_cause',
            params: {
              nodes: ['圈出條件', '畫圖列式', '驗算答案'],
            },
            spatialLabels: [
              { id: 'l1', text: '三步解題流程', anchorPointId: 'bottom' },
            ],
          },
          workedExampleData: {
            problemStatement: '1/2 + 1/2 = ?',
            steps: ['第 1 步：分母相同直接相加分子'],
            commonErrorContrast: '常見錯誤：把分母也相加。',
            keepStepCardVisible: false,
          },
          factGroundingSourceId: 'test-source',
        },
      ],
    };

    render(
      <LessonPlayer
        lesson={richLesson}
        stage={SAMPLE_STAGE}
        alreadyCompleted={false}
        onExit={vi.fn()}
        onCompleteAndStartQuiz={vi.fn()}
        onCompleteAndExit={vi.fn()}
      />,
    );

    // Scene 1: concept_compare SVG diagram + numbered points
    expect(
      screen.getByRole('img', { name: '分子 與 分母 觀念對照圖' }),
    ).toBeInTheDocument();
    expect(screen.getByText('代表取了幾份')).toBeInTheDocument();

    // Advance to Scene 2 (concept_map)
    fireEvent.click(screen.getByRole('button', { name: '下一幕' }));
    expect(
      screen.getByRole('img', { name: '認識植物 知識心智圖' }),
    ).toBeInTheDocument();
    fireEvent.click(
      screen.getByRole('button', { name: /重點 1：根部功能/ }),
    );
    expect(screen.getByText(/根部功能：吸收水分養分/)).toBeInTheDocument();

    // Advance to Scene 3 (WORKED_EXAMPLE_SPLIT)
    fireEvent.click(screen.getByRole('button', { name: '下一幕' }));

    // Scene 3: flow_cause SVG diagram rendered inside WORKED_EXAMPLE_SPLIT
    expect(
      screen.getByRole('img', { name: '解題步驟流程圖' }),
    ).toBeInTheDocument();
    expect(screen.getByText('三步解題流程')).toBeInTheDocument();
    expect(screen.getByText(/1\/2 \+ 1\/2 = \?/)).toBeInTheDocument();
  });

  it('LessonDiagram renders place_value, cycle_loop, and timeline templates with click-to-speak focus', () => {
    const onNodeSpeak = vi.fn();

    const { rerender } = render(
      <LessonDiagram
        spec={{
          templateId: 'place_value',
          params: { value: 6045 },
          spatialLabels: [{ id: 'l1', text: '位值積木圖', anchorPointId: 'bottom' }],
        }}
        onNodeSpeak={onNodeSpeak}
      />,
    );
    expect(
      screen.getByRole('img', { name: '位值積木定位板：6045' }),
    ).toBeInTheDocument();
    fireEvent.click(
      screen.getByRole('button', { name: /百位是 0/ }),
    );
    expect(onNodeSpeak).toHaveBeenCalledWith(
      expect.stringContaining('百位是 0'),
    );
    expect(screen.getByText(/百位：0/)).toBeInTheDocument();

    rerender(
      <LessonDiagram
        spec={{
          templateId: 'cycle_loop',
          params: { nodes: ['蒸發上升', '高空凝結', '降雨回流'] },
          spatialLabels: [{ id: 'l1', text: '水循環', anchorPointId: 'bottom' }],
        }}
        onNodeSpeak={onNodeSpeak}
      />,
    );
    expect(screen.getByRole('img', { name: '循環關係圖' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /循環階段 2/ }));
    expect(onNodeSpeak).toHaveBeenCalledWith('高空凝結');

    rerender(
      <LessonDiagram
        spec={{
          templateId: 'timeline',
          params: { nodes: ['荷西時期', '清領時期', '日治時期'] },
          spatialLabels: [{ id: 'l1', text: '台灣歷史軸', anchorPointId: 'bottom' }],
        }}
        onNodeSpeak={onNodeSpeak}
      />,
    );
    expect(screen.getByRole('img', { name: '時間演進軸' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /時期 1/ }));
    expect(onNodeSpeak).toHaveBeenCalledWith('荷西時期');
  });

  it('LessonDiagram renders line_chart, lever_balance, circuit_switch, word_parts, decimal number_line, and flow_cause step stripping', () => {
    const onNodeSpeak = vi.fn();

    const { rerender } = render(
      <LessonDiagram
        spec={{
          templateId: 'line_chart',
          params: {
            points: ['6時:20', '12時:30', '18時:24'],
            unit: '℃',
            highlightSegment: 0,
          },
          spatialLabels: [{ id: 'l1', text: '一日氣溫折線變化', anchorPointId: 'bottom' }],
        }}
        onNodeSpeak={onNodeSpeak}
      />,
    );
    expect(screen.getByRole('img', { name: '折線圖變化趨勢' })).toBeInTheDocument();
    fireEvent.click(
      screen.getByRole('button', {
        name: '6時 到 12時：從 20℃ 變到 30℃，相差 +10℃',
      }),
    );
    expect(onNodeSpeak).toHaveBeenCalledWith(
      '6時 到 12時：從 20℃ 變到 30℃，相差 +10℃',
    );

    rerender(
      <LessonDiagram
        spec={{
          templateId: 'lever_balance',
          params: { loadArm: 2, effortArm: 4 },
          spatialLabels: [{ id: 'l1', text: '施力臂較長更省力', anchorPointId: 'bottom' }],
        }}
        onNodeSpeak={onNodeSpeak}
      />,
    );
    expect(screen.getByRole('img', { name: /槓桿原理圖/ })).toBeInTheDocument();
    fireEvent.click(
      screen.getByRole('button', { name: '支點：槓桿支撐旋轉的中心' }),
    );
    expect(onNodeSpeak).toHaveBeenCalledWith(expect.stringContaining('支點'));

    rerender(
      <LessonDiagram
        spec={{
          templateId: 'circuit_switch',
          params: { closed: 1 },
          spatialLabels: [{ id: 'l1', text: '閉合開關形成通路', anchorPointId: 'bottom' }],
        }}
        onNodeSpeak={onNodeSpeak}
      />,
    );
    expect(
      screen.getByRole('img', { name: '簡易電路圖：目前為通路，燈泡發亮' }),
    ).toBeInTheDocument();
    fireEvent.click(
      screen.getByRole('button', { name: '開關：控制電路形成通路或斷路' }),
    );
    expect(onNodeSpeak).toHaveBeenCalledWith(
      expect.stringContaining('開關壓下閉合時'),
    );

    rerender(
      <LessonDiagram
        spec={{
          templateId: 'word_parts',
          params: { items: ['清|水部|清水乾淨', '晴|日部|太陽晴天'] },
          spatialLabels: [{ id: 'l1', text: '形近字部件辨析', anchorPointId: 'bottom' }],
        }}
        onNodeSpeak={onNodeSpeak}
      />,
    );
    fireEvent.click(screen.getByRole('button', { name: /清/ }));
    expect(onNodeSpeak).toHaveBeenCalledWith('清（水部）：清水乾淨');

    rerender(
      <LessonDiagram
        spec={{
          templateId: 'number_line',
          params: { markers: ['千分位:0.001', '個位:1', '千位:1000'] },
          spatialLabels: [{ id: 'l1', text: '十進位位置比較', anchorPointId: 'bottom' }],
        }}
        onNodeSpeak={onNodeSpeak}
      />,
    );
    expect(
      screen.getByRole('img', { name: '十進位階梯數線圖' }),
    ).toBeInTheDocument();

    rerender(
      <LessonDiagram
        spec={{
          templateId: 'flow_cause',
          params: { steps: ['第 1 步（先看題）：找出條件', '第 2 步：畫圖計算'] },
          spatialLabels: [{ id: 'l1', text: '兩步解題法', anchorPointId: 'bottom' }],
        }}
        onNodeSpeak={onNodeSpeak}
      />,
    );
    expect(
      screen.getByRole('img', { name: '解題步驟流程圖' }),
    ).toBeInTheDocument();
    expect(screen.getByText('找出條件')).toBeInTheDocument();
    expect(screen.getByText('畫圖計算')).toBeInTheDocument();
    expect(screen.queryByText(/第 1 步/)).toBeNull();
  });

  it('ErrorBoundary catches render errors and recovers cleanly on retry', () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    let shouldThrow = true;
    function BuggyChild() {
      if (shouldThrow) {
        throw new Error('simulated render crash');
      }
      return <div>安全恢復後的內容</div>;
    }

    try {
      render(
        <ErrorBoundary>
          <BuggyChild />
        </ErrorBoundary>,
      );

      expect(screen.getByText('畫面遇到一點小狀況')).toBeInTheDocument();
      shouldThrow = false;
      fireEvent.click(screen.getByRole('button', { name: '重試' }));
      expect(screen.getByText('安全恢復後的內容')).toBeInTheDocument();
    } finally {
      errorSpy.mockRestore();
    }
  });

  it('BattleSummary hides star improvement in mock-exam mode and renders repaired badge once in stage mode', () => {
    const mockExamResult: BattleResult = {
      stageId: 'mock-1',
      subjectId: 'math',
      stageTitle: '數學模擬考',
      stars: 3,
      xpEarned: 60,
      coinsEarned: 30,
      correctCount: 5,
      totalCount: 5,
      wrongQuestions: [],
      solvedWrongIds: [],
      isReviewMode: false,
      battleMode: 'mock-exam',
      attemptOutcomes: [],
      repairedCount: 0,
    };

    const { rerender } = render(
      <BattleSummary
        result={mockExamResult}
        stage={SAMPLE_STAGE}
        selectedAvatarId="hero-knight"
        initialXp={0}
        previousStars={0}
        maxCombo={5}
        focusMode={true}
        speechSlowMode={false}
        onRetry={vi.fn()}
        onExit={vi.fn()}
      />,
    );

    expect(screen.queryByText(/比上次進步了/)).not.toBeInTheDocument();

    rerender(
      <BattleSummary
        result={{
          ...mockExamResult,
          battleMode: 'stage',
          repairedCount: 2,
        }}
        stage={SAMPLE_STAGE}
        selectedAvatarId="hero-knight"
        initialXp={0}
        previousStars={1}
        maxCombo={3}
        focusMode={true}
        speechSlowMode={false}
        onRetry={vi.fn()}
        onExit={vi.fn()}
      />,
    );

    expect(screen.getByText(/比上次進步了 \+2 顆星/)).toBeInTheDocument();
    expect(screen.getAllByText(/即時重測修復 2 題觀念/)).toHaveLength(1);
  });

  it('LessonDiagram renders improper fractions, percentages, and updates line_chart via stepper override', () => {
    const { rerender } = render(
      <LessonDiagram
        spec={{
          templateId: 'fraction_bar',
          params: { numerator: 12, denominator: 5 },
          spatialLabels: [{ id: 'l1', text: '假分數換帶分數', anchorPointId: 'top' }],
        }}
      />,
    );

    expect(
      screen.getByRole('img', { name: '假分數長條圖 12/5' }),
    ).toBeInTheDocument();
    expect(screen.getByText('12')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: '減少 塗色分子數' }));
    expect(
      screen.getByRole('img', { name: '假分數長條圖 11/5' }),
    ).toBeInTheDocument();

    rerender(
      <LessonDiagram
        spec={{
          templateId: 'fraction_bar',
          params: { numerator: 75, denominator: 100 },
          spatialLabels: [{ id: 'l1', text: '百分之七十五', anchorPointId: 'top' }],
        }}
      />,
    );

    expect(
      screen.getByRole('img', { name: '百分比長條圖 75/100' }),
    ).toBeInTheDocument();
    expect(screen.getByText(/75%/)).toBeInTheDocument();

    rerender(
      <LessonDiagram
        spec={{
          templateId: 'line_chart',
          params: {
            points: ['6時:20', '12時:30', '18時:25'],
            unit: '℃',
            highlightSegment: 0,
          },
          spatialLabels: [],
        }}
      />,
    );

    fireEvent.click(
      screen.getByRole('button', {
        name: '6時 到 12時：從 20℃ 變到 30℃，相差 +10℃',
      }),
    );
    expect(screen.getByText(/6時 到 12時/)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: '增加 切換觀察區間' }));
    expect(screen.queryByText(/6時 到 12時/)).not.toBeInTheDocument();
    expect(screen.getByText('1')).toBeInTheDocument();
  });

  it('CertificateModal exposes dialog accessibility attributes, focuses panel, and closes on Escape', () => {
    const onClose = vi.fn();
    render(
      <CertificateModal
        open={true}
        nickname="小智"
        achievementTitle="全勤挑戰王"
        subtitle="連續 7 天完成任務"
        onClose={onClose}
      />,
    );

    const dialog = screen.getByRole('dialog', { name: '榮譽冒險小獎狀' });
    expect(dialog).toHaveAttribute('aria-modal', 'true');
    expect(dialog.querySelector('[tabindex="-1"]')).toBe(document.activeElement);

    fireEvent.keyDown(window, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
