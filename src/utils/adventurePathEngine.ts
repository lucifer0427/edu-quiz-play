import rawEvents from '../data/adventureEvents.json';
import type {
  AdventureBuffId,
  AdventureEventItem,
  AdventureNode,
  AdventureRunState,
} from '../types/adventure';
import type { Stage } from '../types/quiz';
import { getStageQuestionCount } from './generators/registry';

export const ADVENTURE_EVENTS: AdventureEventItem[] =
  rawEvents as AdventureEventItem[];

function deterministicHash(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i += 1) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

export function getAdventureEventById(
  id?: string,
): AdventureEventItem | undefined {
  if (!id) return undefined;
  return ADVENTURE_EVENTS.find((e) => e.id === id);
}

export interface NodeOutcomePayload {
  cleared?: boolean;
  rewardCoins?: number;
  healHearts?: number;
  grantShield?: number;
  grantBuff?: AdventureBuffId;
  consumeBuff?: AdventureBuffId;
}

/**
 * 依據單元題數動態編排 4–6 格迷霧探險路徑（題庫零重寫，直接切片分配）。
 */
export function generateUnitRun(
  stage: Stage,
  seed?: number,
): AdventureRunState {
  const effectiveSeed = seed ?? deterministicHash(`${stage.id}:${stage.title}`);
  const totalQs = Math.max(4, getStageQuestionCount(stage));
  const eventItem = ADVENTURE_EVENTS[effectiveSeed % ADVENTURE_EVENTS.length];

  const nodes: AdventureNode[] = [];
  if (totalQs <= 5) {
    // 4 格精簡路徑：碑文 → 遭遇戰 → 寶箱/奇遇 → Boss
    const qBattle = Math.max(2, Math.floor(totalQs / 2));
    const qBoss = Math.max(2, totalQs - qBattle);
    nodes.push(
      {
        index: 0,
        type: 'monument',
        label: '遺跡碑文',
        description: '開啟互動微課程，讀完獲得「破防祝福：首擊 2x」。',
        cleared: false,
        unlocked: true,
      },
      {
        index: 1,
        type: 'battle',
        label: '前哨遭遇戰',
        description: `先挑戰 ${qBattle} 題小熱身！`,
        cleared: false,
        unlocked: false,
        questionOffset: 0,
        questionCount: qBattle,
      },
      {
        index: 2,
        type: effectiveSeed % 2 === 0 ? 'puzzle_chest' : 'event',
        label: effectiveSeed % 2 === 0 ? '機關寶箱' : '森林奇遇',
        description:
          effectiveSeed % 2 === 0
            ? '不扣愛心的小機關挑戰，解開領金幣與護盾！'
            : '遇見臺灣生態小故事，選一個好主意領祝福。',
        cleared: false,
        unlocked: false,
        eventId: eventItem.id,
        triviaCardId: eventItem.triviaCardId,
      },
      {
        index: 3,
        type: 'boss',
        label: stage.monsterName,
        description: `最終守護獸決戰（${qBoss} 題）！`,
        cleared: false,
        unlocked: false,
        questionOffset: qBattle,
        questionCount: qBoss,
      },
    );
  } else {
    // 6 格完整路徑：碑文 → 遭遇戰 → 機關寶箱 → 森林奇遇 → 營火休息站 → Boss
    const qBattle = Math.max(2, Math.min(5, Math.floor(totalQs / 2)));
    const qBoss = Math.max(3, totalQs - qBattle);
    nodes.push(
      {
        index: 0,
        type: 'monument',
        label: '遺跡碑文',
        description: '開啟互動微課程，讀完獲得「破防祝福：首擊 2x」。',
        cleared: false,
        unlocked: true,
      },
      {
        index: 1,
        type: 'battle',
        label: '迷霧前哨戰',
        description: `先暖身解決 ${qBattle} 題迷霧小怪！`,
        cleared: false,
        unlocked: false,
        questionOffset: 0,
        questionCount: qBattle,
      },
      {
        index: 2,
        type: 'puzzle_chest',
        label: '機關寶箱',
        description: '不扣愛心的教具解謎，失敗 2 次可改答趣味選擇題！',
        cleared: false,
        unlocked: false,
        triviaCardId: eventItem.triviaCardId,
      },
      {
        index: 3,
        type: 'event',
        label: '生態奇遇',
        description: '遇見臺灣森林或海洋的小任務，獲得祝福或冷知識。',
        cleared: false,
        unlocked: false,
        eventId: eventItem.id,
        triviaCardId: eventItem.triviaCardId,
      },
      {
        index: 4,
        type: 'campfire',
        label: '營火休息站',
        description: '回復 1 顆愛心，或複習 2 題錯題換 2 層護盾。',
        cleared: false,
        unlocked: false,
      },
      {
        index: 5,
        type: 'boss',
        label: stage.monsterName,
        description: `守護獸 Boss 最終決戰（${qBoss} 題）！`,
        cleared: false,
        unlocked: false,
        questionOffset: qBattle,
        questionCount: qBoss,
      },
    );
  }

  return {
    runId: `run-${stage.id}-${effectiveSeed}`,
    stageId: stage.id,
    stageTitle: stage.title,
    seed: effectiveSeed,
    currentNodeIndex: 0,
    nodes,
    hearts: 3,
    maxHearts: 3,
    shield: 0,
    buffs: [],
    coinsEarned: 0,
    startedAt: new Date().toISOString(),
    completed: false,
  };
}

export function applyNodeOutcome(
  run: AdventureRunState,
  nodeIndex: number,
  outcome: NodeOutcomePayload = {},
): AdventureRunState {
  const nextNodes = run.nodes.map((n, idx) => {
    if (idx === nodeIndex && outcome.cleared !== false) {
      return { ...n, cleared: true, unlocked: true };
    }
    if (idx === nodeIndex + 1 && outcome.cleared !== false) {
      return { ...n, unlocked: true };
    }
    return n;
  });

  const buffsSet = new Set(run.buffs);
  if (outcome.grantBuff) buffsSet.add(outcome.grantBuff);
  if (outcome.consumeBuff) buffsSet.delete(outcome.consumeBuff);

  const allCleared = nextNodes.every((n) => n.cleared);
  const nextCurrent =
    outcome.cleared !== false
      ? Math.min(nextNodes.length - 1, nodeIndex + 1)
      : run.currentNodeIndex;

  return {
    ...run,
    nodes: nextNodes,
    currentNodeIndex: nextCurrent,
    hearts: Math.max(
      1,
      Math.min(run.maxHearts, run.hearts + (outcome.healHearts ?? 0)),
    ),
    shield: Math.max(0, Math.min(2, run.shield + (outcome.grantShield ?? 0))),
    buffs: Array.from(buffsSet),
    coinsEarned: run.coinsEarned + (outcome.rewardCoins ?? 0),
    completed: allCleared,
  };
}
