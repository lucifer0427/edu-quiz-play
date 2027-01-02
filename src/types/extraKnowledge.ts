export type ExtraKnowledgeThemeId =
  | 'taiwan-nature'
  | 'life-science-space'
  | 'geography-culture'
  | 'finance-media-safety'
  | 'reading-idiom-story'
  | 'first-aid-disaster-sel';

export type ExtraKnowledgeGradeBand = '1-2' | '3-4' | '5-6';

export type ExtraKnowledgeSourceTier = 'tier1' | 'tier2';

export interface ExtraKnowledgeThemeMeta {
  id: ExtraKnowledgeThemeId;
  title: string;
  shortTitle: string;
  icon: string;
  badgeColor: string;
  description: string;
}

export interface ExtraKnowledgeCard {
  id: string;
  themeId: ExtraKnowledgeThemeId;
  gradeBand: ExtraKnowledgeGradeBand;
  title: string;
  prompt: string;
  options: [string, string] | [string, string, string];
  answerIndex: number;
  explanationStep1: string;
  explanationStep2: string;
  takeaway: string;
  speechText: string;
  sourceTitle: string;
  sourceUrl: string;
  sourceTier: ExtraKnowledgeSourceTier;
  parentPrompt: string;
}

export const EXTRA_KNOWLEDGE_THEMES: ExtraKnowledgeThemeMeta[] = [
  {
    id: 'taiwan-nature',
    title: '臺灣自然生態與環境永續',
    shortTitle: '臺灣生態',
    icon: '🌿',
    badgeColor: 'bg-emerald-100 text-emerald-900 border-emerald-200',
    description: '認識臺灣特有種動植物、森林與海洋保育小秘密。',
  },
  {
    id: 'life-science-space',
    title: '生活科學冷知識與太空天文',
    shortTitle: '科學太空',
    icon: '🔭',
    badgeColor: 'bg-sky-100 text-sky-900 border-sky-200',
    description: '探索身邊有趣的物理現象與浩瀚的太陽系奇觀。',
  },
  {
    id: 'geography-culture',
    title: '臺灣與世界地理文化',
    shortTitle: '地理文化',
    icon: '🗺️',
    badgeColor: 'bg-amber-100 text-amber-900 border-amber-200',
    description: '逛逛臺灣山海小鎮，也環遊世界認識多元文化。',
  },
  {
    id: 'finance-media-safety',
    title: '理財、媒體識讀與防詐',
    shortTitle: '理財識讀',
    icon: '🛡️',
    badgeColor: 'bg-violet-100 text-violet-900 border-violet-200',
    description: '學會聰明存錢、辨識網路假消息與保護個資安全。',
  },
  {
    id: 'reading-idiom-story',
    title: '閱讀素養與成語寓言／名人故事',
    shortTitle: '成語故事',
    icon: '📚',
    badgeColor: 'bg-rose-100 text-rose-900 border-rose-200',
    description: '從有趣典故、寓言與人物故事裡學會思考與表達。',
  },
  {
    id: 'first-aid-disaster-sel',
    title: '生活急救、防災避難與情緒社交',
    shortTitle: '防災情緒',
    icon: '❤️',
    badgeColor: 'bg-orange-100 text-orange-900 border-orange-200',
    description: '掌握地震防災口訣、正確傷口處理與照顧好心情的方法。',
  },
];

export const EXTRA_KNOWLEDGE_THEME_MAP: Record<
  ExtraKnowledgeThemeId,
  ExtraKnowledgeThemeMeta
> = EXTRA_KNOWLEDGE_THEMES.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<ExtraKnowledgeThemeId, ExtraKnowledgeThemeMeta>,
);
