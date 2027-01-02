export type AdventureNodeType =
  | 'monument'
  | 'battle'
  | 'puzzle_chest'
  | 'event'
  | 'campfire'
  | 'boss';

export type AdventureBuffId =
  | 'armor_break_2x'
  | 'bonus_coins_15'
  | 'campfire_shield_2';

export interface AdventureNode {
  index: number;
  type: AdventureNodeType;
  label: string;
  description: string;
  cleared: boolean;
  unlocked: boolean;
  questionOffset?: number;
  questionCount?: number;
  eventId?: string;
  triviaCardId?: string;
}

export interface AdventureRunState {
  runId: string;
  stageId: string;
  stageTitle: string;
  seed: number;
  currentNodeIndex: number;
  nodes: AdventureNode[];
  hearts: number;
  maxHearts: number;
  shield: number;
  buffs: AdventureBuffId[];
  coinsEarned: number;
  startedAt: string;
  completed?: boolean;
}

export interface AdventureEventChoice {
  label: string;
  outcomeText: string;
  rewardCoins?: number;
  healHearts?: number;
  grantShield?: number;
  grantBuff?: AdventureBuffId;
}

export interface AdventureEventItem {
  id: string;
  title: string;
  icon: string;
  prompt: string;
  triviaCardId?: string;
  choices: [AdventureEventChoice, AdventureEventChoice];
}

export interface MiniGameBridgeResult {
  success: boolean;
  score: number;
}
