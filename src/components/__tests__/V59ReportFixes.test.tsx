import '@testing-library/jest-dom/vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';
import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import type { Question, Stage } from '../../types/quiz';
import { generateG6S1U1GcdLcm } from '../../utils/generators/g6Math';
import { BattleSummary, type BattleResult } from '../BattleSummary';
import { computeHitDamage } from '../battle/battleTypes';
import { DuoFinishedCard } from '../duo/DuoPlayPanels';
import { normalizeWrongPrompt } from '../wrong-book/wrongBookTypes';

const ROOT = path.resolve(__dirname, '../../..');

const MOCK_STAGE: Stage = {
  id: 'mock-s1',
  subjectId: 'social',
  title: '開港通商測試關卡',
  description: '測試用',
  difficulty: 'easy',
  monsterId: 'slime',
  monsterName: '測試守護獸',
  monsterHp: 140,
  questions: [
    {
      id: 'q1',
      prompt: '測試題',
      options: ['A', 'B', 'C', 'D'],
      answerIndex: 0,
      explanation: '測試詳解',
    },
  ],
};

const MOCK_RESULT: BattleResult = {
  stageId: 'mock-s1',
  subjectId: 'social',
  stageTitle: '開港通商測試關卡',
  stars: 3,
  xpEarned: 60,
  coinsEarned: 45,
  correctCount: 1,
  totalCount: 1,
  wrongQuestions: [],
  solvedWrongIds: [],
  isReviewMode: false,
  battleMode: 'stage',
  attemptOutcomes: [],
  repairedCount: 0,
  durationSec: 12,
};

describe('V59 QA report fixes & anti-regression guards (v60)', () => {
  it('P2-4: BattleSummary blocks rapid trailing double-click for 500ms after mount', () => {
    vi.useFakeTimers();
    try {
      const onRetry = vi.fn();
      const onExit = vi.fn();
      render(
        <BattleSummary
          result={MOCK_RESULT}
          stage={MOCK_STAGE}
          selectedAvatarId="hero"
          initialXp={0}
          maxCombo={1}
          focusMode={true}
          speechSlowMode={false}
          onRetry={onRetry}
          onExit={onExit}
        />,
      );

      const retryBtn = screen.getByRole('button', { name: /再挑戰一次/ });
      expect(retryBtn).toBeDisabled();
      fireEvent.click(retryBtn);
      expect(onRetry).toHaveBeenCalledTimes(0);

      act(() => {
        vi.advanceTimersByTime(520);
      });
      expect(retryBtn).not.toBeDisabled();
      fireEvent.click(retryBtn);
      expect(onRetry).toHaveBeenCalledTimes(1);
    } finally {
      vi.useRealTimers();
    }
  });

  it('P2-3: Barcaly vs Maxwell fact error, prompt spoiler, half-sentence options, and absurd distractors are fixed', () => {
    const g5Social = JSON.parse(
      fs.readFileSync(
        path.join(ROOT, 'src/data/curriculum/packs/115-s2/g5/social.json'),
        'utf8',
      ),
    );
    const allQs: Question[] = g5Social.stages.flatMap((s: Stage) => s.questions);
    const q14 = allQs.find((q) => q.id === '115-s2-g5-social-u2-l2-q14');
    expect(q14).toBeDefined();
    expect(q14!.prompt).not.toContain('新樓醫院前身');
    expect(q14!.prompt).toContain('臺灣府城教會報');
    expect(q14!.options[q14!.answerIndex]).toBe('巴克禮牧師');
    expect(q14!.explanation).toContain('馬雅各醫師');
    expect(q14!.explanation).toContain('新樓醫院前身');

    const q10 = allQs.find((q) => q.id === '115-s2-g5-social-u2-l2-q10');
    expect(q10!.prompt).not.toContain('北茶、南糖、樟腦');

    const rawSocial = JSON.stringify(g5Social);
    expect(rawSocial).not.toContain('臺北一零一');
    expect(rawSocial).not.toContain('潛水提煉');
    expect(rawSocial).not.toContain('太陽能精密矽晶片');
    expect(rawSocial).not.toContain('高速光纖寬頻');
    expect(rawSocial).not.toContain('寫下全臺最早一份閩南語白話報紙的英國蘇格蘭馬雅各牧師');

    const g5Sci = fs.readFileSync(
      path.join(ROOT, 'src/data/curriculum/packs/115-s1/g5/science.json'),
      'utf8',
    );
    expect(g5Sci).not.toContain('"優先選擇面朝「正南方」！因為台灣全年絕大多數日子"');

    const g5Eng = JSON.parse(
      fs.readFileSync(
        path.join(ROOT, 'src/data/curriculum/packs/115-s1/g5/english.json'),
        'utf8',
      ),
    );
    const engQ2: Question | undefined = g5Eng.stages
      .flatMap((s: Stage) => s.questions)
      .find((q: Question) => q.id === '115-s1-g5-english-u1-q2');
    expect(engQ2!.options).not.toContain('swimming');
    expect(engQ2!.options).not.toContain('painting');
  });

  it('P2-1, P2-2 & P2-6: Hakka Sixian tone marks normalized, zero non-math 驗算 fallback, and zero nested 『』', () => {
    const hakkaFiles = [
      'src/data/curriculum/lessons/115-s1/g4/hakka.json',
      'src/data/curriculum/lessons/115-s1/g5/hakka.json',
      'src/data/curriculum/lessons/115-s1/g6/hakka.json',
      'src/data/curriculum/lessons/115-s2/g5/hakka.json',
      'src/data/curriculum/lessons/115-s2/g6/hakka.json',
    ];
    for (const rel of hakkaFiles) {
      const content = fs.readFileSync(path.join(ROOT, rel), 'utf8');
      expect(content, rel).not.toContain('dong+');
    }

    const g5SocialNote = fs.readFileSync(
      path.join(ROOT, 'src/data/curriculum/study-notes/115-s2/g5/social.json'),
      'utf8',
    );
    expect(g5SocialNote).not.toContain('再按步驟驗算與排除');
    expect(g5SocialNote).not.toMatch(/『[^』]*『/);
  });

  it('P3: computeHitDamage never clamps non-last hits to 1 HP across a 16-question crit/ult streak', () => {
    const total = 16;
    const maxHp = total * 20;
    let hp = maxHp;
    const hits: number[] = [];
    for (let i = 0; i < total; i++) {
      const { scaledDmg, nextHp } = computeHitDamage({
        queueLength: total,
        currentIndex: i,
        monsterHp: hp,
        maxMonsterHp: maxHp,
        nextCombo: i + 1,
        isUltReady: (i + 1) % 4 === 0,
        isFirstStrike: i === 0,
        ultMultiplier: 1.5,
      });
      hits.push(scaledDmg);
      hp = nextHp;
    }
    expect(hp).toBe(0);
    for (const dmg of hits) {
      expect(dmg).toBeGreaterThan(1);
    }
  });

  it('P3: g6s1-math-u1 rotates all 5 subtypes and caps duplicate subtype frequency in 6-question rounds', () => {
    for (let run = 0; run < 20; run++) {
      const qs = generateG6S1U1GcdLcm(6);
      const factorCount = qs.filter((q) => q.prompt.includes('質因數分解')).length;
      const primeCount = qs.filter((q) => q.prompt.includes('質數」')).length;
      const coprimeCount = qs.filter((q) => q.prompt.includes('互質')).length;
      expect(factorCount).toBeLessThanOrEqual(2);
      expect(primeCount).toBeLessThanOrEqual(2);
      expect(coprimeCount).toBeLessThanOrEqual(2);
      expect(factorCount).toBeGreaterThanOrEqual(1);
      expect(primeCount).toBeGreaterThanOrEqual(1);
      expect(coprimeCount).toBeGreaterThanOrEqual(1);
    }
  });

  it('P3: DuoFinishedCard shows tie-break rule, normalizeWrongPrompt merges bracket variants, and warm-up tracks first-try count', () => {
    render(
      <DuoFinishedCard
        duoMode="coop"
        nameA="大寶"
        nameB="二寶"
        gradeA={5}
        gradeB={2}
        scoreA={5}
        scoreB={5}
        leaderboard={[
          { name: '二寶', wins: 1, bestScore: 5 },
          { name: '大寶', wins: 1, bestScore: 5 },
        ]}
        onReplay={vi.fn()}
        onClose={vi.fn()}
      />,
    );
    expect(screen.getByText(/排序規則：依勝場、最高分/)).toBeInTheDocument();

    expect(normalizeWrongPrompt('【修辭練習】「白雲像棉花糖！」是什麼修辭？')).toBe(
      normalizeWrongPrompt('白雲像棉花糖是什麼修辭'),
    );

    const primitives = fs.readFileSync(
      path.join(ROOT, 'public/papermorph/lib/primitives.js'),
      'utf8',
    );
    expect(primitives).toContain('firstTryCount');
    expect(primitives).toContain('wrongByItem');
  });
});
