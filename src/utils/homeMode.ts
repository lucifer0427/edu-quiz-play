import type { Grade, PlayerProgress } from '../types/quiz';

export type HomeMode = 'adventure' | 'study';

/**
 * 單一真實來源：決定首頁應顯示「冒險模式」或「自修模式」。
 * - 使用者若已顯式切換 `preferredHomeMode`，一律優先尊重。
 * - 低年級專注首頁點擊「切換完整首頁」時，預設進入完整自修首頁。
 * - 其餘情況：低中年級（<=4）或全新空白檔案預設「冒險模式」，舊檔案與高年級保留「自修模式」。
 */
export function resolveHomeMode(
  progress: Pick<PlayerProgress, 'preferredHomeMode' | 'selectedGrade' | 'stageStars' | 'totalAnswered'>,
  activeGrade?: Grade,
  explicitFullStudyHome = false,
): HomeMode {
  if (
    progress.preferredHomeMode === 'adventure' ||
    progress.preferredHomeMode === 'study'
  ) {
    return progress.preferredHomeMode;
  }
  if (explicitFullStudyHome) {
    return 'study';
  }
  const grade = activeGrade ?? progress.selectedGrade ?? 5;
  const isBrandNewProfile =
    Object.keys(progress.stageStars ?? {}).length === 0 &&
    (progress.totalAnswered ?? 0) === 0;
  return grade <= 4 || isBrandNewProfile ? 'adventure' : 'study';
}
