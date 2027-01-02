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
});
