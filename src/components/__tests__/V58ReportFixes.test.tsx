import { fireEvent, render, screen } from '@testing-library/react';
import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import type { PlayerProgress, Question } from '../../types/quiz';
import { getLocalDateKey } from '../../utils/dailyStudy';
import { resolveStageQuestionsAsync } from '../../utils/generators/registry';
import { createDefaultProgress } from '../../utils/storage';
import { BattleFeedbackPanel } from '../battle/BattleFeedbackPanel';
import { DailyTasksStrip } from '../world-map/DailyTasksStrip';

const ROOT = path.resolve(__dirname, '../../..');

function shiftLocalDate(daysOffset: number): string {
  const d = new Date();
  d.setDate(d.getDate() + daysOffset);
  return getLocalDateKey(d);
}

describe('V58 QA report fixes & anti-regression guards (v59)', () => {
  it('P2-1 & P2-2: g6/social spliced typo removed and memoryTip does not duplicate tldrBullets verbatim', () => {
    const g6Lesson = fs.readFileSync(
      path.join(ROOT, 'src/data/curriculum/lessons/115-s1/g6/social.json'),
      'utf8',
    );
    expect(g6Lesson).not.toContain('納稅難救助');

    const g5Notes = JSON.parse(
      fs.readFileSync(
        path.join(ROOT, 'src/data/curriculum/study-notes/115-s2/g5/social.json'),
        'utf8',
      ),
    );
    for (const unit of g5Notes.units) {
      const tldrTexts = new Set(
        (unit.tldrBullets ?? []).map((segs: Array<{ text: string }>) =>
          segs.map((s) => s.text).join('').trim(),
        ),
      );
      for (const card of unit.cards ?? []) {
        if (card.trapExample?.memoryTip) {
          expect(tldrTexts.has(String(card.trapExample.memoryTip).trim()), unit.unitId).toBe(false);
        }
      }
    }
  });

  it('P2-3: absurd distractors, half-sentence options, and incomplete answers reported in V58 are resolved', () => {
    const g5Social = fs.readFileSync(
      path.join(ROOT, 'src/data/curriculum/packs/115-s2/g5/social.json'),
      'utf8',
    );
    expect(g5Social).not.toContain('統一收起來進大海廢除海防');
    expect(g5Social).not.toContain('電氣化高速鐵路與市區地下捷運');

    const g4Hakka = fs.readFileSync(
      path.join(ROOT, 'src/data/curriculum/packs/115-s1/g4/hakka.json'),
      'utf8',
    );
    expect(g4Hakka).toContain('把橘子皮和果核留在草叢裡，認為會自然分解');
    expect(g4Hakka).not.toContain('"覺得橘子皮和果核會自然分解"');
    expect(g4Hakka).toContain('並聞草香感受微風');

    const g5Science = fs.readFileSync(
      path.join(ROOT, 'src/data/curriculum/packs/115-s2/g5/science.json'),
      'utf8',
    );
    expect(g5Science).not.toContain('法律禁止北極星的光線穿過澳洲海關');
    expect(g5Science).toContain('南半球視線會被地球擋住');
  });

  it('P2-5: MOE romanizations unified and answerAudioUrl button labeled honestly as single-word demo', () => {
    const g3Minnan = fs.readFileSync(
      path.join(ROOT, 'src/data/curriculum/packs/115-s1/g3/minnan.json'),
      'utf8',
    );
    expect(g3Minnan).not.toContain('lô-la̍t');
    expect(g3Minnan).toContain('lóo-la̍t');

    const g4MinnanLesson = fs.readFileSync(
      path.join(ROOT, 'src/data/curriculum/lessons/115-s1/g4/minnan.json'),
      'utf8',
    );
    expect(g4MinnanLesson).not.toContain('lô-la̍t');
    expect(g4MinnanLesson).toContain('lóo-la̍t');

    const g5HakkaS2 = fs.readFileSync(
      path.join(ROOT, 'src/data/curriculum/packs/115-s2/g5/hakka.json'),
      'utf8',
    );
    expect(g5HakkaS2).not.toContain('tông sat-mâng');
    expect(g5HakkaS2).toContain('dongˊ sadˋ mangˊ');

    const q: Question = {
      id: 'test-minnan-audio',
      subjectId: 'minnan',
      prompt: '哪一句表示感謝？',
      options: ['多謝！', '再會！', '早安！', '失禮！'],
      answerIndex: 0,
      explanation: '多謝（to-siā）表示感謝。',
      answerAudioUrl: 'audio/minnan/minnan-2415.mp3',
    };
    render(
      <BattleFeedbackPanel
        currentQuestion={q}
        stageSubjectId="minnan"
        stageGrade={3}
        isRetry={false}
        isAnswerCorrect={true}
        selectedOption={0}
        combo={1}
        hearts={3}
        allowHeartElimination={true}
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
    expect(screen.getByText(/聽單詞原音示範/)).toBeTruthy();
    expect(screen.queryByText(/聽核心詞原音/)).toBeNull();
  });

  it('P3: DailyTasksStrip labels weekly streak grace protection clearly', () => {
    const today = shiftLocalDate(0);
    const yesterday = shiftLocalDate(-1);
    const dayBefore = shiftLocalDate(-2);

    const progress: PlayerProgress = {
      ...createDefaultProgress(),
      lastStudyDate: today,
      studyStreakDays: 2,
      streakGraceDate: yesterday,
      streakGraceUsedWeek: getLocalDateKey(), // will still show grace if matched in history
      dailyHistory: {
        [dayBefore]: { answered: 5, correct: 4, studied: true },
        [today]: { answered: 5, correct: 5, studied: true },
      },
    };

    render(
      <DailyTasksStrip
        progress={progress}
        onClaimDailyTask={vi.fn()}
        onMakeupCheckin={vi.fn()}
      />,
    );

    expect(screen.getByText(/含 1 天寬限保護/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /展開簽到與任務/ }));
    expect(screen.getByText('寬限保護')).toBeTruthy();
    expect(screen.getByText(/本週寬限保護已使用 1\/1/)).toBeTruthy();
  });

  it('P3: BattleQuestionCard non-math hint omits 單位 and CRIT -1! is suppressed in useBattleSession', () => {
    const cardSrc = fs.readFileSync(
      path.join(ROOT, 'src/components/battle/BattleQuestionCard.tsx'),
      'utf8',
    );
    expect(cardSrc).toContain('請再對照題幹關鍵詞與選項條件！');

    const hookSrc = fs.readFileSync(
      path.join(ROOT, 'src/hooks/useBattleSession.ts'),
      'utf8',
    );
    expect(hookSrc).toContain('const isCritDisplay = isCrit && scaledDmg > 1;');
  });

  it('P3: SiblingDuoArena caps speed buzz score at SPEED_TARGET_SCORE and registry dedups same-round prompts', async () => {
    const duoSrc = fs.readFileSync(
      path.join(ROOT, 'src/components/SiblingDuoArena.tsx'),
      'utf8',
    );
    expect(duoSrc).toContain('Math.min(SPEED_TARGET_SCORE, playerA.score + pts)');
    expect(duoSrc).toContain('Math.min(SPEED_TARGET_SCORE, prev.score + pts)');

    const round = await resolveStageQuestionsAsync(
      {
        id: 'dedup-g6s1-u1',
        subjectId: 'math',
        title: '最大公因數與最小公倍數',
        description: '',
        difficulty: 'medium',
        monsterId: 'slime',
        monsterName: '怪獸',
        monsterHp: 100,
        isDynamicMath: true,
        generatorId: 'g6s1-math-u1',
        questions: [],
      },
      6,
    );
    expect(round.length).toBe(6);
    const uniquePrompts = new Set(round.map((q) => q.prompt.replace(/\s+/g, '')));
    expect(uniquePrompts.size).toBe(6);
  });
});
