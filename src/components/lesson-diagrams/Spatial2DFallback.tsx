import type { Spatial3DSpec } from '../../types/lesson';

interface Spatial2DFallbackProps {
  modelType: Spatial3DSpec['modelType'];
  lengthVal: number;
  widthVal: number;
  heightVal: number;
  radiusVal: number;
  unitLabel: string;
  visibleLayers: number;
  unfoldPercent: number;
}

const LAYER_FILLS = ['#38bdf8', '#60a5fa', '#34d399', '#fbbf24', '#a78bfa', '#fb7185'];

export function Spatial2DFallback({
  modelType,
  lengthVal,
  widthVal,
  heightVal,
  radiusVal,
  unitLabel,
  visibleLayers,
  unfoldPercent,
}: Spatial2DFallbackProps) {
  if (modelType === 'PRISM_PYRAMID_NET') {
    const sides = Math.max(3, Math.min(6, Math.round(lengthVal || 4)));
    const vertices = sides * 2;
    const edges = sides * 3;
    const faces = sides + 2;
    const spread = Math.round(unfoldPercent * 0.55);
    return (
      <svg
        viewBox="0 0 480 230"
        className="h-auto w-full rounded-xl bg-slate-50"
        role="img"
        aria-label={`${sides}角柱展開與頂點邊面計數圖`}
      >
        <text x="240" y="24" textAnchor="middle" className="fill-slate-800 text-xs font-black">
          {sides}角柱展開觀察（展開進度 {unfoldPercent}%）
        </text>
        {/* Side rectangular faces */}
        {Array.from({ length: sides }).map((_, i) => {
          const w = 44;
          const totalW = sides * w;
          const startX = 240 - totalW / 2;
          return (
            <rect
              key={i}
              x={startX + i * w}
              y={80}
              width={w}
              height={72}
              fill="#bae6fd"
              stroke="#0284c7"
              strokeWidth="2"
            />
          );
        })}
        {/* Top and bottom base polygons moving outward with unfoldPercent */}
        <polygon
          points={`240,${42 - Math.round(spread * 0.25)} 214,${78 - Math.round(spread * 0.15)} 266,${78 - Math.round(spread * 0.15)}`}
          fill="#fde68a"
          stroke="#d97706"
          strokeWidth="2"
        />
        <polygon
          points={`240,${192 + Math.round(spread * 0.25)} 214,${156 + Math.round(spread * 0.15)} 266,${156 + Math.round(spread * 0.15)}`}
          fill="#fde68a"
          stroke="#d97706"
          strokeWidth="2"
        />
        <text x="240" y="216" textAnchor="middle" className="fill-slate-700 text-xs font-bold">
          頂點：{vertices} 個 ｜ 邊：{edges} 條 ｜ 面：{faces} 個（2 個底面 + {sides} 個側面）
        </text>
      </svg>
    );
  }

  if (modelType === 'ANGLE_SYMMETRY_3D') {
    const fold = Math.max(0, Math.min(100, unfoldPercent));
    const scaleX = Math.max(0.15, Math.abs(Math.cos((fold * Math.PI) / 100)));
    return (
      <svg
        viewBox="0 0 480 230"
        className="h-auto w-full rounded-xl bg-slate-50"
        role="img"
        aria-label="線對稱與旋轉角摺疊觀察圖"
      >
        <text x="240" y="24" textAnchor="middle" className="fill-slate-800 text-xs font-black">
          線對稱摺疊與旋轉角觀察（摺疊 {fold}%）
        </text>
        <line x1="240" y1="42" x2="240" y2="192" stroke="#e11d48" strokeWidth="2.5" strokeDasharray="6 4" />
        {/* Left fixed half */}
        <polygon points="240,56 156,118 240,180" fill="#bae6fd" stroke="#0284c7" strokeWidth="2.5" />
        {/* Right folding half */}
        <g transform={`translate(240,0) scale(${fold < 50 ? scaleX : -scaleX}, 1) translate(-240,0)`}>
          <polygon points="240,56 324,118 240,180" fill="#a7f3d0" fillOpacity="0.85" stroke="#059669" strokeWidth="2.5" />
        </g>
        <text x="240" y="214" textAnchor="middle" className="fill-slate-700 text-xs font-bold">
          紅色虛線為對稱軸；拖動滑桿觀察左右兩半是否完全重疊
        </text>
      </svg>
    );
  }

  if (modelType === 'CUBOID_BLOCKS') {
    const clampedLayers = Math.max(1, Math.min(heightVal, visibleLayers));
    const perLayer = lengthVal * widthVal;
    const cell = Math.max(14, Math.min(26, Math.floor(150 / Math.max(lengthVal + widthVal * 0.6, heightVal + 2))));
    const isoX = Math.round(cell * 0.78);
    const isoY = Math.round(cell * 0.42);
    const totalW = (lengthVal + widthVal) * isoX;
    const totalH = clampedLayers * cell + widthVal * isoY;
    const originX = 240 - totalW / 2 + widthVal * isoX;
    const originY = 148 + totalH / 2 - widthVal * isoY;

    const blocks: Array<{ x: number; y: number; z: number; fill: string }> = [];
    for (let y = 0; y < clampedLayers; y++) {
      const fill = LAYER_FILLS[y % LAYER_FILLS.length];
      for (let z = 0; z < widthVal; z++) {
        for (let x = 0; x < lengthVal; x++) {
          blocks.push({ x, y, z, fill });
        }
      }
    }

    return (
      <svg
        viewBox="0 0 480 260"
        className="h-auto w-full rounded-xl border border-slate-200 bg-slate-50"
        role="img"
        aria-label={`2D 等角分層積木圖解：長 ${lengthVal} ${unitLabel}、寬 ${widthVal} ${unitLabel}、目前顯示 ${clampedLayers} 層，共 ${perLayer * clampedLayers} 塊`}
      >
        <text x="240" y="24" textAnchor="middle" className="fill-slate-700 text-xs font-black">
          長 {lengthVal} {unitLabel} × 寬 {widthVal} {unitLabel} × 顯示 {clampedLayers} 層（共 {perLayer * clampedLayers} {unitLabel}³）
        </text>
        {blocks.map((b) => {
          const sx = originX + (b.x - b.z) * isoX;
          const sy = originY + (b.x + b.z) * isoY - b.y * cell;
          const topPts = `${sx},${sy - cell} ${sx + isoX},${sy - cell + isoY} ${sx},${sy - cell + isoY * 2} ${sx - isoX},${sy - cell + isoY}`;
          const leftPts = `${sx - isoX},${sy - cell + isoY} ${sx},${sy - cell + isoY * 2} ${sx},${sy + isoY * 2} ${sx - isoX},${sy + isoY}`;
          const rightPts = `${sx + isoX},${sy - cell + isoY} ${sx},${sy - cell + isoY * 2} ${sx},${sy + isoY * 2} ${sx + isoX},${sy + isoY}`;
          return (
            <g key={`${b.x}-${b.y}-${b.z}`} stroke="#0f172a" strokeWidth="1" strokeLinejoin="round">
              <polygon points={topPts} fill={b.fill} fillOpacity="0.95" />
              <polygon points={leftPts} fill={b.fill} fillOpacity="0.72" />
              <polygon points={rightPts} fill={b.fill} fillOpacity="0.52" />
            </g>
          );
        })}
        <text x="240" y="246" textAnchor="middle" className="fill-slate-500 text-xs font-bold">
          每層 {lengthVal} × {widthVal} = {perLayer} 塊｜可拖動下方滑桿逐層觀察體積變化
        </text>
      </svg>
    );
  }

  if (modelType === 'NET_UNFOLD') {
    const surfaceArea =
      2 * (lengthVal * widthVal + widthVal * heightVal + lengthVal * heightVal);
    const showNet = unfoldPercent >= 50;

    if (!showNet) {
      const unit = Math.min(28, 120 / Math.max(lengthVal, widthVal, heightVal));
      const lx = lengthVal * unit;
      const wy = widthVal * unit * 0.55;
      const hz = heightVal * unit;
      const ox = 240 - lx / 2 - wy * 0.35;
      const oy = 148 + hz / 2 - wy * 0.2;
      const dx = wy * 0.85;
      const dy = wy * 0.55;

      return (
        <svg
          viewBox="0 0 480 260"
          className="h-auto w-full rounded-xl border border-slate-200 bg-slate-50"
          role="img"
          aria-label={`2D 長方體示意圖：長 ${lengthVal}、寬 ${widthVal}、高 ${heightVal} ${unitLabel}，表面積 ${surfaceArea} ${unitLabel}²`}
        >
          <text x="240" y="24" textAnchor="middle" className="fill-slate-700 text-xs font-black">
            長方體立體示意圖（表面積 = {surfaceArea} {unitLabel}²）
          </text>
          <polygon
            points={`${ox},${oy - hz} ${ox + lx},${oy - hz} ${ox + lx + dx},${oy - hz - dy} ${ox + dx},${oy - hz - dy}`}
            fill="#bae6fd"
            stroke="#0f172a"
            strokeWidth="1.8"
          />
          <polygon
            points={`${ox},${oy - hz} ${ox + lx},${oy - hz} ${ox + lx},${oy} ${ox},${oy}`}
            fill="#fde68a"
            stroke="#0f172a"
            strokeWidth="1.8"
          />
          <polygon
            points={`${ox + lx},${oy - hz} ${ox + lx + dx},${oy - hz - dy} ${ox + lx + dx},${oy - dy} ${ox + lx},${oy}`}
            fill="#bbf7d0"
            stroke="#0f172a"
            strokeWidth="1.8"
          />
          <text x={ox + lx / 2} y={oy + 20} textAnchor="middle" className="fill-slate-800 text-xs font-black">
            長 {lengthVal} {unitLabel}
          </text>
          <text x={ox + lx + dx + 8} y={oy - hz / 2 - dy / 2 + 4} className="fill-slate-800 text-xs font-black">
            高 {heightVal} {unitLabel}
          </text>
          <text x={ox + lx + dx / 2 + 12} y={oy - dy / 2 + 18} className="fill-slate-700 text-xs font-bold">
            寬 {widthVal} {unitLabel}
          </text>
          <text x="240" y="246" textAnchor="middle" className="fill-slate-500 text-xs font-bold">
            將下方滑桿拉到 50% 以上可切換十字形 6 面展開圖
          </text>
        </svg>
      );
    }

    const scale = Math.min(24, 180 / Math.max(lengthVal + 2 * heightVal, 2 * widthVal + 2 * heightVal));
    const sx = lengthVal * scale;
    const sz = widthVal * scale;
    const sy = heightVal * scale;
    const totalW = sx + 2 * sy;
    const totalH = 2 * sz + 2 * sy;
    const startX = 240 - totalW / 2 + sy;
    const startY = 128 - totalH / 2;

    return (
      <svg
        viewBox="0 0 480 260"
        className="h-auto w-full rounded-xl border border-slate-200 bg-slate-50"
        role="img"
        aria-label={`2D 長方體十字展開圖：長 ${lengthVal}、寬 ${widthVal}、高 ${heightVal} ${unitLabel}，表面積 ${surfaceArea} ${unitLabel}²`}
      >
        <text x="240" y="22" textAnchor="middle" className="fill-slate-700 text-xs font-black">
          長方體十字展開圖：3 組全等長方形，表面積 = {surfaceArea} {unitLabel}²
        </text>
        {/* 頂面 */}
        <rect x={startX} y={startY} width={sx} height={sz} fill="#bae6fd" stroke="#0f172a" strokeWidth="1.5" />
        <text x={startX + sx / 2} y={startY + sz / 2 + 4} textAnchor="middle" className="fill-slate-800 text-xs font-bold">
          頂 {lengthVal}×{widthVal}
        </text>
        {/* 後面 */}
        <rect x={startX} y={startY + sz} width={sx} height={sy} fill="#fde68a" stroke="#0f172a" strokeWidth="1.5" />
        <text x={startX + sx / 2} y={startY + sz + sy / 2 + 4} textAnchor="middle" className="fill-slate-800 text-xs font-bold">
          後 {lengthVal}×{heightVal}
        </text>
        {/* 左面 */}
        <rect x={startX - sy} y={startY + sz + sy} width={sy} height={sz} fill="#bbf7d0" stroke="#0f172a" strokeWidth="1.5" />
        <text x={startX - sy / 2} y={startY + sz + sy + sz / 2 + 4} textAnchor="middle" className="fill-slate-800 text-xs font-bold">
          左
        </text>
        {/* 底面 */}
        <rect x={startX} y={startY + sz + sy} width={sx} height={sz} fill="#bae6fd" stroke="#0f172a" strokeWidth="1.5" />
        <text x={startX + sx / 2} y={startY + sz + sy + sz / 2 + 4} textAnchor="middle" className="fill-slate-800 text-xs font-bold">
          底 {lengthVal}×{widthVal}
        </text>
        {/* 右面 */}
        <rect x={startX + sx} y={startY + sz + sy} width={sy} height={sz} fill="#bbf7d0" stroke="#0f172a" strokeWidth="1.5" />
        <text x={startX + sx + sy / 2} y={startY + sz + sy + sz / 2 + 4} textAnchor="middle" className="fill-slate-800 text-xs font-bold">
          右
        </text>
        {/* 前面 */}
        <rect x={startX} y={startY + 2 * sz + sy} width={sx} height={sy} fill="#fde68a" stroke="#0f172a" strokeWidth="1.5" />
        <text x={startX + sx / 2} y={startY + 2 * sz + sy + sy / 2 + 4} textAnchor="middle" className="fill-slate-800 text-xs font-bold">
          前 {lengthVal}×{heightVal}
        </text>
        <text x="240" y="246" textAnchor="middle" className="fill-slate-600 text-xs font-bold">
          算式：2 × ({lengthVal}×{widthVal} + {widthVal}×{heightVal} + {lengthVal}×{heightVal}) = {surfaceArea} {unitLabel}²
        </text>
      </svg>
    );
  }

  if (modelType === 'CYLINDER_UNFOLD') {
    const showNet = unfoldPercent >= 50;
    const circumferenceText = `2 × π × ${radiusVal} ≈ ${(2 * 3.14 * radiusVal).toFixed(1)} ${unitLabel}`;
    if (!showNet) {
      return (
        <svg
          viewBox="0 0 480 260"
          className="h-auto w-full rounded-xl border border-slate-200 bg-slate-50"
          role="img"
          aria-label={`2D 圓柱示意圖：底面半徑 ${radiusVal} ${unitLabel}，柱高 ${heightVal} ${unitLabel}`}
        >
          <text x="240" y="24" textAnchor="middle" className="fill-slate-700 text-xs font-black">
            圓柱立體示意圖（半徑 {radiusVal} {unitLabel} · 柱高 {heightVal} {unitLabel}）
          </text>
          <rect x="175" y="72" width="130" height="122" fill="#fde68a" stroke="#0f172a" strokeWidth="1.8" />
          <ellipse cx="240" cy="72" rx="65" ry="20" fill="#bae6fd" stroke="#0f172a" strokeWidth="1.8" />
          <ellipse cx="240" cy="194" rx="65" ry="20" fill="#93c5fd" stroke="#0f172a" strokeWidth="1.8" />
          <line x1="240" y1="72" x2="305" y2="72" stroke="#0f172a" strokeWidth="1.5" strokeDasharray="4 3" />
          <text x="272" y="64" textAnchor="middle" className="fill-slate-900 text-xs font-black">
            r = {radiusVal}
          </text>
          <text x="320" y="138" className="fill-slate-900 text-xs font-black">
            高 {heightVal} {unitLabel}
          </text>
          <text x="240" y="246" textAnchor="middle" className="fill-slate-500 text-xs font-bold">
            將下方滑桿拉到 50% 以上可檢視圓柱展開圖
          </text>
        </svg>
      );
    }

    return (
      <svg
        viewBox="0 0 480 260"
        className="h-auto w-full rounded-xl border border-slate-200 bg-slate-50"
        role="img"
        aria-label={`2D 圓柱展開圖：上下圓底面半徑 ${radiusVal} ${unitLabel}，側面長方形寬為底圓周長、高為 ${heightVal} ${unitLabel}`}
      >
        <text x="240" y="24" textAnchor="middle" className="fill-slate-700 text-xs font-black">
          圓柱展開圖：2 個圓底面 ＋ 1 個側面長方形
        </text>
        <circle cx="240" cy="64" r="28" fill="#bae6fd" stroke="#0f172a" strokeWidth="1.6" />
        <line x1="240" y1="64" x2="268" y2="64" stroke="#0f172a" strokeWidth="1.4" />
        <text x="280" y="68" className="fill-slate-800 text-xs font-bold">
          半徑 {radiusVal} {unitLabel}
        </text>
        <rect x="112" y="92" width="256" height="82" fill="#fde68a" stroke="#0f172a" strokeWidth="1.6" />
        <text x="240" y="128" textAnchor="middle" className="fill-slate-900 text-xs font-black">
          側面展開寬＝底圓周長（{circumferenceText}）
        </text>
        <text x="240" y="148" textAnchor="middle" className="fill-slate-700 text-xs font-bold">
          長方形面積＝底圓周長 × 柱高
        </text>
        <text x="380" y="138" className="fill-slate-900 text-xs font-black">
          高 {heightVal} {unitLabel}
        </text>
        <circle cx="240" cy="202" r="28" fill="#bae6fd" stroke="#0f172a" strokeWidth="1.6" />
        <text x="240" y="248" textAnchor="middle" className="fill-slate-500 text-xs font-bold">
          側面捲起後，長方形的長邊剛好包住上下兩個圓底面的周長
        </text>
      </svg>
    );
  }

  // EARTH_MOON_SUN
  return (
    <svg
      viewBox="0 0 480 260"
      className="h-auto w-full rounded-xl border border-slate-200 bg-slate-900"
      role="img"
      aria-label="2D 日地月軌道平面示意圖：地球繞太陽公轉，月球繞地球公轉"
    >
      <text x="240" y="24" textAnchor="middle" className="fill-slate-100 text-xs font-black">
        日、地、月相對位置與公轉軌道平面示意圖
      </text>
      {/* 地球公轉軌道 */}
      <ellipse cx="220" cy="136" rx="145" ry="72" fill="none" stroke="#38bdf8" strokeWidth="1.5" strokeDasharray="6 5" />
      {/* 太陽 */}
      <circle cx="220" cy="136" r="32" fill="#f59e0b" />
      <text x="220" y="141" textAnchor="middle" className="fill-slate-950 text-xs font-black">
        太陽
      </text>
      {/* 月球繞地軌道 */}
      <circle cx="365" cy="136" r="34" fill="none" stroke="#cbd5e1" strokeWidth="1.2" strokeDasharray="4 4" />
      {/* 地球 */}
      <circle cx="365" cy="136" r="14" fill="#0ea5e9" stroke="#e0f2fe" strokeWidth="1.5" />
      <text x="365" y="170" textAnchor="middle" className="fill-sky-200 text-xs font-black">
        地球
      </text>
      {/* 月球 */}
      <circle cx="399" cy="136" r="6" fill="#cbd5e1" />
      <text x="415" y="140" className="fill-slate-200 text-xs font-bold">
        月球
      </text>
      {/* 方向提示 */}
      <path d="M 110 88 Q 145 64 190 66" fill="none" stroke="#38bdf8" strokeWidth="2" markerEnd="url(#arrow-sky)" />
      <defs>
        <marker id="arrow-sky" markerWidth="8" markerHeight="8" refX="6" refY="4" orient="auto">
          <path d="M0,0 L8,4 L0,8 Z" fill="#38bdf8" />
        </marker>
      </defs>
      <text x="240" y="242" textAnchor="middle" className="fill-slate-300 text-xs font-bold">
        地球繞太陽公轉一圈約 1 年；月球繞地球公轉一圈約 1 個月（示意非真實比例）
      </text>
    </svg>
  );
}
export default Spatial2DFallback;
