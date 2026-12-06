import { useId } from 'react';
import type { SpatialLabel } from '../../../types/lesson';
import {
  compactDiagramLabel,
  listParam,
  strParam,
  wrapSvgText,
  type DiagramParams,
  type NodeSelectHandler,
} from '../diagramHelpers';

export function FlowCauseTemplate({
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
  const nodes = listParam(params, 'nodes');
  const displayNodes =
    nodes.length > 0 ? nodes.slice(0, 4) : labels.slice(0, 4).map((l) => l.text);
  const count = Math.max(2, displayNodes.length);
  const width = 460;
  const gap = 24;
  const boxW = (width - 24 - gap * (count - 1)) / count;
  const stepColors = [
    { fill: '#e0f2fe', stroke: '#0284c7', badge: '#0369a1' },
    { fill: '#fef3c7', stroke: '#d97706', badge: '#b45309' },
    { fill: '#ede9fe', stroke: '#7c3aed', badge: '#6d28d9' },
    { fill: '#dcfce7', stroke: '#16a34a', badge: '#15803d' },
  ];

  return (
    <svg
      viewBox="0 0 460 132"
      className="h-auto w-full max-w-xl"
      role="img"
      aria-label="解題步驟流程圖"
    >
      {displayNodes.map((fullText, idx) => {
        const x = 12 + idx * (boxW + gap);
        const palette =
          idx === count - 1
            ? stepColors[3]
            : stepColors[idx % (stepColors.length - 1)];
        const shortLabel = compactDiagramLabel(fullText, count >= 4 ? 6 : 8);
        const lines = wrapSvgText(shortLabel, count >= 4 ? 5 : 7);
        const isActive = activeIndex === idx;

        return (
          <g
            key={idx}
            role="button"
            tabIndex={0}
            style={{ cursor: 'pointer' }}
            aria-label={`步驟 ${idx + 1}：${fullText}`}
            onClick={() => onSelectNode(idx, `步驟 ${idx + 1}`, fullText)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onSelectNode(idx, `步驟 ${idx + 1}`, fullText);
              }
            }}
          >
            {isActive && (
              <rect
                x={x - 3}
                y={19}
                width={boxW + 6}
                height={84}
                rx="16"
                fill="none"
                stroke="#0f172a"
                strokeWidth="2.5"
              />
            )}
            <rect
              x={x}
              y={22}
              width={boxW}
              height={78}
              rx="14"
              fill={palette.fill}
              stroke={palette.stroke}
              strokeWidth={isActive ? '3' : '2.2'}
            />
            <circle
              cx={x + boxW / 2}
              cy={22}
              r="11"
              fill={isActive ? '#0f172a' : palette.badge}
              stroke="#ffffff"
              strokeWidth="2"
            />
            <text
              x={x + boxW / 2}
              y={26}
              textAnchor="middle"
              className="fill-white text-[11px] font-black"
            >
              {idx + 1}
            </text>
            <text
              x={x + boxW / 2}
              y={lines.length === 1 ? 64 : 55}
              textAnchor="middle"
              className="fill-slate-900 text-[12px] font-black"
            >
              {lines.map((line, lIdx) => (
                <tspan
                  key={lIdx}
                  x={x + boxW / 2}
                  dy={lIdx === 0 ? 0 : 16}
                >
                  {line}
                </tspan>
              ))}
            </text>
            {idx < count - 1 && (
              <g>
                <line
                  x1={x + boxW + 3}
                  y1={61}
                  x2={x + boxW + gap - 5}
                  y2={61}
                  stroke={isActive ? palette.stroke : '#0f172a'}
                  strokeWidth="2.5"
                  strokeLinecap="round"
                />
                <path
                  d={`M ${x + boxW + gap - 10} 55 L ${x + boxW + gap - 3} 61 L ${x + boxW + gap - 10} 67`}
                  fill="none"
                  stroke={isActive ? palette.stroke : '#0f172a'}
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </g>
            )}
          </g>
        );
      })}
      {labels[0] && nodes.length > 0 && (
        <g>
          <rect
            x={width / 2 - 90}
            y={107}
            width={180}
            height={20}
            rx="10"
            fill="#f1f5f9"
            stroke="#cbd5e1"
            strokeWidth="1"
          />
          <text
            x={width / 2}
            y={121}
            textAnchor="middle"
            className="fill-slate-700 text-[11px] font-black"
          >
            {labels[0].text}
          </text>
        </g>
      )}
    </svg>
  );
}

export function ConceptCompareTemplate({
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
  const leftTitle = strParam(params, 'leftTitle', labels[0]?.text ?? '概念 A');
  const rightTitle = strParam(params, 'rightTitle', labels[1]?.text ?? '概念 B');
  const leftPoints = listParam(params, 'leftPoints');
  const rightPoints = listParam(params, 'rightPoints');
  const leftLines = wrapSvgText(compactDiagramLabel(leftTitle, 9), 9);
  const rightLines = wrapSvgText(compactDiagramLabel(rightTitle, 9), 9);
  const leftDetail = [leftTitle, ...leftPoints].join('：');
  const rightDetail = [rightTitle, ...rightPoints].join('：');

  return (
    <div className="w-full space-y-2.5">
      {/* 視覺化雙欄對照圖示 */}
      <svg
        viewBox="0 0 460 76"
        className="mx-auto h-auto w-full max-w-lg"
        role="img"
        aria-label={`${leftTitle} 與 ${rightTitle} 觀念對照圖`}
      >
        <g
          role="button"
          tabIndex={0}
          style={{ cursor: 'pointer' }}
          aria-label={`對照左欄：${leftTitle}`}
          onClick={() => onSelectNode(0, leftTitle, leftDetail)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              onSelectNode(0, leftTitle, leftDetail);
            }
          }}
        >
          <rect
            x="10"
            y="8"
            width="178"
            height="60"
            rx="14"
            fill="#e0f2fe"
            stroke={activeIndex === 0 ? '#0f172a' : '#0284c7'}
            strokeWidth={activeIndex === 0 ? '3.2' : '2.2'}
          />
          <text
            x="99"
            y="24"
            textAnchor="middle"
            className="fill-sky-700 text-[10px] font-black"
          >
            {labels[0]?.text ?? '核心重點'}
          </text>
          <text
            x="99"
            y={leftLines.length === 1 ? 48 : 42}
            textAnchor="middle"
            className="fill-sky-950 text-[12px] font-black"
          >
            {leftLines.map((line, idx) => (
              <tspan key={idx} x="99" dy={idx === 0 ? 0 : 15}>
                {line}
              </tspan>
            ))}
          </text>
        </g>

        {/* 中央雙向對比符號 */}
        <line
          x1="192"
          y1="38"
          x2="268"
          y2="38"
          stroke="#94a3b8"
          strokeWidth="2"
          strokeDasharray="4 3"
        />
        <circle
          cx="230"
          cy="38"
          r="15"
          fill="#f8fafc"
          stroke="#64748b"
          strokeWidth="2"
        />
        <text
          x="230"
          y="42"
          textAnchor="middle"
          className="fill-slate-700 text-[11px] font-black"
        >
          對照
        </text>

        <g
          role="button"
          tabIndex={0}
          style={{ cursor: 'pointer' }}
          aria-label={`對照右欄：${rightTitle}`}
          onClick={() => onSelectNode(1, rightTitle, rightDetail)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              onSelectNode(1, rightTitle, rightDetail);
            }
          }}
        >
          <rect
            x="272"
            y="8"
            width="178"
            height="60"
            rx="14"
            fill="#fef3c7"
            stroke={activeIndex === 1 ? '#0f172a' : '#d97706'}
            strokeWidth={activeIndex === 1 ? '3.2' : '2.2'}
          />
          <text
            x="361"
            y="24"
            textAnchor="middle"
            className="fill-amber-700 text-[10px] font-black"
          >
            {labels[1]?.text ?? '判斷技巧'}
          </text>
          <text
            x="361"
            y={rightLines.length === 1 ? 48 : 42}
            textAnchor="middle"
            className="fill-amber-950 text-[12px] font-black"
          >
            {rightLines.map((line, idx) => (
              <tspan key={idx} x="361" dy={idx === 0 ? 0 : 15}>
                {line}
              </tspan>
            ))}
          </text>
        </g>
      </svg>

      <div className="grid w-full gap-3 sm:grid-cols-2">
        <div
          className={`rounded-xl border-2 p-3 transition ${
            activeIndex === 0
              ? 'border-sky-500 bg-sky-50 ring-2 ring-sky-300'
              : 'border-sky-200 bg-sky-50/70'
          }`}
        >
          <div className="flex items-center gap-1.5 text-sm font-black text-sky-900">
            <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-sky-600 text-[11px] font-black text-white">
              A
            </span>
            <span>{leftTitle}</span>
          </div>
          <ul className="mt-2 space-y-1.5 text-xs font-bold text-slate-700">
            {leftPoints.map((p, idx) => (
              <li key={idx} className="flex items-start gap-1.5">
                <span className="mt-0.5 inline-flex h-4 w-4 shrink-0 items-center justify-center rounded bg-sky-200 text-[10px] font-black text-sky-900">
                  {idx + 1}
                </span>
                <span>{p}</span>
              </li>
            ))}
          </ul>
        </div>
        <div
          className={`rounded-xl border-2 p-3 transition ${
            activeIndex === 1
              ? 'border-amber-500 bg-amber-50 ring-2 ring-amber-300'
              : 'border-amber-200 bg-amber-50/70'
          }`}
        >
          <div className="flex items-center gap-1.5 text-sm font-black text-amber-900">
            <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-amber-600 text-[11px] font-black text-white">
              B
            </span>
            <span>{rightTitle}</span>
          </div>
          <ul className="mt-2 space-y-1.5 text-xs font-bold text-slate-700">
            {rightPoints.map((p, idx) => (
              <li key={idx} className="flex items-start gap-1.5">
                <span className="mt-0.5 inline-flex h-4 w-4 shrink-0 items-center justify-center rounded bg-amber-200 text-[10px] font-black text-amber-900">
                  {idx + 1}
                </span>
                <span>{p}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}

export function ConceptMapTemplate({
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
  const center = strParam(params, 'center', labels[0]?.text ?? '核心主題');
  const branches = listParam(params, 'branches').slice(0, 4);
  const displayBranches =
    branches.length >= 2
      ? branches
      : labels.slice(0, 3).map((l) => l.text);
  const count = Math.max(2, displayBranches.length);
  const width = 460;
  const centerLines = wrapSvgText(compactDiagramLabel(center, 10), 10);

  const branchPalettes = [
    { fill: '#e0f2fe', stroke: '#0284c7', badge: '#0369a1' },
    { fill: '#fef3c7', stroke: '#d97706', badge: '#b45309' },
    { fill: '#dcfce7', stroke: '#16a34a', badge: '#15803d' },
    { fill: '#ede9fe', stroke: '#7c3aed', badge: '#6d28d9' },
  ];

  const gap = 14;
  const boxW = (width - 24 - gap * (count - 1)) / count;

  return (
    <div className="w-full space-y-2">
      <svg
        viewBox="0 0 460 198"
        className="mx-auto h-auto w-full max-w-xl"
        role="img"
        aria-label={`${center} 知識心智圖`}
      >
        {/* 中心主題框 */}
        <rect
          x="130"
          y="10"
          width="200"
          height="50"
          rx="25"
          fill="#0f172a"
          stroke="#38bdf8"
          strokeWidth="3"
        />
        <text
          x="230"
          y={centerLines.length === 1 ? 40 : 32}
          textAnchor="middle"
          className="fill-white text-[13px] font-black"
        >
          {centerLines.map((line, idx) => (
            <tspan key={idx} x="230" dy={idx === 0 ? 0 : 16}>
              {line}
            </tspan>
          ))}
        </text>

        {/* 放射狀連線與分支節點 */}
        {displayBranches.map((branchText, idx) => {
          const x = 12 + idx * (boxW + gap);
          const cx = x + boxW / 2;
          const palette = branchPalettes[idx % branchPalettes.length];
          const shortTitle = compactDiagramLabel(branchText, count >= 4 ? 6 : 8);
          const lines = wrapSvgText(shortTitle, count >= 4 ? 5 : 7);
          const isActive = activeIndex === idx;

          return (
            <g
              key={idx}
              role="button"
              tabIndex={0}
              style={{ cursor: 'pointer' }}
              aria-label={`重點 ${idx + 1}：${branchText}`}
              onClick={() => onSelectNode(idx, `重點 ${idx + 1}`, branchText)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onSelectNode(idx, `重點 ${idx + 1}`, branchText);
                }
              }}
            >
              <path
                d={`M 230 60 C 230 84, ${cx} 76, ${cx} 102`}
                fill="none"
                stroke={isActive ? '#0f172a' : palette.stroke}
                strokeWidth={isActive ? '3.2' : '2.4'}
              />
              <circle cx={cx} cy="102" r="4" fill={palette.stroke} />
              {isActive && (
                <rect
                  x={x - 3}
                  y="103"
                  width={boxW + 6}
                  height="72"
                  rx="15"
                  fill="none"
                  stroke="#0f172a"
                  strokeWidth="2.5"
                />
              )}
              <rect
                x={x}
                y="106"
                width={boxW}
                height="66"
                rx="13"
                fill={palette.fill}
                stroke={palette.stroke}
                strokeWidth={isActive ? '3' : '2'}
              />
              <circle
                cx={x + 15}
                cy="121"
                r="8"
                fill={isActive ? '#0f172a' : palette.badge}
              />
              <text
                x={x + 15}
                y="125"
                textAnchor="middle"
                className="fill-white text-[10px] font-black"
              >
                {idx + 1}
              </text>
              <text
                x={cx}
                y={lines.length === 1 ? 148 : 140}
                textAnchor="middle"
                className="fill-slate-900 text-[11px] font-black"
              >
                {lines.map((line, lIdx) => (
                  <tspan key={lIdx} x={cx} dy={lIdx === 0 ? 0 : 15}>
                    {line}
                  </tspan>
                ))}
              </text>
            </g>
          );
        })}

        {labels[0] && (
          <g>
            <rect
              x={width / 2 - 96}
              y="177"
              width="192"
              height="18"
              rx="9"
              fill="#f1f5f9"
              stroke="#cbd5e1"
              strokeWidth="1"
            />
            <text
              x={width / 2}
              y="190"
              textAnchor="middle"
              className="fill-slate-700 text-[10px] font-black"
            >
              {labels[0].text}
            </text>
          </g>
        )}
      </svg>
    </div>
  );
}

export function CycleLoopTemplate({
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
  const nodes = listParam(params, 'nodes');
  const displayNodes =
    nodes.length >= 3
      ? nodes.slice(0, 4)
      : ['起點階段', '變化過程', '形成結果', '回到循環'].slice(0, 4);
  const count = displayNodes.length;
  const palettes = [
    { fill: '#e0f2fe', stroke: '#0284c7', badge: '#0369a1' },
    { fill: '#fef3c7', stroke: '#d97706', badge: '#b45309' },
    { fill: '#dcfce7', stroke: '#16a34a', badge: '#15803d' },
    { fill: '#ede9fe', stroke: '#7c3aed', badge: '#6d28d9' },
  ];

  const coords =
    count === 3
      ? [
          { x: 165, y: 12 },
          { x: 292, y: 122 },
          { x: 38, y: 122 },
        ]
      : [
          { x: 165, y: 8 },
          { x: 302, y: 74 },
          { x: 165, y: 138 },
          { x: 28, y: 74 },
        ];
  const boxW = 130;
  const boxH = 52;

  const arrowMarkerId = useId();

  return (
    <svg
      viewBox="0 0 460 212"
      className="h-auto w-full max-w-xl"
      role="img"
      aria-label="循環關係圖"
    >
      <defs>
        <marker
          id={arrowMarkerId}
          viewBox="0 0 10 10"
          refX="8"
          refY="5"
          markerWidth="6"
          markerHeight="6"
          orient="auto-start-reverse"
        >
          <path d="M 0 1 L 9 5 L 0 9 z" fill="#334155" />
        </marker>
      </defs>

      {displayNodes.map((_node, idx) => {
        const nextIdx = (idx + 1) % count;
        const from = coords[idx];
        const to = coords[nextIdx];
        const x1 = from.x + boxW / 2;
        const y1 = from.y + boxH / 2;
        const x2 = to.x + boxW / 2;
        const y2 = to.y + boxH / 2;
        const mx = (x1 + x2) / 2;
        const my = (y1 + y2) / 2;
        const isHighlighted = activeIndex === idx;
        return (
          <line
            key={`edge-${idx}`}
            x1={x1}
            y1={y1}
            x2={(x1 + mx) / 2 + (x2 - x1) * 0.12}
            y2={(y1 + my) / 2 + (y2 - y1) * 0.12}
            stroke={isHighlighted ? '#0284c7' : '#64748b'}
            strokeWidth={isHighlighted ? '3.5' : '2.2'}
            markerEnd={`url(#${arrowMarkerId})`}
          />
        );
      })}

      {displayNodes.map((fullText, idx) => {
        const pos = coords[idx];
        const palette = palettes[idx % palettes.length];
        const shortLabel = compactDiagramLabel(fullText, 7);
        const lines = wrapSvgText(shortLabel, 6);
        const isActive = activeIndex === idx;

        return (
          <g
            key={idx}
            role="button"
            tabIndex={0}
            style={{ cursor: 'pointer' }}
            aria-label={`循環階段 ${idx + 1}：${fullText}`}
            onClick={() => onSelectNode(idx, `循環 ${idx + 1}`, fullText)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onSelectNode(idx, `循環 ${idx + 1}`, fullText);
              }
            }}
          >
            <rect
              x={pos.x}
              y={pos.y}
              width={boxW}
              height={boxH}
              rx="14"
              fill={palette.fill}
              stroke={isActive ? '#0f172a' : palette.stroke}
              strokeWidth={isActive ? '3.2' : '2.2'}
            />
            <circle
              cx={pos.x + 15}
              cy={pos.y + 15}
              r="9"
              fill={isActive ? '#0f172a' : palette.badge}
            />
            <text
              x={pos.x + 15}
              y={pos.y + 19}
              textAnchor="middle"
              className="fill-white text-[10px] font-black"
            >
              {idx + 1}
            </text>
            <text
              x={pos.x + boxW / 2 + 4}
              y={pos.y + (lines.length === 1 ? 31 : 23)}
              textAnchor="middle"
              className="fill-slate-900 text-[12px] font-black"
            >
              {lines.map((line, lIdx) => (
                <tspan key={lIdx} x={pos.x + boxW / 2 + 4} dy={lIdx === 0 ? 0 : 15}>
                  {line}
                </tspan>
              ))}
            </text>
          </g>
        );
      })}

      <text
        x="230"
        y="204"
        textAnchor="middle"
        className="fill-slate-600 text-[11px] font-black"
      >
        {labels[0]?.text ?? '循環不斷重複（點任一階段看說明）'}
      </text>
    </svg>
  );
}

export function TimelineTemplate({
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
  const events = listParam(params, 'nodes');
  const displayEvents =
    events.length >= 2
      ? events.slice(0, 4)
      : ['早期背景', '關鍵轉折', '發展與影響'];
  const count = displayEvents.length;
  const width = 460;
  const startX = 56;
  const endX = width - 56;
  const stepX = count > 1 ? (endX - startX) / (count - 1) : 0;

  return (
    <svg
      viewBox="0 0 460 156"
      className="h-auto w-full max-w-xl"
      role="img"
      aria-label="時間演進軸"
    >
      <line
        x1="28"
        y1="44"
        x2={width - 28}
        y2="44"
        stroke="#0284c7"
        strokeWidth="3.5"
        strokeLinecap="round"
      />
      <path
        d={`M ${width - 36} 37 L ${width - 24} 44 L ${width - 36} 51`}
        fill="none"
        stroke="#0284c7"
        strokeWidth="3.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {displayEvents.map((fullText, idx) => {
        const cx = count === 1 ? width / 2 : startX + idx * stepX;
        const isActive = activeIndex === idx;
        const shortLabel = compactDiagramLabel(fullText, 7);
        const lines = wrapSvgText(shortLabel, 6);

        return (
          <g
            key={idx}
            role="button"
            tabIndex={0}
            style={{ cursor: 'pointer' }}
            aria-label={`時期 ${idx + 1}：${fullText}`}
            onClick={() => onSelectNode(idx, `階段 ${idx + 1}`, fullText)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onSelectNode(idx, `階段 ${idx + 1}`, fullText);
              }
            }}
          >
            <circle
              cx={cx}
              cy="44"
              r={isActive ? '14' : '11'}
              fill={isActive ? '#0f172a' : '#0284c7'}
              stroke="#ffffff"
              strokeWidth="2.5"
            />
            <text
              x={cx}
              y="48"
              textAnchor="middle"
              className="fill-white text-[11px] font-black"
            >
              {idx + 1}
            </text>
            <line
              x1={cx}
              y1="56"
              x2={cx}
              y2="70"
              stroke={isActive ? '#0f172a' : '#94a3b8'}
              strokeWidth="2"
            />
            <rect
              x={cx - 48}
              y="70"
              width="96"
              height="52"
              rx="12"
              fill={isActive ? '#e0f2fe' : '#f8fafc'}
              stroke={isActive ? '#0f172a' : '#cbd5e1'}
              strokeWidth={isActive ? '2.5' : '1.6'}
            />
            <text
              x={cx}
              y={lines.length === 1 ? 100 : 92}
              textAnchor="middle"
              className="fill-slate-900 text-[11px] font-black"
            >
              {lines.map((line, lIdx) => (
                <tspan key={lIdx} x={cx} dy={lIdx === 0 ? 0 : 15}>
                  {line}
                </tspan>
              ))}
            </text>
          </g>
        );
      })}

      <text
        x={width / 2}
        y="144"
        textAnchor="middle"
        className="fill-slate-600 text-[11px] font-black"
      >
        {labels[0]?.text ?? '依時間先後順序閱讀（點節點看詳情）'}
      </text>
    </svg>
  );
}
