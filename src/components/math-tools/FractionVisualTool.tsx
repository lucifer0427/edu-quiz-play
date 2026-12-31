import { useState } from 'react';

function gcd(a: number, b: number): number {
  let x = Math.abs(a);
  let y = Math.abs(b);
  while (y !== 0) {
    const t = y;
    y = x % y;
    x = t;
  }
  return x || 1;
}

function lcm(a: number, b: number): number {
  return Math.abs(a * b) / gcd(a, b);
}

export function FractionVisualTool() {
  const [n1, setN1] = useState(1);
  const [d1, setD1] = useState(2);
  const [n2, setN2] = useState(1);
  const [d2, setD2] = useState(3);
  const [op, setOp] = useState<'+' | '-'>('+');

  const commonDen = lcm(d1, d2);
  const eq1 = n1 * (commonDen / d1);
  const eq2 = n2 * (commonDen / d2);
  const rawNum = op === '+' ? eq1 + eq2 : Math.max(0, eq1 - eq2);
  const isNegativeBlocked = op === '-' && eq1 < eq2;
  const g = gcd(rawNum, commonDen);
  const simpNum = rawNum / g;
  const simpDen = commonDen / g;
  const barMax = Math.max(commonDen, rawNum);

  const renderBar = (filled: number, total: number, colorClass: string, label: string) => (
    <div className="space-y-1">
      <div className="flex items-center justify-between text-xs font-black text-slate-700">
        <span>{label}</span>
        <span className="tabular-nums">
          {filled}/{total}
        </span>
      </div>
      <div className="flex h-9 w-full overflow-hidden rounded-xl border border-slate-200 bg-slate-50">
        {Array.from({ length: barMax }, (_, idx) => {
          const inUnit = idx < total;
          const isFilled = idx < filled;
          return (
            <div
              key={idx}
              className={`h-full flex-1 border-r border-white/80 last:border-r-0 ${
                isFilled ? colorClass : inUnit ? 'bg-white' : 'bg-slate-100/70'
              }`}
            />
          );
        })}
      </div>
    </div>
  );

  return (
    <div className="space-y-4">
      <p className="text-xs font-medium text-slate-600">
        調整分子與分母，觀察兩個異分母分數「通分」切分成相同等分格後，再相加減並約分成最簡分數。
      </p>

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="rounded-2xl border border-sky-200 bg-sky-50/50 p-3 space-y-2 text-xs">
          <div className="font-black text-sky-900">第一個分數：{n1}/{d1}</div>
          <label className="flex items-center gap-2 font-bold text-slate-700">
            <span className="w-10">分子</span>
            <input type="range" min={1} max={d1} value={n1} onChange={(e) => setN1(Number(e.target.value))} className="flex-1" />
            <span className="w-6 text-right tabular-nums">{n1}</span>
          </label>
          <label className="flex items-center gap-2 font-bold text-slate-700">
            <span className="w-10">分母</span>
            <input
              type="range"
              min={2}
              max={8}
              value={d1}
              onChange={(e) => {
                const next = Number(e.target.value);
                setD1(next);
                if (n1 > next) setN1(next);
              }}
              className="flex-1"
            />
            <span className="w-6 text-right tabular-nums">{d1}</span>
          </label>
        </div>

        <div className="rounded-2xl border border-amber-200 bg-amber-50/50 p-3 space-y-2 text-xs">
          <div className="font-black text-amber-900">第二個分數：{n2}/{d2}</div>
          <label className="flex items-center gap-2 font-bold text-slate-700">
            <span className="w-10">分子</span>
            <input type="range" min={1} max={d2} value={n2} onChange={(e) => setN2(Number(e.target.value))} className="flex-1" />
            <span className="w-6 text-right tabular-nums">{n2}</span>
          </label>
          <label className="flex items-center gap-2 font-bold text-slate-700">
            <span className="w-10">分母</span>
            <input
              type="range"
              min={2}
              max={8}
              value={d2}
              onChange={(e) => {
                const next = Number(e.target.value);
                setD2(next);
                if (n2 > next) setN2(next);
              }}
              className="flex-1"
            />
            <span className="w-6 text-right tabular-nums">{d2}</span>
          </label>
        </div>
      </div>

      <div className="flex items-center justify-center gap-2">
        <button
          type="button"
          onClick={() => setOp('+')}
          aria-pressed={op === '+'}
          className={`min-h-[44px] rounded-xl border px-4 text-xs font-black ${
            op === '+' ? 'border-emerald-500 bg-emerald-100 text-emerald-900' : 'border-slate-200 bg-white text-slate-600'
          }`}
        >
          ＋ 分數相加
        </button>
        <button
          type="button"
          onClick={() => setOp('-')}
          aria-pressed={op === '-'}
          className={`min-h-[44px] rounded-xl border px-4 text-xs font-black ${
            op === '-' ? 'border-rose-500 bg-rose-100 text-rose-900' : 'border-slate-200 bg-white text-slate-600'
          }`}
        >
          － 分數相減
        </button>
      </div>

      <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4">
        {renderBar(eq1, commonDen, 'bg-sky-500', `通分後：${n1}/${d1} = ${eq1}/${commonDen}`)}
        {renderBar(eq2, commonDen, 'bg-amber-400', `通分後：${n2}/${d2} = ${eq2}/${commonDen}`)}
        {!isNegativeBlocked ? (
          renderBar(
            rawNum,
            commonDen,
            'bg-emerald-500',
            `結果：${eq1}/${commonDen} ${op} ${eq2}/${commonDen} = ${rawNum}/${commonDen}${
              g > 1 ? `（約分為 ${simpNum}/${simpDen}）` : ''
            }`,
          )
        ) : (
          <div className="rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-xs font-bold text-amber-900">
            國小階段不計算負分數：請調大第一個分數或改用「分數相加」。
          </div>
        )}
      </div>
    </div>
  );
}
