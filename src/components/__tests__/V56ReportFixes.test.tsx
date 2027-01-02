import { render, screen } from '@testing-library/react';
import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import type { Stage } from '../../types/quiz';
import { BattleSummary, type BattleResult } from '../BattleSummary';

const ROOT = path.resolve(__dirname, '../../..');

describe('V56 QA report fixes & anti-regression guards', () => {
  it('P2-1 & P3: g5 s2 social u2-l3 and g6 s1 social u1-l2 have no truncated chunks or bad titles', () => {
    const g5Notes = fs.readFileSync(
      path.join(ROOT, 'src/data/curriculum/study-notes/115-s2/g5/social.json'),
      'utf8',
    );
    expect(g5Notes).not.toMatch(/積累財富眼界的本土官商["。]?$/m);
    expect(g5Notes).not.toContain('積累財富眼界的本土官商"');

    const g6Notes = fs.readFileSync(
      path.join(ROOT, 'src/data/curriculum/study-notes/115-s1/g6/social.json'),
      'utf8',
    );
    expect(g6Notes).not.toContain('走進六年級下一個關鍵課');
    expect(g6Notes).not.toContain('人民的權（重點 2）');
    expect(g6Notes).not.toContain('未經正當法律程序"');
  });

  it('P2-2: social comparison_table cards do not copy all TL;DR bullets verbatim', () => {
    const g5Notes = JSON.parse(
      fs.readFileSync(
        path.join(ROOT, 'src/data/curriculum/study-notes/115-s2/g5/social.json'),
        'utf8',
      ),
    );
    for (const unit of g5Notes.units.slice(0, 3)) {
      const tldrSet = new Set(
        unit.tldrBullets.map((segs: Array<{ text: string }>) =>
          segs.map((s) => s.text).join('').trim(),
        ),
      );
      const cmp = unit.cards.find(
        (c: { type: string }) => c.type === 'comparison_table',
      );
      if (cmp?.tableRows?.length) {
        const dupRows = cmp.tableRows.filter(
          (row: Array<Array<{ text: string }>>) => {
            const val = row[1].map((s) => s.text).join('').trim();
            return tldrSet.has(val);
          },
        );
        expect(dupRows.length, unit.unitId).toBeLessThan(cmp.tableRows.length);
      }
    }
  });

  it('P2-3: absurd distractors and half-sentence options reported in V56 are fixed', () => {
    const g5Pack = fs.readFileSync(
      path.join(ROOT, 'src/data/curriculum/packs/115-s2/g5/social.json'),
      'utf8',
    );
    expect(g5Pack).not.toContain('直接把家中銀行提款卡密碼傳給客服人員');
    expect(g5Pack).not.toContain('"這代表該商品在原料安全無毒、製造排廢減污"');

    const g5Lesson = fs.readFileSync(
      path.join(ROOT, 'src/data/curriculum/lessons/115-s2/g5/social.json'),
      'utf8',
    );
    expect(g5Lesson).not.toContain('"先把生活預備儲蓄安心鎖定後"');

    const hakkaPack = fs.readFileSync(
      path.join(ROOT, 'src/data/curriculum/packs/115-s2/g3/hakka.json'),
      'utf8',
    );
    expect(hakkaPack).not.toContain('自行車＝電鍋；公車＝書櫃；安全帽＝枕頭');
  });

  it('P2-5: minnan lesson and hakka pack match unified romanization formats', () => {
    const minnanLesson = fs.readFileSync(
      path.join(ROOT, 'src/data/curriculum/lessons/115-s2/g3/minnan.json'),
      'utf8',
    );
    expect(minnanLesson).toContain('peh-suann（爬山）');
    expect(minnanLesson).not.toContain('peh 山');

    const hakkaPack = JSON.parse(
      fs.readFileSync(
        path.join(ROOT, 'src/data/curriculum/packs/115-s2/g3/hakka.json'),
        'utf8',
      ),
    );
    const q2 = hakkaPack.stages[0].questions[1];
    expect(q2.prompt).toContain('hangˇ lu');
    expect(q2.prompt).toContain('oi se ngi');
    expect(q2.prompt).toContain('四縣腔');
  });

  it('P3: SiblingDuoArena in-round speed banner mentions combo +3 and BattleSummary honors exitLabel', () => {
    const duoSrc = fs.readFileSync(
      path.join(ROOT, 'src/components/SiblingDuoArena.tsx'),
      'utf8',
    );
    expect(duoSrc).toContain('2 連擊以上 +3 分');
    expect(duoSrc).toContain('pausedAtRef');

    const stage: Stage = {
      id: '115-s2-g5-social-u1-l2',
      subjectId: 'social',
      title: '消費與理財',
      description: '',
      difficulty: 'easy',
      monsterId: 'slime',
      monsterName: '怪獸',
      monsterHp: 100,
      questions: [],
    };
    const result: BattleResult = {
      stageId: stage.id,
      subjectId: 'social',
      stageTitle: stage.title,
      stars: 3,
      xpEarned: 30,
      coinsEarned: 20,
      correctCount: 5,
      totalCount: 5,
      wrongQuestions: [],
      solvedWrongIds: [],
      isReviewMode: false,
      battleMode: 'stage',
      attemptOutcomes: [],
      repairedCount: 0,
    };
    render(
      <BattleSummary
        result={result}
        stage={stage}
        selectedAvatarId="hero"
        initialXp={0}
        maxCombo={3}
        focusMode={true}
        speechSlowMode={false}
        exitLabel="返回重點頁"
        onRetry={vi.fn()}
        onExit={vi.fn()}
      />,
    );
    expect(screen.getByRole('button', { name: '返回重點頁' })).toBeTruthy();
  });
});
