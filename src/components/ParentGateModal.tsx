import { Lock, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { playTap } from '../utils/sound';

interface ParentGateModalProps {
  open: boolean;
  savedPin?: string;
  description?: string;
  onSuccess: () => void;
  onClose: () => void;
}

const CHALLENGES = [
  { a: 37, b: 14 },
  { a: 43, b: 18 },
  { a: 29, b: 16 },
  { a: 34, b: 17 },
  { a: 46, b: 13 },
];

export function ParentGateModal({
  open,
  savedPin,
  description,
  onSuccess,
  onClose,
}: ParentGateModalProps) {
  const [answer, setAnswer] = useState('');
  const [error, setError] = useState('');
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!open) {
      setAnswer('');
      setError('');
      return;
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        playTap();
        setAnswer('');
        setError('');
        onCloseRef.current();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open]);

  const challenge = useMemo(() => {
    const idx = Math.floor(Math.random() * CHALLENGES.length);
    return CHALLENGES[idx];
  }, [open]);

  if (!open) return null;

  const hasPin = Boolean(savedPin && /^\d{4}$/.test(savedPin));

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = answer.trim();
    if (hasPin) {
      if (trimmed === savedPin) {
        setAnswer('');
        setError('');
        onSuccess();
      } else {
        setError('家長密碼不正確，請再試一次。');
      }
      return;
    }

    if (Number(trimmed) === challenge.a * challenge.b) {
      setAnswer('');
      setError('');
      onSuccess();
    } else {
      setError('答案不對喔！請由家長協助計算並輸入正確答案。');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="家長身份驗證"
    >
      <div className="w-full max-w-sm rounded-3xl border-2 border-emerald-300 bg-white p-6 shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2">
            <Lock className="h-5 w-5 text-emerald-600" />
            <h3 className="text-lg font-black text-slate-800">家長管理驗證</h3>
          </div>
          <button
            type="button"
            onClick={() => {
              playTap();
              setAnswer('');
              setError('');
              onClose();
            }}
            aria-label="關閉家長驗證"
            className="min-h-[40px] min-w-[40px] rounded-xl bg-slate-100 p-2 text-slate-500 hover:bg-slate-200"
          >
            <X className="h-4 w-4 mx-auto" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-3">
          {description && (
            <p className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-bold leading-relaxed text-amber-900">
              {description}
            </p>
          )}
          <p className="text-sm font-bold text-slate-700">
            {hasPin
              ? '請輸入 4 位數家長管理密碼：'
              : `請計算成人驗證題以解鎖家長功能：${challenge.a} × ${challenge.b} = ?`}
          </p>
          <input
            type={hasPin ? 'password' : 'number'}
            inputMode="numeric"
            autoFocus
            value={answer}
            onChange={(e) => {
              setAnswer(e.target.value);
              setError('');
            }}
            placeholder={hasPin ? '輸入 4 碼數字密碼' : '輸入計算結果'}
            className="w-full rounded-2xl border-2 border-slate-200 px-4 py-2.5 text-center text-lg font-black text-slate-900 focus:border-emerald-400 focus:outline-none"
          />
          {error && (
            <p className="text-xs font-bold text-rose-600">{error}</p>
          )}
          <button
            type="submit"
            className="btn-3d min-h-[44px] w-full rounded-2xl bg-emerald-600 py-2.5 text-sm font-black text-white shadow-[0_3px_0_#047857] hover:bg-emerald-500"
          >
            確認解鎖
          </button>
        </form>
      </div>
    </div>
  );
}
