import '@testing-library/jest-dom/vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { PlayerProgress, Question, QuizPack, Stage } from '../../types/quiz';
import {
  buildExamSprintSummary,
  computeUnitPriorityScore,
} from '../../utils/examPlanner';
import {
  decodeProgressSyncCode,
  encodeCompactSyncCode,
  encodeProgressSyncCode,
  mergePlayerProgress,
  createDefaultProgress,
} from '../../utils/progressImport';
import {
  findConceptVariantForStubborn,
  substituteStubbornVariants,
} from '../../utils/variantSelector';
import { ShadowReadRecorder } from '../battle/ShadowReadRecorder';
import { DailyMissionCard } from '../DailyMissionCard';
import { MathToolsModal } from '../MathToolsModal';
import { ParentCenterModal } from '../ParentCenterModal';
import {
  buildStudyGuideHash,
  parseStudyGuideHash,
} from '../study-guide/StudyGuideHub';

function makeProgress(overrides: Partial<PlayerProgress> = {}): PlayerProgress {
  return {
    ...createDefaultProgress(),
    soundEnabled: false,
    ...overrides,
  };
}

function makeStage(id: string, title: string, questions: Question[]): Stage {
  return {
    id,
    title,
    description: '測試',
    difficulty: 'easy',
    subjectId: 'math',
    monsterId: 'slime',
    monsterName: '史萊姆',
    monsterHp: 60,
    questions,
    curriculum: {
      academicYear: 115,
      grade: 5,
      semester: 1,
      unitNo: 1,
    },
  };
}

describe('v43 & v44 roadmap upgrades', () => {
  it('parses and builds #study-guide deep-link hashes safely', () => {
    const hash = buildStudyGuideHash({
      grade: 5,
      semester: 1,
      subjectId: 'math',
      unit: 'u04',
      highlight: 'trap-2',
    });
    expect(hash).toBe('#study-guide?grade=5&sem=1&subject=math&unit=u04&highlight=trap-2');
    expect(parseStudyGuideHash(hash)).toEqual({
      grade: 5,
      semester: 1,
      subjectId: 'math',
      unit: 'u04',
      highlight: 'trap-2',
    });
    expect(parseStudyGuideHash('#other')).toBeNull();
  });

  it('computes PriorityScore formula and builds 3-slot daily prescription in DailyMissionCard', () => {
    const lowPriority = computeUnitPriorityScore({
      dueFsrsCount: 0,
      stubbornCount: 0,
      mastery: 1,
      daysUntilExam: 10,
    });
    const highPriority = computeUnitPriorityScore({
      dueFsrsCount: 2,
      stubbornCount: 1,
      mastery: 0.3,
      daysUntilExam: 2,
    });
    expect(highPriority).toBeCloseTo((3 + 2 + 0.7) / 2, 4);
    expect(highPriority).toBeGreaterThan(lowPriority);

    const s1 = makeStage('u1', '單元一', [
      { id: 'q1', prompt: '1+1?', options: ['1', '2', '3', '4'], answerIndex: 1, explanation: '2' },
    ]);
    const s2 = makeStage('u2', '單元二', [
      { id: 'q2', prompt: '2+2?', options: ['2', '3', '4', '5'], answerIndex: 2, explanation: '4' },
    ]);
    const pack: QuizPack = {
      packId: 'p1',
      academicYear: 115,
      grade: 5,
      semester: 1,
      subjectId: 'math',
      stages: [s1, s2],
    };
    const progress = makeProgress({
      stageStars: { u1: 2, u2: 2 },
      wrongQuestionIds: ['q2'],
      wrongMistakeCounts: { q2: 3 },
      fsrsCards: {
        q2: {
          questionId: 'q2',
          stability: 1,
          difficulty: 7,
          elapsedDays: 0,
          scheduledDays: 0,
          dueAt: '2026-12-20T00:00:00.000Z',
          reps: 3,
          lapses: 2,
          state: 'relearning',
        },
      },
    });
    const sprint = buildExamSprintSummary(
      {
        title: '期末考衝刺',
        examDate: '2027-01-05',
        preset: 'all',
        subjectIds: ['math'],
        dailyMinutes: 15,
      },
      { math: pack },
      progress,
      new Date('2026-12-31T00:00:00.000Z'),
    );
    expect(sprint.priorityTask?.stage.id).toBe('u2');
    expect(sprint.dailyPrescription.map((d) => d.label)).toEqual(['熱身', '攻堅', '收尾']);
    expect(sprint.dailyPrescription.reduce((s, d) => s + d.minutes, 0)).toBe(15);

    const onStartStage = vi.fn();
    render(
      <DailyMissionCard
        todayStats={{
          answeredToday: 0,
          lessonsToday: 0,
          goal: 10,
          goalPercent: 0,
          goalReached: false,
          streakDays: 1,
        }}
        activeGradeLabel="五年級"
        activeSemester={1}
        subjectShortName="數學"
        dueWrongCount={1}
        totalWrongCount={1}
        recommendedNext={null}
        examSprint={sprint}
        onStartStage={onStartStage}
        onGoWrongBook={vi.fn()}
        onGoExamReview={vi.fn()}
      />,
    );
    expect(screen.getByText('熱身')).toBeInTheDocument();
    expect(screen.getByText('攻堅')).toBeInTheDocument();
    expect(screen.getByText('收尾')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /攻堅/ }));
    expect(onStartStage).toHaveBeenCalledWith(s2);
  });

  it('roundtrips EQP2 lz-string sync codes, keeps EQP1 compatibility, and smart-merges progress', () => {
    const local = makeProgress({
      nickname: '本機勇者',
      xp: 120,
      coins: 50,
      stageStars: { u1: 2, u2: 1 },
      unlockedBadgeIds: ['b1'],
      redeemedRewards: [
        {
          id: 'v1',
          rewardId: 'r1',
          title: '吃冰淇淋',
          emoji: '🍦',
          costCoins: 50,
          redeemedAt: '2026-12-30T00:00:00.000Z',
          used: false,
          status: 'PENDING_PARENT',
        },
      ],
    });
    const encoded = encodeProgressSyncCode(local);
    expect(encoded.startsWith('EQP2:')).toBe(true);
    const decoded = decodeProgressSyncCode(encoded);
    expect(decoded.ok).toBe(true);
    if (decoded.ok) {
      expect(decoded.progress.nickname).toBe('本機勇者');
      expect(decoded.progress.redeemedRewards?.[0].status).toBe('PENDING_PARENT');
    }

    const compact = encodeCompactSyncCode(local);
    expect(compact.startsWith('EQP2:')).toBe(true);

    // EQP1 backward compatibility
    const v1Json = JSON.stringify({
      exportedAt: '2026-12-30T00:00:00.000Z',
      progress: local,
    });
    const v1Code = `EQP1:${btoa(
      String.fromCharCode(...new TextEncoder().encode(v1Json)),
    )}`;
    const v1Decoded = decodeProgressSyncCode(v1Code);
    expect(v1Decoded.ok).toBe(true);

    // Smart merge: higher stars, union badges, fulfilled status wins
    const incoming = makeProgress({
      xp: 200,
      coins: 30,
      stageStars: { u1: 1, u2: 3, u3: 2 },
      unlockedBadgeIds: ['b2'],
      redeemedRewards: [
        {
          id: 'v1',
          rewardId: 'r1',
          title: '吃冰淇淋',
          emoji: '🍦',
          costCoins: 50,
          redeemedAt: '2026-12-30T00:00:00.000Z',
          used: true,
          status: 'FULFILLED',
        },
      ],
    });
    const merged = mergePlayerProgress(local, incoming);
    expect(merged.xp).toBe(200);
    expect(merged.coins).toBe(50);
    expect(merged.stageStars).toEqual({ u1: 2, u2: 3, u3: 2 });
    expect(merged.unlockedBadgeIds?.sort()).toEqual(['b1', 'b2']);
    expect(merged.redeemedRewards?.[0].status).toBe('FULFILLED');
  });

  it('renders SyncQrPanel and Family Reward verification inside ParentCenterModal', () => {
    const progress = makeProgress({
      redeemedRewards: [
        {
          id: 'v10',
          rewardId: 'r1',
          title: '選晚餐',
          emoji: '🍜',
          costCoins: 100,
          redeemedAt: '2026-12-30T00:00:00.000Z',
          used: false,
          status: 'PENDING_PARENT',
        },
      ],
    });
    render(
      <ParentCenterModal
        open={true}
        progress={progress}
        profiles={[]}
        activeProfileId="default"
        onClose={vi.fn()}
        onOpenWeeklyReport={vi.fn()}
        onOpenTeacherPanel={vi.fn()}
        onOpenProfileSelector={vi.fn()}
        onOpenLegalModal={vi.fn()}
        onSwitchProfile={vi.fn()}
        onCreateProfile={vi.fn()}
        onDeleteProfile={vi.fn()}
        onExportBackup={vi.fn()}
        onImportProgress={vi.fn()}
        onMarkRewardUsed={vi.fn()}
        onRefundRewardVoucher={vi.fn()}
        onToggleFocusMode={vi.fn()}
        onToggleEyeCare={vi.fn()}
      />,
    );
    expect(screen.getByText(/跨裝置同步（QR Code／壓縮短碼）/)).toBeInTheDocument();
    expect(screen.getByText(/家庭獎勵核銷（待核銷 1 張）/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: '開啟跨機同步' }));
    expect(screen.getByRole('button', { name: /複製壓縮同步短碼/ })).toBeInTheDocument();
  });

  it('switches across the 3 new G3-G6 interactive math tool tabs', () => {
    render(
      <MathToolsModal open={true} onAwardCoins={vi.fn()} onClose={vi.fn()} />,
    );
    fireEvent.click(screen.getByRole('button', { name: '分數視覺條' }));
    expect(screen.getByText(/分數通分與約分視覺條/)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: '面積切割板' }));
    expect(screen.getByText(/面積切割與公式推導板/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: '梯形' }));
    expect(screen.getByText(/兩個全等梯形拼成平行四邊形/)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: '速率數線' }));
    expect(screen.getByText(/時間與速率數線模擬器/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: '同向追趕（追上）' }));
    expect(screen.getByText(/追上時間 = 差距 ÷ 速率差/)).toBeInTheDocument();
  });

  it('ShadowReadRecorder degrades gracefully when MediaRecorder is unavailable', () => {
    const { container } = render(
      <ShadowReadRecorder questionId="en-1" onPlayModel={vi.fn()} />,
    );
    expect(container.firstChild).toBeNull();
  });

  it('substitutes stubborn wrong questions with same-concept variants', () => {
    const qA: Question = {
      id: 'q-a',
      prompt: '1/2 + 1/4 = ?',
      options: ['1/4', '2/4', '3/4', '1'],
      answerIndex: 2,
      explanation: '通分後相加',
      subjectId: 'math',
      tags: ['異分母分數'],
    };
    const qB: Question = {
      id: 'q-b',
      prompt: '1/3 + 1/6 = ?',
      options: ['1/2', '2/6', '2/3', '1'],
      answerIndex: 0,
      explanation: '通分後約分',
      subjectId: 'math',
      tags: ['異分母分數'],
    };
    expect(findConceptVariantForStubborn(qA, [qA, qB])?.question.id).toBe('q-b');
    const substituted = substituteStubbornVariants([qA], [qA, qB], undefined, { 'q-a': 2 });
    expect(substituted.questions[0].id).toBe('q-b');
    expect(substituted.replacedOriginMap['q-b']).toBe('q-a');
  });
});
