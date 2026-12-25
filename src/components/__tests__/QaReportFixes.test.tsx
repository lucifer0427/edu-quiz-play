import '@testing-library/jest-dom/vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { LessonScript } from '../../types/lesson';
import type { Stage } from '../../types/quiz';
import { LessonPlayer } from '../LessonPlayer';
import { WrongBookHeader } from '../wrong-book/WrongBookHeader';

afterEach(() => {
  cleanup();
});

const baseStage: Stage = {
  id: 'qa-stage',
  title: '測試單元',
  description: 'QA 測試用關卡',
  difficulty: 'easy',
  monsterId: 'slime',
  monsterName: '史萊姆',
  monsterHp: 100,
  subjectId: 'math',
  questions: [],
};

function makeWorkedExampleLesson(withVisual: boolean): LessonScript {
  return {
    schemaVersion: '2026.1',
    lessonId: 'qa-lesson-we',
    stageId: baseStage.id,
    title: '正反示範測試',
    ageBand: 'AGE_9_12_UPPER',
    subject: 'MATH',
    scenes: [
      {
        sceneId: 'scene-we',
        componentType: 'WORKED_EXAMPLE_SPLIT',
        title: '跟著做一題',
        narrationText: '觀察正確解法與常見錯誤。',
        cognitiveChunks: ['先檢查條件'],
        factGroundingSourceId: 'src-qa',
        workedExampleData: {
          problemStatement: '1 + 1 = ?',
          steps: ['把兩個 1 合起來得到 2。'],
          commonErrorContrast: '不要誤算成 3。',
          keepStepCardVisible: true,
        },
        ...(withVisual
          ? {
              visualSpec: {
                templateId: 'number_line' as const,
                params: { min: 0, max: 5, step: 1, highlight: 2 },
                spatialLabels: [],
              },
            }
          : {}),
      },
    ],
  };
}

describe('QA Report Regression Fixes (QA-01, QA-03, QA-04)', () => {
  it('QA-01: LessonPlayer omits diagram sync hint when visualSpec is absent', () => {
    render(
      <LessonPlayer
        lesson={makeWorkedExampleLesson(false)}
        stage={baseStage}
        alreadyCompleted={false}
        onCompleteAndStartQuiz={vi.fn()}
        onCompleteAndExit={vi.fn()}
        onExit={vi.fn()}
      />,
    );

    expect(screen.getByText('正反示範對比')).toBeInTheDocument();
    expect(
      screen.queryByText('正反示範對比（點步驟可同步亮起上方圖解）'),
    ).not.toBeInTheDocument();
  });

  it('QA-01: LessonPlayer shows diagram sync hint when visualSpec is present', () => {
    render(
      <LessonPlayer
        lesson={makeWorkedExampleLesson(true)}
        stage={baseStage}
        alreadyCompleted={false}
        onCompleteAndStartQuiz={vi.fn()}
        onCompleteAndExit={vi.fn()}
        onExit={vi.fn()}
      />,
    );

    expect(
      screen.getByText('正反示範對比（點步驟可同步亮起上方圖解）'),
    ).toBeInTheDocument();
  });

  it('QA-03: WrongBookHeader shows overflow indicator when any single garden category exceeds 12', () => {
    render(
      <WrongBookHeader
        totalWrongCount={13}
        filteredCount={13}
        dueFilteredCount={13}
        reviewCap={10}
        focusFilter="all"
        stubbornCount={0}
        hasExamSubjects={false}
        totalDueCount={13}
        totalScheduledCount={0}
        totalMasteredCount={0}
        gardenCounts={{ seeds: 13, sprouts: 0, trees: 0 }}
        onPrint={vi.fn()}
        onLaunchDueReview={vi.fn()}
        onLaunchEarlyReview={vi.fn()}
        onSelectReviewCap={vi.fn()}
        onSelectFocusFilter={vi.fn()}
      />,
    );

    expect(screen.getByText('⋯等共 13 株')).toBeInTheDocument();
  });

  it('QA-03: WrongBookHeader hides overflow indicator when every garden category is <= 12', () => {
    render(
      <WrongBookHeader
        totalWrongCount={36}
        filteredCount={36}
        dueFilteredCount={12}
        reviewCap={10}
        focusFilter="all"
        stubbornCount={0}
        hasExamSubjects={false}
        totalDueCount={12}
        totalScheduledCount={12}
        totalMasteredCount={12}
        gardenCounts={{ seeds: 12, sprouts: 12, trees: 12 }}
        onPrint={vi.fn()}
        onLaunchDueReview={vi.fn()}
        onLaunchEarlyReview={vi.fn()}
        onSelectReviewCap={vi.fn()}
        onSelectFocusFilter={vi.fn()}
      />,
    );

    expect(screen.queryByText(/⋯等共/)).not.toBeInTheDocument();
  });

  it('QA-04: LessonPlayer adds extra top padding and line-height on analogyAnchor when showZhuyin is true', () => {
    const lesson: LessonScript = {
      schemaVersion: '2026.1',
      lessonId: 'qa-lesson-ruby',
      stageId: baseStage.id,
      title: '注音排版測試',
      ageBand: 'AGE_9_12_UPPER',
      subject: 'MATH',
      scenes: [
        {
          sceneId: 'scene-anchor',
          componentType: 'ANCHOR_SCENE',
          title: '認識分數與小數的轉換',
          narrationText: '分數與小數都可以表示整體的一部分。',
          analogyAnchor: '就像把一塊披薩平均切成十片。',
          cognitiveChunks: ['一塊披薩'],
          factGroundingSourceId: 'src-qa',
        },
      ],
    };

    const { container } = render(
      <LessonPlayer
        lesson={lesson}
        stage={baseStage}
        alreadyCompleted={false}
        showZhuyin={true}
        onCompleteAndStartQuiz={vi.fn()}
        onCompleteAndExit={vi.fn()}
        onExit={vi.fn()}
      />,
    );

    const hintLabel = screen.getByText('💡 生活想像一下：');
    const hintBox = hintLabel.closest('div.rounded-2xl');
    expect(hintBox).toHaveClass('pt-4', 'leading-[2.15]');
    expect(container.querySelector('h2')).toHaveClass('pt-1', 'leading-[2.15]');
  });

  it('NEXT-03: LessonPlayer renders Zhuyin ruby annotations inside WorkedExampleSplit when showZhuyin is true', async () => {
    const { container } = render(
      <LessonPlayer
        lesson={makeWorkedExampleLesson(false)}
        stage={baseStage}
        alreadyCompleted={false}
        showZhuyin={true}
        onCompleteAndStartQuiz={vi.fn()}
        onCompleteAndExit={vi.fn()}
        onExit={vi.fn()}
      />,
    );

    const { waitFor } = await import('@testing-library/react');
    await waitFor(() => {
      const rubyCount = container.querySelectorAll('ruby.zhuyin-ruby').length;
      expect(rubyCount).toBeGreaterThan(10);
    });

    const weCard = container.querySelector('div.border-sky-300');
    expect(weCard?.querySelectorAll('ruby.zhuyin-ruby').length).toBeGreaterThan(5);
  });
});
