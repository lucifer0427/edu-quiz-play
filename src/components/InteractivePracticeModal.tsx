import { ArrowDown, ArrowUp, CheckCircle2, Headphones, Sparkles, Volume2, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { getLocalDateKey } from '../utils/dailyStudy';
import { trackInteractiveModeCompleted } from '../utils/localAnalytics';
import { playCorrect, playTap, playUnlock, playWrong } from '../utils/sound';
import { speakText, stopSpeech } from '../utils/speech';

const INTERACTIVE_REWARDED_KEY = 'edu_quiz_interactive_rewards_v1';

function readTodayRewardedModes(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(INTERACTIVE_REWARDED_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as { date?: string; keys?: string[] };
    if (parsed.date !== getLocalDateKey()) return [];
    return Array.isArray(parsed.keys) ? parsed.keys : [];
  } catch {
    return [];
  }
}

function saveTodayRewardedModes(keys: string[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(
      INTERACTIVE_REWARDED_KEY,
      JSON.stringify({ date: getLocalDateKey(), keys }),
    );
  } catch {
    // Ignore storage errors
  }
}

function shuffleStable<T>(items: T[]): T[] {
  // Deterministic non-reverse permutation so pairs don't simply mirror top-to-bottom
  if (items.length <= 2) return [...items];
  const order = items.length === 4 ? [2, 0, 3, 1] : items.map((_, i) => (i + 1) % items.length);
  return order.map((idx) => items[idx]);
}

export type InteractiveModeKind = 'match' | 'listen' | 'order' | 'diagram';

interface MatchPair {
  id: string;
  left: string;
  right: string;
}

const MATCH_SETS: Array<{ label: string; pairs: MatchPair[] }> = [
  {
    label: '國字與注音',
    pairs: [
      { id: 'm1', left: '冒險', right: 'ㄇㄠˋ ㄒㄧㄢˇ' },
      { id: 'm2', left: '台灣', right: 'ㄊㄞˊ ㄨㄢ' },
      { id: 'm3', left: '蝴蝶', right: 'ㄏㄨˊ ㄉㄧㄝˊ' },
      { id: 'm4', left: '溫暖', right: 'ㄨㄣ ㄋㄨㄢˇ' },
    ],
  },
  {
    label: '英文單字與中文',
    pairs: [
      { id: 'e1', left: 'library', right: '圖書館' },
      { id: 'e2', left: 'science', right: '科學' },
      { id: 'e3', left: 'rainbow', right: '彩虹' },
      { id: 'e4', left: 'hospital', right: '醫院' },
    ],
  },
  {
    label: '算式與答案',
    pairs: [
      { id: 'a1', left: '7 × 8', right: '56' },
      { id: 'a2', left: '9 × 6', right: '54' },
      { id: 'a3', left: '12 × 5', right: '60' },
      { id: 'a4', left: '81 ÷ 9', right: '9' },
    ],
  },
];

const LISTEN_ITEMS = [
  {
    id: 'l1',
    lang: 'en-US',
    speak: 'elephant',
    prompt: '聽一聽英文發音，選出正確的單字與意思！',
    options: ['elephant（大象）', 'emerald（祖母綠）', 'envelope（信封）', 'exercise（運動）'],
    answerIndex: 0,
    note: '開頭 /ɛ/ 搭配 /lɪf/，就是長鼻子大象 elephant。',
  },
  {
    id: 'l2',
    lang: 'zh-TW',
    speak: '守株待兔',
    prompt: '聽一聽成語朗讀，選出正確的寫法！',
    options: ['手豬代兔', '守株待兔', '首珠戴圖', '守竹帶塗'],
    answerIndex: 1,
    note: '「株」是樹樁，「待」是等待，比喻死守舊經驗不思變通。',
  },
  {
    id: 'l3',
    lang: 'en-US',
    speak: 'Saturday',
    prompt: '聽一聽星期英文，這是星期幾？',
    options: ['星期二 Tuesday', '星期四 Thursday', '星期六 Saturday', '星期日 Sunday'],
    answerIndex: 2,
    note: 'Sat-ur-day 開頭音節 Sat 對應星期六！',
  },
];

const ORDER_CHALLENGES = [
  {
    id: 'o1',
    title: '將以下數字由「小到大」排列',
    items: ['1,024', '980', '1,200', '1,008'],
    correct: ['980', '1,008', '1,024', '1,200'],
    note: '先比較位數（三位數 980 最小），再依千位、百位、十位、個位逐一比較。',
  },
  {
    id: 'o2',
    title: '植物生長順序由「先到後」排列',
    items: ['開花結果', '種子發芽', '長出葉子', '傳播種子'],
    correct: ['種子發芽', '長出葉子', '開花結果', '傳播種子'],
    note: '生命循環從發芽、長葉行光合作用、開花結果到傳播新種子。',
  },
  {
    id: 'o3',
    title: '重組通順的句子',
    items: ['一起', '去公園', '我們', '放風箏'],
    correct: ['我們', '一起', '去公園', '放風箏'],
    note: '中文常見句型：主詞（我們）＋副詞（一起）＋地點（去公園）＋動作（放風箏）。',
  },
];

interface DiagramHotspot {
  id: string;
  label: string;
  cx: number;
  cy: number;
  hint: string;
}

const PLANT_HOTSPOTS: DiagramHotspot[] = [
  { id: 'flower', label: '花（繁殖）', cx: 140, cy: 48, hint: '鮮豔吸引昆蟲協助傳粉，之後會發育成果實。' },
  { id: 'leaf', label: '葉（光合作用）', cx: 196, cy: 112, hint: '利用陽光、水與二氧化碳製造養分。' },
  { id: 'stem', label: '莖（運輸與支撐）', cx: 140, cy: 138, hint: '支撐植株並輸送水分與養分。' },
  { id: 'root', label: '根（吸水與固定）', cx: 140, cy: 212, hint: '抓緊土壤並吸收水分與礦物質。' },
];

interface InteractivePracticeModalProps {
  open: boolean;
  onClose: () => void;
  onReward: (coins: number, xp: number) => void;
}

export function InteractivePracticeModal({
  open,
  onClose,
  onReward,
}: InteractivePracticeModalProps) {
  const [mode, setMode] = useState<InteractiveModeKind>('match');
  const [rewardedModes, setRewardedModes] = useState<string[]>(() =>
    readTodayRewardedModes(),
  );

  // 配對狀態
  const [matchSetIdx, setMatchSetIdx] = useState(0);
  const [pickedLeft, setPickedLeft] = useState<string | null>(null);
  const [matchedIds, setMatchedIds] = useState<string[]>([]);
  const [matchFeedback, setMatchFeedback] = useState<string | null>(null);

  // 聽音狀態
  const [listenIdx, setListenIdx] = useState(0);
  const [listenPicked, setListenPicked] = useState<number | null>(null);

  // 排序狀態
  const [orderIdx, setOrderIdx] = useState(0);
  const [orderItems, setOrderItems] = useState<string[]>(ORDER_CHALLENGES[0].items);
  const [orderChecked, setOrderChecked] = useState<boolean | null>(null);

  // 圖形熱區狀態
  const [targetHotspotIdx, setTargetHotspotIdx] = useState(0);
  const [diagramFeedback, setDiagramFeedback] = useState<string | null>(null);
  const [diagramDone, setDiagramDone] = useState(false);

  useEffect(() => {
    if (!open) {
      stopSpeech();
      return;
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        stopSpeech();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      stopSpeech();
      window.removeEventListener('keydown', onKey);
    };
  }, [open, onClose]);

  if (!open) return null;

  const grantModeReward = (key: string) => {
    if (rewardedModes.includes(key)) return;
    const next = [...rewardedModes, key];
    setRewardedModes(next);
    saveTodayRewardedModes(next);
    trackInteractiveModeCompleted();
    playUnlock();
    onReward(15, 20);
  };

  // 配對資料
  const currentSet = MATCH_SETS[matchSetIdx];
  const rightOptions = shuffleStable(currentSet.pairs);

  const handleMatchRight = (pairId: string) => {
    if (!pickedLeft) {
      setMatchFeedback('請先點選左邊的題目卡片喔！');
      return;
    }
    if (pickedLeft === pairId) {
      playCorrect(matchedIds.length + 1);
      const next = [...matchedIds, pairId];
      setMatchedIds(next);
      setPickedLeft(null);
      setMatchFeedback('✓ 配對成功！太棒了！');
      if (next.length === currentSet.pairs.length) {
        grantModeReward(`match-${matchSetIdx}`);
      }
    } else {
      playWrong();
      setMatchFeedback('△ 差一點！這兩個不是同一組，再試試看喔！');
    }
  };

  // 聽音資料
  const currentListen = LISTEN_ITEMS[listenIdx];

  // 排序資料
  const currentOrder = ORDER_CHALLENGES[orderIdx];
  const moveOrder = (idx: number, delta: -1 | 1) => {
    const nextIdx = idx + delta;
    if (nextIdx < 0 || nextIdx >= orderItems.length) return;
    playTap();
    const copy = [...orderItems];
    [copy[idx], copy[nextIdx]] = [copy[nextIdx], copy[idx]];
    setOrderItems(copy);
    setOrderChecked(null);
  };

  const checkOrder = () => {
    const ok = orderItems.every((item, i) => item === currentOrder.correct[i]);
    setOrderChecked(ok);
    if (ok) {
      playCorrect(2);
      grantModeReward(`order-${orderIdx}`);
    } else {
      playWrong();
    }
  };

  // 圖形熱區
  const targetHotspot = PLANT_HOTSPOTS[targetHotspotIdx];
  const handleHotspotClick = (spot: DiagramHotspot) => {
    if (spot.id === targetHotspot.id) {
      playCorrect(targetHotspotIdx + 1);
      setDiagramFeedback(`✓ 答對了！「${spot.label}」— ${spot.hint}`);
      if (targetHotspotIdx < PLANT_HOTSPOTS.length - 1) {
        setTargetHotspotIdx((prev) => prev + 1);
      } else {
        setDiagramDone(true);
        grantModeReward('diagram-plant');
      }
    } else {
      playWrong();
      setDiagramFeedback(`△ 你點到的是「${spot.label}」，題目要找的是別的部位喔！`);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-3 backdrop-blur-xs sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="互動多元題型練習館"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl border-2 border-indigo-200 bg-white p-4 shadow-2xl sm:p-6">
        <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-3">
          <div>
            <h2 className="text-lg font-black text-slate-800 sm:text-xl">
              🎮 互動多元題型練習館
            </h2>
            <p className="text-xs font-bold text-slate-500">
              不只有四選一！每完成一組可獲得 +15 金幣與 +20 經驗值
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="關閉互動題型練習館"
            className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl bg-slate-100 text-slate-600 hover:bg-slate-200"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          {([
            ['match', '🔗 點選配對'],
            ['listen', '🎧 聽音選字'],
            ['order', '↕️ 排序重組'],
            ['diagram', '🌿 圖形點選'],
          ] as const).map(([k, label]) => (
            <button
              key={k}
              type="button"
              onClick={() => {
                playTap();
                stopSpeech();
                setMode(k);
              }}
              className={`min-h-[40px] rounded-xl px-3.5 py-1.5 text-xs font-black transition ${
                mode === k
                  ? 'bg-indigo-600 text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="mt-5">
          {mode === 'match' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap gap-1.5">
                  {MATCH_SETS.map((s, idx) => (
                    <button
                      key={s.label}
                      type="button"
                      onClick={() => {
                        setMatchSetIdx(idx);
                        setPickedLeft(null);
                        setMatchedIds([]);
                        setMatchFeedback(null);
                      }}
                      className={`min-h-[40px] rounded-lg px-2.5 py-1 text-xs font-black ${
                        matchSetIdx === idx ? 'bg-amber-400 text-slate-900' : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {s.label}
                    </button>
                  ))}
                </div>
                <span className="text-xs font-black text-emerald-700">
                  已配對 {matchedIds.length} / {currentSet.pairs.length}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2">
                  {currentSet.pairs.map((p) => {
                    const done = matchedIds.includes(p.id);
                    const active = pickedLeft === p.id;
                    return (
                      <button
                        key={p.id}
                        type="button"
                        disabled={done}
                        onClick={() => {
                          playTap();
                          setPickedLeft(p.id);
                          setMatchFeedback(null);
                        }}
                        className={`flex min-h-[48px] w-full items-center justify-center rounded-xl border-2 px-3 py-2 text-sm font-black transition ${
                          done
                            ? 'border-emerald-300 bg-emerald-50 text-emerald-700'
                            : active
                              ? 'border-indigo-500 bg-indigo-50 text-indigo-900'
                              : 'border-slate-200 bg-white text-slate-800 hover:border-indigo-300'
                        }`}
                      >
                        {done ? `✓ ${p.left}` : p.left}
                      </button>
                    );
                  })}
                </div>
                <div className="space-y-2">
                  {rightOptions.map((p) => {
                    const done = matchedIds.includes(p.id);
                    return (
                      <button
                        key={`r-${p.id}`}
                        type="button"
                        disabled={done}
                        onClick={() => handleMatchRight(p.id)}
                        className={`flex min-h-[48px] w-full items-center justify-center rounded-xl border-2 px-3 py-2 text-sm font-black transition ${
                          done
                            ? 'border-emerald-300 bg-emerald-50 text-emerald-700'
                            : 'border-slate-200 bg-amber-50/40 text-slate-800 hover:border-amber-400'
                        }`}
                      >
                        {done ? `✓ ${p.right}` : p.right}
                      </button>
                    );
                  })}
                </div>
              </div>

              {matchFeedback && (
                <div className="rounded-xl bg-slate-50 px-3 py-2 text-xs font-bold text-slate-700">
                  {matchFeedback}
                </div>
              )}
              {matchedIds.length === currentSet.pairs.length && (
                <div className="flex items-center gap-2 rounded-xl border border-emerald-300 bg-emerald-50 px-3 py-2.5 text-sm font-black text-emerald-800">
                  <Sparkles className="h-4 w-4" />
                  全部配對完成！獎勵已入帳 🎉
                </div>
              )}
            </div>
          )}

          {mode === 'listen' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-black text-slate-500">
                  第 {listenIdx + 1} / {LISTEN_ITEMS.length} 題
                </span>
                <button
                  type="button"
                  onClick={() => speakText(currentListen.speak, currentListen.lang)}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-violet-600 px-4 py-2 text-sm font-black text-white shadow-xs hover:bg-violet-500"
                >
                  <Volume2 className="h-4 w-4" />
                  播放題目聲音
                </button>
              </div>

              <div className="rounded-2xl border border-violet-200 bg-violet-50 p-4 text-center">
                <Headphones className="mx-auto h-8 w-8 text-violet-600" />
                <p className="mt-2 text-sm font-black text-violet-950">
                  {currentListen.prompt}
                </p>
              </div>

              <div className="grid gap-2.5 sm:grid-cols-2">
                {currentListen.options.map((opt, idx) => {
                  const picked = listenPicked === idx;
                  const isCorrect = idx === currentListen.answerIndex;
                  return (
                    <button
                      key={opt}
                      type="button"
                      disabled={listenPicked !== null}
                      onClick={() => {
                        setListenPicked(idx);
                        if (isCorrect) {
                          playCorrect(1);
                          grantModeReward(`listen-${listenIdx}`);
                        } else {
                          playWrong();
                        }
                      }}
                      className={`min-h-[48px] rounded-xl border-2 px-3 py-2 text-left text-sm font-black transition ${
                        listenPicked === null
                          ? 'border-slate-200 bg-white text-slate-800 hover:border-violet-400'
                          : isCorrect
                            ? 'border-emerald-400 bg-emerald-50 text-emerald-900'
                            : picked
                              ? 'border-rose-300 bg-rose-50 text-rose-900'
                              : 'border-slate-200 bg-slate-50 text-slate-400'
                      }`}
                    >
                      {opt}
                    </button>
                  );
                })}
              </div>

              {listenPicked !== null && (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-amber-50 px-3.5 py-2.5 text-xs font-bold text-amber-950">
                  <span>
                    {listenPicked === currentListen.answerIndex ? '✓ 答對了！' : '△ 差一點！'}
                    {currentListen.note}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setListenIdx((prev) => (prev + 1) % LISTEN_ITEMS.length);
                      setListenPicked(null);
                    }}
                    className="min-h-[40px] rounded-lg bg-amber-400 px-3 py-1 text-xs font-black text-slate-900"
                  >
                    下一題 →
                  </button>
                </div>
              )}
            </div>
          )}

          {mode === 'order' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-base font-black text-slate-800">
                  {currentOrder.title}
                </h3>
                <button
                  type="button"
                  onClick={() => {
                    const nextIdx = (orderIdx + 1) % ORDER_CHALLENGES.length;
                    setOrderIdx(nextIdx);
                    setOrderItems(ORDER_CHALLENGES[nextIdx].items);
                    setOrderChecked(null);
                  }}
                  className="min-h-[40px] rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-black text-slate-700"
                >
                  換一題
                </button>
              </div>

              <div className="space-y-2">
                {orderItems.map((item, idx) => (
                  <div
                    key={`${currentOrder.id}-${item}`}
                    className="flex items-center justify-between gap-2 rounded-xl border-2 border-slate-200 bg-white px-3.5 py-2.5"
                  >
                    <span className="flex items-center gap-2 text-sm font-black text-slate-800">
                      <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-indigo-100 text-xs font-black text-indigo-800">
                        {idx + 1}
                      </span>
                      {item}
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        aria-label={`將 ${item} 往上移`}
                        disabled={idx === 0}
                        onClick={() => moveOrder(idx, -1)}
                        className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg bg-slate-100 text-slate-700 hover:bg-slate-200 disabled:opacity-30"
                      >
                        <ArrowUp className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        aria-label={`將 ${item} 往下移`}
                        disabled={idx === orderItems.length - 1}
                        onClick={() => moveOrder(idx, 1)}
                        className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg bg-slate-100 text-slate-700 hover:bg-slate-200 disabled:opacity-30"
                      >
                        <ArrowDown className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={checkOrder}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-indigo-600 px-5 py-2 text-sm font-black text-white hover:bg-indigo-500"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  檢查順序
                </button>
                {orderChecked !== null && (
                  <span
                    className={`rounded-xl px-3 py-1.5 text-xs font-black ${
                      orderChecked
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-amber-100 text-amber-900'
                    }`}
                  >
                    {orderChecked
                      ? `✓ 完全正確！${currentOrder.note}`
                      : '△ 還差一點喔！再調整一下順序試試看。'}
                  </span>
                )}
              </div>
            </div>
          )}

          {mode === 'diagram' && (
            <div className="space-y-4">
              <div className="rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-center">
                <p className="text-sm font-black text-emerald-950">
                  {diagramDone
                    ? '🎉 全部植物構造都找對囉！'
                    : `請在圖中點出：「${targetHotspot.label}」`}
                </p>
              </div>

              <div className="flex justify-center">
                <svg
                  viewBox="0 0 280 250"
                  className="w-full max-w-[300px] rounded-2xl border-2 border-emerald-200 bg-gradient-to-b from-sky-50 via-white to-amber-50 p-2"
                  role="img"
                  aria-label="植物構造互動點選圖"
                >
                  {/* 土壤線 */}
                  <rect x="0" y="176" width="280" height="74" fill="#d6b48c" opacity="0.45" />
                  <line x1="0" y1="176" x2="280" y2="176" stroke="#92400e" strokeWidth="2.5" strokeDasharray="6 4" />
                  {/* 根 */}
                  <path d="M140 176 L140 218 M140 188 L112 220 M140 188 L168 220 M126 205 L104 232 M154 205 L176 232" stroke="#78350f" strokeWidth="5" strokeLinecap="round" fill="none" />
                  {/* 莖 */}
                  <line x1="140" y1="74" x2="140" y2="178" stroke="#15803d" strokeWidth="10" strokeLinecap="round" />
                  {/* 葉子 */}
                  <path d="M140 124 Q190 92 222 114 Q188 140 140 124 Z" fill="#22c55e" stroke="#15803d" strokeWidth="2.5" />
                  <path d="M140 132 Q90 100 58 122 Q92 148 140 132 Z" fill="#4ade80" stroke="#15803d" strokeWidth="2.5" />
                  {/* 花 */}
                  <circle cx="140" cy="30" r="14" fill="#f472b6" />
                  <circle cx="122" cy="48" r="14" fill="#f472b6" />
                  <circle cx="158" cy="48" r="14" fill="#f472b6" />
                  <circle cx="128" cy="64" r="14" fill="#f472b6" />
                  <circle cx="152" cy="64" r="14" fill="#f472b6" />
                  <circle cx="140" cy="48" r="14" fill="#facc15" />

                  {/* 可點擊熱區 */}
                  {PLANT_HOTSPOTS.map((spot, idx) => (
                    <g
                      key={spot.id}
                      role="button"
                      tabIndex={0}
                      aria-label={`點選 ${spot.label}`}
                      onClick={() => handleHotspotClick(spot)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          handleHotspotClick(spot);
                        }
                      }}
                      className="cursor-pointer"
                    >
                      <circle
                        cx={spot.cx}
                        cy={spot.cy}
                        r="24"
                        fill={idx < targetHotspotIdx || diagramDone ? '#10b981' : '#ffffff'}
                        fillOpacity={idx < targetHotspotIdx || diagramDone ? '0.28' : '0.01'}
                        stroke={idx < targetHotspotIdx || diagramDone ? '#059669' : '#0f172a'}
                        strokeWidth="2"
                        strokeDasharray="4 3"
                      />
                    </g>
                  ))}
                </svg>
              </div>

              {diagramFeedback && (
                <div className="rounded-xl bg-slate-50 px-3.5 py-2.5 text-xs font-bold text-slate-800">
                  {diagramFeedback}
                </div>
              )}
              {diagramDone && (
                <button
                  type="button"
                  onClick={() => {
                    setTargetHotspotIdx(0);
                    setDiagramDone(false);
                    setDiagramFeedback(null);
                  }}
                  className="min-h-[40px] rounded-xl bg-emerald-600 px-4 py-2 text-xs font-black text-white"
                >
                  再玩一次
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default InteractivePracticeModal;
