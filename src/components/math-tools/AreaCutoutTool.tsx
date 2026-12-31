import { useState } from 'react';

type ShapeKind = 'parallelogram' | 'triangle' | 'trapezoid';

export function AreaCutoutTool() {
  const [shape, setShape] = useState<ShapeKind>('parallelogram');
  const [slide, setSlide] = useState(0); // 0..100

  const base = 8;
  const top = 4;
  const height = 5;
  const t = slide / 100;

  const px = 30; // scale per unit
  const ox = 40;
  const oy = 180;
  const hPx = height * px;
  const bPx = base * px;
  const topPx = top * px;
  const slantPx = 60;

  const area =
    shape === 'parallelogram'
      ? base * height
      : shape === 'triangle'
        ? (base * height) / 2
        : ((top + base) * height) / 2;

  const formulaText =
    shape === 'parallelogram'
      ? `面積 = 底 × 高 = ${base} × ${height} = ${area}`
      : shape === 'triangle'
        ? `兩個全等三角形拼成平行四邊形：面積 = 底 × 高 ÷ 2 = ${base} × ${height} ÷ 2 = ${area}`
        : `兩個全等梯形拼成平行四邊形：面積 = (上底 + 下底) × 高 ÷ 2 = (${top} + ${base}) × ${height} ÷ 2 = ${area}`;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {(
          [
            ['parallelogram', '平行四邊形'],
            ['triangle', '三角形'],
            ['trapezoid', '梯形'],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => {
              setShape(id);
              setSlide(0);
            }}
            aria-pressed={shape === id}
            className={`min-h-[44px] rounded-xl border px-3.5 text-xs font-black transition ${
              shape === id
                ? 'border-indigo-500 bg-indigo-100 text-indigo-900'
                : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-slate-50 p-2">
        <svg viewBox="0 0 460 220" className="h-52 w-full" aria-label="面積切割拼圖視覺化">
          <defs>
            <pattern id="areaGrid" width="30" height="30" patternUnits="userSpaceOnUse">
              <path d="M 30 0 L 0 0 0 30" fill="none" stroke="#e2e8f0" strokeWidth="1" />
            </pattern>
          </defs>
          <rect width="460" height="220" fill="url(#areaGrid)" />

          {shape === 'parallelogram' && (
            <>
              <polygon
                points={`${ox + slantPx},${oy - hPx} ${ox + bPx},${oy - hPx} ${ox + bPx},${oy} ${ox + slantPx},${oy}`}
                fill="#bfdbfe"
                stroke="#2563eb"
                strokeWidth="2"
              />
              <polygon
                points={`${ox},${oy} ${ox + slantPx},${oy} ${ox + slantPx},${oy - hPx}`}
                fill="#fde68a"
                stroke="#d97706"
                strokeWidth="2"
                transform={`translate(${bPx * t}, 0)`}
              />
              <text x={ox + bPx / 2} y={oy + 20} fontSize="13" fontWeight="bold" fill="#1e3a8a" textAnchor="middle">
                底 = {base}
              </text>
              <text x={ox + slantPx - 12} y={oy - hPx / 2} fontSize="13" fontWeight="bold" fill="#b45309" textAnchor="end">
                高 = {height}
              </text>
            </>
          )}

          {shape === 'triangle' && (
            <>
              <polygon
                points={`${ox},${oy} ${ox + bPx},${oy} ${ox + slantPx},${oy - hPx}`}
                fill="#bbf7d0"
                stroke="#16a34a"
                strokeWidth="2"
              />
              <polygon
                points={`${ox},${oy} ${ox + bPx},${oy} ${ox + slantPx},${oy - hPx}`}
                fill="#fde68a"
                stroke="#d97706"
                strokeWidth="2"
                opacity={0.35 + 0.65 * t}
                transform={`translate(${(bPx + slantPx) * t}, ${-hPx * t}) rotate(${180 * t}, ${ox}, ${oy})`}
              />
              <text x={ox + bPx / 2} y={oy + 20} fontSize="13" fontWeight="bold" fill="#14532d" textAnchor="middle">
                底 = {base}（拼成後為 2 倍面積）
              </text>
            </>
          )}

          {shape === 'trapezoid' && (
            <>
              <polygon
                points={`${ox},${oy} ${ox + bPx},${oy} ${ox + slantPx + topPx},${oy - hPx} ${ox + slantPx},${oy - hPx}`}
                fill="#ddd6fe"
                stroke="#6d28d9"
                strokeWidth="2"
              />
              <polygon
                points={`${ox},${oy} ${ox + bPx},${oy} ${ox + slantPx + topPx},${oy - hPx} ${ox + slantPx},${oy - hPx}`}
                fill="#fbcfe8"
                stroke="#be185d"
                strokeWidth="2"
                opacity={0.3 + 0.7 * t}
                transform={`translate(${(bPx + slantPx + topPx) * t}, ${-hPx * t}) rotate(${180 * t}, ${ox}, ${oy})`}
              />
              <text x={ox + bPx / 2} y={oy + 20} fontSize="13" fontWeight="bold" fill="#4c1d95" textAnchor="middle">
                下底 = {base} · 上底 = {top} · 高 = {height}
              </text>
            </>
          )}
        </svg>
      </div>

      <label className="flex items-center gap-3 text-xs font-black text-slate-700">
        <span>拖曳平移拼合：</span>
        <input
          type="range"
          min={0}
          max={100}
          value={slide}
          onChange={(e) => setSlide(Number(e.target.value))}
          aria-label="拖曳剪下並平移拼成長方形"
          className="flex-1"
        />
        <span className="w-10 text-right tabular-nums">{slide}%</span>
      </label>

      <div className="rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-3 text-xs font-black text-indigo-950">
        📐 {formulaText}
      </div>
    </div>
  );
}
