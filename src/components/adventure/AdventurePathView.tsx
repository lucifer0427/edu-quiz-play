import { useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  Compass,
  Flame,
  Gift,
  Heart,
  Lock,
  Shield,
  Sparkles,
  Swords,
} from 'lucide-react';
import type {
  AdventureEventItem,
  AdventureNode,
  AdventureRunState,
} from '../../types/adventure';
import type { Stage } from '../../types/quiz';
import {
  applyNodeOutcome,
  getAdventureEventById,
} from '../../utils/adventurePathEngine';
import { playCorrect, playTap } from '../../utils/sound';
import { MascotCompanion } from '../MascotCompanion';
import { RubyText } from '../RubyText';
import { MiniGameBridgeModal } from './MiniGameBridgeModal';

interface AdventurePathViewProps {
  stage: Stage;
  run: AdventureRunState;
  dueWrongCount: number;
  showZhuyin?: boolean;
  onUpdateRun: (nextRun: AdventureRunState, rewardCoinsDelta?: number) => void;
  onOpenMonumentLesson: () => void;
  onLaunchNodeBattle: (node: AdventureNode) => void;
  onOpenWrongReviewForCampfire: () => void;
  onExit: () => void;
}

function getNodeMeta(type: AdventureNode['type']) {
  switch (type) {
    case 'monument':
      return { icon: BookOpen, badge: '遺跡碑文', tone: 'border-sky-300 bg-sky-50 text-sky-900' };
    case 'battle':
      return { icon: Swords, badge: '遭遇戰', tone: 'border-amber-300 bg-amber-50 text-amber-950' };
    case 'puzzle_chest':
      return { icon: Gift, badge: '機關寶箱', tone: 'border-emerald-300 bg-emerald-50 text-emerald-900' };
    case 'event':
      return { icon: Compass, badge: '生態奇遇', tone: 'border-violet-300 bg-violet-50 text-violet-900' };
    case 'campfire':
      return { icon: Flame, badge: '營火休息', tone: 'border-orange-300 bg-orange-50 text-orange-950' };
    case 'boss':
      return { icon: Swords, badge: '守護獸決戰', tone: 'border-rose-300 bg-rose-50 text-rose-900' };
  }
}

export function AdventurePathView({
  stage,
  run,
  dueWrongCount,
  showZhuyin = false,
  onUpdateRun,
  onOpenMonumentLesson,
  onLaunchNodeBattle,
  onOpenWrongReviewForCampfire,
  onExit,
}: AdventurePathViewProps) {
  const [activeChestNode, setActiveChestNode] = useState<AdventureNode | null>(null);
  const [activeEventNode, setActiveEventNode] = useState<{
    node: AdventureNode;
    event: AdventureEventItem;
  } | null>(null);
  const [activeCampfireNode, setActiveCampfireNode] = useState<AdventureNode | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 3200);
  };

  const handleNodeClick = (node: AdventureNode) => {
    if (!node.unlocked || node.cleared) return;
    playTap();
    if (node.type === 'monument') {
      onOpenMonumentLesson();
      const next = applyNodeOutcome(run, node.index, {
        grantBuff: 'armor_break_2x',
      });
      onUpdateRun(next, 0);
      showToast('已解鎖遺跡碑文！獲得「破防祝福：首擊 2x」。');
      return;
    }
    if (node.type === 'battle' || node.type === 'boss') {
      onLaunchNodeBattle(node);
      return;
    }
    if (node.type === 'puzzle_chest') {
      setActiveChestNode(node);
      return;
    }
    if (node.type === 'event') {
      const ev = getAdventureEventById(node.eventId);
      if (ev) {
        setActiveEventNode({ node, event: ev });
      } else {
        const next = applyNodeOutcome(run, node.index, { rewardCoins: 10 });
        onUpdateRun(next, 10);
      }
      return;
    }
    if (node.type === 'campfire') {
      setActiveCampfireNode(node);
    }
  };

  const clearedCount = run.nodes.filter((n) => n.cleared).length;

  return (
    <div className="mx-auto max-w-4xl space-y-5 px-4 py-5">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--border-subtle,#e5e0d5)] bg-white p-4 shadow-xs">
        <button
          type="button"
          onClick={() => {
            playTap();
            onExit();
          }}
          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-slate-100 px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-200"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>保存並返回</span>
        </button>

        <div className="flex flex-wrap items-center gap-2 text-xs font-black">
          <span className="inline-flex items-center gap-1 rounded-xl bg-rose-50 px-2.5 py-1.5 text-rose-700">
            <Heart className="h-3.5 w-3.5 fill-rose-500 text-rose-500" />
            {run.hearts}/{run.maxHearts}
          </span>
          <span className="inline-flex items-center gap-1 rounded-xl bg-sky-50 px-2.5 py-1.5 text-sky-800">
            <Shield className="h-3.5 w-3.5" />
            護盾 {run.shield}
          </span>
          {run.buffs.includes('armor_break_2x') && (
            <span className="inline-flex items-center gap-1 rounded-xl bg-amber-100 px-2.5 py-1.5 text-amber-900">
              <Sparkles className="h-3.5 w-3.5" />
              破防祝福 2x
            </span>
          )}
          <span className="rounded-xl bg-emerald-50 px-2.5 py-1.5 text-emerald-800">
            進度 {clearedCount}/{run.nodes.length}
          </span>
        </div>
      </div>

      <section className="rounded-3xl border-2 border-emerald-200 bg-gradient-to-br from-emerald-50 via-white to-amber-50 p-5 shadow-sm sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-black text-emerald-900">
              <Compass className="h-3.5 w-3.5" />
              單元迷霧探險路徑
            </span>
            <h2 className="mt-1.5 text-xl font-black text-slate-900 sm:text-2xl">
              {stage.title}
            </h2>
          </div>
          <div className="flex items-center gap-2">
            <MascotCompanion
              state={run.completed ? 'victory' : 'idle'}
              size={64}
            />
          </div>
        </div>

        {toast && (
          <div
            role="status"
            className="mt-3 rounded-2xl border border-amber-300 bg-amber-50 px-4 py-2 text-xs font-black text-amber-950"
          >
            {toast}
          </div>
        )}

        <div className="mt-5 space-y-3">
          {run.nodes.map((node) => {
            const meta = getNodeMeta(node.type);
            const Icon = meta.icon;
            const isCurrent = node.unlocked && !node.cleared;
            return (
              <button
                key={node.index}
                type="button"
                disabled={!node.unlocked || node.cleared}
                onClick={() => handleNodeClick(node)}
                className={`flex min-h-[72px] w-full items-center justify-between gap-4 rounded-2xl border-2 p-4 text-left transition motion-safe:duration-300 ${
                  node.cleared
                    ? 'border-emerald-200 bg-emerald-50/70 opacity-80'
                    : isCurrent
                      ? `${meta.tone} shadow-sm hover:-translate-y-0.5 hover:shadow-md`
                      : 'border-dashed border-slate-200 bg-slate-100/70 text-slate-400'
                }`}
              >
                <div className="flex min-w-0 items-center gap-3.5">
                  <span
                    className={`inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ${
                      node.cleared
                        ? 'bg-emerald-500 text-white'
                        : node.unlocked
                          ? 'bg-white shadow-xs'
                          : 'bg-slate-200 text-slate-400'
                    }`}
                  >
                    {node.cleared ? (
                      <CheckCircle2 className="h-5 w-5" />
                    ) : node.unlocked ? (
                      <Icon className="h-5 w-5" />
                    ) : (
                      <Lock className="h-4 w-4" />
                    )}
                  </span>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-black opacity-80">
                        第 {node.index + 1} 格 · {meta.badge}
                      </span>
                      {node.cleared && (
                        <span className="rounded-md bg-emerald-200 px-2 py-0.5 text-xs font-black text-emerald-900">
                          已完成
                        </span>
                      )}
                    </div>
                    <div className="text-base font-black">
                      {node.unlocked ? node.label : '迷霧籠罩中…'}
                    </div>
                    <p className="text-xs font-semibold opacity-80">
                      {node.unlocked
                        ? node.description
                        : '完成前一格即可驅散迷霧'}
                    </p>
                  </div>
                </div>
                {isCurrent && (
                  <span className="shrink-0 rounded-xl bg-slate-900 px-3 py-2 text-xs font-black text-white">
                    出發 →
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {run.completed && (
          <div className="mt-5 rounded-2xl border-2 border-emerald-300 bg-emerald-100/80 p-4 text-center">
            <p className="text-base font-black text-emerald-950">
              🎉 恭喜完成「{stage.title}」探險路徑！累計獲得 +{run.coinsEarned} 金幣
            </p>
            <button
              type="button"
              onClick={() => {
                playTap();
                onExit();
              }}
              className="mt-3 min-h-[44px] rounded-xl bg-emerald-700 px-5 py-2.5 text-sm font-black text-white hover:bg-emerald-800"
            >
              返回地圖領取榮耀
            </button>
          </div>
        )}
      </section>

      <MiniGameBridgeModal
        open={Boolean(activeChestNode)}
        stage={stage}
        triviaCardId={activeChestNode?.triviaCardId}
        showZhuyin={showZhuyin}
        onClose={() => setActiveChestNode(null)}
        onResult={(result) => {
          if (result.success && activeChestNode) {
            const coins = result.score >= 100 ? 15 : 10;
            const next = applyNodeOutcome(run, activeChestNode.index, {
              rewardCoins: coins,
              grantShield: 1,
            });
            onUpdateRun(next, coins);
            showToast(`寶箱開啟！獲得 +${coins} 金幣與 1 層護盾！`);
          }
          setActiveChestNode(null);
        }}
      />

      {activeEventNode && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="森林奇遇事件"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
        >
          <div className="w-full max-w-md space-y-4 rounded-3xl border-2 border-violet-300 bg-white p-5 shadow-xl">
            <div className="flex items-center gap-2.5">
              <span className="text-3xl">{activeEventNode.event.icon}</span>
              <div>
                <p className="text-xs font-black text-violet-700">生態奇遇事件</p>
                <h3 className="text-lg font-black text-slate-900">
                  {activeEventNode.event.title}
                </h3>
              </div>
            </div>
            <p className={`text-sm font-bold text-slate-700 ${showZhuyin ? 'leading-[2.15]' : 'leading-relaxed'}`}>
              <RubyText text={activeEventNode.event.prompt} enabled={showZhuyin} />
            </p>
            <div className="space-y-2.5">
              {activeEventNode.event.choices.map((choice) => (
                <button
                  key={choice.label}
                  type="button"
                  onClick={() => {
                    playCorrect();
                    const next = applyNodeOutcome(run, activeEventNode.node.index, {
                      rewardCoins: choice.rewardCoins,
                      healHearts: choice.healHearts,
                      grantShield: choice.grantShield,
                      grantBuff: choice.grantBuff,
                    });
                    onUpdateRun(next, choice.rewardCoins ?? 0);
                    setActiveEventNode(null);
                    showToast(choice.outcomeText);
                  }}
                  className="min-h-[48px] w-full rounded-2xl border-2 border-violet-200 bg-violet-50/50 px-4 py-3 text-left text-sm font-black text-slate-800 transition hover:border-violet-400 hover:bg-violet-50"
                >
                  {choice.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {activeCampfireNode && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="營火休息站"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
        >
          <div className="w-full max-w-md space-y-4 rounded-3xl border-2 border-orange-300 bg-white p-5 shadow-xl">
            <div className="flex items-center gap-2.5">
              <span className="inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-orange-100 text-orange-700">
                <Flame className="h-5 w-5" />
              </span>
              <div>
                <p className="text-xs font-black text-orange-700">營火休息站</p>
                <h3 className="text-lg font-black text-slate-900">
                  在決戰前先補滿體力吧！
                </h3>
              </div>
            </div>
            <div className="space-y-2.5">
              <button
                type="button"
                onClick={() => {
                  playCorrect();
                  const next = applyNodeOutcome(run, activeCampfireNode.index, {
                    healHearts: 1,
                  });
                  onUpdateRun(next, 0);
                  setActiveCampfireNode(null);
                  showToast('暖暖營火回復了 1 顆愛心！');
                }}
                className="flex min-h-[52px] w-full items-center gap-3 rounded-2xl border-2 border-rose-200 bg-rose-50 px-4 py-3 text-left text-sm font-black text-rose-900 hover:border-rose-400"
              >
                <Heart className="h-5 w-5 fill-rose-500 text-rose-500" />
                <span>喝杯熱可可，回復 1 顆愛心</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  playCorrect();
                  const next = applyNodeOutcome(run, activeCampfireNode.index, {
                    grantShield: 2,
                    grantBuff: 'campfire_shield_2',
                  });
                  onUpdateRun(next, 0);
                  setActiveCampfireNode(null);
                  if (dueWrongCount > 0) {
                    onOpenWrongReviewForCampfire();
                  } else {
                    showToast('已溫習完成！獲得 2 層營火護盾迎戰 Boss！');
                  }
                }}
                className="flex min-h-[52px] w-full items-center gap-3 rounded-2xl border-2 border-sky-200 bg-sky-50 px-4 py-3 text-left text-sm font-black text-sky-900 hover:border-sky-400"
              >
                <Shield className="h-5 w-5 text-sky-600" />
                <span>
                  {dueWrongCount > 0
                    ? `複習 2 題到期錯題，換 2 層護盾`
                    : '靜心整理筆記，直接領 2 層護盾'}
                </span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
