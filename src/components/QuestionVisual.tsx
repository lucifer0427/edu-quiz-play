import { useState } from 'react';
import type { Question, VisualDiagramSpec } from '../types/quiz';

interface QuestionVisualProps {
  question: Question;
}

function toSafeNumber(value: unknown, fallback: number): number {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
}

function FractionBarSvg({ params }: { params: Record<string, number | string> }) {
  const denominator = Math.max(1, Math.min(12, Math.round(toSafeNumber(params.denominator, 4))));
  const numerator = Math.max(0, Math.min(denominator, Math.round(toSafeNumber(params.numerator, 1))));
  const label = typeof params.label === 'string' ? params.label : `${numerator}/${denominator}`;

  const width = 320;
  const barX = 24;
  const barY = 26;
  const barWidth = width - 48;
  const barHeight = 40;
  const cellWidth = barWidth / denominator;

  return (
    <svg
      viewBox="0 0 320 96"
      className="h-auto w-full max-w-xs"
      role="img"
      aria-label={`分數長條圖 ${label}`}
    >
      <text
        x={width / 2}
        y="17"
        textAnchor="middle"
        className="fill-slate-800 text-xs font-black"
      >
        {label}
      </text>
      {Array.from({ length: denominator }).map((_, idx) => {
        const filled = idx < numerator;
        return (
          <rect
            key={idx}
            x={barX + idx * cellWidth}
            y={barY}
            width={cellWidth}
            height={barHeight}
            fill={filled ? '#0ea5e9' : '#f8fafc'}
            stroke="#334155"
            strokeWidth="2"
          />
        );
      })}
      <text
        x={width / 2}
        y="84"
        textAnchor="middle"
        className="fill-slate-600 text-[11px] font-bold"
      >
        共分成 {denominator} 等份，著色 {numerator} 份
      </text>
    </svg>
  );
}

function RectGeometrySvg({ params }: { params: Record<string, number | string> }) {
  const widthLabel = String(params.widthLabel ?? params.width ?? '長');
  const heightLabel = String(params.heightLabel ?? params.height ?? '寬');
  const centerLabel = typeof params.centerLabel === 'string' ? params.centerLabel : '';

  return (
    <svg
      viewBox="0 0 320 140"
      className="h-auto w-full max-w-xs"
      role="img"
      aria-label={`幾何圖形 長 ${widthLabel} 寬 ${heightLabel}`}
    >
      <rect
        x="70"
        y="28"
        width="170"
        height="82"
        fill="#f0f9ff"
        stroke="#0f172a"
        strokeWidth="2.5"
      />
      <rect
        x="70"
        y="28"
        width="12"
        height="12"
        fill="none"
        stroke="#475569"
        strokeWidth="1.5"
      />
      <text
        x="155"
        y="20"
        textAnchor="middle"
        className="fill-slate-900 text-xs font-black"
      >
        {widthLabel}
      </text>
      <text
        x="252"
        y="73"
        textAnchor="start"
        className="fill-slate-900 text-xs font-black"
      >
        {heightLabel}
      </text>
      {centerLabel && (
        <text
          x="155"
          y="74"
          textAnchor="middle"
          className="fill-sky-800 text-xs font-black"
        >
          {centerLabel}
        </text>
      )}
    </svg>
  );
}

function ClockFaceSvg({ params }: { params: Record<string, number | string> }) {
  const hour = toSafeNumber(params.hour, 3) % 12;
  const minute = Math.max(0, Math.min(59, toSafeNumber(params.minute, 0)));
  const hourAngle = ((hour + minute / 60) * 30 - 90) * (Math.PI / 180);
  const minuteAngle = (minute * 6 - 90) * (Math.PI / 180);

  const cx = 75;
  const cy = 75;
  const hourX = cx + Math.cos(hourAngle) * 30;
  const hourY = cy + Math.sin(hourAngle) * 30;
  const minX = cx + Math.cos(minuteAngle) * 44;
  const minY = cy + Math.sin(minuteAngle) * 44;

  return (
    <svg
      viewBox="0 0 150 150"
      className="h-36 w-36"
      role="img"
      aria-label={`時鐘 ${hour || 12} 點 ${minute} 分`}
    >
      <circle
        cx={cx}
        cy={cy}
        r="58"
        fill="#ffffff"
        stroke="#0f172a"
        strokeWidth="3"
      />
      {Array.from({ length: 12 }).map((_, i) => {
        const num = i + 1;
        const ang = (num * 30 - 90) * (Math.PI / 180);
        const tx = cx + Math.cos(ang) * 46;
        const ty = cy + Math.sin(ang) * 46 + 4;
        return (
          <text
            key={num}
            x={tx}
            y={ty}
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
        x2={hourX}
        y2={hourY}
        stroke="#0f172a"
        strokeWidth="4.5"
        strokeLinecap="round"
      />
      <line
        x1={cx}
        y1={cy}
        x2={minX}
        y2={minY}
        stroke="#0284c7"
        strokeWidth="3"
        strokeLinecap="round"
      />
      <circle cx={cx} cy={cy} r="4" fill="#0f172a" />
    </svg>
  );
}

function NumberLineSvg({ params }: { params: Record<string, number | string> }) {
  const min = toSafeNumber(params.min, 0);
  const max = Math.max(min + 1, toSafeNumber(params.max, 10));
  const rawStep = toSafeNumber(params.step, 1);
  const step = rawStep > 0 ? rawStep : 1;
  const highlight = params.highlight !== undefined ? toSafeNumber(params.highlight, Number.NaN) : Number.NaN;

  const startX = 28;
  const endX = 292;
  const lineY = 48;
  const ticks: number[] = [];
  for (let i = 0; i < 13; i++) {
    const v = Number((min + i * step).toFixed(4));
    if (v > max + 1e-6) break;
    ticks.push(v);
  }
  const toX = (v: number) => startX + ((v - min) / (max - min)) * (endX - startX);
  const highlightOnTick =
    Number.isFinite(highlight) && ticks.some((v) => Math.abs(v - highlight) < 1e-6);
  const showOffTickHighlight =
    Number.isFinite(highlight) && !highlightOnTick && highlight >= min && highlight <= max;

  return (
    <svg
      viewBox="0 0 320 84"
      className="h-auto w-full max-w-sm"
      role="img"
      aria-label={`數線 ${min} 到 ${max}`}
    >
      <line
        x1={startX}
        y1={lineY}
        x2={endX}
        y2={lineY}
        stroke="#0f172a"
        strokeWidth="2.5"
      />
      {ticks.map((v) => {
        const x = toX(v);
        const isMarked = Number.isFinite(highlight) && Math.abs(v - highlight) < 1e-6;
        return (
          <g key={v}>
            <line
              x1={x}
              y1={lineY - 6}
              x2={x}
              y2={lineY + 6}
              stroke="#0f172a"
              strokeWidth="2"
            />
            {isMarked && <circle cx={x} cy={lineY} r="5" fill="#e11d48" />}
            <text
              x={x}
              y={lineY + 22}
              textAnchor="middle"
              className={`text-[11px] font-black ${isMarked ? 'fill-rose-600' : 'fill-slate-700'}`}
            >
              {v}
            </text>
          </g>
        );
      })}
      {showOffTickHighlight && (
        <g>
          <circle cx={toX(highlight)} cy={lineY} r="5" fill="#e11d48" />
          <text
            x={toX(highlight)}
            y={lineY - 11}
            textAnchor="middle"
            className="fill-rose-600 text-[10px] font-black"
          >
            {Number(highlight.toFixed(4))}
          </text>
        </g>
      )}
    </svg>
  );
}

function AngleProtractorSvg({ params }: { params: Record<string, number | string> }) {
  const angle = Math.max(5, Math.min(180, Math.round(toSafeNumber(params.angle, 60))));
  const label = typeof params.label === 'string' ? params.label : `${angle}°`;
  const cx = 160;
  const cy = 112;
  const r = 82;
  const rad = (angle * Math.PI) / 180;
  const x2 = cx + Math.cos(-rad) * r;
  const y2 = cy + Math.sin(-rad) * r;
  const arcR = 32;
  const ax = cx + Math.cos(-rad) * arcR;
  const ay = cy + Math.sin(-rad) * arcR;
  const isRight = angle === 90;

  return (
    <svg
      viewBox="0 0 320 140"
      className="h-auto w-full max-w-xs"
      role="img"
      aria-label={`量角器圖解 ${label}`}
    >
      <path
        d={`M ${cx - r} ${cy} A ${r} ${r} 0 0 1 ${cx + r} ${cy}`}
        fill="#f0f9ff"
        stroke="#94a3b8"
        strokeWidth="1.5"
        strokeDasharray="4 3"
      />
      {[0, 30, 60, 90, 120, 150, 180].map((deg) => {
        const dRad = (-deg * Math.PI) / 180;
        const tx = cx + Math.cos(dRad) * (r + 12);
        const ty = cy + Math.sin(dRad) * (r + 12) + 4;
        return (
          <text
            key={deg}
            x={tx}
            y={ty}
            textAnchor="middle"
            className="fill-slate-500 text-xs font-bold"
          >
            {deg}°
          </text>
        );
      })}
      <line x1={cx} y1={cy} x2={cx + r} y2={cy} stroke="#0f172a" strokeWidth="3" strokeLinecap="round" />
      <line x1={cx} y1={cy} x2={x2} y2={y2} stroke="#0284c7" strokeWidth="3" strokeLinecap="round" />
      {isRight ? (
        <path
          d={`M ${cx + 16} ${cy} L ${cx + 16} ${cy - 16} L ${cx} ${cy - 16}`}
          fill="none"
          stroke="#e11d48"
          strokeWidth="2"
        />
      ) : (
        <path
          d={`M ${cx + arcR} ${cy} A ${arcR} ${arcR} 0 0 0 ${ax} ${ay}`}
          fill="none"
          stroke="#e11d48"
          strokeWidth="2.5"
        />
      )}
      <circle cx={cx} cy={cy} r="4" fill="#0f172a" />
      <text
        x={cx}
        y={cy + 22}
        textAnchor="middle"
        className="fill-rose-600 text-xs font-black"
      >
        角度：{label}
      </text>
    </svg>
  );
}

function BarLineChartSvg({ params }: { params: Record<string, number | string> }) {
  const mode = params.mode === 'line' ? 'line' : 'bar';
  const labels = String(params.labels ?? 'A|B|C|D').split('|').filter(Boolean);
  const values = String(params.values ?? '10|20|15|25')
    .split('|')
    .map((v) => Math.max(0, toSafeNumber(v, 0)));
  const count = Math.max(1, Math.min(labels.length, values.length));
  const maxVal = Math.max(1, ...values.slice(0, count));
  const title = typeof params.title === 'string' ? params.title : '';
  const unit = typeof params.unit === 'string' ? params.unit : '';

  const left = 40;
  const right = 296;
  const top = title ? 30 : 18;
  const bottom = 110;
  const chartW = right - left;
  const chartH = bottom - top;
  const stepX = chartW / count;

  const pts = Array.from({ length: count }).map((_, i) => {
    const val = values[i];
    const x = left + stepX * i + stepX / 2;
    const y = bottom - (val / maxVal) * chartH;
    return { label: labels[i], val, x, y };
  });

  return (
    <svg
      viewBox="0 0 320 136"
      className="h-auto w-full max-w-sm"
      role="img"
      aria-label={`${mode === 'line' ? '折線圖' : '長條圖'} ${title}`}
    >
      {title && (
        <text x="160" y="16" textAnchor="middle" className="fill-slate-800 text-xs font-black">
          {title}
        </text>
      )}
      <line x1={left} y1={top} x2={left} y2={bottom} stroke="#334155" strokeWidth="2" />
      <line x1={left} y1={bottom} x2={right} y2={bottom} stroke="#334155" strokeWidth="2" />
      {mode === 'bar' &&
        pts.map((pt, i) => {
          const bw = Math.min(34, stepX * 0.56);
          return (
            <g key={i}>
              <rect
                x={pt.x - bw / 2}
                y={pt.y}
                width={bw}
                height={Math.max(2, bottom - pt.y)}
                rx="3"
                fill="#0ea5e9"
              />
              <text x={pt.x} y={pt.y - 4} textAnchor="middle" className="fill-slate-700 text-xs font-bold">
                {pt.val}{unit}
              </text>
              <text x={pt.x} y={bottom + 16} textAnchor="middle" className="fill-slate-700 text-xs font-bold">
                {pt.label}
              </text>
            </g>
          );
        })}
      {mode === 'line' && (
        <g>
          <polyline
            fill="none"
            stroke="#0284c7"
            strokeWidth="2.5"
            points={pts.map((p) => `${p.x},${p.y}`).join(' ')}
          />
          {pts.map((pt, i) => (
            <g key={i}>
              <circle cx={pt.x} cy={pt.y} r="4.5" fill="#e11d48" />
              <text x={pt.x} y={pt.y - 8} textAnchor="middle" className="fill-slate-700 text-xs font-bold">
                {pt.val}{unit}
              </text>
              <text x={pt.x} y={bottom + 16} textAnchor="middle" className="fill-slate-700 text-xs font-bold">
                {pt.label}
              </text>
            </g>
          ))}
        </g>
      )}
    </svg>
  );
}

function CircuitLeverMiniSvg({ params }: { params: Record<string, number | string> }) {
  const mode = params.mode === 'lever' ? 'lever' : 'circuit';
  if (mode === 'lever') {
    const leftArm = Math.max(1, Math.min(6, Math.round(toSafeNumber(params.leftArm, 3))));
    const rightArm = Math.max(1, Math.min(6, Math.round(toSafeNumber(params.rightArm, 2))));
    const leftWeight = Math.max(1, Math.round(toSafeNumber(params.leftWeight, 2)));
    const rightWeight = Math.max(1, Math.round(toSafeNumber(params.rightWeight, 3)));
    const caption = typeof params.label === 'string' ? params.label : '槓桿平衡示意';

    return (
      <svg
        viewBox="0 0 320 112"
        className="h-auto w-full max-w-xs"
        role="img"
        aria-label={caption}
      >
        <line x1="40" y1="54" x2="280" y2="54" stroke="#334155" strokeWidth="6" strokeLinecap="round" />
        <polygon points="160,57 146,84 174,84" fill="#f59e0b" stroke="#b45309" strokeWidth="2" />
        <rect x={160 - leftArm * 20 - 16} y="24" width="32" height="24" rx="4" fill="#0ea5e9" />
        <text x={160 - leftArm * 20} y="41" textAnchor="middle" className="fill-white text-xs font-black">
          {leftWeight}
        </text>
        <rect x={160 + rightArm * 20 - 16} y="24" width="32" height="24" rx="4" fill="#e11d48" />
        <text x={160 + rightArm * 20} y="41" textAnchor="middle" className="fill-white text-xs font-black">
          {rightWeight}
        </text>
        <text x="160" y="102" textAnchor="middle" className="fill-slate-700 text-xs font-bold">
          左臂 {leftArm} 格（重 {leftWeight}）｜右臂 {rightArm} 格（重 {rightWeight}）
        </text>
      </svg>
    );
  }

  const closed = toSafeNumber(params.closed, 1) === 1;
  return (
    <svg
      viewBox="0 0 320 116"
      className="h-auto w-full max-w-xs"
      role="img"
      aria-label={closed ? '簡易電路 通路' : '簡易電路 斷路'}
    >
      <rect x="64" y="28" width="192" height="62" rx="10" fill="none" stroke="#334155" strokeWidth="3" />
      <rect x="46" y="46" width="36" height="26" rx="4" fill="#f59e0b" stroke="#92400e" strokeWidth="2" />
      <text x="64" y="63" textAnchor="middle" className="fill-white text-xs font-black">電池</text>
      <circle
        cx="256"
        cy="59"
        r="16"
        fill={closed ? '#fef08a' : '#e2e8f0'}
        stroke={closed ? '#eab308' : '#64748b'}
        strokeWidth="2.5"
      />
      <text x="256" y="63" textAnchor="middle" className="fill-slate-800 text-xs font-black">
        {closed ? '亮' : '暗'}
      </text>
      <rect x="136" y="82" width="48" height="16" fill="#ffffff" />
      <circle cx="140" cy="90" r="3.5" fill="#0f172a" />
      <circle cx="180" cy="90" r="3.5" fill="#0f172a" />
      <line
        x1="140"
        y1="90"
        x2={closed ? '180' : '174'}
        y2={closed ? '90' : '74'}
        stroke={closed ? '#16a34a' : '#dc2626'}
        strokeWidth="3.5"
        strokeLinecap="round"
      />
      <text x="160" y="18" textAnchor="middle" className="fill-slate-700 text-xs font-black">
        簡易電路：{closed ? '開關接通（通路）' : '開關打開（斷路）'}
      </text>
    </svg>
  );
}

function DiagramRenderer({ spec }: { spec: VisualDiagramSpec }) {
  switch (spec.type) {
    case 'fraction_bar':
      return <FractionBarSvg params={spec.params} />;
    case 'rect_geometry':
      return <RectGeometrySvg params={spec.params} />;
    case 'clock_face':
      return <ClockFaceSvg params={spec.params} />;
    case 'number_line':
      return <NumberLineSvg params={spec.params} />;
    case 'angle_protractor':
      return <AngleProtractorSvg params={spec.params} />;
    case 'bar_line_chart':
      return <BarLineChartSvg params={spec.params} />;
    case 'circuit_lever_mini':
      return <CircuitLeverMiniSvg params={spec.params} />;
    default:
      return null;
  }
}

export function QuestionVisual({ question }: QuestionVisualProps) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const imgFailed = Boolean(question.imageUrl && failedUrl === question.imageUrl);

  if (!question.visualDiagram && (!question.imageUrl || imgFailed)) {
    return null;
  }

  return (
    <div className="mt-3 flex flex-col items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white p-3">
      {question.visualDiagram && <DiagramRenderer spec={question.visualDiagram} />}
      {question.imageUrl && !imgFailed && (
        <img
          key={question.imageUrl}
          src={question.imageUrl}
          alt="題目圖解"
          onError={() => setFailedUrl(question.imageUrl ?? null)}
          className="max-h-56 w-auto rounded-lg bg-white object-contain"
        />
      )}
    </div>
  );
}
