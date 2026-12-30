import '@testing-library/jest-dom/vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { LegalAttributionModal } from '../LegalAttributionModal';
import { Navbar } from '../Navbar';
import { ParentCenterModal } from '../ParentCenterModal';
import { ClozeText } from '../study-guide/blocks/ClozeText';
import { StudyGuideDrawer } from '../study-guide/StudyGuideDrawer';
import { StudyGuidePrintSheet } from '../study-guide/StudyGuidePrintSheet';
import { ToolkitHub } from '../ToolkitHub';
import type { UnitStudyGuide } from '../../types/studyNote';
import { computeUnitMastery } from '../../utils/mastery';
import {
  DEFAULT_PROGRESS,
  parseImportedProgressJson,
} from '../../utils/progressImport';

const SAMPLE_GUIDE: UnitStudyGuide = {
  schemaVersion: '2026.2',
  unitId: '115-s1-g3-math-u1',
  title: '第1章 10000 以內的數',
  grade: 3,
  semester: 1,
  subjectId: 'math',
  publisher: '康軒',
  estimatedReadMinutes: 3,
  examScope: 'midterm',
  tldrBullets: [
    [
      { text: '每滿 10 個百合成 ' },
      { text: '1 個千', cloze: true },
      { text: '。' },
    ],
  ],
  cards: [
    {
      noteId: 'note-test-1',
      type: 'formula_sheet',
      title: '位值速查表',
      segments: [{ text: '缺位必須' }, { text: '補 0 佔位', cloze: true }],
    },
    {
      noteId: 'note-test-trap',
      type: 'trap_contrast',
      title: '易錯對照',
      trapExample: {
        question: '3 個千、5 個十、2 個一是多少？',
        wrongApproach: '直接寫成 352',
        correctSteps: ['千位 3', '百位補 0', '十位 5、個位 2 → 3052'],
        memoryTip: '缺位補 0！',
      },
    },
  ],
  sourceMode: 'curated',
  updatedAt: '2026-12-30',
};

describe('Commercial Upgrade & Copyright Compliance', () => {
  it('LegalAttributionModal displays required disclaimers and closes on Escape', () => {
    const onClose = vi.fn();
    render(<LegalAttributionModal open={true} onClose={onClose} />);
    expect(screen.getByText(/非出版社官方教材/)).toBeInTheDocument();
    expect(screen.getAllByText(/CC BY-ND 3.0 TW/).length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText(/Arphic Public License/)).toBeInTheDocument();
    expect(screen.getByText(/OFL 1.1/)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /GitHub Issues/ })).toHaveAttribute(
      'href',
      'https://github.com/lucifer0427/edu-quiz-play/issues',
    );
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('Navbar renders 4 student main axes and hides Toolkit in focus mode', () => {
    const { rerender } = render(
      <Navbar
        progress={{ ...DEFAULT_PROGRESS, focusMode: false }}
        activeTab="map"
        onChangeTab={vi.fn()}
        onToggleSound={vi.fn()}
        onOpenParentCenter={vi.fn()}
      />,
    );
    expect(screen.getByRole('button', { name: '學習地圖' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '重點整理' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /考前與錯題/ })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '工具箱' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '開啟家長與教師中心' })).toBeInTheDocument();

    rerender(
      <Navbar
        progress={{ ...DEFAULT_PROGRESS, focusMode: true }}
        activeTab="map"
        onChangeTab={vi.fn()}
        onToggleSound={vi.fn()}
        onOpenParentCenter={vi.fn()}
      />,
    );
    expect(screen.queryByRole('button', { name: '工具箱' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: '學習地圖' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '重點整理' })).toBeInTheDocument();
  });

  it('ToolkitHub hides duo mode when focusMode is active', () => {
    const { rerender } = render(
      <ToolkitHub
        coins={120}
        focusMode={false}
        onOpenHanzi={vi.fn()}
        onOpenMathTools={vi.fn()}
        onOpenDuoMode={vi.fn()}
        onOpenShop={vi.fn()}
      />,
    );
    expect(screen.getByText('雙人同機對戰')).toBeInTheDocument();

    rerender(
      <ToolkitHub
        coins={120}
        focusMode={true}
        onOpenHanzi={vi.fn()}
        onOpenMathTools={vi.fn()}
        onOpenDuoMode={vi.fn()}
        onOpenShop={vi.fn()}
      />,
    );
    expect(screen.queryByText('雙人同機對戰')).not.toBeInTheDocument();
  });

  it('ClozeText supports single reveal, global reveal/hide, and print blank mode', () => {
    const segments = [
      { text: '10 個百＝' },
      { text: '1 個千', cloze: true },
    ];
    const { rerender } = render(
      <ClozeText segments={segments} clozeEnabled={true} />,
    );
    const btn = screen.getByRole('button', { name: '點擊回想' });
    fireEvent.click(btn);
    expect(btn).toHaveTextContent('1 個千');

    rerender(
      <ClozeText
        segments={segments}
        clozeEnabled={true}
        revealAllSignal="hide"
        revealVersion={1}
      />,
    );
    expect(screen.getByRole('button', { name: '點擊回想' })).toHaveTextContent('點擊回想');

    rerender(
      <ClozeText
        segments={segments}
        clozeEnabled={true}
        revealAllSignal="show"
        revealVersion={2}
      />,
    );
    expect(screen.getByRole('button', { name: '1 個千' })).toBeInTheDocument();

    rerender(
      <ClozeText segments={segments} clozeEnabled={false} printBlank={true} />,
    );
    expect(screen.getByLabelText('填空處')).toBeInTheDocument();
  });

  it('StudyGuideDrawer highlights matched noteId and supports Escape close', () => {
    const onClose = vi.fn();
    render(
      <StudyGuideDrawer
        open={true}
        stageTitle="第1章 10000 以內的數"
        stageGrade={3}
        loading={false}
        studyGuide={SAMPLE_GUIDE}
        lesson={null}
        highlightNoteId="note-test-trap"
        activeSteps={{}}
        speechAvailable={false}
        speechSlowMode={false}
        onActiveStepChange={vi.fn()}
        onClose={onClose}
      />,
    );
    const highlightedCard = document.querySelector('[data-note-id="note-test-trap"]');
    expect(highlightedCard).not.toBeNull();
    expect(highlightedCard?.className).toContain('ring-amber-300');
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('computeUnitMastery computes 0 -> 25 -> 60 -> 100 and regresses on due FSRS wrongs', () => {
    const stageId = '115-s1-g3-math-u1';
    const lessonId = 'lesson-115-s1-g3-math-u1';
    expect(computeUnitMastery(stageId, lessonId, DEFAULT_PROGRESS).score).toBe(0);

    expect(
      computeUnitMastery(stageId, lessonId, {
        ...DEFAULT_PROGRESS,
        readStudyGuideUnitIds: [stageId],
      }).score,
    ).toBe(25);

    expect(
      computeUnitMastery(stageId, lessonId, {
        ...DEFAULT_PROGRESS,
        completedLessonIds: [lessonId],
      }).score,
    ).toBe(60);

    expect(
      computeUnitMastery(stageId, lessonId, {
        ...DEFAULT_PROGRESS,
        stageStars: { [stageId]: 3 },
      }).score,
    ).toBe(100);

    const pastDue = '2026-01-01T00:00:00.000Z';
    expect(
      computeUnitMastery(stageId, lessonId, {
        ...DEFAULT_PROGRESS,
        stageStars: { [stageId]: 3 },
        wrongQuestionIds: [`${stageId}-q1`],
        fsrsCards: {
          [`${stageId}-q1`]: {
            questionId: `${stageId}-q1`,
            stability: 1,
            difficulty: 5,
            elapsedDays: 0,
            scheduledDays: 1,
            dueAt: pastDue,
            reps: 1,
            lapses: 0,
            state: 'review',
          },
        },
      }).score,
    ).toBe(60);
  });

  it('parseImportedProgressJson preserves study guide fields and handles legacy backups', () => {
    const legacy = parseImportedProgressJson(
      JSON.stringify({ nickname: '舊版勇者', xp: 100, coins: 20 }),
    );
    expect(legacy.ok).toBe(true);
    if (legacy.ok) {
      expect(legacy.progress.readStudyGuideUnitIds).toEqual([]);
      expect(legacy.progress.studyGuideReadAt).toEqual({});
    }

    const modern = parseImportedProgressJson(
      JSON.stringify({
        nickname: '新版勇者',
        xp: 120,
        coins: 30,
        readStudyGuideUnitIds: ['115-s1-g3-math-u1', '__proto__'],
        studyGuideReadAt: {
          '115-s1-g3-math-u1': '2026-12-30T10:00:00.000Z',
          constructor: 'bad',
        },
      }),
    );
    expect(modern.ok).toBe(true);
    if (modern.ok) {
      expect(modern.progress.readStudyGuideUnitIds).toEqual(['115-s1-g3-math-u1']);
      expect(Object.keys(modern.progress.studyGuideReadAt ?? {})).toEqual([
        '115-s1-g3-math-u1',
      ]);
    }
  });

  it('ClozeText printBlank hides answer text from DOM/PDF text layer', () => {
    const { container } = render(
      <ClozeText
        segments={[
          { text: '正方形有 ' },
          { text: '4 條邊', cloze: true },
          { text: ' 一樣長。' },
        ]}
        clozeEnabled={false}
        printBlank={true}
      />,
    );
    expect(container.textContent).not.toContain('4 條邊');
    expect(container.querySelector('[data-print-blank="true"]')).toBeInTheDocument();
  });

  it('StudyGuidePrintSheet groups multi-unit blank answer key by unitTitle', () => {
    const secondGuide: UnitStudyGuide = {
      ...SAMPLE_GUIDE,
      unitId: '115-s1-g3-math-u2',
      title: '第2章 四位數的加減',
      tldrBullets: [
        [{ text: '相同位值必須' }, { text: '上下對齊', cloze: true }],
      ],
      cards: [],
    };
    render(
      <StudyGuidePrintSheet
        units={[SAMPLE_GUIDE, secondGuide]}
        printMode="blank"
        includeAnswerKey={true}
        showZhuyin={false}
      />,
    );
    expect(screen.getByText('家長核對解答頁')).toBeInTheDocument();
    expect(screen.getAllByText('第1章 10000 以內的數').length).toBeGreaterThanOrEqual(2);
    expect(screen.getAllByText('第2章 四位數的加減').length).toBeGreaterThanOrEqual(2);
    expect(screen.getByText('上下對齊')).toBeInTheDocument();
  });

  it('ParentCenterModal requires two-step confirmation before deleting a non-default profile', () => {
    const onDeleteProfile = vi.fn();
    render(
      <ParentCenterModal
        open={true}
        progress={DEFAULT_PROGRESS}
        profiles={[
          {
            id: 'default',
            nickname: '哥哥',
            selectedAvatarId: 'knight',
            createdAt: '2026-12-30T00:00:00.000Z',
          },
          {
            id: 'child-2',
            nickname: '妹妹',
            selectedAvatarId: 'mage',
            createdAt: '2026-12-30T00:00:00.000Z',
          },
        ]}
        activeProfileId="default"
        onClose={vi.fn()}
        onOpenWeeklyReport={vi.fn()}
        onOpenTeacherPanel={vi.fn()}
        onOpenProfileSelector={vi.fn()}
        onOpenLegalModal={vi.fn()}
        onSwitchProfile={vi.fn()}
        onCreateProfile={vi.fn()}
        onDeleteProfile={onDeleteProfile}
        onExportBackup={vi.fn()}
        onToggleFocusMode={vi.fn()}
        onToggleEyeCare={vi.fn()}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: '刪除 妹妹 檔案' }));
    expect(onDeleteProfile).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: '取消' }));
    expect(onDeleteProfile).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: '刪除 妹妹 檔案' }));
    fireEvent.click(screen.getByRole('button', { name: '確認刪除 妹妹 檔案' }));
    expect(onDeleteProfile).toHaveBeenCalledWith('child-2');
  });
});
