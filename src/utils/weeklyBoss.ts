export interface WeeklyBossMeta {
  id: string;
  name: string;
  theme: string;
  monsterId: 'slime' | 'mathCube' | 'bookSpirit' | 'parrotKing' | 'treeGuardian' | 'flameDragon';
  campDecoration: string;
  rewardCoins: number;
  hp: number;
}

export const WEEKLY_BOSS_POOL: WeeklyBossMeta[] = [
  {
    id: 'wb-mist-dragon',
    name: '玉山迷霧巨龍',
    theme: '高山雲海',
    monsterId: 'flameDragon',
    campDecoration: '🏔️ 雲海玉山旗幟',
    rewardCoins: 40,
    hp: 200,
  },
  {
    id: 'wb-coral-king',
    name: '澎湖玄武岩魔像',
    theme: '海岸地質',
    monsterId: 'mathCube',
    campDecoration: '🪨 玄武岩營火石座',
    rewardCoins: 40,
    hp: 200,
  },
  {
    id: 'wb-forest-owl',
    name: '阿里山神木守望者',
    theme: '森林生態',
    monsterId: 'treeGuardian',
    campDecoration: '🌲 檜木燈籠串',
    rewardCoins: 40,
    hp: 200,
  },
  {
    id: 'wb-word-phantom',
    name: '圖書館墨水精靈王',
    theme: '閱讀挑戰',
    monsterId: 'bookSpirit',
    campDecoration: '📚 黃金書卷招牌',
    rewardCoins: 40,
    hp: 200,
  },
  {
    id: 'wb-magpie-wind',
    name: '東北季風彩羽王',
    theme: '季風氣候',
    monsterId: 'parrotKing',
    campDecoration: '🪶 藍鵲羽毛風車',
    rewardCoins: 40,
    hp: 200,
  },
  {
    id: 'wb-bubble-slime',
    name: '夜市泡泡史萊姆王',
    theme: '生活趣味',
    monsterId: 'slime',
    campDecoration: '🏮 暖光慶典小燈',
    rewardCoins: 40,
    hp: 200,
  },
];

/**
 * 依 ISO 週次確定性輪替本週世界魔王（零後端、跨裝置一致）。
 */
export function getIsoWeekKey(date: Date = new Date()): {
  key: string;
  weekIndex: number;
} {
  const tmp = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const dayNum = tmp.getUTCDay() || 7;
  tmp.setUTCDate(tmp.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(tmp.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil((((tmp.getTime() - yearStart.getTime()) / 86400000) + 1) / 7);
  return {
    key: `${tmp.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`,
    weekIndex: weekNo,
  };
}

export function getWeeklyWorldBoss(date: Date = new Date()): {
  weekKey: string;
  boss: WeeklyBossMeta;
} {
  const { key, weekIndex } = getIsoWeekKey(date);
  const boss = WEEKLY_BOSS_POOL[(weekIndex - 1) % WEEKLY_BOSS_POOL.length];
  return { weekKey: key, boss };
}
