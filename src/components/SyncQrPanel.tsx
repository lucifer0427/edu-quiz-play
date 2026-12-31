import { Check, Copy, QrCode, RefreshCw } from 'lucide-react';
import QRCode from 'qrcode';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { PlayerProgress } from '../types/quiz';
import {
  decodeProgressSyncCode,
  encodeCompactSyncCode,
  encodeProgressSyncCode,
  mergePlayerProgress,
  QR_SAFE_MAX_BYTES,
} from '../utils/progressImport';
import { playTap } from '../utils/sound';

interface SyncQrPanelProps {
  progress: PlayerProgress;
  onImportProgress: (imported: PlayerProgress) => void;
}

export function SyncQrPanel({ progress, onImportProgress }: SyncQrPanelProps) {
  const [expanded, setExpanded] = useState(false);
  const [copied, setCopied] = useState(false);
  const [pasteText, setPasteText] = useState('');
  const [importMode, setImportMode] = useState<'merge' | 'overwrite'>('merge');
  const [statusMsg, setStatusMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const qrCanvasRef = useRef<HTMLCanvasElement>(null);

  const compactCode = useMemo(
    () => (expanded ? encodeCompactSyncCode(progress) : ''),
    [expanded, progress],
  );
  const canRenderQr = expanded && compactCode.length > 0 && compactCode.length <= QR_SAFE_MAX_BYTES;

  useEffect(() => {
    if (!canRenderQr || !qrCanvasRef.current) return;
    void QRCode.toCanvas(qrCanvasRef.current, compactCode, {
      width: 196,
      margin: 2,
      errorCorrectionLevel: 'M',
    }).catch(() => {
      // Ignore canvas render errors in restricted environments
    });
  }, [canRenderQr, compactCode]);

  const handleCopyFullCode = async () => {
    playTap();
    const code = encodeProgressSyncCode(progress);
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setStatusMsg({ ok: true, text: `已複製壓縮同步碼（${code.length} 字元），可貼至 LINE 給另一台裝置！` });
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      setPasteText(code);
      setStatusMsg({ ok: true, text: '已將同步碼填入下方欄位，請長按或 Ctrl+C 複製。' });
    }
  };

  const handleApplyImport = () => {
    playTap();
    const result = decodeProgressSyncCode(pasteText);
    if (!result.ok) {
      setStatusMsg({ ok: false, text: result.error });
      return;
    }
    const nextProgress =
      importMode === 'merge'
        ? mergePlayerProgress(progress, result.progress)
        : result.progress;
    onImportProgress(nextProgress);
    setPasteText('');
    setStatusMsg({
      ok: true,
      text:
        importMode === 'merge'
          ? '已完成智慧合併！兩台裝置的星數、徽章與 FSRS 紀錄已保留。'
          : '已覆蓋更新本機學習紀錄！',
    });
  };

  return (
    <div className="rounded-xl border border-sky-200 bg-sky-50/50 p-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="space-y-0.5 text-xs">
          <div className="flex items-center gap-1.5 font-black text-sky-950">
            <QrCode className="h-4 w-4 text-sky-700" />
            <span>跨裝置同步（QR Code／壓縮短碼）</span>
          </div>
          <p className="font-medium text-sky-900/80">
            純本機離線編碼，僅含匿名暱稱與學習進度（零個資）。
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            playTap();
            setExpanded((prev) => !prev);
            setStatusMsg(null);
          }}
          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-sky-300 bg-white px-3 py-1.5 text-xs font-black text-sky-900 hover:bg-sky-100"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          <span>{expanded ? '收合同步工具' : '開啟跨機同步'}</span>
        </button>
      </div>

      {expanded && (
        <div className="mt-3 space-y-3 border-t border-sky-200/70 pt-3">
          <div className="flex flex-col items-center gap-3 sm:flex-row sm:items-start">
            {canRenderQr ? (
              <div className="flex flex-col items-center gap-1 rounded-xl border border-sky-200 bg-white p-2.5">
                <canvas
                  ref={qrCanvasRef}
                  width={196}
                  height={196}
                  aria-label="跨裝置同步 QR Code"
                  className="h-44 w-44"
                />
                <span className="text-xs font-bold text-slate-600">
                  精簡碼 {compactCode.length} / {QR_SAFE_MAX_BYTES} 字元
                </span>
              </div>
            ) : (
              <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs font-bold text-amber-900 sm:max-w-[210px]">
                紀錄超過 QR 容量（{compactCode.length} 字元），請使用右側「複製同步短碼」或匯出 JSON 檔案。
              </div>
            )}

            <div className="min-w-0 flex-1 space-y-2 text-xs">
              <button
                type="button"
                onClick={() => void handleCopyFullCode()}
                className="inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-xl bg-sky-700 px-3.5 py-2 font-black text-white hover:bg-sky-600"
              >
                {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                <span>{copied ? '已複製同步短碼！' : '複製壓縮同步短碼（可貼 LINE）'}</span>
              </button>

              <div className="space-y-1.5">
                <label className="block font-black text-slate-700">
                  匯入另一台裝置的同步碼（支援 EQP2／EQP1／JSON）：
                </label>
                <textarea
                  value={pasteText}
                  onChange={(e) => setPasteText(e.target.value)}
                  rows={3}
                  placeholder="在此貼上 EQP2:... 或 EQP1:... 同步碼"
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-800 focus:border-sky-500 focus:outline-none"
                />
              </div>

              <div className="flex flex-wrap items-center gap-3 text-xs font-bold text-slate-700">
                <label className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5">
                  <input
                    type="radio"
                    name="sync-import-mode"
                    checked={importMode === 'merge'}
                    onChange={() => setImportMode('merge')}
                  />
                  <span>智慧合併（保留兩機最高進度）</span>
                </label>
                <label className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5">
                  <input
                    type="radio"
                    name="sync-import-mode"
                    checked={importMode === 'overwrite'}
                    onChange={() => setImportMode('overwrite')}
                  />
                  <span>覆蓋本機</span>
                </label>
              </div>

              <button
                type="button"
                disabled={!pasteText.trim()}
                onClick={handleApplyImport}
                className="inline-flex min-h-[44px] w-full items-center justify-center rounded-xl bg-emerald-700 px-3.5 py-2 font-black text-white hover:bg-emerald-600 disabled:cursor-not-allowed disabled:opacity-40"
              >
                套用同步資料
              </button>
            </div>
          </div>

          {statusMsg && (
            <div
              role="status"
              className={`rounded-xl border px-3 py-2 text-xs font-bold ${
                statusMsg.ok
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                  : 'border-rose-200 bg-rose-50 text-rose-900'
              }`}
            >
              {statusMsg.text}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
