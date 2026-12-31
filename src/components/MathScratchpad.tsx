import { Eraser, Layers, Maximize2, PanelRight, PenTool, Trash2, Undo2, X } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { playTap } from '../utils/sound';

export type ScratchpadLayout = 'inline' | 'overlay' | 'split';

interface MathScratchpadProps {
  questionKey: string;
  layout?: ScratchpadLayout;
  onLayoutChange?: (next: ScratchpadLayout) => void;
  onClose?: () => void;
  titleLabel?: string;
}

const MAX_UNDO_STEPS = 20;

const PEN_COLORS = [
  { id: 'slate', hex: '#0f172a', label: '深黑' },
  { id: 'sky', hex: '#0284c7', label: '藍色' },
  { id: 'rose', hex: '#e11d48', label: '紅色' },
] as const;

export function MathScratchpad({
  questionKey,
  layout = 'inline',
  onLayoutChange,
  onClose,
  titleLabel = '數學計算草稿板（支援平板手指／Apple Pencil，換題自動清空）',
}: MathScratchpadProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const isDrawingRef = useRef(false);
  const historyRef = useRef<ImageData[]>([]);
  const [penColor, setPenColor] = useState<string>('#0f172a');
  const [isEraser, setIsEraser] = useState(false);
  const [canUndo, setCanUndo] = useState(false);

  const syncCanvasResolution = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const dpr = typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1;
    const cssWidth = rect.width > 0 ? rect.width : 640;
    const cssHeight = rect.height > 0 ? rect.height : layout === 'overlay' ? 520 : 200;
    const targetW = Math.round(cssWidth * dpr);
    const targetH = Math.round(cssHeight * dpr);
    if (canvas.width !== targetW || canvas.height !== targetH) {
      let snapshot: HTMLCanvasElement | null = null;
      if (canvas.width > 0 && canvas.height > 0 && historyRef.current.length > 0) {
        snapshot = document.createElement('canvas');
        snapshot.width = canvas.width;
        snapshot.height = canvas.height;
        const sctx = snapshot.getContext('2d');
        sctx?.drawImage(canvas, 0, 0);
      }
      canvas.width = targetW;
      canvas.height = targetH;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        if (snapshot) {
          ctx.drawImage(snapshot, 0, 0, snapshot.width, snapshot.height, 0, 0, targetW, targetH);
        }
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      }
    }
  }, [layout]);

  const clearCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    if (canvas) {
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.save();
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.restore();
      }
    }
    historyRef.current = [];
    setCanUndo(false);
  }, []);

  const pushUndoSnapshot = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas || canvas.width <= 0 || canvas.height <= 0) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    try {
      const snap = ctx.getImageData(0, 0, canvas.width, canvas.height);
      historyRef.current.push(snap);
      if (historyRef.current.length > MAX_UNDO_STEPS) {
        historyRef.current.shift();
      }
      setCanUndo(historyRef.current.length > 0);
    } catch {
      // jsdom or tainted canvas fallback: ignore snapshot errors safely
    }
  }, []);

  const handleUndo = useCallback(() => {
    const canvas = canvasRef.current;
    const prev = historyRef.current.pop();
    setCanUndo(historyRef.current.length > 0);
    if (!canvas || !prev) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.putImageData(prev, 0, 0);
    ctx.restore();
  }, []);

  useEffect(() => {
    syncCanvasResolution();
    clearCanvas();
  }, [clearCanvas, syncCanvasResolution, questionKey]);

  useEffect(() => {
    syncCanvasResolution();
  }, [layout, syncCanvasResolution]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(() => {
      syncCanvasResolution();
    });
    observer.observe(canvas);
    return () => observer.disconnect();
  }, [syncCanvasResolution]);

  useEffect(() => {
    const canvasEl = canvasRef.current;
    return () => {
      historyRef.current = [];
      if (canvasEl) {
        canvasEl.width = 0;
        canvasEl.height = 0;
      }
    };
  }, []);

  const getCoords = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    return {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    syncCanvasResolution();
    pushUndoSnapshot();
    try {
      canvas.setPointerCapture(e.pointerId);
    } catch {
      // ignore synthetic events without active pointer id
    }
    const coords = getCoords(e);
    if (!coords) return;
    const { x, y } = coords;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const dpr = typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    isDrawingRef.current = true;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    if (isEraser) {
      ctx.globalCompositeOperation = 'destination-out';
      ctx.lineWidth = 22;
    } else {
      ctx.globalCompositeOperation = 'source-over';
      ctx.strokeStyle = penColor;
      ctx.lineWidth = e.pointerType === 'pen' ? 3 : 4;
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawingRef.current) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const coords = getCoords(e);
    if (!coords) return;
    const { x, y } = coords;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.lineTo(x, y);
    ctx.stroke();
  };

  const handlePointerUp = () => {
    isDrawingRef.current = false;
  };

  const isOverlay = layout === 'overlay';
  const isSplit = layout === 'split';

  const toolbar = (
    <div
      className={`flex flex-wrap items-center justify-between gap-2 ${
        isOverlay
          ? 'rounded-2xl border border-sky-300 bg-white/95 px-3 py-2 shadow-lg backdrop-blur-xs'
          : 'mb-2'
      }`}
    >
      <div className="flex items-center gap-1.5 text-xs font-black text-sky-900">
        <PenTool className="h-3.5 w-3.5 shrink-0" />
        <span>{titleLabel}</span>
      </div>

      <div className="flex flex-wrap items-center gap-1">
        {PEN_COLORS.map((c) => (
          <button
            key={c.id}
            type="button"
            aria-label={`畫筆顏色：${c.label}`}
            onClick={() => {
              playTap();
              setIsEraser(false);
              setPenColor(c.hex);
            }}
            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full transition hover:bg-sky-100/70"
          >
            <span
              className={`h-7 w-7 rounded-full border-2 transition ${
                !isEraser && penColor === c.hex
                  ? 'scale-110 border-amber-400 ring-2 ring-amber-200'
                  : 'border-white shadow-xs'
              }`}
              style={{ backgroundColor: c.hex }}
            />
          </button>
        ))}

        <button
          type="button"
          onClick={() => {
            playTap();
            setIsEraser((prev) => !prev);
          }}
          aria-pressed={isEraser}
          className={`inline-flex min-h-[44px] items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-black transition ${
            isEraser
              ? 'border-amber-400 bg-amber-100 text-amber-900'
              : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-100'
          }`}
        >
          <Eraser className="h-3.5 w-3.5" />
          <span>橡皮擦</span>
        </button>

        <button
          type="button"
          disabled={!canUndo}
          onClick={() => {
            playTap();
            handleUndo();
          }}
          aria-label="復原一步"
          className="inline-flex min-h-[44px] items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-black text-slate-600 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40"
        >
          <Undo2 className="h-3.5 w-3.5" />
          <span>復原</span>
        </button>

        <button
          type="button"
          onClick={() => {
            playTap();
            clearCanvas();
          }}
          className="inline-flex min-h-[44px] items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-black text-slate-600 hover:bg-rose-50 hover:text-rose-700"
        >
          <Trash2 className="h-3.5 w-3.5" />
          <span>清空</span>
        </button>

        {onLayoutChange && (
          <div className="flex items-center gap-1 pl-1">
            {!isOverlay && (
              <button
                type="button"
                onClick={() => {
                  playTap();
                  onLayoutChange('overlay');
                }}
                aria-label="切換為半透明疊題計算"
                className="inline-flex min-h-[44px] items-center gap-1 rounded-lg border border-sky-200 bg-white px-2.5 py-1.5 text-xs font-black text-sky-800 hover:bg-sky-100"
              >
                <Maximize2 className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">疊題</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                playTap();
                onLayoutChange(isSplit ? 'inline' : 'split');
              }}
              aria-label={isSplit ? '切換為上方內嵌草稿板' : '切換為右側分割草稿區'}
              className="hidden min-h-[44px] items-center gap-1 rounded-lg border border-sky-200 bg-white px-2.5 py-1.5 text-xs font-black text-sky-800 hover:bg-sky-100 lg:inline-flex"
            >
              {isSplit ? <Layers className="h-3.5 w-3.5" /> : <PanelRight className="h-3.5 w-3.5" />}
              <span>{isSplit ? '內嵌' : '右側分割'}</span>
            </button>
            {isOverlay && (
              <button
                type="button"
                onClick={() => {
                  playTap();
                  onLayoutChange('inline');
                }}
                aria-label="退出疊題模式"
                className="inline-flex min-h-[44px] items-center gap-1 rounded-lg border border-amber-300 bg-amber-100 px-2.5 py-1.5 text-xs font-black text-amber-900 hover:bg-amber-200"
              >
                <Layers className="h-3.5 w-3.5" />
                <span>返回版面</span>
              </button>
            )}
          </div>
        )}

        {onClose && (
          <button
            type="button"
            onClick={() => {
              playTap();
              onClose();
            }}
            aria-label="關閉草稿板"
            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-100"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>
    </div>
  );

  if (isOverlay) {
    return (
      <div
        role="region"
        aria-label="半透明疊題計算草稿板"
        className="fixed inset-0 z-40 flex flex-col p-3 sm:p-4"
        style={{ backgroundColor: 'rgba(255, 253, 247, 0.72)' }}
      >
        <div className="mb-2 flex justify-center">{toolbar}</div>
        <canvas
          ref={canvasRef}
          width={800}
          height={600}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          className="min-h-0 flex-1 w-full cursor-crosshair rounded-2xl border-2 border-dashed border-sky-400/80 select-none"
          style={{ touchAction: 'none' }}
        />
      </div>
    );
  }

  return (
    <div
      className={`${
        isSplit ? 'flex h-full flex-col' : 'mt-4'
      } rounded-2xl border-2 border-sky-200 bg-sky-50/50 p-3`}
    >
      {toolbar}
      <canvas
        ref={canvasRef}
        width={640}
        height={200}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        className={`${
          isSplit ? 'min-h-[260px] flex-1' : 'h-48'
        } w-full cursor-crosshair rounded-xl border border-sky-200 bg-white select-none`}
        style={{
          touchAction: 'none',
          backgroundImage: 'radial-gradient(#cbd5e1 1px, transparent 1px)',
          backgroundSize: '20px 20px',
        }}
      />
    </div>
  );
}

