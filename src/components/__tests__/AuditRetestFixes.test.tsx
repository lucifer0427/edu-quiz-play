import '@testing-library/jest-dom/vitest';
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { PlayerProgress, Question, Stage } from '../../types/quiz';
import type { UnitStudyGuide } from '../../types/studyNote';
import { generateG1S1U1Numbers10 } from '../../utils/generators/g1Math';
import { buildSubjectDiagnostics } from '../../utils/learningDiagnostics';
import { BattleFeedbackPanel } from '../battle/BattleFeedbackPanel';
import { BattleStageVisual } from '../battle/BattleStageVisual';
import { HanziPractice } from '../HanziPractice';
import { SiblingDuoArena } from '../SiblingDuoArena';
import { StageCard } from '../StageCard';
import { StudyGuideUnitView } from '../study-guide/StudyGuideUnitView';

function createBaseProgress(overrides: Partial<PlayerProgress> = {}): PlayerProgress {
  return {
    selectedGrade: 1,
    selectedSemester: 1,
    selectedSubject: 'all',
    selectedView: 'curriculum',
    coins: 100,
    exp: 0,
    level: 1,
    streakDays: 0,
    lastStudyDate: null,
    bestScore: 0,
    totalAnswered: 0,
    totalCorrect: 0,
    unlockedAvatars: ['default'],
    selectedAvatar: 'default',
    nickname: '小勇者',
    wrongQuestionIds: [],
    stageStars: {},
    soundEnabled: false,
    practicedHanzi: {},
    ...overrides,
  } as PlayerProgress;
}

function makeQuestions(count = 6): Question[] {
  return Array.from({ length: count }, (_, idx) => ({
    id: `q-${idx + 1}`,
    prompt: `${idx + 1} + 1 = ?`,
    options: [String(idx + 1), String(idx + 2), String(idx + 3), String(idx + 4)],
    answerIndex: 1,
    explanation: `答案是 ${idx + 2}`,
    hint: '慢慢加 1',
    speechText: `${idx + 1} 加 1 等於多少？`,
    speechLang: 'zh-TW',
    tags: ['加法'],
  }));
}

afterEach(() => {
  vi.useRealTimers();
});

describe('Audit & Retest Fixes Regression Suite', () => {
  it('excludes due FSRS cards that are not in wrongQuestionIds from buildSubjectDiagnostics dueCount', () => {
    const stage: Stage = {
      id: '115-s1-g5-social-u1-l1',
      subjectId: 'social',
      title: '第一課 認識位置',
      description: '測試單元',
      difficulty: 'easy',
      monsterId: 'slime',
      monsterName: '測試史萊姆',
      monsterHp: 100,
      questions: [
        { ...makeQuestions(1)[0], id: 'wrong-1' },
        { ...makeQuestions(1)[0], id: 'correct-mock-card' },
      ],
    };

    const now = new Date('2026-12-30T12:00:00Z');
    const pastDue = new Date('2026-12-20T12:00:00Z').toISOString();

    const diag = buildSubjectDiagnostics(
      [stage],
      {
        'wrong-1': {
          questionId: 'wrong-1',
          dueAt: pastDue,
          stability: 1,
          difficulty: 5,
          elapsedDays: 1,
          scheduledDays: 1,
          learningSteps: 0,
          reps: 1,
          lapses: 1,
          state: 'review',
          lastReviewedAt: pastDue,
        },
        // Mock-exam correctly answered card NOT in wrongQuestionIds
        'correct-mock-card': {
          questionId: 'correct-mock-card',
          dueAt: pastDue,
          stability: 2,
          difficulty: 4,
          elapsedDays: 1,
          scheduledDays: 1,
          learningSteps: 0,
          reps: 1,
          lapses: 0,
          state: 'review',
          lastReviewedAt: pastDue,
        },
      },
      { [stage.id]: 1 },
      ['wrong-1'],
      now,
      {},
    );

    expect(diag.wrongCount).toBe(1);
    expect(diag.dueCount).toBe(1);
    expect(diag.dueCount).toBeLessThanOrEqual(diag.wrongCount);
  });

  it('sorts Grade 5 HanziPractice lessons naturally with [上]/[下] prefixes in all-semester mode', () => {
    render(
      <HanziPractice
        progress={createBaseProgress()}
        onCompleteHanzi={vi.fn()}
      />,
    );

    // Switch to 5 年級
    fireEvent.click(screen.getByRole('button', { name: /5\s*年級/ }));
    const select = screen.getByRole('combobox', { name: '篩選課次' }) as HTMLSelectElement;
    const labels = Array.from(select.options).slice(1).map((o) => o.textContent || '');

    expect(labels.length).toBeGreaterThan(2);
    const firstS2Idx = labels.findIndex((l) => l.startsWith('[下]'));
    const lastS1Idx = labels.reduce(
      (acc, l, idx) => (l.startsWith('[上]') ? idx : acc),
      -1,
    );
    expect(firstS2Idx).toBeGreaterThan(lastS1Idx);
    expect(labels[0]).toMatch(/^\[上\] 第一課/);
    expect(labels[firstS2Idx]).toMatch(/^\[下\] 第[一二三四五六七八九十]+課/);
    const parseNo = (label: string) => {
      const m = label.match(/第([一二三四五六七八九十]+)課/);
      if (!m) return 999;
      const map: Record<string, number> = { 一: 1, 二: 2, 三: 3, 四: 4, 五: 5, 六: 6, 七: 7, 八: 8, 九: 9 };
      if (m[1] === '十') return 10;
      if (m[1].includes('十')) {
        const [a, b] = m[1].split('十');
        return (a ? map[a] : 1) * 10 + (b ? map[b] : 0);
      }
      return map[m[1]] ?? 99;
    };
    const s1Nums = labels.slice(0, firstS2Idx).map(parseNo);
    const s2Nums = labels.slice(firstS2Idx).map(parseNo);
    for (let i = 1; i < s1Nums.length; i++) expect(s1Nums[i]).toBeGreaterThanOrEqual(s1Nums[i - 1]);
    for (let i = 1; i < s2Nums.length; i++) expect(s2Nums[i]).toBeGreaterThanOrEqual(s2Nums[i - 1]);

    // Switch to 上學期 -> bare lesson names without [上] prefix
    fireEvent.click(screen.getByRole('button', { name: '上學期' }));
    const s1Labels = Array.from(select.options).slice(1).map((o) => o.textContent || '');
    expect(s1Labels[0]).toMatch(/^第一課/);
    expect(s1Labels.every((l) => !l.startsWith('[上]'))).toBe(true);
  });

  it('confirms leaving SiblingDuoArena only during playing phase and clarifies finished buttons', async () => {
    vi.useFakeTimers();
    const onClose = vi.fn();
    const loader = vi.fn(async () => makeQuestions(6));

    render(
      <SiblingDuoArena
        open
        defaultNameA="小明"
        defaultNameB="小華"
        questionLoader={loader}
        onAwardCoins={vi.fn()}
        onClose={onClose}
      />,
    );

    // In setup phase, Escape closes immediately
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(1);
    onClose.mockClear();

    // Start playing
    fireEvent.click(screen.getByText('公平競速賽'));
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: '開始雙人對戰！' }));
    });

    // Clicking 離開對戰模式 opens alertdialog without closing
    fireEvent.click(screen.getByRole('button', { name: '離開對戰模式' }));
    expect(screen.getByRole('alertdialog')).toBeInTheDocument();
    expect(onClose).not.toHaveBeenCalled();

    // Continue dismisses dialog
    fireEvent.click(screen.getByRole('button', { name: '繼續對戰' }));
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
    expect(onClose).not.toHaveBeenCalled();

    // Pressing Escape during playing opens dialog
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.getByRole('alertdialog')).toBeInTheDocument();
    expect(onClose).not.toHaveBeenCalled();

    // Finish match instead of leaving
    fireEvent.click(screen.getByRole('button', { name: '繼續對戰' }));
    for (let i = 0; i < 5; i++) {
      const panelA = screen.getByTestId('duo-panel-A');
      fireEvent.click(within(panelA).getByText(String(i + 2)));
      act(() => {
        vi.advanceTimersByTime(600);
      });
    }

    expect(screen.getByRole('button', { name: '再玩一局（同模式）' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '回大廳換模式' })).toBeInTheDocument();

    // Confirm leave button works when opened during playing
    fireEvent.click(screen.getByRole('button', { name: '再玩一局（同模式）' }));
    await act(async () => {
      await Promise.resolve();
    });
    fireEvent.click(screen.getByRole('button', { name: '離開對戰模式' }));
    fireEvent.click(screen.getByRole('button', { name: '確定離開' }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('does not clip CRIT floating damage text inside BattleStageVisual section', () => {
    const { container } = render(
      <BattleStageVisual
        selectedAvatarId="warrior"
        monsterId="slime"
        monsterName="測試史萊姆"
        monsterHp={80}
        maxMonsterHp={100}
        hpPercent={80}
        monsterHit
        heroAnimClass=""
        monsterAnimClass=""
        focusMode={false}
        floatingDmg={{ id: 1, text: 'CRIT -25!', isCrit: true }}
      />,
    );

    const section = container.querySelector('section');
    expect(section).not.toHaveClass('overflow-hidden');
    expect(screen.getByText('CRIT -25!')).toBeInTheDocument();
  });

  it('deep-links local language fallback directly to MOE dictionary query URLs', () => {
    const hakkaQ: Question = {
      id: 'h1',
      prompt: '客語中「承蒙你」是什麼意思？',
      options: ['謝謝你', '對不起', '晚安', '再見'],
      answerIndex: 0,
      explanation: '承蒙你表示感謝。',
      hint: '表示感謝',
      speechText: '客語承蒙你是什麼意思？',
      speechLang: 'zh-TW',
    };

    const { rerender } = render(
      <BattleFeedbackPanel
        stageSubjectId="hakka"
        currentQuestion={hakkaQ}
        isRetry={false}
        isAnswerCorrect
        selectedOption={0}
        combo={1}
        hearts={3}
        allowHeartElimination
        currentIndex={0}
        queueLength={5}
        focusMode={false}
        speechSlowMode={false}
        canPlayQuestionAudio={false}
        isNextLocked={false}
        readLockRemainingMs={0}
        onOpenConceptDrawer={vi.fn()}
        onNext={vi.fn()}
      />,
    );

    const hakkaLink = screen.getByRole('link', { name: /查「承蒙你」教育部客語辭典發音/ });
    expect(hakkaLink).toHaveAttribute(
      'href',
      `https://hakka.dict.edu.tw/hakkadict/search.html?keyword=${encodeURIComponent('承蒙你')}`,
    );

    const minnanQ: Question = {
      ...hakkaQ,
      id: 'm1',
      prompt: '臺語「多謝」是什麼意思？',
    };

    rerender(
      <BattleFeedbackPanel
        stageSubjectId="minnan"
        currentQuestion={minnanQ}
        isRetry={false}
        isAnswerCorrect
        selectedOption={0}
        combo={1}
        hearts={3}
        allowHeartElimination
        currentIndex={0}
        queueLength={5}
        focusMode={false}
        speechSlowMode={false}
        canPlayQuestionAudio={false}
        isNextLocked={false}
        readLockRemainingMs={0}
        onOpenConceptDrawer={vi.fn()}
        onNext={vi.fn()}
      />,
    );

    const minnanLink = screen.getByRole('link', { name: /查「多謝」教育部臺語辭典發音/ });
    expect(minnanLink).toHaveAttribute(
      'href',
      `https://sutian.moe.edu.tw/zh-hant/tshiau/?lui=tai_su&tsha=${encodeURIComponent('多謝')}`,
    );
  });

  it('never generates trivial 1-item counting questions in generateG1S1U1Numbers10', () => {
    for (let i = 0; i < 100; i++) {
      const qs = generateG1S1U1Numbers10(6);
      for (const q of qs) {
        if (q.prompt.startsWith('數數看，有幾')) {
          expect(q.options[q.answerIndex]).not.toMatch(/^1\s*(顆|條|朵)$/);
        }
      }
    }
  });

  it('renders 每回 6 題 for dynamic StageCard and ✓ 已讀重點 when studyGuideRead is true', () => {
    const dynStage: Stage = {
      id: '115-s1-g1-math-u1',
      subjectId: 'math',
      title: '10 以內的數',
      description: '數數練習',
      difficulty: 'easy',
      monsterId: 'slime',
      monsterName: '數字史萊姆',
      monsterHp: 100,
      isDynamicMath: true,
      generatorId: 'g1s1-u1',
      questions: [],
    };

    render(
      <StageCard
        stage={dynStage}
        earnedStars={0}
        studyGuideRead
        onStartStage={vi.fn()}
      />,
    );

    expect(screen.getByText('每回 6 題')).toBeInTheDocument();
    expect(screen.getByText('✓ 已讀重點')).toBeInTheDocument();
  });

  it('shows milestone copy instead of misleading +25% on StudyGuideUnitView', () => {
    const unit: UnitStudyGuide = {
      schemaVersion: '2026.2',
      unitId: 'u-test',
      title: '測試重點單元',
      subjectId: 'social',
      grade: 5,
      semester: 1,
      examScope: 'midterm',
      estimatedReadMinutes: 2,
      tldrBullets: [[{ text: '重點一' }]],
      cards: [
        {
          noteId: 'n1',
          type: 'key_takeaways',
          title: '核心導讀',
          segments: [{ text: '這是一段測試重點內容。' }],
          linkedQuestionTags: ['核心概念'],
        },
      ],
      sourceMode: 'curated',
      updatedAt: '2026-12-30T00:00:00Z',
    };

    render(
      <StudyGuideUnitView
        unit={unit}
        isRead
        showZhuyin={false}
        speechSlowMode={false}
        onMarkRead={vi.fn()}
      />,
    );

    expect(screen.getByText('已完成本單元重點閱讀')).toBeInTheDocument();
    expect(screen.queryByText(/\+25%/)).not.toBeInTheDocument();
    expect(
      screen.getByText(/精熟里程碑：讀重點 25% → 練習／微課 60% → 達 3 星且清完到期錯題 100%/),
    ).toBeInTheDocument();
  });
});
