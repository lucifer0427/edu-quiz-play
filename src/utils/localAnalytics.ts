export const LOCAL_ANALYTICS_KEY = 'edu_quiz_local_analytics_v1';

export interface LocalAnalyticsSnapshot {
  dailyOpens: Record<string, number>;
  unitsCompleted: number;
  summaryDwellTotalMs: number;
  summaryDwellCount: number;
  tasksCompleted: number;
  cosmeticsBought: number;
  petFedCount: number;
  interactiveModesCompleted: number;
  lastUpdatedAt: string;
}

function createEmptyAnalytics(): LocalAnalyticsSnapshot {
  return {
    dailyOpens: {},
    unitsCompleted: 0,
    summaryDwellTotalMs: 0,
    summaryDwellCount: 0,
    tasksCompleted: 0,
    cosmeticsBought: 0,
    petFedCount: 0,
    interactiveModesCompleted: 0,
    lastUpdatedAt: new Date().toISOString(),
  };
}

function todayKey(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function loadLocalAnalytics(): LocalAnalyticsSnapshot {
  if (typeof window === 'undefined') return createEmptyAnalytics();
  try {
    const raw = window.localStorage.getItem(LOCAL_ANALYTICS_KEY);
    if (!raw) return createEmptyAnalytics();
    const parsed = JSON.parse(raw) as Partial<LocalAnalyticsSnapshot>;
    return {
      dailyOpens:
        parsed.dailyOpens && typeof parsed.dailyOpens === 'object'
          ? parsed.dailyOpens
          : {},
      unitsCompleted: Math.max(0, Number(parsed.unitsCompleted) || 0),
      summaryDwellTotalMs: Math.max(0, Number(parsed.summaryDwellTotalMs) || 0),
      summaryDwellCount: Math.max(0, Number(parsed.summaryDwellCount) || 0),
      tasksCompleted: Math.max(0, Number(parsed.tasksCompleted) || 0),
      cosmeticsBought: Math.max(0, Number(parsed.cosmeticsBought) || 0),
      petFedCount: Math.max(0, Number(parsed.petFedCount) || 0),
      interactiveModesCompleted: Math.max(
        0,
        Number(parsed.interactiveModesCompleted) || 0,
      ),
      lastUpdatedAt:
        typeof parsed.lastUpdatedAt === 'string'
          ? parsed.lastUpdatedAt
          : new Date().toISOString(),
    };
  } catch {
    return createEmptyAnalytics();
  }
}

function saveLocalAnalytics(snap: LocalAnalyticsSnapshot): void {
  if (typeof window === 'undefined') return;
  try {
    // 僅保留近 30 天開啟日期，確保體積精簡且零個資
    const keys = Object.keys(snap.dailyOpens).sort();
    if (keys.length > 30) {
      const keep = new Set(keys.slice(-30));
      const trimmed: Record<string, number> = {};
      for (const k of keep) trimmed[k] = snap.dailyOpens[k];
      snap.dailyOpens = trimmed;
    }
    snap.lastUpdatedAt = new Date().toISOString();
    window.localStorage.setItem(LOCAL_ANALYTICS_KEY, JSON.stringify(snap));
  } catch {
    // Ignore quota errors
  }
}

export function trackDailyOpen(): void {
  const snap = loadLocalAnalytics();
  const key = todayKey();
  snap.dailyOpens[key] = (snap.dailyOpens[key] ?? 0) + 1;
  saveLocalAnalytics(snap);
}

export function trackUnitCompleted(): void {
  const snap = loadLocalAnalytics();
  snap.unitsCompleted += 1;
  saveLocalAnalytics(snap);
}

export function trackSummaryDwell(dwellMs: number): void {
  if (!Number.isFinite(dwellMs) || dwellMs < 200 || dwellMs > 600_000) return;
  const snap = loadLocalAnalytics();
  snap.summaryDwellTotalMs += Math.round(dwellMs);
  snap.summaryDwellCount += 1;
  saveLocalAnalytics(snap);
}

export function trackTaskCompleted(): void {
  const snap = loadLocalAnalytics();
  snap.tasksCompleted += 1;
  saveLocalAnalytics(snap);
}

export function trackCosmeticBought(): void {
  const snap = loadLocalAnalytics();
  snap.cosmeticsBought += 1;
  saveLocalAnalytics(snap);
}

export function trackPetFed(): void {
  const snap = loadLocalAnalytics();
  snap.petFedCount += 1;
  saveLocalAnalytics(snap);
}

export function trackInteractiveModeCompleted(): void {
  const snap = loadLocalAnalytics();
  snap.interactiveModesCompleted += 1;
  saveLocalAnalytics(snap);
}

export function getAnalyticsSummary(snap: LocalAnalyticsSnapshot = loadLocalAnalytics()) {
  const activeDaysTotal = Object.keys(snap.dailyOpens).length;
  const avgSummaryDwellSec =
    snap.summaryDwellCount > 0
      ? Math.round(snap.summaryDwellTotalMs / snap.summaryDwellCount / 100) / 10
      : 0;
  return {
    activeDaysTotal,
    totalOpens: Object.values(snap.dailyOpens).reduce((a, b) => a + b, 0),
    unitsCompleted: snap.unitsCompleted,
    avgSummaryDwellSec,
    tasksCompleted: snap.tasksCompleted,
    cosmeticsBought: snap.cosmeticsBought,
    petFedCount: snap.petFedCount,
    interactiveModesCompleted: snap.interactiveModesCompleted,
  };
}
