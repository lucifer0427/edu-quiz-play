import { describe, expect, it } from 'vitest';
import {
  EXTRA_KNOWLEDGE_THEMES,
} from '../../types/extraKnowledge';
import {
  countCollectedByTheme,
  EXTRA_KNOWLEDGE_CARDS,
  filterTriviaCards,
  gradeToKnowledgeBand,
  pickDailyTriviaCard,
} from '../extraKnowledge';

describe('extraKnowledge dataset & helpers', () => {
  it('contains 48 unique cards across 6 themes (8 per theme)', () => {
    expect(EXTRA_KNOWLEDGE_CARDS).toHaveLength(48);
    const ids = new Set(EXTRA_KNOWLEDGE_CARDS.map((c) => c.id));
    expect(ids.size).toBe(48);

    const stats = countCollectedByTheme([]);
    for (const theme of EXTRA_KNOWLEDGE_THEMES) {
      expect(stats[theme.id].total).toBe(8);
    }
  });

  it('has valid options, answerIndex, concise takeaways, and https official URLs', () => {
    for (const card of EXTRA_KNOWLEDGE_CARDS) {
      expect(card.options.length).toBeGreaterThanOrEqual(2);
      expect(card.options.length).toBeLessThanOrEqual(3);
      expect(card.answerIndex).toBeGreaterThanOrEqual(0);
      expect(card.answerIndex).toBeLessThan(card.options.length);
      expect(card.takeaway.length).toBeLessThanOrEqual(32);
      expect(card.sourceUrl.startsWith('https://')).toBe(true);
      expect(['tier1', 'tier2']).toContain(card.sourceTier);
      expect(card.parentPrompt.length).toBeGreaterThan(4);
      expect(card.speechText.length).toBeGreaterThan(6);
    }
  });

  it('picks daily trivia deterministically by date and grade band', () => {
    expect(gradeToKnowledgeBand(1)).toBe('1-2');
    expect(gradeToKnowledgeBand(4)).toBe('3-4');
    expect(gradeToKnowledgeBand(6)).toBe('5-6');

    const a = pickDailyTriviaCard('2027-01-02', 2);
    const b = pickDailyTriviaCard('2027-01-02', 2);
    expect(a.id).toBe(b.id);
    expect(a.gradeBand).toBe('1-2');
  });

  it('filters cards by theme and grade band', () => {
    const nature34 = filterTriviaCards({
      themeId: 'taiwan-nature',
      gradeBand: '3-4',
    });
    expect(nature34.length).toBeGreaterThan(0);
    expect(
      nature34.every(
        (c) => c.themeId === 'taiwan-nature' && c.gradeBand === '3-4',
      ),
    ).toBe(true);
  });

  it('maintains balanced answerIndex distribution and zero simplified characters', () => {
    const dist: Record<number, number> = { 0: 0, 1: 0, 2: 0 };
    const simplifiedRe =
      /[双学点东进隐为体国发实对关时这们经动过还样机现种当从头开问声车书电马鱼鸟龙鸡风飞饭饮馆岁气门间闻铁银铜锅钟乐习买亚产亲亿仅优会伟传伤伦侦侧侨俭债倾储儿兑党兰兴养兽写军农决况冻净减凑凭凯击凿刘则刚创删剂剑剧劝办务励劲劳势勋区医华协单卖卫厂厅历厉压厌厕厢厦厨县参变叙叠号叹吓吗吨听启呐呕员呛呜哑哗响唤啮啸喷丢内摆径]/;
    for (const card of EXTRA_KNOWLEDGE_CARDS) {
      dist[card.answerIndex] = (dist[card.answerIndex] ?? 0) + 1;
      expect(JSON.stringify(card)).not.toMatch(simplifiedRe);
      expect(new Set(card.options).size).toBe(card.options.length);
    }
    expect(dist[0]).toBe(16);
    expect(dist[1]).toBe(16);
    expect(dist[2]).toBe(16);
  });

  it('guards against longest/shortest option length bias (bidirectional blind-guess)', () => {
    let strictlyLongest = 0;
    let strictlyShortest = 0;
    let tieLongCorrect = 0;
    let tieShortCorrect = 0;

    for (const card of EXTRA_KNOWLEDGE_CARDS) {
      const lens = card.options.map((o) => o.length);
      const max = Math.max(...lens);
      const min = Math.min(...lens);
      expect(max - min, `${card.id} option length spread`).toBeLessThanOrEqual(5);

      const maxCount = lens.filter((l) => l === max).length;
      const minCount = lens.filter((l) => l === min).length;
      if (lens[card.answerIndex] === max) {
        tieLongCorrect += 1 / maxCount;
        if (maxCount === 1) strictlyLongest += 1;
      }
      if (lens[card.answerIndex] === min) {
        tieShortCorrect += 1 / minCount;
        if (minCount === 1) strictlyShortest += 1;
      }
    }

    const total = EXTRA_KNOWLEDGE_CARDS.length;
    expect(strictlyLongest).toBeLessThanOrEqual(Math.floor(total / 3));
    expect(strictlyShortest).toBeLessThanOrEqual(Math.floor(total / 3));
    expect(tieLongCorrect / total).toBeLessThanOrEqual(0.38);
    expect(tieShortCorrect / total).toBeLessThanOrEqual(0.38);
  });
});
