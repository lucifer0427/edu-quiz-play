import { Sparkles, X } from 'lucide-react';
import type { MonsterId } from '../../types/quiz';
import { playTap } from '../../utils/sound';
import { MonsterSprite } from '../GameSprites';

interface MonsterCodexEntry {
  id: MonsterId;
  name: string;
  habitat: string;
  trait: string;
}

const CODEX_ENTRIES: MonsterCodexEntry[] = [
  { id: 'slime', name: '迷霧史萊姆', habitat: '校園小徑', trait: '喜歡把容易粗心的小細節藏進泡泡裡。' },
  { id: 'mathCube', name: '算式方塊怪', habitat: '數字工坊', trait: '只要畫出圖表看清楚單位，它就會變溫馴！' },
  { id: 'bookSpirit', name: '書頁小精靈', habitat: '安靜閱覽室', trait: '最怕你把句子大聲唸出來抓出重點。' },
  { id: 'parrotKing', name: '回音彩羽王', habitat: '海岸風車區', trait: '喜歡聽正確發音與英文自然拼讀。' },
  { id: 'treeGuardian', name: '森林樹靈', habitat: '淺山步道', trait: '守護自然觀察的秘密，需要細心比對才能淨化。' },
  { id: 'flameDragon', name: '挑戰炎龍', habitat: '玉山巔峰', trait: '綜合挑戰的最終考驗，三顆星才能收服牠！' },
];

interface MonsterCodexModalProps {
  open: boolean;
  purifiedMonsterIds?: string[];
  onClose: () => void;
}

/**
 * 怪獸淨化圖鑑：
 * - 單元達成 3★ 滿星或無錯題通關即正式收服（淨化）
 * - 未淨化以灰影剪影呈現，引導再次挑戰
 */
export function MonsterCodexModal({
  open,
  purifiedMonsterIds = [],
  onClose,
}: MonsterCodexModalProps) {
  if (!open) return null;
  const purified = new Set(purifiedMonsterIds);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="守護獸淨化圖鑑"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 p-4 backdrop-blur-xs"
    >
      <div className="w-full max-w-2xl overflow-hidden rounded-3xl border-2 border-emerald-200 bg-white shadow-2xl">
        <div className="flex items-start justify-between gap-3 border-b border-slate-100 bg-emerald-50 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-emerald-200 text-emerald-900">
              <Sparkles className="h-5 w-5" />
            </span>
            <div>
              <h2 className="text-lg font-black text-slate-900">守護獸淨化圖鑑</h2>
              <p className="text-xs font-bold text-emerald-800">
                已淨化 {purified.size} / {CODEX_ENTRIES.length} 隻 · 達成 3★ 滿星或零錯題通關即可收服
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              playTap();
              onClose();
            }}
            aria-label="關閉圖鑑"
            className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl bg-white text-slate-700 hover:bg-slate-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="grid max-h-[70vh] gap-3 overflow-y-auto p-5 sm:grid-cols-2">
          {CODEX_ENTRIES.map((entry) => {
            const isUnlocked = purified.has(entry.id);
            return (
              <div
                key={entry.id}
                className={`flex items-center gap-3.5 rounded-2xl border-2 p-3.5 ${
                  isUnlocked
                    ? 'border-emerald-200 bg-emerald-50/40'
                    : 'border-slate-200 bg-slate-50/80'
                }`}
              >
                <div className={`shrink-0 rounded-2xl bg-white p-1.5 shadow-xs ${isUnlocked ? '' : 'brightness-0 opacity-25'}`}>
                  <MonsterSprite monsterId={entry.id} size={60} />
                </div>
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <h3 className="text-sm font-black text-slate-900">
                      {isUnlocked ? entry.name : '未淨化剪影'}
                    </h3>
                    <span
                      className={`rounded-md px-1.5 py-0.5 text-xs font-bold ${
                        isUnlocked
                          ? 'bg-emerald-200 text-emerald-900'
                          : 'bg-slate-200 text-slate-600'
                      }`}
                    >
                      {isUnlocked ? '已收服' : entry.habitat}
                    </span>
                  </div>
                  <p className="text-xs font-medium text-slate-600">
                    {isUnlocked ? entry.trait : '在單元挑戰獲得 3 顆星或無錯題通關即可解除迷霧！'}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
