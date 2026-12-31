import type {
  Grade,
  LocalProfileMeta,
  MonsterId,
  PlayerProgress,
  Question,
  Stage,
} from '../types/quiz.ts';
import { getLocalDateKey } from './dailyStudy.ts';
import {
  createDefaultProgress,
  DEFAULT_PROGRESS,
  normalizeProgress,
  parseImportedProgressJson,
  type ImportProgressResult,
} from './progressImport.ts';

export {
  createDefaultProgress,
  DEFAULT_PROGRESS,
  normalizeProgress,
  parseImportedProgressJson,
  type ImportProgressResult,
};

const STORAGE_KEY = 'edu_quiz_play_progress_v1';
const PROFILES_META_KEY = 'edu_quiz_play_profiles_v1';
export const DEFAULT_PROFILE_ID = 'default';

interface StoredProfileIndex {
  activeProfileId: string;
  profiles: LocalProfileMeta[];
}

function getProfileStorageKey(profileId: string): string {
  return profileId === DEFAULT_PROFILE_ID
    ? STORAGE_KEY
    : `${STORAGE_KEY}__profile_${profileId}`;
}

function loadRawProgressByKey(storageKey: string): PlayerProgress | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(storageKey);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<PlayerProgress>;
    return normalizeProgress(parsed);
  } catch {
    return null;
  }
}

function readProfileIndex(): StoredProfileIndex {
  const defaults = createDefaultProgress();
  if (typeof window === 'undefined') {
    return {
      activeProfileId: DEFAULT_PROFILE_ID,
      profiles: [
        {
          id: DEFAULT_PROFILE_ID,
          nickname: defaults.nickname,
          selectedAvatarId: defaults.selectedAvatarId,
          createdAt: new Date(0).toISOString(),
        },
      ],
    };
  }

  const defaultProgress = loadRawProgressByKey(STORAGE_KEY) ?? defaults;
  const fallbackDefaultMeta: LocalProfileMeta = {
    id: DEFAULT_PROFILE_ID,
    nickname: defaultProgress.nickname,
    selectedAvatarId: defaultProgress.selectedAvatarId,
    defaultGrade: defaultProgress.defaultGrade,
    createdAt: new Date(0).toISOString(),
    lastExportedAt:
      typeof defaultProgress.lastExportedAt === 'string' &&
      !Number.isNaN(Date.parse(defaultProgress.lastExportedAt))
        ? defaultProgress.lastExportedAt
        : undefined,
  };

  try {
    const raw = window.localStorage.getItem(PROFILES_META_KEY);
    if (!raw) {
      return {
        activeProfileId: DEFAULT_PROFILE_ID,
        profiles: [fallbackDefaultMeta],
      };
    }

    const parsed = JSON.parse(raw) as Partial<StoredProfileIndex>;
    const rawProfiles = Array.isArray(parsed.profiles) ? parsed.profiles : [];
    const seen = new Set<string>();
    const validProfiles: LocalProfileMeta[] = [];

    for (const item of rawProfiles) {
      if (
        item &&
        typeof item === 'object' &&
        typeof item.id === 'string' &&
        item.id.trim() !== '' &&
        !seen.has(item.id)
      ) {
        seen.add(item.id);
        validProfiles.push({
          id: item.id,
          nickname:
            typeof item.nickname === 'string' && item.nickname.trim() !== ''
              ? item.nickname.trim()
              : '小勇者',
          selectedAvatarId:
            typeof item.selectedAvatarId === 'string' &&
            item.selectedAvatarId.trim() !== ''
              ? item.selectedAvatarId
              : 'hero-knight',
          defaultGrade:
            typeof item.defaultGrade === 'number' &&
            Number.isInteger(item.defaultGrade) &&
            item.defaultGrade >= 1 &&
            item.defaultGrade <= 6
              ? (item.defaultGrade as Grade)
              : undefined,
          createdAt:
            typeof item.createdAt === 'string'
              ? item.createdAt
              : new Date().toISOString(),
          lastExportedAt:
            typeof item.lastExportedAt === 'string' &&
            !Number.isNaN(Date.parse(item.lastExportedAt))
              ? item.lastExportedAt
              : undefined,
        });
      }
    }

    if (!seen.has(DEFAULT_PROFILE_ID)) {
      validProfiles.unshift(fallbackDefaultMeta);
    }

    const activeProfileId =
      typeof parsed.activeProfileId === 'string' &&
      validProfiles.some((p) => p.id === parsed.activeProfileId)
        ? parsed.activeProfileId
        : DEFAULT_PROFILE_ID;

    return {
      activeProfileId,
      profiles: validProfiles,
    };
  } catch {
    return {
      activeProfileId: DEFAULT_PROFILE_ID,
      profiles: [fallbackDefaultMeta],
    };
  }
}

function writeProfileIndex(index: StoredProfileIndex): boolean {
  if (typeof window === 'undefined') return true;
  try {
    window.localStorage.setItem(PROFILES_META_KEY, JSON.stringify(index));
    return true;
  } catch {
    return false;
  }
}

export function listProfiles(): LocalProfileMeta[] {
  return readProfileIndex().profiles;
}

export function getActiveProfileId(): string {
  return readProfileIndex().activeProfileId;
}

export function loadProgress(profileId?: string): PlayerProgress {
  if (typeof window === 'undefined') return createDefaultProgress();
  const targetId = profileId ?? getActiveProfileId();
  return (
    loadRawProgressByKey(getProfileStorageKey(targetId)) ??
    createDefaultProgress()
  );
}

export function saveProgress(
  progress: PlayerProgress,
  profileId?: string,
): boolean {
  if (typeof window === 'undefined') return true;
  const targetId = profileId ?? getActiveProfileId();
  const storageKey = getProfileStorageKey(targetId);
  try {
    window.localStorage.setItem(storageKey, JSON.stringify(progress));
    return true;
  } catch {
    // Fallback: prune resolved wrongQuestionSnapshots and old mockExamHistory to fit quota
    try {
      const wrongSet = new Set(progress.wrongQuestionIds);
      const compactSnapshots: Record<string, Question> = {};
      for (const [id, snap] of Object.entries(
        progress.wrongQuestionSnapshots ?? {},
      )) {
        if (wrongSet.has(id)) compactSnapshots[id] = snap;
      }
      const compact: PlayerProgress = {
        ...progress,
        wrongQuestionSnapshots: compactSnapshots,
        mockExamHistory: progress.mockExamHistory?.slice(0, 10),
      };
      window.localStorage.setItem(storageKey, JSON.stringify(compact));
      return true;
    } catch {
      return false;
    }
  }
}

export function syncActiveProfileMeta(
  progress: PlayerProgress,
  profileId?: string,
): LocalProfileMeta[] {
  const index = readProfileIndex();
  const targetId = profileId ?? index.activeProfileId;
  const nextProfiles = index.profiles.map((profile) =>
    profile.id === targetId
      ? {
          ...profile,
          nickname: progress.nickname,
          selectedAvatarId: progress.selectedAvatarId,
          defaultGrade: progress.defaultGrade,
          lastExportedAt: progress.lastExportedAt ?? profile.lastExportedAt,
        }
      : profile,
  );
  writeProfileIndex({
    activeProfileId: index.activeProfileId,
    profiles: nextProfiles,
  });
  return nextProfiles;
}

export const BACKUP_REMINDER_MIN_ANSWERED = 30;
export const BACKUP_REMINDER_INTERVAL_DAYS = 7;
export const BACKUP_REMINDER_QUESTIONS = 50;

export function markProfileExported(
  profileId?: string,
  exportedAt: string = new Date().toISOString(),
): { exportedAt: string; profiles: LocalProfileMeta[] } {
  const index = readProfileIndex();
  const targetId = profileId ?? index.activeProfileId;
  const nextProfiles = index.profiles.map((profile) =>
    profile.id === targetId
      ? {
          ...profile,
          lastExportedAt: exportedAt,
        }
      : profile,
  );
  writeProfileIndex({
    activeProfileId: index.activeProfileId,
    profiles: nextProfiles,
  });
  return { exportedAt, profiles: nextProfiles };
}

export function getBackupReminderStatus(
  progress: PlayerProgress,
  profileMeta?: Pick<LocalProfileMeta, 'lastExportedAt'>,
  now: Date = new Date(),
): {
  shouldRemind: boolean;
  daysSinceExport: number | null;
  lastExportedAt?: string;
  answeredSinceBackup: number;
  message: string;
} {
  const candidates = [progress.lastExportedAt, profileMeta?.lastExportedAt].filter(
    (ts): ts is string => typeof ts === 'string' && !Number.isNaN(Date.parse(ts)),
  );
  const latestExport = candidates.sort((a, b) => Date.parse(b) - Date.parse(a))[0];
  const daysSinceExport = latestExport
    ? Math.max(0, Math.floor((now.getTime() - Date.parse(latestExport)) / 86_400_000))
    : null;
  const answeredSinceBackup =
    typeof progress.answeredSinceBackup === 'number' &&
    Number.isFinite(progress.answeredSinceBackup) &&
    progress.answeredSinceBackup >= 0
      ? Math.floor(progress.answeredSinceBackup)
      : daysSinceExport === null
        ? Math.max(0, progress.totalAnswered ?? 0)
        : 0;

  if (
    (progress.totalAnswered ?? 0) <= BACKUP_REMINDER_MIN_ANSWERED &&
    answeredSinceBackup < BACKUP_REMINDER_QUESTIONS
  ) {
    return {
      shouldRemind: false,
      daysSinceExport,
      lastExportedAt: latestExport,
      answeredSinceBackup,
      message: '',
    };
  }

  const overDays =
    daysSinceExport !== null && daysSinceExport >= BACKUP_REMINDER_INTERVAL_DAYS;
  const overQuestions = answeredSinceBackup >= BACKUP_REMINDER_QUESTIONS;
  const shouldRemind = daysSinceExport === null || overDays || overQuestions;

  let message = '';
  if (shouldRemind) {
    if (daysSinceExport === null) {
      message = `已累積作答 ${answeredSinceBackup} 題且尚未備份，建議 3 秒匯出備份以防清除快取遺失紀錄。`;
    } else if (overQuestions && overDays) {
      message = `距上次備份已過 ${daysSinceExport} 天並新增 ${answeredSinceBackup} 題紀錄，建議 3 秒匯出備份。`;
    } else if (overQuestions) {
      message = `距上次備份已新增 ${answeredSinceBackup} 題紀錄，建議 3 秒匯出備份。`;
    } else {
      message = `距上次備份已超過 ${daysSinceExport} 天，建議 3 秒匯出備份。`;
    }
  }

  return {
    shouldRemind,
    daysSinceExport,
    lastExportedAt: latestExport,
    answeredSinceBackup,
    message,
  };
}

export function switchProfile(profileId: string): {
  activeProfileId: string;
  progress: PlayerProgress;
  profiles: LocalProfileMeta[];
} {
  const index = readProfileIndex();
  const targetExists = index.profiles.some((p) => p.id === profileId);
  const nextId = targetExists ? profileId : DEFAULT_PROFILE_ID;
  writeProfileIndex({
    activeProfileId: nextId,
    profiles: index.profiles,
  });
  const loaded = loadProgress(nextId);
  const meta = index.profiles.find((p) => p.id === nextId);
  const effectiveGrade = loaded.defaultGrade ?? meta?.defaultGrade;
  const adjusted: PlayerProgress = {
    ...loaded,
    defaultGrade: effectiveGrade,
    selectedGrade: loaded.selectedGrade ?? effectiveGrade ?? 5,
    autoReadQuestion:
      loaded.autoReadQuestion !== undefined
        ? loaded.autoReadQuestion
        : effectiveGrade !== undefined && effectiveGrade <= 2,
  };
  return {
    activeProfileId: nextId,
    progress: adjusted,
    profiles: index.profiles,
  };
}

export function createProfile(
  nickname: string,
  defaultGrade?: Grade,
): {
  activeProfileId: string;
  progress: PlayerProgress;
  profiles: LocalProfileMeta[];
} {
  const cleanName = nickname.trim().slice(0, 20) || '新勇者';
  const index = readProfileIndex();
  const id = `p-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
  const grade = defaultGrade ?? 5;
  const newProgress: PlayerProgress = {
    ...createDefaultProgress(),
    nickname: cleanName,
    defaultGrade,
    selectedGrade: grade,
    autoReadQuestion: grade <= 2,
  };
  const newMeta: LocalProfileMeta = {
    id,
    nickname: cleanName,
    selectedAvatarId: newProgress.selectedAvatarId,
    defaultGrade,
    createdAt: new Date().toISOString(),
  };
  const nextProfiles = [...index.profiles, newMeta];
  saveProgress(newProgress, id);
  writeProfileIndex({
    activeProfileId: id,
    profiles: nextProfiles,
  });
  return {
    activeProfileId: id,
    progress: newProgress,
    profiles: nextProfiles,
  };
}

export function deleteProfile(profileId: string): {
  activeProfileId: string;
  progress: PlayerProgress;
  profiles: LocalProfileMeta[];
} {
  const index = readProfileIndex();
  if (profileId === DEFAULT_PROFILE_ID) {
    return {
      activeProfileId: index.activeProfileId,
      progress: loadProgress(index.activeProfileId),
      profiles: index.profiles,
    };
  }

  if (typeof window !== 'undefined') {
    try {
      window.localStorage.removeItem(getProfileStorageKey(profileId));
    } catch {
      // Ignore storage error
    }
  }

  const nextProfiles = index.profiles.filter((p) => p.id !== profileId);
  const nextActiveId =
    index.activeProfileId === profileId
      ? DEFAULT_PROFILE_ID
      : index.activeProfileId;

  writeProfileIndex({
    activeProfileId: nextActiveId,
    profiles: nextProfiles,
  });

  return {
    activeProfileId: nextActiveId,
    progress: loadProgress(nextActiveId),
    profiles: nextProfiles,
  };
}

const LEVEL_TITLES = [
  '見習小勇者',
  '好奇探索家',
  '解謎小騎士',
  '星光魔法師',
  '智慧小導師',
  '知識傳說王',
];

export function getLevelFromXp(xp: number): {
  level: number;
  currentLevelXp: number;
  nextLevelXp: number;
  progressPercent: number;
  title: string;
} {
  let level = 1;
  let remaining = Math.max(0, xp);
  let needed = 100;

  while (remaining >= needed) {
    remaining -= needed;
    level++;
    needed = 100 + (level - 1) * 50;
  }

  const titleIndex = Math.min(level - 1, LEVEL_TITLES.length - 1);
  return {
    level,
    currentLevelXp: remaining,
    nextLevelXp: needed,
    progressPercent: Math.min(100, Math.round((remaining / needed) * 100)),
    title: LEVEL_TITLES[titleIndex],
  };
}

export function exportProgressJson(progress: PlayerProgress): string {
  const exportedAt = new Date().toISOString();
  const levelInfo = getLevelFromXp(progress.xp);
  const accuracy =
    progress.totalAnswered > 0
      ? Math.round((progress.totalCorrect / progress.totalAnswered) * 100)
      : 0;

  const payload = {
    exportedAt,
    app: '知識大冒險 EduQuiz Play',
    summary: {
      nickname: progress.nickname,
      level: levelInfo.level,
      title: levelInfo.title,
      xp: progress.xp,
      coins: progress.coins,
      accuracyPercent: accuracy,
      totalCorrect: progress.totalCorrect,
      totalAnswered: progress.totalAnswered,
      wrongCount: progress.wrongQuestionIds.length,
    },
    progress: {
      ...progress,
      lastExportedAt: exportedAt,
      answeredSinceBackup: 0,
    },
  };

  const blob = new Blob([JSON.stringify(payload, null, 2)], {
    type: 'application/json;charset=utf-8',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  const dateStr = getLocalDateKey();
  link.href = url;
  link.download = `edu-quiz-record-${dateStr}.json`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  return exportedAt;
}

const VALID_SHARED_MONSTERS = new Set<MonsterId>([
  'slime',
  'mathCube',
  'bookSpirit',
  'parrotKing',
  'treeGuardian',
  'flameDragon',
]);

function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary)
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/g, '');
}

function base64UrlToBytes(base64Url: string): Uint8Array {
  const padded = base64Url.replace(/-/g, '+').replace(/_/g, '/');
  const padLen = (4 - (padded.length % 4)) % 4;
  const binary = atob(padded + '='.repeat(padLen));
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

export function encodeCustomStageToHash(stage: Stage): string {
  const json = JSON.stringify(stage);
  const bytes = new TextEncoder().encode(json);
  return `quiz=${bytesToBase64Url(bytes)}`;
}

export function decodeCustomStageFromHash(hash: string): Stage | null {
  try {
    const clean = hash.replace(/^#/, '');
    const prefix = 'quiz=';
    const idx = clean.indexOf(prefix);
    if (idx === -1) return null;
    const encoded = clean.slice(idx + prefix.length).split('&')[0];
    if (!encoded) return null;
    const bytes = base64UrlToBytes(encoded);
    const json = new TextDecoder().decode(bytes);
    const parsed = JSON.parse(json) as Partial<Stage>;
    if (
      !parsed ||
      typeof parsed.title !== 'string' ||
      parsed.title.trim() === '' ||
      !Array.isArray(parsed.questions) ||
      parsed.questions.length === 0
    ) {
      return null;
    }

    const validQuestions: Question[] = parsed.questions
      .filter((q): q is Stage['questions'][number] => {
        if (!q || typeof q !== 'object' || Array.isArray(q)) return false;
        if (typeof q.prompt !== 'string' || q.prompt.trim() === '') return false;
        if (!Array.isArray(q.options) || q.options.length !== 4) return false;
        const trimmed = q.options.map((opt) =>
          typeof opt === 'string' ? opt.trim() : '',
        );
        if (trimmed.some((opt) => opt === '') || new Set(trimmed).size !== 4) {
          return false;
        }
        if (
          typeof q.answerIndex !== 'number' ||
          !Number.isInteger(q.answerIndex) ||
          q.answerIndex < 0 ||
          q.answerIndex > 3
        ) {
          return false;
        }
        return true;
      })
      .map((q, qIdx) => {
        const opts: [string, string, string, string] = [
          q.options[0].trim(),
          q.options[1].trim(),
          q.options[2].trim(),
          q.options[3].trim(),
        ];
        const safeQ: Question = {
          id:
            typeof q.id === 'string' && q.id.trim() !== ''
              ? `shared-q-${q.id.trim().replace(/[^a-zA-Z0-9_-]/g, '') || qIdx + 1}`
              : `shared-q-${qIdx + 1}`,
          prompt: q.prompt.trim(),
          options: opts,
          answerIndex: q.answerIndex,
          explanation:
            typeof q.explanation === 'string' && q.explanation.trim() !== ''
              ? q.explanation.trim()
              : `正確答案是「${opts[q.answerIndex]}」。`,
          speechText:
            typeof q.speechText === 'string' && q.speechText.trim() !== ''
              ? q.speechText.trim()
              : q.prompt.trim(),
          speechLang: q.speechLang === 'en-US' ? 'en-US' : 'zh-TW',
        };
        if (typeof q.hint === 'string' && q.hint.trim() !== '') {
          safeQ.hint = q.hint.trim();
        }
        return safeQ;
      });

    if (validQuestions.length === 0) return null;

    const rawId =
      typeof parsed.id === 'string' && parsed.id.trim() !== ''
        ? parsed.id.trim().replace(/[^a-zA-Z0-9_-]/g, '')
        : `${Date.now()}`;
    const safeId = rawId.startsWith('shared-') ? rawId : `shared-${rawId}`;

    const monsterId: MonsterId =
      typeof parsed.monsterId === 'string' &&
      VALID_SHARED_MONSTERS.has(parsed.monsterId as MonsterId)
        ? (parsed.monsterId as MonsterId)
        : 'slime';
    const monsterName =
      typeof parsed.monsterName === 'string' && parsed.monsterName.trim() !== ''
        ? parsed.monsterName.trim().slice(0, 30)
        : '自訂題庫史萊姆';

    return {
      id: safeId,
      subjectId: 'custom',
      title: parsed.title.trim().slice(0, 60),
      description:
        typeof parsed.description === 'string' && parsed.description.trim() !== ''
          ? parsed.description.trim()
          : '老師分享的自訂測驗關卡',
      difficulty:
        parsed.difficulty === 'medium' || parsed.difficulty === 'hard'
          ? parsed.difficulty
          : 'easy',
      monsterId,
      monsterName,
      monsterHp: validQuestions.length * 25,
      questions: validQuestions,
    };
  } catch {
    return null;
  }
}
