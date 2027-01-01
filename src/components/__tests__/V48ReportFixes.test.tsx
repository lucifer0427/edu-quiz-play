import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Question, Stage } from '../../types/quiz';
import { BattleSummary } from '../BattleSummary';
import {
  DUO_LEADERBOARD_KEY,
  DuoFinishedCard,
  recordDuoMatchResult,
} from '../duo/DuoPlayPanels';
import { MockExamReportView } from '../mock-exam/MockExamReportView';
import { HanziPractice } from '../HanziPractice';
import { ActionFirstHero } from '../world-map/ActionFirstHero';
import { createDefaultProgress } from '../../utils/storage';

const mockQuestions: Question[] = [
  {
    id: 'v48-q1',
    prompt: '蒸發和沸騰的差別是什麼？',
    options: [
      '蒸發在常溫緩慢進行；沸騰在約 100℃ 劇烈進行',
      '兩者都在 0℃ 發生',
      '蒸發只會發生在熱水中',
      '沸騰不會產生水蒸氣',
    ],
    answerIndex: 0,
    explanation: '蒸發可在常溫表面緩慢進行，沸騰則於沸點約 100℃ 劇烈汽化。',
    hint: '想想晾衣服和煮開水。',
  },
  {
    id: 'v48-q2',
    prompt: '純冰在標準常壓下融化時，冰水共存階段的溫度大約是？',
    options: ['25℃', '0℃', '50℃', '-10℃'],
    answerIndex: 1,
    explanation: '冰水共存期間溫度會穩定維持在 0℃ 左右。',
    hint: '回想水的熔點。',
  },
];

describe('V48 report fixes anti-regression suite', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('recordDuoMatchResult returns freshly updated leaderboard and DuoFinishedCard renders it immediately', () => {
    window.localStorage.setItem(
      DUO_LEADERBOARD_KEY,
      JSON.stringify([{ name: '大寶', wins: 1, bestScore: 3 }]),
    );

    const updated = recordDuoMatchResult('大寶', 11, '二寶', 5, false);
    expect(updated.find((e) => e.name === '大寶')?.bestScore).toBe(11);
    expect(updated.find((e) => e.name === '二寶')?.bestScore).toBe(5);

    // Even if localStorage still had an older entry, passing leaderboard prop renders latest high score immediately
    render(
      <DuoFinishedCard
        duoMode="speed"
        nameA="大寶"
        nameB="二寶"
        gradeA={5}
        gradeB={2}
        scoreA={11}
        scoreB={5}
        leaderboard={updated}
        onReplay={vi.fn()}
        onClose={vi.fn()}
      />,
    );
    expect(screen.getByText(/最高 11 分/)).toBeTruthy();
    expect(screen.getByText(/最高 5 分/)).toBeTruthy();
  });

  it('MockExamReportView shows collapsible per-question review list even for 100-score perfect run', () => {
    render(
      <MockExamReportView
        submittedPayload={{
          record: {
            id: 'rec-100',
            takenAt: '2026-12-31T00:00:00Z',
            title: '五下社會模擬考',
            grade: 5,
            semester: 2,
            subjectId: 'social',
            score: 100,
            correctCount: 2,
            totalCount: 2,
            durationSec: 45,
            unitBreakdown: [{ stageTitle: '第一單元', correct: 2, total: 2 }],
          },
          wrongQuestions: [],
          attemptOutcomes: [],
          xpEarned: 100,
          coinsEarned: 50,
        }}
        questions={mockQuestions}
        answers={{ 0: 0, 1: 1 }}
        grade={5}
        speechAvailable={false}
        speechSlowMode={false}
        onRetryWrongOnly={vi.fn()}
        onExit={vi.fn()}
      />,
    );

    expect(screen.getByText(/逐題回顧清單（共 2 題）/)).toBeTruthy();
    expect(screen.getByText(/蒸發和沸騰的差別是什麼？/)).toBeTruthy();
    expect(screen.getByText(/冰水共存期間溫度會穩定維持在 0℃ 左右。/)).toBeTruthy();
  });

  it('ActionFirstHero explains today question count basis inline', () => {
    const dummyStage: Stage = {
      id: 'st-1',
      title: '水的三態變化',
      description: '測試單元',
      subjectId: 'science',
      difficulty: 'medium',
      monsterId: 'slime',
      monsterName: '水滴史萊姆',
      monsterHp: 100,
      questions: mockQuestions,
    };

    render(
      <ActionFirstHero
        selectedAvatarId="warrior"
        nickname="小勇者"
        level={3}
        levelTitle="探索者"
        activeGradeLabel="三年級"
        activeSemester={2}
        subjectShortName="自然"
        scopedStars={0}
        maxScopedStars={3}
        accuracy={100}
        todayStats={{
          answeredToday: 12,
          goal: 20,
          goalPercent: 60,
          goalReached: false,
          streakDays: 2,
        }}
        dueWrongCount={0}
        recommendedNext={{
          stage: dummyStage,
          lesson: {
            schemaVersion: '2026.1',
            lessonId: 'les-1',
            stageId: 'st-1',
            title: '水的三態',
            ageBand: 'AGE_9_12_UPPER',
            subject: 'SCIENCE_SOCIAL',
            scenes: [],
          },
          lessonCompleted: false,
          stars: 0,
        }}
        onStartStage={vi.fn()}
        onGoWrongBook={vi.fn()}
      />,
    );

    expect(screen.getByText(/已完成輪次/)).toBeTruthy();
    expect(
      screen.getByTitle(/不含中途撤退與雙人對戰/),
    ).toBeTruthy();
  });

  it('BattleSummary shows animating hint before completion and hides it after click-to-skip', () => {
    const dummyStage: Stage = {
      id: 'st-2',
      title: '單元測驗',
      description: '測試',
      subjectId: 'science',
      difficulty: 'easy',
      monsterId: 'slime',
      monsterName: '小史萊姆',
      monsterHp: 100,
      questions: mockQuestions,
    };

    render(
      <BattleSummary
        result={{
          stageId: 'st-2',
          subjectId: 'science',
          stageTitle: '單元測驗',
          stars: 3,
          xpEarned: 120,
          coinsEarned: 60,
          correctCount: 2,
          totalCount: 2,
          wrongQuestions: [],
          solvedWrongIds: [],
          isReviewMode: false,
          battleMode: 'stage',
          attemptOutcomes: [],
          repairedCount: 0,
          durationSec: 20,
        }}
        stage={dummyStage}
        selectedAvatarId="warrior"
        initialXp={0}
        maxCombo={2}
        focusMode={false}
        speechSlowMode={false}
        onRetry={vi.fn()}
        onExit={vi.fn()}
      />,
    );

    expect(screen.getByTestId('battle-summary-animating-hint')).toBeTruthy();
    fireEvent.click(screen.getByTestId('battle-summary-card'));
    expect(screen.queryByTestId('battle-summary-animating-hint')).toBeNull();
    expect(screen.getByText('+120 XP')).toBeTruthy();
  });

  it('HanziPractice groups all [上] lessons strictly before [下] lessons when viewing all semesters', () => {
    render(
      <HanziPractice
        progress={createDefaultProgress()}
        onCompleteHanzi={vi.fn()}
      />,
    );

    const select = screen.getByLabelText('篩選課次') as HTMLSelectElement;
    const labels = Array.from(select.options)
      .slice(1)
      .map((o) => o.textContent ?? '');
    const firstDownIdx = labels.findIndex((t) => t.startsWith('[下]'));
    const lastUpIdx = labels.reduce(
      (acc, t, idx) => (t.startsWith('[上]') ? idx : acc),
      -1,
    );
    expect(labels.length).toBeGreaterThan(0);
    if (firstDownIdx !== -1 && lastUpIdx !== -1) {
      expect(lastUpIdx).toBeLessThan(firstDownIdx);
    }
  });
});
