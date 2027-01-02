import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { KnowledgeEncyclopediaModal } from '../knowledge/KnowledgeEncyclopediaModal';
import { Navbar } from '../Navbar';
import { resolveHomeMode } from '../../utils/homeMode';
import {
  createDefaultProgress,
  parseImportedProgressJson,
} from '../../utils/progressImport';

describe('Waves 1-4 Detailed Review Regression Guards', () => {
  it('resolveHomeMode aligns defaults across Navbar and WorldMap', () => {
    const g3New = {
      ...createDefaultProgress(),
      selectedGrade: 3 as const,
      preferredHomeMode: undefined,
      stageStars: {},
      totalAnswered: 0,
    };
    expect(resolveHomeMode(g3New)).toBe('adventure');

    const g5Existing = {
      ...createDefaultProgress(),
      selectedGrade: 5 as const,
      preferredHomeMode: undefined,
      stageStars: { '115-s1-g5-math-u1': 2 },
      totalAnswered: 10,
    };
    expect(resolveHomeMode(g5Existing)).toBe('study');

    // Explicit full-study override from LowGradeFocusHome
    expect(resolveHomeMode(g3New, 1, true)).toBe('study');

    // Explicit user preference always wins
    expect(
      resolveHomeMode({ ...g5Existing, preferredHomeMode: 'adventure' }),
    ).toBe('adventure');
  });

  it('Navbar displays resolved default mode label matching screen mode', () => {
    const g3Progress = {
      ...createDefaultProgress(),
      selectedGrade: 3 as const,
      preferredHomeMode: undefined,
      stageStars: {},
      totalAnswered: 0,
    };
    render(
      <Navbar
        progress={g3Progress}
        activeTab="map"
        onChangeTab={vi.fn()}
        onToggleSound={vi.fn()}
        onToggleHomeMode={vi.fn()}
      />,
    );
    const toggleButtons = screen.getAllByRole('button', {
      name: '切換冒險模式與自修模式',
    });
    expect(toggleButtons.length).toBeGreaterThanOrEqual(2); // mobile + desktop
    expect(toggleButtons.every((btn) => btn.textContent?.includes('冒險模式'))).toBe(true);
  });

  it('KnowledgeEncyclopediaModal enforces min-h-[40px] grade buttons and closes on Escape', () => {
    const onClose = vi.fn();
    render(
      <KnowledgeEncyclopediaModal
        open={true}
        defaultGrade={5}
        collectedTriviaIds={[]}
        onClose={onClose}
      />,
    );
    const bandBtn = screen.getByRole('button', { name: '5-6 年級' });
    expect(bandBtn.className).toContain('min-h-[40px]');
    expect(bandBtn.getAttribute('aria-pressed')).toBe('true');

    fireEvent.keyDown(window, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('parseImportedProgressJson strictly sanitizes activeAdventureRun payloads', () => {
    const poisoned = {
      ...createDefaultProgress(),
      activeAdventureRun: {
        stageId: '__proto__',
        nodes: [{ type: 'invalid', label: 'bad', description: 'bad' }],
        hearts: 99,
        shield: 99,
        buffs: ['god_mode'],
      },
    };
    const res1 = parseImportedProgressJson(JSON.stringify(poisoned));
    expect(res1.ok).toBe(true);
    if (res1.ok) {
      expect(res1.progress.activeAdventureRun).toBeUndefined();
    }

    const validWithOutOfBounds = {
      ...createDefaultProgress(),
      activeAdventureRun: {
        stageId: '115-s1-g3-math-u1',
        stageTitle: '測試關卡',
        hearts: 99,
        maxHearts: 3,
        shield: 99,
        coinsEarned: 99999,
        buffs: ['armor_break_2x', 'fake_buff'],
        nodes: [
          {
            type: 'monument',
            label: '碑文',
            description: '讀完得祝福',
            cleared: false,
            unlocked: true,
          },
        ],
      },
    };
    const res2 = parseImportedProgressJson(JSON.stringify(validWithOutOfBounds));
    expect(res2.ok).toBe(true);
    if (res2.ok) {
      const run = res2.progress.activeAdventureRun!;
      expect(run.hearts).toBe(3);
      expect(run.shield).toBe(2);
      expect(run.coinsEarned).toBe(999);
      expect(run.buffs).toEqual(['armor_break_2x']);
    }
  });
});
