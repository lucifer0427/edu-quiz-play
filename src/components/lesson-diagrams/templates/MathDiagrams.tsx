import type { SpatialLabel } from '../../../types/lesson';
import {
  gcd,
  listParam,
  numParam,
  strParam,
  type DiagramParams,
  type NodeSelectHandler,
} from '../diagramHelpers';

export function FractionBarTemplate({
  params,
  labels,
  useStaticLabels = true,
}: {
  params: DiagramParams;
  labels: SpatialLabel[];
  useStaticLabels?: boolean;
}) {
  const rawDenominator = Math.max(
    1,
    Math.min(1000, Math.round(numParam(params, 'denominator', 4))),
  );
  const rawScale =
    params.scaleFactor !== undefined
      ? numParam(params, 'scaleFactor', 1)
      : numParam(params, 'splitFactor', 1);
  const scaleFactor = Math.max(1, Math.min(4, Math.round(rawScale)));
  const width = 360;
  const barX = 28;
  const barW = width - 56;

  if (rawDenominator > 12) {
    const numerator = Math.max(
      0,
      Math.min(rawDenominator, Math.round(numParam(params, 'numerator', 50))),
    );
    const pct = Number(((numerator / rawDenominator) * 100).toFixed(1));
    const fillW = (barW * numerator) / rawDenominator;
    const headerLabel =
      (useStaticLabels ? labels[0]?.text : undefined) ??
      `${numerator}/${rawDenominator}（${pct}%）`;
    const footerLabel =
      (useStaticLabels ? labels[1]?.text : undefined) ??
      `整體平分 ${rawDenominator} 份，佔 ${numerator} 份（${pct}%）`;

    return (
      <svg
        viewBox="0 0 360 106"
        className="h-auto w-full max-w-md"
        role="img"
        aria-label={`百分比長條圖 ${numerator}/${rawDenominator}`}
      >
        <text
          x={width / 2}
          y="18"
          textAnchor="middle"
          className="fill-slate-800 text-xs font-black"
        >
          {headerLabel}
        </text>
        <rect
          x={barX}
          y={28}
          width={barW}
          height={36}
          rx="4"
          fill="#f8fafc"
          stroke="#334155"
          strokeWidth="2"
        />
        {fillW > 0 && (
          <rect
            x={barX + 1}
            y={29}
            width={Math.max(0, fillW - 2)}
            height={34}
            rx="3"
            fill="#0ea5e9"
          />
        )}
        {Array.from({ length: 9 }).map((_, idx) => {
          const tickX = barX + ((idx + 1) * barW) / 10;
          return (
            <line
              key={idx}
              x1={tickX}
              y1={28}
              x2={tickX}
              y2={64}
              stroke="#475569"
              strokeWidth="1"
              strokeDasharray="3 2"
            />
          );
        })}
        <text
          x={width / 2}
          y="86"
          textAnchor="middle"
          className="fill-slate-600 text-[11px] font-bold"
        >
          {footerLabel}
        </text>
      </svg>
    );
  }

  const denominator = rawDenominator;
  const numerator = Math.max(
    0,
    Math.min(denominator * 4, Math.round(numParam(params, 'numerator', 1))),
  );
  const isImproper = numerator > denominator;
  const showExpanded = !isImproper && scaleFactor > 1;
  const expandedDen = denominator * scaleFactor;
  const expandedNum = numerator * scaleFactor;

  if (isImproper) {
    const barsCount = Math.min(4, Math.ceil(numerator / denominator));
    const whole = Math.floor(numerator / denominator);
    const rem = numerator % denominator;
    const mixedLabel = rem === 0 ? `${whole}` : `${whole} 又 ${rem}/${denominator}`;
    const svgH = 38 + barsCount * 38 + 22;
    const headerLabel =
      (useStaticLabels ? labels[0]?.text : undefined) ??
      `假分數：${numerator}/${denominator} ＝ ${mixedLabel}`;
    const footerLabel =
      (useStaticLabels ? labels[1]?.text : undefined) ??
      `每條 ${denominator} 等份，共塗 ${numerator} 份`;

    return (
      <svg
        viewBox={`0 0 360 ${svgH}`}
        className="h-auto w-full max-w-md"
        role="img"
        aria-label={`假分數長條圖 ${numerator}/${denominator}`}
      >
        <text
          x={width / 2}
          y="18"
          textAnchor="middle"
          className="fill-slate-800 text-xs font-black"
        >
          {headerLabel}
        </text>
        {Array.from({ length: barsCount }).map((_, bIdx) => (
          <g key={bIdx}>
            {Array.from({ length: denominator }).map((__, idx) => {
              const cellW = barW / denominator;
              const filled = bIdx * denominator + idx < numerator;
              return (
                <rect
                  key={idx}
                  x={barX + idx * cellW}
                  y={28 + bIdx * 38}
                  width={cellW}
                  height={30}
                  fill={filled ? '#0ea5e9' : '#f8fafc'}
                  stroke="#334155"
                  strokeWidth="2"
                />
              );
            })}
          </g>
        ))}
        <text
          x={width / 2}
          y={svgH - 8}
          textAnchor="middle"
          className="fill-slate-600 text-[11px] font-bold"
        >
          {footerLabel}
        </text>
      </svg>
    );
  }

  return (
    <svg
      viewBox={showExpanded ? '0 0 360 154' : '0 0 360 102'}
      className="h-auto w-full max-w-md"
      role="img"
      aria-label={`分數長條圖 ${numerator}/${denominator}`}
    >
      <text
        x={width / 2}
        y="18"
        textAnchor="middle"
        className="fill-slate-800 text-xs font-black"
      >
        {(useStaticLabels ? labels[0]?.text : undefined) ??
          `原分數：${numerator}/${denominator}`}
      </text>

      {Array.from({ length: denominator }).map((_, idx) => {
        const cellW = barW / denominator;
        const filled = idx < numerator;
        return (
          <rect
            key={idx}
            x={barX + idx * cellW}
            y={28}
            width={cellW}
            height={36}
            fill={filled ? '#0ea5e9' : '#f8fafc'}
            stroke="#334155"
            strokeWidth="2"
          />
        );
      })}

      {showExpanded ? (
        <>
          <text
            x={width / 2}
            y="84"
            textAnchor="middle"
            className="fill-emerald-800 text-xs font-black"
          >
            {(useStaticLabels ? labels[1]?.text : undefined) ??
              `擴分 ×${scaleFactor} 後：${expandedNum}/${expandedDen}（等值）`}
          </text>
          {Array.from({ length: expandedDen }).map((_, idx) => {
            const cellW = barW / expandedDen;
            const filled = idx < expandedNum;
            return (
              <rect
                key={idx}
                x={barX + idx * cellW}
                y={94}
                width={cellW}
                height={36}
                fill={filled ? '#10b981' : '#f8fafc'}
                stroke="#334155"
                strokeWidth="1.8"
              />
            );
          })}
          <text
            x={width / 2}
            y="147"
            textAnchor="middle"
            className="fill-slate-600 text-[11px] font-bold"
          >
            {(useStaticLabels ? labels[2]?.text : undefined) ??
              `著色長度完全相同：${numerator}/${denominator} = ${expandedNum}/${expandedDen}`}
          </text>
        </>
      ) : (
        <text
          x={width / 2}
          y="84"
          textAnchor="middle"
          className="fill-slate-600 text-[11px] font-bold"
        >
          {(useStaticLabels ? labels[1]?.text : undefined) ??
            `共 ${denominator} 等份，取其中 ${numerator} 份`}
        </text>
      )}
    </svg>
  );
}

export function RectGeometryTemplate({
  params,
  labels,
  useStaticLabels = true,
}: {
  params: DiagramParams;
  labels: SpatialLabel[];
  useStaticLabels?: boolean;
}) {
  const shape = strParam(params, 'shape', 'rect');
  const rawBase =
    params.base !== undefined ? numParam(params, 'base', 6) : numParam(params, 'width', 6);
  const base = Math.max(2, Math.min(20, rawBase));
  const topBase = Math.max(1, Math.min(18, numParam(params, 'topBase', 4)));
  const height = Math.max(2, Math.min(16, numParam(params, 'height', 4)));
  const unit = strParam(params, 'unit', strParam(params, 'unitLabel', 'cm'));
  const showRightAngles = Boolean(params.showRightAngles);
  const showSymmetryAxes = Boolean(params.showSymmetryAxes);
  const showGrid = Boolean(params.showGrid);
  const formula = strParam(params, 'formula', '');

  const drawW = Math.min(200, Math.max(96, base * 16));
  const drawH = Math.min(92, Math.max(54, height * 12));
  const cx = 180;
  const bottomY = 138;
  const topY = bottomY - drawH;
  const leftX = cx - drawW / 2;
  const rightX = cx + drawW / 2;

  let area = base * height;
  if (shape === 'triangle') area = (base * height) / 2;
  if (shape === 'trapezoid') area = ((topBase + base) * height) / 2;
  const areaText = Number.isInteger(area) ? String(area) : area.toFixed(1);

  const skew = shape === 'parallelogram' ? 28 : 0;
  const topW =
    shape === 'trapezoid'
      ? Math.max(48, Math.min(drawW - 20, (topBase / base) * drawW))
      : drawW;

  const baseLabel =
    (useStaticLabels ? labels.find((l) => l.anchorPointId === 'bottom')?.text : undefined) ??
    `底 ${base} ${unit}`;
  const heightLabel =
    (useStaticLabels ? labels.find((l) => l.anchorPointId === 'height')?.text : undefined) ??
    `高 ${height} ${unit}`;
  const topLabel =
    (useStaticLabels ? labels.find((l) => l.anchorPointId === 'top')?.text : undefined) ??
    (shape === 'trapezoid' ? `上底 ${topBase} ${unit}` : '');
  const centerCaption =
    (useStaticLabels ? labels.find((l) => l.anchorPointId === 'center')?.text : undefined) ??
    (formula ? `公式：${formula}` : `面積 = ${areaText} ${unit}²`);

  return (
    <svg
      viewBox="0 0 360 176"
      className="h-auto w-full max-w-md"
      role="img"
      aria-label={`幾何圖形 底 ${base} 高 ${height}`}
    >
      {shape === 'triangle' ? (
        <>
          <polygon
            points={`${leftX},${bottomY} ${rightX},${bottomY} ${cx - 12},${topY}`}
            fill="#e0f2fe"
            stroke="#0f172a"
            strokeWidth="2.5"
          />
          <line
            x1={cx - 12}
            y1={topY}
            x2={cx - 12}
            y2={bottomY}
            stroke="#e11d48"
            strokeWidth="2"
            strokeDasharray="5 4"
          />
          <rect
            x={cx - 12}
            y={bottomY - 10}
            width="10"
            height="10"
            fill="none"
            stroke="#e11d48"
            strokeWidth="1.5"
          />
          <text
            x={cx + 6}
            y={topY + drawH / 2 + 4}
            className="fill-rose-700 text-xs font-black"
          >
            {heightLabel}
          </text>
        </>
      ) : shape === 'trapezoid' ? (
        <>
          <polygon
            points={`${cx - topW / 2},${topY} ${cx + topW / 2},${topY} ${rightX},${bottomY} ${leftX},${bottomY}`}
            fill="#fef3c7"
            stroke="#0f172a"
            strokeWidth="2.5"
          />
          <line
            x1={cx - topW / 2 + 10}
            y1={topY}
            x2={cx - topW / 2 + 10}
            y2={bottomY}
            stroke="#e11d48"
            strokeWidth="2"
            strokeDasharray="5 4"
          />
          <rect
            x={cx - topW / 2 + 10}
            y={bottomY - 10}
            width="10"
            height="10"
            fill="none"
            stroke="#e11d48"
            strokeWidth="1.5"
          />
          <text
            x={cx}
            y={topY - 8}
            textAnchor="middle"
            className="fill-slate-900 text-xs font-black"
          >
            {topLabel}
          </text>
          <text
            x={cx - topW / 2 + 16}
            y={topY + drawH / 2 + 4}
            className="fill-rose-700 text-xs font-black"
          >
            {heightLabel}
          </text>
        </>
      ) : (
        <>
          <polygon
            points={`${leftX + skew},${topY} ${rightX + skew},${topY} ${rightX},${bottomY} ${leftX},${bottomY}`}
            fill="#e0f2fe"
            stroke="#0f172a"
            strokeWidth="2.5"
          />
          {skew === 0 && showGrid && (
            <>
              {Array.from({ length: Math.max(1, Math.min(12, Math.round(base)) - 1) }).map((_, idx) => {
                const cols = Math.min(12, Math.round(base));
                const gx = leftX + ((idx + 1) * drawW) / cols;
                return (
                  <line
                    key={`vc-${idx}`}
                    x1={gx}
                    y1={topY}
                    x2={gx}
                    y2={bottomY}
                    stroke="#64748b"
                    strokeWidth="1"
                    strokeDasharray="3 3"
                  />
                );
              })}
              {Array.from({ length: Math.max(1, Math.min(10, Math.round(height)) - 1) }).map((_, idx) => {
                const rows = Math.min(10, Math.round(height));
                const gy = topY + ((idx + 1) * drawH) / rows;
                return (
                  <line
                    key={`hr-${idx}`}
                    x1={leftX}
                    y1={gy}
                    x2={rightX}
                    y2={gy}
                    stroke="#64748b"
                    strokeWidth="1"
                    strokeDasharray="3 3"
                  />
                );
              })}
            </>
          )}
          {skew === 0 && showRightAngles && (
            <>
              <rect x={leftX} y={topY} width="9" height="9" fill="none" stroke="#e11d48" strokeWidth="1.6" />
              <rect x={rightX - 9} y={topY} width="9" height="9" fill="none" stroke="#e11d48" strokeWidth="1.6" />
              <rect x={leftX} y={bottomY - 9} width="9" height="9" fill="none" stroke="#e11d48" strokeWidth="1.6" />
              <rect x={rightX - 9} y={bottomY - 9} width="9" height="9" fill="none" stroke="#e11d48" strokeWidth="1.6" />
            </>
          )}
          {skew === 0 && showSymmetryAxes && (
            <>
              <line
                x1={cx}
                y1={topY - 8}
                x2={cx}
                y2={bottomY + 8}
                stroke="#7c3aed"
                strokeWidth="1.8"
                strokeDasharray="5 4"
              />
              <line
                x1={leftX - 8}
                y1={topY + drawH / 2}
                x2={rightX + 8}
                y2={topY + drawH / 2}
                stroke="#7c3aed"
                strokeWidth="1.8"
                strokeDasharray="5 4"
              />
            </>
          )}
          <line
            x1={skew === 0 ? rightX : leftX + skew}
            y1={topY}
            x2={skew === 0 ? rightX : leftX + skew}
            y2={bottomY}
            stroke="#e11d48"
            strokeWidth="2"
            strokeDasharray="5 4"
          />
          {!(skew === 0 && showRightAngles) && (
            <rect
              x={skew === 0 ? rightX - 10 : leftX + skew}
              y={bottomY - 10}
              width="10"
              height="10"
              fill="none"
              stroke="#e11d48"
              strokeWidth="1.5"
            />
          )}
          <text
            x={skew === 0 ? rightX + 10 : leftX + skew + 14}
            y={topY + drawH / 2 + 4}
            className="fill-rose-700 text-xs font-black"
          >
            {heightLabel}
          </text>
        </>
      )}

      <text
        x={cx}
        y={bottomY + 18}
        textAnchor="middle"
        className="fill-slate-900 text-xs font-black"
      >
        {baseLabel}
      </text>
      <text
        x={cx}
        y="170"
        textAnchor="middle"
        className="fill-sky-800 text-xs font-black"
      >
        {centerCaption}
      </text>
    </svg>
  );
}

interface ParsedMarker {
  value: number;
  label: string;
}

function parseNumberLineMarkers(raw: unknown): ParsedMarker[] {
  if (!Array.isArray(raw)) return [];
  const out: ParsedMarker[] = [];
  for (const item of raw) {
    if (item && typeof item === 'object' && 'value' in item) {
      const obj = item as { value?: unknown; label?: unknown };
      const v = Number(obj.value);
      if (Number.isFinite(v)) {
        out.push({
          value: v,
          label: typeof obj.label === 'string' && obj.label.trim() ? obj.label.trim() : String(v),
        });
      }
    } else if (typeof item === 'string' && item.includes(':')) {
      const [labelPart, valPart] = item.split(':');
      const v = Number(valPart);
      if (Number.isFinite(v)) {
        out.push({ value: v, label: labelPart.trim() || String(v) });
      }
    }
  }
  return out;
}

function formatTickValue(v: number, step: number): string {
  if (Math.abs(v) < 1e-9) return '0';
  if (step >= 1 && Number.isInteger(Math.round(v * 1e6) / 1e6)) {
    return String(Math.round(v));
  }
  return String(Number(v.toFixed(4)));
}

export function NumberLineTemplate({
  params,
  labels,
}: {
  params: DiagramParams;
  labels: SpatialLabel[];
}) {
  const min = numParam(params, 'min', 0);
  const rawMax = numParam(params, 'max', 12);
  const max = rawMax > min ? rawMax : min + 2;
  const span = max - min;
  const fallbackStep = span <= 2 ? 0.2 : span >= 1000 ? Math.max(1, Math.round(span / 10)) : 1;
  const rawStep = numParam(params, 'step', fallbackStep);
  const step = rawStep > 0 ? rawStep : fallbackStep;
  const stepA = numParam(params, 'stepA', 0);
  const stepB = numParam(params, 'stepB', 0);

  const highlightList: number[] = Array.isArray(params.highlight)
    ? params.highlight.map((h) => Number(h)).filter((n) => Number.isFinite(n))
    : Number.isFinite(numParam(params, 'highlight', Number.NaN))
      ? [numParam(params, 'highlight', Number.NaN)]
      : [];

  const markers = parseNumberLineMarkers(params.markers);
  const hasHighlightRange =
    params.highlightStart !== undefined && params.highlightEnd !== undefined;
  const rawRangeStart = hasHighlightRange
    ? numParam(params, 'highlightStart', min)
    : min;
  const rawRangeEnd = hasHighlightRange
    ? numParam(params, 'highlightEnd', max)
    : min;
  const rangeLo = Math.max(
    min,
    Math.min(max, Math.min(rawRangeStart, rawRangeEnd)),
  );
  const rangeHi = Math.max(
    min,
    Math.min(max, Math.max(rawRangeStart, rawRangeEnd)),
  );

  const startX = 28;
  const endX = 352;
  const lineY = 74;

  // 若 markers 橫跨多個數量級（如 0.001 ~ 1000 十進位），改用等距階梯呈現避免標籤重疊
  const useLogMarkerLayout =
    markers.length >= 2 &&
    markers.every((m) => m.value > 0) &&
    Math.max(...markers.map((m) => m.value)) / Math.min(...markers.map((m) => m.value)) >= 50;

  if (markers.length >= 2 && useLogMarkerLayout) {
    const stepW = (endX - startX) / (markers.length - 1);
    return (
      <svg
        viewBox="0 0 380 128"
        className="h-auto w-full max-w-lg"
        role="img"
        aria-label="十進位階梯數線圖"
      >
        {labels[0] && (
          <text
            x="190"
            y="16"
            textAnchor="middle"
            className="fill-slate-800 text-xs font-black"
          >
            {labels[0].text}
          </text>
        )}
        <line x1={startX} y1={lineY} x2={endX} y2={lineY} stroke="#0f172a" strokeWidth="2.5" />
        {markers.map((m, idx) => {
          const x = startX + idx * stepW;
          return (
            <g key={`${m.value}-${idx}`}>
              {idx < markers.length - 1 && (
                <path
                  d={`M ${x} ${lineY - 6} Q ${x + stepW / 2} ${lineY - 30} ${x + stepW} ${lineY - 6}`}
                  fill="none"
                  stroke="#0284c7"
                  strokeWidth="1.8"
                  strokeDasharray="3 2"
                />
              )}
              {idx < markers.length - 1 && (
                <text
                  x={x + stepW / 2}
                  y={lineY - 24}
                  textAnchor="middle"
                  className="fill-sky-700 text-[9px] font-black"
                >
                  ×10
                </text>
              )}
              <circle cx={x} cy={lineY} r="5.5" fill="#0ea5e9" stroke="#0f172a" strokeWidth="1.5" />
              <text
                x={x}
                y={lineY + 18}
                textAnchor="middle"
                className="fill-slate-900 text-[10px] font-black"
              >
                {m.value}
              </text>
              <text
                x={x}
                y={lineY + 32}
                textAnchor="middle"
                className="fill-sky-800 text-[10px] font-black"
              >
                {m.label}
              </text>
            </g>
          );
        })}
      </svg>
    );
  }

  const toX = (v: number) => startX + ((v - min) / span) * (endX - startX);

  const safeStep = span / step > 20 ? span / 10 : step;
  const ticks: number[] = [];
  for (let i = 0; i <= 20; i++) {
    const v = Number((min + i * safeStep).toFixed(6));
    if (v > max + 1e-6) break;
    ticks.push(v);
  }

  const jumpsA: number[] = [];
  if (stepA > 0 && span / stepA <= 20) {
    for (let v = min; v + stepA <= max + 1e-6; v = Number((v + stepA).toFixed(6))) {
      jumpsA.push(v);
    }
  }

  const jumpsB: number[] = [];
  if (stepB > 0 && span / stepB <= 20) {
    for (let v = min; v + stepB <= max + 1e-6; v = Number((v + stepB).toFixed(6))) {
      jumpsB.push(v);
    }
  }

  const commonMultiples: number[] = [];
  if (stepA >= 1 && stepB >= 1 && Number.isInteger(stepA) && Number.isInteger(stepB)) {
    const lcmVal = (stepA * stepB) / gcd(stepA, stepB);
    for (let v = lcmVal; v <= max; v += lcmVal) {
      commonMultiples.push(v);
    }
  }

  return (
    <svg
      viewBox="0 0 380 124"
      className="h-auto w-full max-w-lg"
      role="img"
      aria-label={`數線圖 ${min} 到 ${max}`}
    >
      {labels[0] && (
        <text
          x="190"
          y="16"
          textAnchor="middle"
          className="fill-slate-800 text-xs font-black"
        >
          {labels[0].text}
        </text>
      )}

      {jumpsA.map((v) => {
        const x1 = toX(v);
        const x2 = toX(v + stepA);
        const midX = (x1 + x2) / 2;
        return (
          <path
            key={`a-${v}`}
            d={`M ${x1} ${lineY} Q ${midX} ${lineY - 34} ${x2} ${lineY}`}
            fill="none"
            stroke="#0284c7"
            strokeWidth="2"
          />
        );
      })}

      {jumpsB.map((v) => {
        const x1 = toX(v);
        const x2 = toX(v + stepB);
        const midX = (x1 + x2) / 2;
        return (
          <path
            key={`b-${v}`}
            d={`M ${x1} ${lineY} Q ${midX} ${lineY - 22} ${x2} ${lineY}`}
            fill="none"
            stroke="#059669"
            strokeWidth="2"
            strokeDasharray="4 3"
          />
        );
      })}

      <line
        x1={startX}
        y1={lineY}
        x2={endX}
        y2={lineY}
        stroke="#0f172a"
        strokeWidth="2.5"
      />

      {hasHighlightRange && rangeHi > rangeLo && (
        <g>
          <line
            x1={toX(rangeLo)}
            y1={lineY}
            x2={toX(rangeHi)}
            y2={lineY}
            stroke="#0284c7"
            strokeWidth="6"
            strokeLinecap="round"
          />
          <circle
            cx={toX(rangeLo)}
            cy={lineY}
            r="5"
            fill="#0284c7"
            stroke="#0f172a"
            strokeWidth="1.5"
          />
          <circle
            cx={toX(rangeHi)}
            cy={lineY}
            r="5"
            fill="#0284c7"
            stroke="#0f172a"
            strokeWidth="1.5"
          />
        </g>
      )}

      {ticks.map((v) => {
        const x = toX(v);
        const isCommon = commonMultiples.includes(v);
        const isMarked = highlightList.some((h) => Math.abs(v - h) < 1e-6);
        return (
          <g key={v}>
            <line
              x1={x}
              y1={lineY - 5}
              x2={x}
              y2={lineY + 5}
              stroke="#0f172a"
              strokeWidth="1.8"
            />
            {(isCommon || isMarked) && (
              <circle
                cx={x}
                cy={lineY}
                r="5.5"
                fill={isCommon ? '#f59e0b' : '#e11d48'}
                stroke="#0f172a"
                strokeWidth="1.5"
              />
            )}
            <text
              x={x}
              y={lineY + 20}
              textAnchor="middle"
              className={`text-[10px] font-black ${
                isCommon || isMarked ? 'fill-rose-700' : 'fill-slate-700'
              }`}
            >
              {formatTickValue(v, safeStep)}
            </text>
          </g>
        );
      })}

      {highlightList
        .filter(
          (h) =>
            h >= min &&
            h <= max &&
            !ticks.some((v) => Math.abs(v - h) < 1e-6),
        )
        .map((h, idx) => (
          <g key={`hl-${idx}`}>
            <circle
              cx={toX(h)}
              cy={lineY}
              r="5.5"
              fill="#e11d48"
              stroke="#0f172a"
              strokeWidth="1.5"
            />
            <text
              x={toX(h)}
              y={lineY - 12}
              textAnchor="middle"
              className="fill-rose-700 text-[10px] font-black"
            >
              {formatTickValue(h, safeStep)}
            </text>
          </g>
        ))}

      {markers.map((m, idx) => {
        const x = toX(Math.max(min, Math.min(max, m.value)));
        return (
          <g key={`mk-${idx}`}>
            <circle cx={x} cy={lineY} r="5.5" fill="#0284c7" stroke="#0f172a" strokeWidth="1.5" />
            <text
              x={x}
              y={lineY - 12}
              textAnchor="middle"
              className="fill-sky-800 text-[9px] font-black"
            >
              {m.label}
            </text>
          </g>
        );
      })}

      {labels[1] && (
        <text
          x="190"
          y="115"
          textAnchor="middle"
          className="fill-slate-600 text-[11px] font-bold"
        >
          {labels[1].text}
        </text>
      )}
    </svg>
  );
}

export function ClockFaceTemplate({
  params,
  labels,
}: {
  params: DiagramParams;
  labels: SpatialLabel[];
}) {
  const hasAngle = params.angle !== undefined;
  const angle = Math.max(15, Math.min(360, numParam(params, 'angle', 90)));
  const cx = 90;
  const cy = 90;
  const r = 64;

  if (hasAngle) {
    const rad = ((angle - 90) * Math.PI) / 180;
    const endX = cx + Math.cos(rad) * r;
    const endY = cy + Math.sin(rad) * r;
    const largeArc = angle > 180 ? 1 : 0;
    const g = gcd(angle, 360);
    const fracLabel =
      angle >= 360 ? '1 個完整的圓' : `${angle / g}/${360 / g} 圓`;

    return (
      <svg
        viewBox="0 0 260 180"
        className="h-auto w-full max-w-xs"
        role="img"
        aria-label={`扇形圓心角 ${angle} 度`}
      >
        <circle
          cx={cx}
          cy={cy}
          r={r}
          fill="#f8fafc"
          stroke="#94a3b8"
          strokeWidth="2"
        />
        {angle >= 360 ? (
          <circle cx={cx} cy={cy} r={r} fill="#bae6fd" stroke="#0284c7" strokeWidth="2.5" />
        ) : (
          <path
            d={`M ${cx} ${cy} L ${cx} ${cy - r} A ${r} ${r} 0 ${largeArc} 1 ${endX} ${endY} Z`}
            fill="#bae6fd"
            stroke="#0284c7"
            strokeWidth="2.5"
          />
        )}
        <circle cx={cx} cy={cy} r="4" fill="#0f172a" />
        <text x={cx + 8} y={cy + 14} className="fill-slate-900 text-[10px] font-black">
          {labels[0]?.text ?? '圓心'}
        </text>
        <text x="172" y="76" className="fill-sky-900 text-xs font-black">
          圓心角 {angle}°
        </text>
        <text x="172" y="98" className="fill-emerald-800 text-xs font-black">
          佔 {fracLabel}
        </text>
        {labels[1] && (
          <text x="172" y="120" className="fill-slate-600 text-[11px] font-bold">
            {labels[1].text}
          </text>
        )}
      </svg>
    );
  }

  const hasSectorSweep =
    params.startHour !== undefined &&
    params.endHour !== undefined &&
    numParam(params, 'startHour', 12) !== numParam(params, 'endHour', 12);

  if (hasSectorSweep) {
    const sh = numParam(params, 'startHour', 12);
    const eh = numParam(params, 'endHour', sh);
    const degPerHour = Math.max(1, numParam(params, 'degreesPerHour', 30));
    const hourDiff = (((eh - sh) % 12) + 12) % 12 || 12;
    const sweptAngle = Math.min(360, hourDiff * degPerHour);
    const startRad = ((sh % 12) * 30 - 90) * (Math.PI / 180);
    const endRad = (((sh % 12) + hourDiff) * 30 - 90) * (Math.PI / 180);
    const sx = cx + Math.cos(startRad) * r;
    const sy = cy + Math.sin(startRad) * r;
    const ex = cx + Math.cos(endRad) * r;
    const ey = cy + Math.sin(endRad) * r;
    const largeArc = sweptAngle > 180 ? 1 : 0;
    const g = gcd(sweptAngle, 360);
    const fracLabel =
      sweptAngle >= 360 ? '1 個完整的圓' : `${sweptAngle / g}/${360 / g} 圓`;

    return (
      <svg
        viewBox="0 0 260 180"
        className="h-auto w-full max-w-xs"
        role="img"
        aria-label={`鐘面旋轉角度 ${sh} 點到 ${eh} 點 共 ${sweptAngle} 度`}
      >
        <circle cx={cx} cy={cy} r={r} fill="#ffffff" stroke="#0f172a" strokeWidth="2.5" />
        {sweptAngle >= 360 ? (
          <circle cx={cx} cy={cy} r={r} fill="#bae6fd" stroke="#0284c7" strokeWidth="2" />
        ) : (
          <path
            d={`M ${cx} ${cy} L ${sx} ${sy} A ${r} ${r} 0 ${largeArc} 1 ${ex} ${ey} Z`}
            fill="#bae6fd"
            stroke="#0284c7"
            strokeWidth="2"
          />
        )}
        {Array.from({ length: 12 }).map((_, i) => {
          const num = i + 1;
          const ang = (num * 30 - 90) * (Math.PI / 180);
          return (
            <text
              key={num}
              x={cx + Math.cos(ang) * 50}
              y={cy + Math.sin(ang) * 50 + 3.5}
              textAnchor="middle"
              className="fill-slate-800 text-[9px] font-black"
            >
              {num}
            </text>
          );
        })}
        <line
          x1={cx}
          y1={cy}
          x2={cx + Math.cos(startRad) * 42}
          y2={cy + Math.sin(startRad) * 42}
          stroke="#64748b"
          strokeWidth="3"
          strokeDasharray="3 2"
          strokeLinecap="round"
        />
        <line
          x1={cx}
          y1={cy}
          x2={cx + Math.cos(endRad) * 42}
          y2={cy + Math.sin(endRad) * 42}
          stroke="#0f172a"
          strokeWidth="3.5"
          strokeLinecap="round"
        />
        <circle cx={cx} cy={cy} r="4" fill="#0f172a" />
        <text x="170" y="64" className="fill-sky-900 text-xs font-black">
          圓心角 {sweptAngle}°
        </text>
        <text x="170" y="86" className="fill-emerald-800 text-xs font-black">
          走了 {hourDiff} 大格（{fracLabel}）
        </text>
        {labels[0] && (
          <text x="170" y="108" className="fill-slate-700 text-[11px] font-bold">
            {labels[0].text}
          </text>
        )}
        {labels[1] && (
          <text x="170" y="128" className="fill-slate-600 text-[11px] font-bold">
            {labels[1].text}
          </text>
        )}
      </svg>
    );
  }

  const hour =
    numParam(
      params,
      'hour',
      numParam(params, 'hours', numParam(params, 'startHour', 3)),
    ) % 12;
  const minute = Math.max(
    0,
    Math.min(59, numParam(params, 'minute', numParam(params, 'minutes', 0))),
  );
  const hourAngle = ((hour + minute / 60) * 30 - 90) * (Math.PI / 180);
  const minuteAngle = (minute * 6 - 90) * (Math.PI / 180);

  return (
    <svg
      viewBox="0 0 180 180"
      className="h-44 w-44"
      role="img"
      aria-label={`時鐘 ${hour || 12} 點 ${minute} 分`}
    >
      <circle cx={cx} cy={cy} r={r} fill="#ffffff" stroke="#0f172a" strokeWidth="3" />
      {Array.from({ length: 12 }).map((_, i) => {
        const num = i + 1;
        const ang = (num * 30 - 90) * (Math.PI / 180);
        return (
          <text
            key={num}
            x={cx + Math.cos(ang) * 50}
            y={cy + Math.sin(ang) * 50 + 4}
            textAnchor="middle"
            className="fill-slate-800 text-[10px] font-black"
          >
            {num}
          </text>
        );
      })}
      <line
        x1={cx}
        y1={cy}
        x2={cx + Math.cos(hourAngle) * 32}
        y2={cy + Math.sin(hourAngle) * 32}
        stroke="#0f172a"
        strokeWidth="4.5"
        strokeLinecap="round"
      />
      <line
        x1={cx}
        y1={cy}
        x2={cx + Math.cos(minuteAngle) * 48}
        y2={cy + Math.sin(minuteAngle) * 48}
        stroke="#0284c7"
        strokeWidth="3"
        strokeLinecap="round"
      />
      <circle cx={cx} cy={cy} r="4" fill="#0f172a" />
    </svg>
  );
}

export function PlaceValueTemplate({
  params,
  labels,
  activeIndex,
  useStaticLabels = true,
  onSelectNode,
}: {
  params: DiagramParams;
  labels: SpatialLabel[];
  activeIndex: number | null;
  useStaticLabels?: boolean;
  onSelectNode: NodeSelectHandler;
}) {
  const rawVal = Math.max(0, Math.min(9999, Math.round(numParam(params, 'value', 1204))));
  const explicitPlaces = Math.round(numParam(params, 'places', 0));
  const placesCount =
    explicitPlaces >= 2 && explicitPlaces <= 4
      ? explicitPlaces
      : rawVal >= 1000
        ? 4
        : rawVal >= 100
          ? 3
          : 2;

  const allCols = [
    { name: '千位', unit: '個千', digit: Math.floor(rawVal / 1000) % 10, fill: '#ede9fe', stroke: '#7c3aed', block: '#8b5cf6' },
    { name: '百位', unit: '個百', digit: Math.floor(rawVal / 100) % 10, fill: '#e0f2fe', stroke: '#0284c7', block: '#0ea5e9' },
    { name: '十位', unit: '個十', digit: Math.floor(rawVal / 10) % 10, fill: '#dcfce7', stroke: '#16a34a', block: '#22c55e' },
    { name: '個位', unit: '個一', digit: rawVal % 10, fill: '#fef3c7', stroke: '#d97706', block: '#f59e0b' },
  ];
  const cols = allCols.slice(4 - placesCount);
  const width = 440;
  const gap = 12;
  const colW = (width - 24 - gap * (cols.length - 1)) / cols.length;

  return (
    <svg
      viewBox="0 0 440 164"
      className="h-auto w-full max-w-xl"
      role="img"
      aria-label={`位值積木定位板：${rawVal}`}
    >
      {cols.map((col, idx) => {
        const x = 12 + idx * (colW + gap);
        const cx = x + colW / 2;
        const isActive = activeIndex === idx;
        const detail =
          col.digit === 0
            ? `${col.name}是 0，代表沒有積木，寫成數字時這個位置要補 0 佔位！`
            : `${col.name}是 ${col.digit}，代表有 ${col.digit} ${col.unit}。`;

        return (
          <g
            key={col.name}
            role="button"
            tabIndex={0}
            style={{ cursor: 'pointer' }}
            aria-label={detail}
            onClick={() => onSelectNode(idx, `${col.name}：${col.digit}`, detail)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onSelectNode(idx, `${col.name}：${col.digit}`, detail);
              }
            }}
          >
            <rect
              x={x}
              y="10"
              width={colW}
              height="122"
              rx="14"
              fill={col.fill}
              stroke={isActive ? '#0f172a' : col.stroke}
              strokeWidth={isActive ? '3.2' : '2'}
            />
            <text
              x={cx}
              y="30"
              textAnchor="middle"
              className="fill-slate-800 text-[12px] font-black"
            >
              {col.name}
            </text>
            <rect
              x={cx - 18}
              y="38"
              width="36"
              height="30"
              rx="8"
              fill="#ffffff"
              stroke={col.stroke}
              strokeWidth="1.5"
            />
            <text
              x={cx}
              y="59"
              textAnchor="middle"
              className="fill-slate-900 text-[17px] font-black"
            >
              {col.digit}
            </text>

            {/* 視覺化積木數量（最多顯示 9 顆；0 顯示空虛線框） */}
            {col.digit === 0 ? (
              <g>
                <rect
                  x={x + 14}
                  y="78"
                  width={colW - 28}
                  height="42"
                  rx="8"
                  fill="none"
                  stroke={col.stroke}
                  strokeWidth="1.6"
                  strokeDasharray="4 3"
                />
                <text
                  x={cx}
                  y="103"
                  textAnchor="middle"
                  className="fill-slate-500 text-[10px] font-black"
                >
                  空（補 0）
                </text>
              </g>
            ) : (
              Array.from({ length: col.digit }).map((_, bIdx) => {
                const row = Math.floor(bIdx / 3);
                const c = bIdx % 3;
                const bx = cx - 22 + c * 16;
                const by = 78 + row * 15;
                return (
                  <rect
                    key={bIdx}
                    x={bx}
                    y={by}
                    width="12"
                    height="11"
                    rx="3"
                    fill={col.block}
                    stroke="#ffffff"
                    strokeWidth="1"
                  />
                );
              })
            )}
          </g>
        );
      })}
      <text
        x={width / 2}
        y="152"
        textAnchor="middle"
        className="fill-slate-700 text-[11px] font-black"
      >
        {(useStaticLabels ? labels[0]?.text : undefined) ??
          `合起來記作：${rawVal}（點任一欄位聽說明）`}
      </text>
    </svg>
  );
}

interface LinePoint {
  label: string;
  value: number;
}

export function LineChartTemplate({
  params,
  labels,
  activeIndex,
  onSelectNode,
}: {
  params: DiagramParams;
  labels: SpatialLabel[];
  activeIndex: number | null;
  onSelectNode: NodeSelectHandler;
}) {
  const unit = strParam(params, 'unit', '');
  const rawPoints = listParam(params, 'points');
  const parsedPoints: LinePoint[] = rawPoints
    .map((entry) => {
      const [lbl, valStr] = entry.split(':');
      const v = Number(valStr);
      if (!lbl || !Number.isFinite(v)) return null;
      return { label: lbl.trim(), value: v };
    })
    .filter((p): p is LinePoint => p !== null);

  const points: LinePoint[] =
    parsedPoints.length >= 2
      ? parsedPoints
      : [
          { label: '1月', value: 16 },
          { label: '2月', value: 18 },
          { label: '3月', value: 21 },
          { label: '4月', value: 26 },
        ];

  const vals = points.map((p) => p.value);
  const minVal = Math.min(...vals);
  const maxVal = Math.max(...vals);
  const pad = Math.max(2, Math.ceil((maxVal - minVal) * 0.25));
  const yMin = Math.floor(minVal - pad);
  const yMax = Math.ceil(maxVal + pad);
  const ySpan = Math.max(1, yMax - yMin);

  const leftX = 52;
  const rightX = 398;
  const topY = 26;
  const bottomY = 140;
  const stepX = (rightX - leftX) / Math.max(1, points.length - 1);
  const toX = (i: number) => leftX + i * stepX;
  const toY = (v: number) => bottomY - ((v - yMin) / ySpan) * (bottomY - topY);

  const paramSeg = Math.round(numParam(params, 'highlightSegment', 0));
  const selectedSeg =
    activeIndex !== null
      ? Math.max(0, Math.min(points.length - 2, activeIndex))
      : Math.max(0, Math.min(points.length - 2, paramSeg));

  return (
    <svg
      viewBox="0 0 430 186"
      className="h-auto w-full max-w-xl"
      role="img"
      aria-label="折線圖變化趨勢"
    >
      {/* 格線與座標軸 */}
      {[0, 0.5, 1].map((ratio, idx) => {
        const y = bottomY - ratio * (bottomY - topY);
        const tickVal = Math.round(yMin + ratio * ySpan);
        return (
          <g key={idx}>
            <line
              x1={leftX}
              y1={y}
              x2={rightX}
              y2={y}
              stroke="#e2e8f0"
              strokeWidth="1"
              strokeDasharray="3 3"
            />
            <text
              x={leftX - 8}
              y={y + 4}
              textAnchor="end"
              className="fill-slate-500 text-[10px] font-bold"
            >
              {tickVal}
              {unit}
            </text>
          </g>
        );
      })}
      <line x1={leftX} y1={topY - 6} x2={leftX} y2={bottomY} stroke="#334155" strokeWidth="2" />
      <line x1={leftX} y1={bottomY} x2={rightX + 12} y2={bottomY} stroke="#334155" strokeWidth="2" />

      {/* 相鄰區間線段 */}
      {points.slice(0, -1).map((pt, idx) => {
        const next = points[idx + 1];
        const x1 = toX(idx);
        const y1 = toY(pt.value);
        const x2 = toX(idx + 1);
        const y2 = toY(next.value);
        const diff = Number((next.value - pt.value).toFixed(2));
        const diffText =
          diff > 0 ? `+${diff}${unit}` : diff < 0 ? `${diff}${unit}` : `不變 (0${unit})`;
        const isSegActive = idx === selectedSeg;
        const detail = `${pt.label} 到 ${next.label}：從 ${pt.value}${unit} 變到 ${next.value}${unit}，相差 ${diffText}`;

        return (
          <g
            key={`seg-${idx}`}
            role="button"
            tabIndex={0}
            style={{ cursor: 'pointer' }}
            aria-label={detail}
            onClick={() => onSelectNode(idx, `${pt.label}→${next.label}`, detail)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onSelectNode(idx, `${pt.label}→${next.label}`, detail);
              }
            }}
          >
            <line
              x1={x1}
              y1={y1}
              x2={x2}
              y2={y2}
              stroke="transparent"
              strokeWidth="16"
            />
            <line
              x1={x1}
              y1={y1}
              x2={x2}
              y2={y2}
              stroke={isSegActive ? '#e11d48' : '#0284c7'}
              strokeWidth={isSegActive ? '4.5' : '2.8'}
              strokeLinecap="round"
            />
            {isSegActive && (
              <g>
                <rect
                  x={(x1 + x2) / 2 - 30}
                  y={Math.min(y1, y2) - 22}
                  width="60"
                  height="18"
                  rx="9"
                  fill="#ffe4e6"
                  stroke="#e11d48"
                  strokeWidth="1.2"
                />
                <text
                  x={(x1 + x2) / 2}
                  y={Math.min(y1, y2) - 9}
                  textAnchor="middle"
                  className="fill-rose-800 text-[10px] font-black"
                >
                  {diffText}
                </text>
              </g>
            )}
          </g>
        );
      })}

      {/* 資料點與標籤 */}
      {points.map((pt, idx) => {
        const x = toX(idx);
        const y = toY(pt.value);
        const isEndOfActive = idx === selectedSeg || idx === selectedSeg + 1;
        return (
          <g key={`pt-${idx}`}>
            <circle
              cx={x}
              cy={y}
              r={isEndOfActive ? '6' : '4.5'}
              fill={isEndOfActive ? '#e11d48' : '#0284c7'}
              stroke="#ffffff"
              strokeWidth="2"
            />
            <text
              x={x}
              y={y + (y < 45 ? 16 : -10)}
              textAnchor="middle"
              className="fill-slate-800 text-[10px] font-black"
            >
              {pt.value}
              {unit}
            </text>
            <text
              x={x}
              y={bottomY + 15}
              textAnchor="middle"
              className="fill-slate-700 text-[10px] font-black"
            >
              {pt.label}
            </text>
          </g>
        );
      })}

      <text
        x="215"
        y="177"
        textAnchor="middle"
        className="fill-slate-600 text-[11px] font-black"
      >
        {labels[0]?.text ?? '點任一段折線看相鄰兩點差值'}
      </text>
    </svg>
  );
}

