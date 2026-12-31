import { Lock, Shield, Sparkles, X } from 'lucide-react';
import { useEffect } from 'react';
import type { PlayerProgress, Stage } from '../../types/quiz';
import { playTap } from '../../utils/sound';
import { MascotCompanion } from '../MascotCompanion';
import { RubyText } from '../RubyText';

interface StoryPanel {
  id: string;
  chapter: number;
  title: string;
  text: string;
  emoji: string;
  requiredCleared: number;
  bgClass: string;
}

const GRADE1_STORY_PANELS: StoryPanel[] = [
  {
    id: 'g1-story-1',
    chapter: 1,
    title: '出發！森林小背包',
    text: '黑熊阿福背好小背包，準備去森林學注音和數數！',
    emoji: '🎒',
    requiredCleared: 0,
    bgClass: 'from-emerald-50 to-lime-50 border-emerald-200',
  },
  {
    id: 'g1-story-2',
    chapter: 2,
    title: '遇見會唱歌的溪水',
    text: '過了小橋後，小熊數一數橋邊有幾隻彩色的蝴蝶。',
    emoji: '🦋',
    requiredCleared: 1,
    bgClass: 'from-sky-50 to-cyan-50 border-sky-200',
  },
  {
    id: 'g1-story-3',
    chapter: 3,
    title: '點亮樹洞小燈籠',
    text: '每學會一個生字，樹洞裡的小燈籠就會亮起來喔！',
    emoji: '🏮',
    requiredCleared: 2,
    bgClass: 'from-amber-50 to-yellow-50 border-amber-200',
  },
  {
    id: 'g1-story-4',
    chapter: 4,
    title: '森林小隊長大挑戰',
    text: '恭喜來到章節終點！一起挑戰綜合小魔王拿皇冠吧！',
    emoji: '👑',
    requiredCleared: 3,
    bgClass: 'from-violet-50 to-fuchsia-50 border-violet-200',
  },
];

interface Grade1StoryModalProps {
  open: boolean;
  progress: PlayerProgress;
  bossStage?: Stage | null;
  onClose: () => void;
  onStartBoss?: (stage: Stage) => void;
}

export function Grade1StoryModal({
  open,
  progress,
  bossStage,
  onClose,
  onStartBoss,
}: Grade1StoryModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const clearedG1Count = Object.entries(progress.stageStars ?? {}).filter(
    ([id, stars]) => stars > 0 && /^\d+-s[12]-g1-/.test(id),
  ).length;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="一年級森林冒險故事"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          playTap();
          onClose();
        }
      }}
    >
      <div className="max-h-[88vh] w-full max-w-2xl overflow-y-auto rounded-3xl border-2 border-amber-300 bg-white p-5 shadow-2xl sm:p-6">
        <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2.5">
            <MascotCompanion
              state="correct"
              size={48}
              cosmetics={progress.equippedCosmetics}
              focusMode={progress.focusMode}
            />
            <div>
              <h2 className="text-lg font-black text-slate-800 sm:text-xl">
                <RubyText text="一年級森林冒險漫畫" enabled />
              </h2>
              <p className="text-xs font-bold text-slate-500">
                已完成 {clearedG1Count} 個一年級單元（每過 1 關解鎖 1 格故事，可隨時回看）
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              playTap();
              onClose();
            }}
            aria-label="關閉冒險故事"
            className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl bg-slate-100 text-slate-600 hover:bg-slate-200"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {GRADE1_STORY_PANELS.map((panel) => {
            const unlocked = clearedG1Count >= panel.requiredCleared;
            return (
              <div
                key={panel.id}
                className={`rounded-2xl border-2 bg-gradient-to-br p-4 transition ${
                  unlocked
                    ? panel.bgClass
                    : 'border-slate-200 bg-slate-50 opacity-80'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded-full bg-white/90 px-2 py-0.5 text-xs font-black text-slate-700">
                    第 {panel.chapter} 格
                  </span>
                  {unlocked ? (
                    <span className="text-2xl" aria-hidden="true">
                      {panel.emoji}
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 rounded-full bg-slate-200 px-2 py-0.5 text-xs font-bold text-slate-600">
                      <Lock className="h-3 w-3" />
                      再過 {panel.requiredCleared - clearedG1Count} 關解鎖
                    </span>
                  )}
                </div>
                <h3 className="mt-2 text-base font-black text-slate-800">
                  <RubyText text={panel.title} enabled={unlocked} />
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed font-medium text-slate-700">
                  {unlocked ? (
                    <RubyText text={panel.text} enabled />
                  ) : (
                    '完成前一個森林關卡，就能打開這一格漫畫喔！'
                  )}
                </p>
              </div>
            );
          })}
        </div>

        {bossStage && onStartBoss && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border-2 border-violet-200 bg-violet-50 p-4">
            <div className="flex items-center gap-2.5">
              <Shield className="h-6 w-6 shrink-0 text-violet-600" />
              <div>
                <div className="text-sm font-black text-violet-900">
                  章節小 Boss：{bossStage.monsterName}
                </div>
                <div className="text-xs font-bold text-violet-700">
                  挑戰《{bossStage.title}》綜合題，幫黑熊阿福點亮森林！
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                playTap();
                onClose();
                onStartBoss(bossStage);
              }}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-violet-600 px-4 py-2 text-xs font-black text-white shadow-xs hover:bg-violet-500"
            >
              <Sparkles className="h-4 w-4" />
              <span>出發挑戰 Boss</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
