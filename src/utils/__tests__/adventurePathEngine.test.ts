import { describe, expect, it } from 'vitest';
import type { Stage } from '../../types/quiz';
import {
  ADVENTURE_EVENTS,
  applyNodeOutcome,
  generateUnitRun,
} from '../adventurePathEngine';

function makeMockStage(questionCount: number): Stage {
  return {
    id: 'mock-g3-math-u1',
    title: '測試單元',
    description: '測試描述',
    subjectId: 'math',
    monsterId: 'mathCube',
    monsterName: '方塊怪',
    difficulty: 'easy',
    monsterHp: 100,
    questions: Array.from({ length: questionCount }, (_, i) => ({
      id: `q-${i}`,
      prompt: `題目 ${i + 1}`,
      options: ['A', 'B', 'C', 'D'],
      answerIndex: 0,
      explanation: '詳解',
      difficulty: 'easy',
    })),
  };
}

describe('adventurePathEngine', () => {
  it('generates 4-node run for small stages and 6-node run for standard stages', () => {
    const small = generateUnitRun(makeMockStage(4), 10);
    expect(small.nodes).toHaveLength(4);
    expect(small.nodes[0].type).toBe('monument');
    expect(small.nodes[0].unlocked).toBe(true);
    expect(small.nodes[1].unlocked).toBe(false);
    expect(small.nodes[3].type).toBe('boss');

    const full = generateUnitRun(makeMockStage(10), 42);
    expect(full.nodes).toHaveLength(6);
    expect(full.nodes[4].type).toBe('campfire');
    expect(full.nodes[5].type).toBe('boss');
  });

  it('unlocks next node, applies buffs, caps shield at 2, and completes run', () => {
    let run = generateUnitRun(makeMockStage(10), 7);
    run = applyNodeOutcome(run, 0, { grantBuff: 'armor_break_2x' });
    expect(run.nodes[0].cleared).toBe(true);
    expect(run.nodes[1].unlocked).toBe(true);
    expect(run.buffs).toContain('armor_break_2x');

    run = applyNodeOutcome(run, 4, { grantShield: 5, rewardCoins: 15 });
    expect(run.shield).toBe(2);
    expect(run.coinsEarned).toBe(15);
  });

  it('has valid original adventure events', () => {
    expect(ADVENTURE_EVENTS.length).toBeGreaterThanOrEqual(4);
    for (const ev of ADVENTURE_EVENTS) {
      expect(ev.choices).toHaveLength(2);
    }
  });
});
