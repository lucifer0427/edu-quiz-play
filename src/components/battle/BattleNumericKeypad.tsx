import { playTap } from '../../utils/sound';

interface BattleNumericKeypadProps {
  numericInput: string;
  onNumericInputChange: (updater: (prev: string) => string) => void;
  onSubmitNumericInput: () => void;
}

const NUMERIC_KEYS = [
  '1',
  '2',
  '3',
  '⌫',
  '4',
  '5',
  '6',
  '-',
  '7',
  '8',
  '9',
  '.',
  '0',
  '清除',
];

export function BattleNumericKeypad({
  numericInput,
  onNumericInputChange,
  onSubmitNumericInput,
}: BattleNumericKeypadProps) {
  return (
    <div className="mt-5 space-y-4 rounded-2xl border-2 border-amber-200 bg-amber-50/60 p-4">
      <div className="flex items-center justify-between gap-2 rounded-xl border-2 border-amber-300 bg-white px-4 py-3">
        <span className="text-xs font-black text-slate-500">你的答案：</span>
        <span className="font-mono text-2xl font-black text-slate-900">
          {numericInput || '—'}
        </span>
      </div>
      <div className="grid grid-cols-4 gap-2">
        {NUMERIC_KEYS.map((key) => (
          <button
            key={key}
            type="button"
            onClick={() => {
              playTap();
              if (key === '⌫') {
                onNumericInputChange((prev) => prev.slice(0, -1));
              } else if (key === '清除') {
                onNumericInputChange(() => '');
              } else if (key === '-') {
                onNumericInputChange((prev) =>
                  prev.startsWith('-') ? prev.slice(1) : `-${prev}`,
                );
              } else if (key === '.') {
                onNumericInputChange((prev) =>
                  prev.includes('.') ? prev : `${prev || '0'}.`,
                );
              } else if (numericInput.length < 12) {
                onNumericInputChange((prev) => prev + key);
              }
            }}
            className={`rounded-xl border border-slate-200 bg-white py-3 text-lg font-black text-slate-800 shadow-2xs hover:bg-sky-50 ${
              key === '清除' ? 'col-span-2 text-sm text-rose-600' : ''
            }`}
          >
            {key}
          </button>
        ))}
        <button
          type="button"
          disabled={
            numericInput.trim() === '' ||
            numericInput.trim() === '-' ||
            !Number.isFinite(Number(numericInput.trim()))
          }
          onClick={onSubmitNumericInput}
          className="col-span-1 rounded-xl bg-indigo-600 py-3 text-sm font-black text-white shadow-xs hover:bg-indigo-500 disabled:opacity-40"
        >
          送出
        </button>
      </div>
    </div>
  );
}
