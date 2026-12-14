import HanziWriter from 'hanzi-writer';
import {
  CheckCircle2,
  Eraser,
  Eye,
  PenTool,
  RotateCcw,
  Sparkles,
  Volume2,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  extractHanziCharacters,
  GRADE_HANZI_VOCAB,
} from '../data/hanziVocab';
import type { CustomHanziList, Grade, PlayerProgress } from '../types/quiz';
import { playCorrect, playTap, playVictory } from '../utils/sound';
import { isSpeechSupported, speakText, stopSpeech } from '../utils/speech';

export interface HanziPracticeProps {
  progress: PlayerProgress;
  initialChars?: string[];
  initialTitle?: string;
  onCompleteHanzi: (char: string) => void;
  onSaveCustomList?: (title: string, chars: string[]) => void;
  onDeleteCustomList?: (id: string) => void;
}

type PracticeStage = 'demo' | 'trace' | 'blind' | 'dictation';

const GRADES: Grade[] = [1, 2, 3, 4, 5, 6];
const CANVAS_SIZE = 280;

/** 臺灣教育部標準筆順與開源字庫（Make Me a Hanzi）較常有筆順差異的常用國字 */
export const TW_STROKE_DIFF_CHARS = new Set([
  '火', '田', '羊', '重', '門', '高', '鳥', '方', '必', '萬',
  '成', '為', '骨', '乃', '及', '裡', '過', '進', '遠',
]);

export function HanziPractice({
  progress,
  initialChars,
  initialTitle,
  onCompleteHanzi,
  onSaveCustomList,
  onDeleteCustomList,
}: HanziPracticeProps) {
  const [grade, setGrade] = useState<Grade>(progress.selectedGrade ?? 1);
  const [customInput, setCustomInput] = useState('');
  const [customChars, setCustomChars] = useState<string[]>(
    () => initialChars ?? [],
  );
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [stageMode, setStageMode] = useState<PracticeStage>('demo');
  const [fallbackCanvas, setFallbackCanvas] = useState(false);
  const [statusMessage, setStatusMessage] = useState(
    '先看一次筆順動畫，準備好了就點「開始描紅」喔！',
  );
  const [completedInSession, setCompletedInSession] = useState<string[]>([]);
  const [dictationPassed, setDictationPassed] = useState<string[]>([]);
  const [dictationRevealed, setDictationRevealed] = useState(false);
  const [hasDrawnStroke, setHasDrawnStroke] = useState(false);

  useEffect(() => {
    return () => {
      stopSpeech();
    };
  }, []);

  useEffect(() => {
    if (initialChars && initialChars.length > 0) {
      setCustomChars(initialChars);
      setSelectedIndex(0);
      setStageMode('demo');
    }
  }, [initialChars]);

  const writerHostRef = useRef<HTMLDivElement>(null);
  const writerInstanceRef = useRef<HanziWriter | null>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const isDrawingRef = useRef(false);
  const lastDrawPointRef = useRef<{ x: number; y: number } | null>(null);
  const drawnDistanceRef = useRef(0);
  const rewardedCharsRef = useRef<Set<string>>(new Set());
  const speechAvailable = isSpeechSupported();

  const zhuyinLookup = useMemo(() => {
    const map = new Map<string, { zhuyin?: string; word: string }>();
    for (const list of Object.values(GRADE_HANZI_VOCAB)) {
      for (const entry of list) {
        if (!map.has(entry.char)) {
          map.set(entry.char, { zhuyin: entry.zhuyin, word: entry.word });
        }
      }
    }
    return map;
  }, []);

  const wordList = useMemo(() => {
    if (customChars.length > 0) {
      return customChars.map((char) => {
        const known = zhuyinLookup.get(char);
        return {
          char,
          zhuyin: known?.zhuyin,
          word: initialTitle ? `${initialTitle}生字` : known?.word ?? '自訂聯絡簿生字',
        };
      });
    }
    return GRADE_HANZI_VOCAB[grade] ?? GRADE_HANZI_VOCAB[1];
  }, [customChars, grade, initialTitle, zhuyinLookup]);

  const activeEntry = wordList[selectedIndex] ?? wordList[0];
  const activeChar = activeEntry?.char ?? '一';
  const practicedCount = progress.practicedHanzi?.[activeChar]?.count ?? 0;

  const speakCurrentChar = useCallback(() => {
    if (!speechAvailable || !activeEntry) return;
    const phrase =
      activeEntry.word === '自訂聯絡簿生字'
        ? activeEntry.char
        : `${activeEntry.char}，${activeEntry.word}`;
    speakText(phrase, 'zh-TW', {
      grade,
      slowMode: progress.speechRateMode === 'slow' || grade <= 2,
    });
  }, [activeEntry, grade, progress.speechRateMode, speechAvailable]);

  const clearFallbackCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    drawnDistanceRef.current = 0;
    lastDrawPointRef.current = null;
    setHasDrawnStroke(false);
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);
  }, []);

  const markCharacterCompleted = useCallback(
    (char: string) => {
      playVictory();
      const alreadyRewarded = rewardedCharsRef.current.has(char);
      if (!alreadyRewarded) {
        rewardedCharsRef.current.add(char);
        onCompleteHanzi(char);
      }
      setCompletedInSession((prev) =>
        prev.includes(char) ? prev : [...prev, char],
      );
      setStatusMessage(
        alreadyRewarded
          ? `✅ 「${char}」這次已經完成並領過金幣囉！可以繼續練習或換下一個字！`
          : `🎉 太棒了！你成功手寫完成「${char}」，獲得經驗值與金幣！`,
      );
    },
    [onCompleteHanzi],
  );

  // 初始化或切換 HanziWriter / 降級畫布
  useEffect(() => {
    let cancelled = false;
    const host = writerHostRef.current;
    writerInstanceRef.current = null;
    if (host) {
      host.innerHTML = '';
    }
    setFallbackCanvas(false);
    setDictationRevealed(false);
    setHasDrawnStroke(false);
    drawnDistanceRef.current = 0;
    lastDrawPointRef.current = null;
    clearFallbackCanvas();

    if (stageMode === 'demo') {
      setStatusMessage('👀 看一看筆順怎麼寫，也可以點「聽字音與造詞」聽發音喔！');
    } else if (stageMode === 'trace') {
      setStatusMessage('✍️ 請沿著淡淡的字形描紅寫一次！');
    } else if (stageMode === 'dictation') {
      setStatusMessage('🎧 生字聽寫小考！聽發音與造詞填空，憑記憶寫出國字！');
      if (speechAvailable) {
        speakCurrentChar();
      }
    } else {
      setStatusMessage('🧠 挑戰空白田字格盲寫！看注音與造詞填空，憑記憶寫出國字！');
    }

    if (!host) return;

    try {
      const writer = HanziWriter.create(host, activeChar, {
        width: CANVAS_SIZE,
        height: CANVAS_SIZE,
        padding: 16,
        showOutline: stageMode === 'demo' || stageMode === 'trace',
        showCharacter: stageMode === 'demo',
        strokeAnimationSpeed: grade <= 2 ? 0.8 : 1.1,
        delayBetweenStrokes: 240,
        strokeColor: '#0f172a',
        outlineColor: '#cbd5e1',
        drawingColor: '#0284c7',
        drawingWidth: 16,
        showHintAfterMisses: stageMode === 'trace' ? 2 : 3,
        highlightOnComplete: true,
        onLoadCharDataError: () => {
          if (cancelled) return;
          setFallbackCanvas(true);
          const isOffline =
            typeof navigator !== 'undefined' && navigator.onLine === false;
          setStatusMessage(
            isOffline
              ? '📶 目前為離線狀態且此字筆順尚未快取，已切換為自由描紅田字格（支援 Apple Pencil 與手指書寫）'
              : '✍️ 已切換為自由描紅田字格（支援 Apple Pencil 與手指書寫）',
          );
        },
      });

      writerInstanceRef.current = writer;

      if (stageMode === 'demo') {
        void writer.animateCharacter();
      } else {
        void writer.quiz({
          onMistake: () => {
            setStatusMessage('💡 筆畫順序差一點點，跟著藍色提示再試一次！');
          },
          onCorrectStroke: () => {
            setHasDrawnStroke(true);
            playCorrect(1);
          },
          onComplete: () => {
            if (cancelled) return;
            setHasDrawnStroke(true);
            if (stageMode === 'trace') {
              playCorrect(2);
              setStatusMessage(
                '✨ 描紅成功！接下來試試看「空白盲寫」檢驗自己記住了沒！',
              );
            } else if (stageMode === 'dictation') {
              setDictationRevealed(true);
              setDictationPassed((prev) =>
                prev.includes(activeChar) ? prev : [...prev, activeChar],
              );
              markCharacterCompleted(activeChar);
            } else {
              setDictationRevealed(true);
              markCharacterCompleted(activeChar);
            }
          },
        });
      }
    } catch {
      setFallbackCanvas(true);
    }

    return () => {
      cancelled = true;
      if (host) {
        host.innerHTML = '';
      }
      writerInstanceRef.current = null;
    };
  }, [
    activeChar,
    clearFallbackCanvas,
    grade,
    markCharacterCompleted,
    stageMode,
  ]);

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    try {
      canvas.setPointerCapture(e.pointerId);
    } catch {
      // ignore synthetic events without active pointer id
    }
    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const x = ((e.clientX - rect.left) / rect.width) * CANVAS_SIZE;
    const y = ((e.clientY - rect.top) / rect.height) * CANVAS_SIZE;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    isDrawingRef.current = true;
    lastDrawPointRef.current = { x, y };
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = '#0284c7';
    ctx.lineWidth = e.pointerType === 'pen' ? 10 : 14;
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawingRef.current) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const x = ((e.clientX - rect.left) / rect.width) * CANVAS_SIZE;
    const y = ((e.clientY - rect.top) / rect.height) * CANVAS_SIZE;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    if (lastDrawPointRef.current) {
      drawnDistanceRef.current += Math.hypot(
        x - lastDrawPointRef.current.x,
        y - lastDrawPointRef.current.y,
      );
      if (drawnDistanceRef.current >= 60) {
        setHasDrawnStroke(true);
      }
    }
    lastDrawPointRef.current = { x, y };
    ctx.lineTo(x, y);
    ctx.stroke();
  };

  const handlePointerUp = () => {
    isDrawingRef.current = false;
    lastDrawPointRef.current = null;
  };

  const hasVisibleFallbackInk = (): boolean => {
    if (!hasDrawnStroke || drawnDistanceRef.current < 60) return false;
    const canvas = canvasRef.current;
    if (!canvas) return false;
    try {
      const ctx = canvas.getContext('2d');
      if (!ctx || typeof ctx.getImageData !== 'function') return true;
      const { data } = ctx.getImageData(0, 0, CANVAS_SIZE, CANVAS_SIZE);
      let inkPixels = 0;
      for (let i = 3; i < data.length; i += 16) {
        if (data[i] > 20) {
          inkPixels += 1;
          if (inkPixels >= 12) return true;
        }
      }
      return false;
    } catch {
      return drawnDistanceRef.current >= 60;
    }
  };

  const handleApplyCustomChars = (e: React.FormEvent) => {
    e.preventDefault();
    playTap();
    const chars = extractHanziCharacters(customInput);
    setCustomChars(chars);
    setSelectedIndex(0);
    setStageMode('demo');
  };

  const totalMasteredChars = Object.keys(progress.practicedHanzi ?? {}).length;

  return (
    <div className="mx-auto max-w-5xl space-y-6 px-4 py-6">
      <section className="space-y-4 rounded-3xl border-2 border-amber-200 bg-white p-5 shadow-xs sm:p-6">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-2xl font-black text-slate-800">
              平板手寫國字練字坊（筆順・描紅・盲寫）
            </h2>
            <p className="mt-1 text-sm font-medium text-slate-600">
              支援 iPad 手指與 Apple Pencil 手寫！依序完成「看筆順 → 描紅 →
              空白盲寫」，就能把國字牢牢記住！
            </p>
          </div>
          <div className="inline-flex items-center gap-2 self-start rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-2 text-sm font-black text-emerald-800">
            <Sparkles className="h-4 w-4 text-emerald-600" />
            <span>已練過 {totalMasteredChars} 個國字</span>
          </div>
        </div>

        {/* 年級選擇與家長自訂生字簿 */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className="mr-1 text-xs font-black text-slate-500">
              國語年級字庫：
            </span>
            {GRADES.map((g) => (
              <button
                key={g}
                type="button"
                onClick={() => {
                  playTap();
                  setCustomChars([]);
                  setGrade(g);
                  setSelectedIndex(0);
                  setStageMode('demo');
                }}
                className={`min-h-[40px] rounded-xl px-3.5 py-2 text-xs font-black transition ${
                  customChars.length === 0 && grade === g
                    ? 'bg-amber-400 text-slate-900 shadow-2xs'
                    : 'bg-slate-100 text-slate-600 hover:bg-amber-100'
                }`}
              >
                {g} 年級
              </button>
            ))}
          </div>

          <form
            onSubmit={handleApplyCustomChars}
            className="flex flex-wrap items-center gap-2"
          >
            <input
              type="text"
              value={customInput}
              onChange={(e) => setCustomInput(e.target.value)}
              placeholder="貼上聯絡簿生字（如：春風雨花）"
              aria-label="自訂聯絡簿生字"
              className="min-h-[40px] w-56 rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-xs font-bold text-slate-800 focus:border-sky-400 focus:bg-white focus:outline-none"
            />
            <button
              type="submit"
              className="min-h-[40px] rounded-xl bg-sky-500 px-3.5 py-2 text-xs font-black text-white hover:bg-sky-400"
            >
              自訂練字
            </button>
            {customChars.length > 0 && (
              <>
                {onSaveCustomList && (
                  <button
                    type="button"
                    onClick={() => {
                      playTap();
                      const label = `聯絡簿 ${new Date().getMonth() + 1}/${new Date().getDate()}（${customChars.slice(0, 3).join('')}）`;
                      onSaveCustomList(label, customChars);
                    }}
                    className="rounded-xl bg-emerald-500 px-2.5 py-1.5 text-xs font-black text-white hover:bg-emerald-400"
                  >
                    儲存生字單
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    playTap();
                    setCustomChars([]);
                    setCustomInput('');
                    setSelectedIndex(0);
                  }}
                  className="rounded-xl bg-slate-100 px-2.5 py-1.5 text-xs font-bold text-slate-600 hover:bg-slate-200"
                >
                  恢復年級字庫
                </button>
              </>
            )}
          </form>
        </div>

        {(progress.customHanziLists?.length ?? 0) > 0 && (
          <div className="flex flex-wrap items-center gap-2 rounded-2xl bg-sky-50/70 px-3 py-2">
            <span className="text-xs font-black text-sky-700">
              已儲存聯絡簿：
            </span>
            {(progress.customHanziLists as CustomHanziList[]).map((list) => (
              <div
                key={list.id}
                className="inline-flex items-center gap-1 rounded-xl border border-sky-200 bg-white px-2.5 py-1 text-xs font-bold text-slate-700"
              >
                <button
                  type="button"
                  onClick={() => {
                    playTap();
                    setCustomChars(list.chars);
                    setSelectedIndex(0);
                    setStageMode('demo');
                  }}
                  className="hover:text-sky-600"
                >
                  {list.title} ({list.chars.length}字)
                </button>
                {onDeleteCustomList && (
                  <button
                    type="button"
                    aria-label={`刪除 ${list.title}`}
                    onClick={() => {
                      playTap();
                      onDeleteCustomList(list.id);
                    }}
                    className="ml-1 text-slate-400 hover:text-rose-500"
                  >
                    ×
                  </button>
                )}
              </div>
            ))}
          </div>
        )}

        {/* 選字列 */}
        <div className="flex flex-wrap gap-2 pt-1">
          {wordList.map((item, idx) => {
            const isSelected = idx === selectedIndex;
            const practiced =
              (progress.practicedHanzi?.[item.char]?.count ?? 0) > 0 ||
              completedInSession.includes(item.char);
            const hideCharInQuiz =
              (stageMode === 'dictation' || stageMode === 'blind') &&
              !dictationPassed.includes(item.char) &&
              !(isSelected && dictationRevealed);
            return (
              <button
                key={`${item.char}-${idx}`}
                type="button"
                onClick={() => {
                  playTap();
                  setSelectedIndex(idx);
                  if (stageMode !== 'dictation' && stageMode !== 'blind') {
                    setStageMode('demo');
                  }
                }}
                className={`relative flex h-11 min-w-[2.75rem] items-center justify-center rounded-2xl border-2 px-1.5 font-black transition ${
                  hideCharInQuiz ? 'text-xs' : 'text-xl'
                } ${
                  isSelected
                    ? 'border-sky-500 bg-sky-50 text-sky-900 shadow-xs'
                    : practiced
                      ? 'border-emerald-200 bg-emerald-50 text-emerald-900 hover:bg-emerald-100'
                      : 'border-slate-200 bg-white text-slate-800 hover:bg-slate-50'
                }`}
              >
                {hideCharInQuiz ? `#${idx + 1}` : item.char}
                {practiced && (
                  <CheckCircle2 className="absolute -top-1.5 -right-1.5 h-4 w-4 rounded-full bg-white text-emerald-500" />
                )}
              </button>
            );
          })}
        </div>
      </section>

      {/* 主手寫區 */}
      <section className="grid gap-6 rounded-3xl border-2 border-sky-200 bg-white p-5 shadow-sm sm:grid-cols-[320px_1fr] sm:p-7">
        <div className="flex flex-col items-center space-y-3">
          {/* 田字格手寫區（鎖定 touch-action: none 防誤觸捲動） */}
          <div
            className="relative flex items-center justify-center overflow-hidden rounded-2xl border-4 border-amber-300 bg-amber-50/40 select-none"
            style={{
              width: CANVAS_SIZE,
              height: CANVAS_SIZE,
              touchAction: 'none',
            }}
          >
            {/* 田字格輔助虛線 */}
            <svg
              width={CANVAS_SIZE}
              height={CANVAS_SIZE}
              className="pointer-events-none absolute inset-0"
              aria-hidden="true"
            >
              <line
                x1={CANVAS_SIZE / 2}
                y1="0"
                x2={CANVAS_SIZE / 2}
                y2={CANVAS_SIZE}
                stroke="#f59e0b"
                strokeWidth="1.5"
                strokeDasharray="6 6"
                opacity="0.45"
              />
              <line
                x1="0"
                y1={CANVAS_SIZE / 2}
                x2={CANVAS_SIZE}
                y2={CANVAS_SIZE / 2}
                stroke="#f59e0b"
                strokeWidth="1.5"
                strokeDasharray="6 6"
                opacity="0.45"
              />
              <line
                x1="0"
                y1="0"
                x2={CANVAS_SIZE}
                y2={CANVAS_SIZE}
                stroke="#f59e0b"
                strokeWidth="1"
                strokeDasharray="4 8"
                opacity="0.25"
              />
              <line
                x1={CANVAS_SIZE}
                y1="0"
                x2="0"
                y2={CANVAS_SIZE}
                stroke="#f59e0b"
                strokeWidth="1"
                strokeDasharray="4 8"
                opacity="0.25"
              />
            </svg>

            {fallbackCanvas &&
              stageMode !== 'blind' &&
              stageMode !== 'dictation' && (
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 flex items-center justify-center font-serif text-[190px] leading-none text-slate-300/70 select-none"
                >
                  {activeChar}
                </span>
              )}

            <div
              ref={writerHostRef}
              className={fallbackCanvas ? 'hidden' : 'relative z-10'}
              style={{ touchAction: 'none' }}
            />

            {fallbackCanvas && (
              <canvas
                ref={canvasRef}
                width={CANVAS_SIZE}
                height={CANVAS_SIZE}
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={handlePointerUp}
                onPointerCancel={handlePointerUp}
                className="relative z-10 cursor-crosshair"
                style={{ touchAction: 'none' }}
              />
            )}
          </div>

          <div className="flex flex-wrap justify-center gap-2">
            {stageMode === 'demo' && !fallbackCanvas && (
              <button
                type="button"
                onClick={() => {
                  playTap();
                  void writerInstanceRef.current?.animateCharacter();
                }}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-sky-200 bg-sky-50 px-3 py-1.5 text-xs font-black text-sky-800 hover:bg-sky-100"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>重播筆順動畫</span>
              </button>
            )}
            {!fallbackCanvas && stageMode !== 'demo' && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    playTap();
                    setHasDrawnStroke(false);
                    writerInstanceRef.current?.cancelQuiz();
                    void writerInstanceRef.current?.quiz();
                    setStatusMessage('✍️ 已重設畫布，請依筆順重新書寫！');
                  }}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-black text-slate-700 hover:bg-slate-100"
                >
                  <Eraser className="h-3.5 w-3.5" />
                  <span>清除重寫</span>
                </button>
                <span className="inline-flex min-h-[40px] items-center rounded-xl border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-bold text-amber-800">
                  ✍️ 寫完所有正確筆畫會自動過關領幣
                </span>
              </>
            )}
            {TW_STROKE_DIFF_CHARS.has(activeChar) && !fallbackCanvas && (
              <div
                role="note"
                className="flex w-full flex-wrap items-center justify-between gap-2 rounded-2xl border border-amber-200 bg-amber-50/90 px-3.5 py-2.5 text-left text-xs font-bold text-amber-900"
              >
                <span className="min-w-0 flex-1 leading-relaxed">
                  💡 提醒：「{activeChar}」的開源描紅字庫筆順與臺灣教育部國字標準筆順略有差異，建議參考課本筆順，或切換為自由手寫畫布練習！
                </span>
                <button
                  type="button"
                  onClick={() => {
                    playTap();
                    setFallbackCanvas(true);
                    setStatusMessage(
                      `✏️ 已為「${activeChar}」切換為自由手寫畫布，請依臺灣教育部標準筆順在田字格裡書寫！`,
                    );
                  }}
                  className="min-h-[40px] shrink-0 rounded-xl border border-amber-300 bg-white px-3 py-1.5 text-xs font-black text-amber-900 hover:bg-amber-100"
                >
                  改用自由手寫畫布
                </button>
              </div>
            )}
            {fallbackCanvas && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    playTap();
                    clearFallbackCanvas();
                  }}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-black text-slate-700 hover:bg-slate-100"
                >
                  <Eraser className="h-3.5 w-3.5" />
                  <span>清除重寫</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (!hasVisibleFallbackInk()) {
                      playTap();
                      setStatusMessage(
                        '✏️ 請先在田字格裡完整寫出這個字（不可留白或只畫一小點），再按完成喔！',
                      );
                      return;
                    }
                    if (stageMode === 'dictation' || stageMode === 'blind') {
                      setDictationRevealed(true);
                      if (stageMode === 'dictation') {
                        setDictationPassed((prev) =>
                          prev.includes(activeChar)
                            ? prev
                            : [...prev, activeChar],
                        );
                      }
                    }
                    markCharacterCompleted(activeChar);
                  }}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-emerald-500 px-3.5 py-1.5 text-xs font-black text-white shadow-2xs hover:bg-emerald-400"
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  <span>我寫好了，完成本字 ✓</span>
                </button>
              </>
            )}
          </div>
        </div>

        <div className="flex flex-col justify-between space-y-5">
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-4xl font-black text-slate-900">
                    {(stageMode === 'dictation' || stageMode === 'blind') &&
                    !dictationRevealed
                      ? '？'
                      : activeChar}
                  </span>
                  {activeEntry.zhuyin && (
                    <span className="inline-flex items-center gap-1 rounded-xl border border-sky-200 bg-sky-50 px-2.5 py-1 text-sm font-black text-sky-900">
                      <span className="text-xs font-bold text-sky-600">注音</span>
                      <span className="tracking-wider">{activeEntry.zhuyin}</span>
                    </span>
                  )}
                  <span className="rounded-xl bg-amber-100 px-3 py-1 text-xs font-black text-amber-900">
                    造詞：
                    {(stageMode === 'dictation' || stageMode === 'blind') &&
                    !dictationRevealed
                      ? activeEntry.word.replaceAll(activeChar, '（　）')
                      : activeEntry.word}
                  </span>
                </div>
                <p className="mt-1 text-xs font-bold text-slate-500">
                  已練習 {practicedCount} 次
                  {dictationPassed.length > 0 &&
                    ` · 本次聽寫過關 ${dictationPassed.length} 字`}
                </p>
              </div>

              {speechAvailable && (
                <button
                  type="button"
                  onClick={speakCurrentChar}
                  className="inline-flex items-center gap-1.5 rounded-2xl border border-violet-200 bg-violet-50 px-4 py-2 text-xs font-black text-violet-700 hover:bg-violet-100"
                >
                  <Volume2 className="h-4 w-4" />
                  <span>聽字音與造詞</span>
                </button>
              )}
            </div>

            {/* 四段式切換按鈕 */}
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              <button
                type="button"
                onClick={() => {
                  playTap();
                  setStageMode('demo');
                }}
                className={`flex items-center justify-center gap-1.5 rounded-2xl border-2 px-3 py-2.5 text-xs font-black transition sm:text-sm ${
                  stageMode === 'demo'
                    ? 'border-sky-500 bg-sky-50 text-sky-900 shadow-xs'
                    : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                }`}
              >
                <Eye className="h-4 w-4" />
                <span>1. 看筆順</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  playTap();
                  setStageMode('trace');
                }}
                className={`flex items-center justify-center gap-1.5 rounded-2xl border-2 px-3 py-2.5 text-xs font-black transition sm:text-sm ${
                  stageMode === 'trace'
                    ? 'border-amber-500 bg-amber-50 text-amber-900 shadow-xs'
                    : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                }`}
              >
                <PenTool className="h-4 w-4" />
                <span>2. 描紅寫</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  playTap();
                  setStageMode('blind');
                }}
                className={`flex items-center justify-center gap-1.5 rounded-2xl border-2 px-3 py-2.5 text-xs font-black transition sm:text-sm ${
                  stageMode === 'blind'
                    ? 'border-emerald-500 bg-emerald-50 text-emerald-900 shadow-xs'
                    : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                }`}
              >
                <Sparkles className="h-4 w-4" />
                <span>3. 空白盲寫</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  playTap();
                  setStageMode('dictation');
                }}
                className={`flex items-center justify-center gap-1.5 rounded-2xl border-2 px-3 py-2.5 text-xs font-black transition sm:text-sm ${
                  stageMode === 'dictation'
                    ? 'border-violet-500 bg-violet-50 text-violet-900 shadow-xs'
                    : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                }`}
              >
                <Volume2 className="h-4 w-4" />
                <span>4. 聽寫小考</span>
              </button>
            </div>

            <div className="rounded-2xl border border-sky-200 bg-sky-50/70 px-4 py-3 text-sm font-bold text-sky-900">
              {statusMessage}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
            <button
              type="button"
              disabled={selectedIndex <= 0}
              onClick={() => {
                playTap();
                setSelectedIndex((prev) => Math.max(0, prev - 1));
              }}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-black text-slate-700 hover:bg-slate-50 disabled:opacity-40"
            >
              ← 上一個字
            </button>
            <button
              type="button"
              disabled={selectedIndex >= wordList.length - 1}
              onClick={() => {
                playTap();
                setSelectedIndex((prev) =>
                  Math.min(wordList.length - 1, prev + 1),
                );
              }}
              className="btn-3d rounded-xl bg-amber-400 px-5 py-2 text-xs font-black text-slate-900 shadow-[0_3px_0_#d97706] hover:bg-amber-300 disabled:opacity-40"
            >
              下一個字 →
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}

export default HanziPractice;
