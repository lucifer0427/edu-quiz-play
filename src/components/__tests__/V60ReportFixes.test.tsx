import '@testing-library/jest-dom/vitest';
import { act, render, renderHook, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { BattleQuestionCard } from '../battle/BattleQuestionCard';
import {
  buildStudyGuideHash,
  parseStudyGuideHash,
} from '../study-guide/StudyGuideHub';
import { useBattleSession } from '../../hooks/useBattleSession';
import { selectPresetStages } from '../../utils/examPlanner';
import { loadQuestionsForGrade } from '../duo/duoQuestionLoader';
import type { Stage } from '../../types/quiz';

function makeSocialStage(id: string, unitNo: number, title: string): Stage {
  return {
    id,
    subjectId: 'social',
    title,
    description: title,
    difficulty: 'medium',
    monsterId: 'slime',
    monsterName: '史萊姆',
    monsterHp: 100,
    curriculum: { academicYear: 115, semester: 2, grade: 5, unitNo },
    questions: [
      {
        id: `${id}-q1`,
        prompt: `${title} 測試題`,
        options: ['A', 'B', 'C', 'D'],
        answerIndex: 0,
        explanation: '說明',
      },
    ],
  };
}

describe('V60 QA Report Regression Fixes', () => {
  it('P2-2: StudyGuide hash round-trip preserves grade, semester, subjectId, and unit', () => {
    const hash = buildStudyGuideHash({
      grade: 5,
      semester: 2,
      subjectId: 'hakka',
      unit: '115-s2-g5-hakka-u1',
    });
    expect(parseStudyGuideHash(hash)).toEqual({
      grade: 5,
      semester: 2,
      subjectId: 'hakka',
      unit: '115-s2-g5-hakka-u1',
    });
  });

  it('P2-4: Duo question loader excludes passage-dependent reading questions', async () => {
    const questions = await loadQuestionsForGrade(5, 'mandarin');
    expect(questions.length).toBeGreaterThan(0);
    for (const q of questions) {
      expect(q.passage?.trim() || '').toBe('');
      expect(q.tags ?? []).not.toContain('reading-passage');
    }
  });

  it('P2-5: BattleQuestionCard shows paused auto-read label for local-language questions without native audio', () => {
    const baseProps = {
      stageSubjectId: 'hakka' as const,
      stageGrade: 5,
      currentQuestion: {
        id: '115-s2-g5-hakka-u1-q1',
        subjectId: 'hakka' as const,
        prompt: '請問「𪹚龍」的意思是什麼？',
        options: ['苗栗元宵舞龍活動', '端午划龍舟', '中秋賞月', '冬至吃湯圓'] as [
          string,
          string,
          string,
          string,
        ],
        answerIndex: 0,
        explanation: '𪹚龍是苗栗元宵迎龍慶典。',
        speechLang: 'zh-TW' as const,
      },
      currentIndex: 0,
      queueLength: 1,
      isRetry: false,
      isLowerGrade: false,
      hasInterleavedQuestions: false,
      activeScaffold: null,
      onDismissScaffold: vi.fn(),
      effectiveShowZhuyin: false,
      focusMode: false,
      speechSlowMode: false,
      canPlayQuestionAudio: true,
      isLocalLang: true,
      onSpeakPrompt: vi.fn(),
      onSpeakListeningPrompt: vi.fn(),
      onToggleSpeechSlow: vi.fn(),
      onToggleAutoRead: vi.fn(),
      scratchpadOpen: false,
      onToggleScratchpad: vi.fn(),
      numericFillMode: false,
      isNumericFillActive: false,
      numericInput: '',
      onToggleNumericFill: vi.fn(),
      onNumericInputChange: vi.fn(),
      onSubmitNumericInput: vi.fn(),
      listeningMode: false,
      listeningRevealed: false,
      onToggleListeningMode: vi.fn(),
      onRevealListening: vi.fn(),
      manualEliminatedIndices: [],
      manualEliminatedSet: new Set<number>(),
      onEliminateOptions: vi.fn(),
      hintLevel: 0 as const,
      hintLevels: ['提示1', '提示2', '提示3'] as [string, string, string],
      onRevealNextHint: vi.fn(),
      visibleOptionEntries: [
        { option: '苗栗元宵舞龍活動', origIndex: 0 },
        { option: '端午划龍舟', origIndex: 1 },
        { option: '中秋賞月', origIndex: 2 },
        { option: '冬至吃湯圓', origIndex: 3 },
      ],
      selectedOption: null,
      isAnswered: false,
      isAnswerCorrect: false,
      combo: 0,
      hearts: 3,
      allowHeartElimination: true,
      isNextLocked: false,
      readLockRemainingMs: 0,
      onSelectOption: vi.fn(),
      onOpenConceptDrawer: vi.fn(),
      onNext: vi.fn(),
    };
    const { rerender } = render(<BattleQuestionCard {...baseProps} autoReadQuestion={true} />);
    const btnOn = screen.getByRole('button', { name: '本題暫停（他科：開）' });
    expect(btnOn).toBeInTheDocument();
    expect(btnOn).toHaveAttribute('aria-pressed', 'true');
    expect(screen.queryByRole('button', { name: '自動朗讀中' })).not.toBeInTheDocument();

    rerender(<BattleQuestionCard {...baseProps} autoReadQuestion={false} />);
    const btnOff = screen.getByRole('button', { name: '本題暫停（他科：關）' });
    expect(btnOff).toBeInTheDocument();
    expect(btnOff).toHaveAttribute('aria-pressed', 'false');
  });

  it('P3-1: Hint level 2 stays pure text clue without auto-eliminating options', () => {
    const stage = makeSocialStage('115-s2-g5-social-u2-l2', 2, '開港通商');
    const { result } = renderHook(() =>
      useBattleSession({
        stage,
        currentXp: 0,
        isWrongReviewMode: false,
        battleMode: 'stage',
        focusMode: false,
        isOverlayOpen: false,
        conceptDrawerOpen: false,
        onCloseConceptDrawer: vi.fn(),
        onResetConceptDrawer: vi.fn(),
        onFinishBattle: vi.fn(),
      }),
    );
    act(() => {
      result.current.handleRevealNextHint();
    });
    expect(result.current.hintLevel).toBe(1);
    expect(result.current.manualEliminatedIndices).toEqual([]);
    act(() => {
      result.current.handleRevealNextHint();
    });
    expect(result.current.hintLevel).toBe(2);
    expect(result.current.manualEliminatedIndices).toEqual([]);
  });

  it('P3-3: selectPresetStages splits 5-unit courses cleanly on whole unit boundaries', () => {
    const stages: Stage[] = [
      makeSocialStage('u1-l1', 1, 'U1-L1'),
      makeSocialStage('u1-l2', 1, 'U1-L2'),
      makeSocialStage('u2-l1', 2, 'U2-L1'),
      makeSocialStage('u2-l2', 2, 'U2-L2'),
      makeSocialStage('u2-l3', 2, 'U2-L3'),
      makeSocialStage('u3-l1', 3, '日治 U3-L1'),
      makeSocialStage('u3-l2', 3, 'U3-L2'),
      makeSocialStage('u4-l1', 4, 'U4-L1'),
      makeSocialStage('u4-l2', 4, 'U4-L2'),
      makeSocialStage('u4-l3', 4, 'U4-L3'),
      makeSocialStage('u5-l1', 5, 'U5-L1'),
    ];
    const midterm = selectPresetStages(stages, 'midterm');
    const final = selectPresetStages(stages, 'final');
    expect(midterm.map((s) => s.id)).toEqual(['u1-l1', 'u1-l2', 'u2-l1', 'u2-l2', 'u2-l3']);
    expect(final.map((s) => s.id)).toEqual(['u3-l1', 'u3-l2', 'u4-l1', 'u4-l2', 'u4-l3', 'u5-l1']);
    expect(midterm.some((s) => s.id === 'u3-l1')).toBe(false);
  });
});
