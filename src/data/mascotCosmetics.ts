import type { Grade } from '../types/quiz.ts';

export type CosmeticSlot = 'hat' | 'glasses' | 'outfit' | 'backdrop';

export type CosmeticPerkId =
  | 'chest_bonus_15'
  | 'heal_on_clear_1'
  | 'extra_hint_1'
  | 'speed_grace_2s'
  | 'ult_mult_2_2'
  | 'ult_bonus_coin_5';

export interface CosmeticPerk {
  id: CosmeticPerkId;
  label: string;
  description: string;
}

export interface MascotCosmeticItem {
  id: string;
  slot: CosmeticSlot;
  name: string;
  description: string;
  tier: 'common' | 'uncommon' | 'rare';
  price: number;
  accentHex: string;
  emoji: string;
  perk?: CosmeticPerk;
}

export interface MapThemeItem {
  id: string;
  name: string;
  description: string;
  price: number;
  tier: 'free' | 'common' | 'rare';
  emoji: string;
  gradientClass: string;
  pathStroke: string;
  nodeBg: string;
  accentText: string;
  recommendedGrade?: Grade;
}

export const MAKEUP_CARD_PRICE = 60;
export const DIRECT_MAKEUP_CHECKIN_PRICE = 50;
export const ANALYSIS_CARD_PRICE = 80;
export const PET_FEED_PRICE = 40;

export const MASCOT_COSMETICS: MascotCosmeticItem[] = [
  // 帽子（50–200 日常款 / 1000+ 稀有款）
  {
    id: 'hat-cap',
    slot: 'hat',
    name: '探險小黃帽',
    description: '國小戶外教學經典款，充滿朝氣。',
    tier: 'common',
    price: 60,
    accentHex: '#facc15',
    emoji: '🧢',
    perk: {
      id: 'chest_bonus_15',
      label: '寶箱事件 +15%',
      description: '戰鬥結束額外觸發寶箱獎勵機率 +15%。',
    },
  },
  {
    id: 'hat-leaf',
    slot: 'hat',
    name: '玉山新芽葉',
    description: '頭頂長出一片翠綠小嫩芽，代表天天進步。',
    tier: 'common',
    price: 90,
    accentHex: '#22c55e',
    emoji: '🌱',
    perk: {
      id: 'heal_on_clear_1',
      label: '過關回 1 心',
      description: '冒險路徑過關時若愛心未滿，自動回復 1 顆愛心。',
    },
  },
  {
    id: 'hat-grad',
    slot: 'hat',
    name: '小小學士帽',
    description: '戴上學士帽，展現滿滿的解題氣勢！',
    tier: 'uncommon',
    price: 180,
    accentHex: '#334155',
    emoji: '🎓',
  },
  {
    id: 'hat-crown',
    slot: 'hat',
    name: '金星王者冠',
    description: '存一週金幣才能擁有的閃耀傳說皇冠！',
    tier: 'rare',
    price: 1200,
    accentHex: '#f59e0b',
    emoji: '👑',
  },

  // 眼鏡
  {
    id: 'glasses-round',
    slot: 'glasses',
    name: '圓框聰明鏡',
    description: '戴上去立刻化身細心審題小偵探。',
    tier: 'common',
    price: 70,
    accentHex: '#475569',
    emoji: '👓',
    perk: {
      id: 'extra_hint_1',
      label: '免費提示 +1',
      description: '每場戰鬥免費提示次數 +1（由 3 次增為 4 次）。',
    },
  },
  {
    id: 'glasses-sun',
    slot: 'glasses',
    name: '海邊墨鏡',
    description: '答對連擊超帥氣的夏日太陽眼鏡。',
    tier: 'uncommon',
    price: 160,
    accentHex: '#0ea5e9',
    emoji: '🕶️',
    perk: {
      id: 'speed_grace_2s',
      label: '限時寬限 +2 秒',
      description: '搶答／限時題型寬限時間額外增加 2 秒。',
    },
  },
  {
    id: 'glasses-star',
    slot: 'glasses',
    name: '星光護目鏡',
    description: '來自太空冒險基地的夢幻星辰護目鏡。',
    tier: 'rare',
    price: 1050,
    accentHex: '#8b5cf6',
    emoji: '✨',
  },

  // 衣服／領巾
  {
    id: 'outfit-scarf',
    slot: 'outfit',
    name: '紅白勇者領巾',
    description: '台灣黑熊的冒險標誌，溫暖又精神。',
    tier: 'common',
    price: 80,
    accentHex: '#ef4444',
    emoji: '🧣',
    perk: {
      id: 'ult_mult_2_2',
      label: '必殺技 2.2x',
      description: '連擊蓄滿的阿福必殺技傷害倍率由 2.0x 提升至 2.2x。',
    },
  },
  {
    id: 'outfit-bowtie',
    slot: 'outfit',
    name: '陽光領結',
    description: '週報表揚與結算領獎時的正式蝴蝶結。',
    tier: 'uncommon',
    price: 150,
    accentHex: '#ec4899',
    emoji: '🎀',
  },
  {
    id: 'outfit-cape',
    slot: 'outfit',
    name: '星河披風',
    description: '唯有恆心不懈的學霸勇者才能收藏的傳說披風！',
    tier: 'rare',
    price: 1400,
    accentHex: '#6366f1',
    emoji: '🦸',
    perk: {
      id: 'ult_bonus_coin_5',
      label: '必殺技 +5 金幣',
      description: '每次觸發阿福連擊必殺技額外獲得 +5 金幣。',
    },
  },

  // 背景
  {
    id: 'backdrop-meadow',
    slot: 'backdrop',
    name: '翠綠山谷',
    description: '微風徐徐的台灣山林背景。',
    tier: 'common',
    price: 50,
    accentHex: '#10b981',
    emoji: '🏞️',
  },
  {
    id: 'backdrop-sky',
    slot: 'backdrop',
    name: '晴空雲海',
    description: '阿里山日出前的清爽藍天。',
    tier: 'common',
    price: 120,
    accentHex: '#38bdf8',
    emoji: '⛅',
  },
  {
    id: 'backdrop-aurora',
    slot: 'backdrop',
    name: '夢幻銀河夜',
    description: '高海拔無光害星空，專為稀有收藏家準備。',
    tier: 'rare',
    price: 1100,
    accentHex: '#7c3aed',
    emoji: '🌌',
  },
];

export const MAP_THEMES: MapThemeItem[] = [
  {
    id: 'theme-grade-auto',
    name: '依年級自動主題',
    description: '一至六年級自動對應森林、海洋、山林、太空、台灣地景與星際城堡。',
    price: 0,
    tier: 'free',
    emoji: '🗺️',
    gradientClass: 'from-emerald-50 via-sky-50 to-amber-50',
    pathStroke: '#0ea5e9',
    nodeBg: 'bg-sky-500',
    accentText: 'text-sky-900',
  },
  {
    id: 'theme-forest',
    name: '奇幻森林',
    description: '溫暖翠綠的林間步道與樹屋營地。',
    price: 100,
    tier: 'common',
    emoji: '🌲',
    gradientClass: 'from-emerald-50 via-lime-50 to-teal-50',
    pathStroke: '#059669',
    nodeBg: 'bg-emerald-600',
    accentText: 'text-emerald-900',
    recommendedGrade: 1,
  },
  {
    id: 'theme-ocean',
    name: '珊瑚海洋',
    description: '清澈蔚藍的海底群島與海龜驛站。',
    price: 140,
    tier: 'common',
    emoji: '🐳',
    gradientClass: 'from-sky-50 via-cyan-50 to-blue-50',
    pathStroke: '#0284c7',
    nodeBg: 'bg-sky-600',
    accentText: 'text-sky-900',
    recommendedGrade: 2,
  },
  {
    id: 'theme-taiwan',
    name: '台灣寶島',
    description: '從玉山、阿里山一路走到太魯閣與墾丁燈塔！',
    price: 200,
    tier: 'common',
    emoji: '🏔️',
    gradientClass: 'from-amber-50 via-orange-50 to-emerald-50',
    pathStroke: '#d97706',
    nodeBg: 'bg-amber-600',
    accentText: 'text-amber-900',
    recommendedGrade: 5,
  },
  {
    id: 'theme-space',
    name: '星際遠航',
    description: '跨越銀河系的知識行星航線。',
    price: 1000,
    tier: 'rare',
    emoji: '🚀',
    gradientClass: 'from-indigo-50 via-violet-50 to-fuchsia-50',
    pathStroke: '#6d28d9',
    nodeBg: 'bg-violet-600',
    accentText: 'text-violet-900',
    recommendedGrade: 4,
  },
];

export function resolveGradeDefaultTheme(grade: Grade): MapThemeItem {
  const byGrade: Record<Grade, { name: string; emoji: string; gradientClass: string; pathStroke: string; nodeBg: string; accentText: string }> = {
    1: { name: '森之國度', emoji: '🌳', gradientClass: 'from-emerald-50 via-lime-50 to-amber-50', pathStroke: '#16a34a', nodeBg: 'bg-emerald-500', accentText: 'text-emerald-900' },
    2: { name: '珊瑚海灣', emoji: '🐢', gradientClass: 'from-cyan-50 via-sky-50 to-blue-50', pathStroke: '#0284c7', nodeBg: 'bg-sky-500', accentText: 'text-sky-900' },
    3: { name: '檜木山林', emoji: '🦌', gradientClass: 'from-teal-50 via-emerald-50 to-stone-50', pathStroke: '#0f766e', nodeBg: 'bg-teal-600', accentText: 'text-teal-900' },
    4: { name: '流星基地', emoji: '🪐', gradientClass: 'from-indigo-50 via-sky-50 to-violet-50', pathStroke: '#4f46e5', nodeBg: 'bg-indigo-600', accentText: 'text-indigo-900' },
    5: { name: '台灣地景', emoji: '⛰️', gradientClass: 'from-amber-50 via-orange-50 to-emerald-50', pathStroke: '#d97706', nodeBg: 'bg-amber-600', accentText: 'text-amber-900' },
    6: { name: '星輝城堡', emoji: '🏰', gradientClass: 'from-violet-50 via-fuchsia-50 to-amber-50', pathStroke: '#7c3aed', nodeBg: 'bg-violet-600', accentText: 'text-violet-900' },
  };
  const base = byGrade[grade] ?? byGrade[5];
  return {
    id: `auto-g${grade}`,
    description: `專屬 ${grade} 年級冒險地圖主題`,
    price: 0,
    tier: 'free',
    ...base,
  };
}

export function getCosmeticById(id?: string): MascotCosmeticItem | undefined {
  if (!id) return undefined;
  return MASCOT_COSMETICS.find((item) => item.id === id);
}

export interface PetStageMeta {
  stage: 'egg' | 'baby' | 'junior' | 'evolved';
  label: string;
  emoji: string;
  minExp: number;
  xpBoostPercent: number;
  hint: string;
  battleSkill: string;
}

export const PET_STAGES: PetStageMeta[] = [
  { stage: 'egg', label: '藍鵲暖暖蛋', emoji: '🥚', minExp: 0, xpBoostPercent: 0, hint: '再餵食 1 次就會破殼喔！', battleSkill: '暖暖陪伴（破殼解鎖護盾）' },
  { stage: 'baby', label: '小藍鵲雛鳥', emoji: '🐣', minExp: 20, xpBoostPercent: 5, hint: '陪你答題，經驗值 +5%', battleSkill: '羽毛護盾：開場 +1 層護盾' },
  { stage: 'junior', label: '展翅藍鵲少年', emoji: '🐦', minExp: 80, xpBoostPercent: 10, hint: '活力滿滿，經驗值 +10%', battleSkill: '藍鵲啄擊：每 4 題自動刪 1 錯項' },
  { stage: 'evolved', label: '守護台灣藍鵲', emoji: '🦚', minExp: 180, xpBoostPercent: 15, hint: '完全體夥伴！經驗值 +15%', battleSkill: '守護破防：Boss 扣 20% 血 & 金幣 +15%' },
];

export function resolvePetStage(exp: number): PetStageMeta {
  let current = PET_STAGES[0];
  for (const s of PET_STAGES) {
    if (exp >= s.minExp) current = s;
  }
  return current;
}
