import '@testing-library/jest-dom/vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { PlayerProgress } from '../../types/quiz';
import {
  DEFAULT_PROGRESS,
  getBackupReminderStatus,
} from '../../utils/storage';
import ParentWeeklyReportModal from '../ParentWeeklyReportModal';
import { WorldMap } from '../WorldMap';

function createProgress(overrides: Partial<PlayerProgress> = {}): PlayerProgress {
  return {
    ...DEFAULT_PROGRESS,
    nickname: '小冒險家',
    selectedView: 'curriculum',
    selectedGrade: 5,
    selectedSemester: 1,
    selectedSubject: 'math',
    ...overrides,
  };
}

describe('P1 Wave 1 Upgrades (P1-3 Publisher Badges & P1-4 Backup Reminder)', () => {
  it('P1-3: WorldMap renders concise publisher badges on subject buttons and cross-school version notice', async () => {
    render(
      <WorldMap
        progress={createProgress({ selectedGrade: 1, selectedSemester: 1, selectedSubject: 'mandarin' })}
        onStartStage={vi.fn()}
        onGoWrongBook={vi.fn()}
        onGoTeacher={vi.fn()}
        onUpdateMapFilter={vi.fn()}
      />,
    );

    expect(
      screen.getByText(/目前單元順序依 115 學年對應版本編排，若學校版本不同，可直接依單元名稱挑選對應關卡。/),
    ).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getAllByText(/翰林版|康軒版|南一版|真平版|校本彈性/).length).toBeGreaterThanOrEqual(2);
    });
  });

  it('P1-4: getBackupReminderStatus handles <=30 answered, never exported, recent export, and >=14 days overdue', () => {
    const now = new Date('2026-12-23T12:00:00.000Z');
    const fiveDaysAgo = new Date('2026-12-18T12:00:00.000Z').toISOString();
    const fifteenDaysAgo = new Date('2026-12-08T12:00:00.000Z').toISOString();

    expect(
      getBackupReminderStatus(createProgress({ totalAnswered: 30 }), undefined, now).shouldRemind,
    ).toBe(false);

    expect(
      getBackupReminderStatus(createProgress({ totalAnswered: 31 }), undefined, now),
    ).toMatchObject({
      shouldRemind: true,
      daysSinceExport: null,
    });

    expect(
      getBackupReminderStatus(
        createProgress({ totalAnswered: 80, lastExportedAt: fiveDaysAgo }),
        undefined,
        now,
      ),
    ).toMatchObject({
      shouldRemind: false,
      daysSinceExport: 5,
    });

    expect(
      getBackupReminderStatus(
        createProgress({ totalAnswered: 80 }),
        { lastExportedAt: fiveDaysAgo },
        now,
      ).shouldRemind,
    ).toBe(false);

    expect(
      getBackupReminderStatus(
        createProgress({ totalAnswered: 80, lastExportedAt: fifteenDaysAgo }),
        undefined,
        now,
      ),
    ).toMatchObject({
      shouldRemind: true,
      daysSinceExport: 15,
    });
  });

  it('P1-4: ParentWeeklyReportModal shows gentle backup reminder card when due and confirms after click', () => {
    const onExportBackup = vi.fn();
    render(
      <ParentWeeklyReportModal
        open={true}
        progress={createProgress({ totalAnswered: 42 })}
        onExportBackup={onExportBackup}
        onClose={vi.fn()}
      />,
    );

    expect(
      screen.getByText(/已累積 42 題學習紀錄，建議下載一份備份檔/),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: '一鍵下載備份檔' }));
    expect(onExportBackup).toHaveBeenCalledTimes(1);
    expect(
      screen.getByText(/已下載學習紀錄備份檔！建議妥善保存以便日後一鍵還原。/),
    ).toBeInTheDocument();
  });
});
