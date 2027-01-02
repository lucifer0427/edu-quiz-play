import { useId, useState } from 'react';
import type { SpatialLabel } from '../../../types/lesson';
import { RareGlyphText } from '../../RubyText';
import {
  compactDiagramLabel,
  listParam,
  numParam,
  strParam,
  stripStepPrefix,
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
  const nodesParam = listParam(params, 'nodes');
  const stepsParam = listParam(params, 'steps');
  const stepKeyNodes = ['step1', 'step2', 'step3', 'step4']
    .map((key) => strParam(params, key, ''))
    .filter(Boolean);
  const nodes =
    nodesParam.length > 0
      ? nodesParam
      : stepsParam.length > 0
        ? stepsParam
        : stepKeyNodes;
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
        const cleanedText = stripStepPrefix(fullText);
        const shortLabel = compactDiagramLabel(cleanedText, count >= 4 ? 6 : 8);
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
      {activeIndex === null && displayBranches.length > 0 && (
        <div className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-center text-[11px] font-bold text-slate-600">
          👆 點上方任一數字節點，即可看完整重點並語音朗讀
        </div>
      )}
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
        const cx1 = from.x + boxW / 2;
        const cy1 = from.y + boxH / 2;
        const cx2 = to.x + boxW / 2;
        const cy2 = to.y + boxH / 2;
        const dx = cx2 - cx1;
        const dy = cy2 - cy1;
        const dist = Math.hypot(dx, dy) || 1;
        const hw = boxW / 2;
        const hh = boxH / 2;
        const tEdge = 1 / Math.max(Math.abs(dx) / hw, Math.abs(dy) / hh, 1e-6);
        const pad = 5;
        const ux = dx / dist;
        const uy = dy / dist;
        const sx = cx1 + dx * tEdge + ux * pad;
        const sy = cy1 + dy * tEdge + uy * pad;
        const ex = cx2 - dx * tEdge - ux * (pad + 2);
        const ey = cy2 - dy * tEdge - uy * (pad + 2);
        const isHighlighted = activeIndex === idx;
        return (
          <line
            key={`edge-${idx}`}
            x1={sx}
            y1={sy}
            x2={ex}
            y2={ey}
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

export function LeverBalanceTemplate({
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
  const loadArm = Math.max(1, Math.min(5, Math.round(numParam(params, 'loadArm', 2))));
  const effortArm = Math.max(1, Math.min(6, Math.round(numParam(params, 'effortArm', 4))));

  const fulcrumX = 185;
  const beamY = 82;
  const unitPx = 28;
  const loadX = fulcrumX - loadArm * unitPx;
  const effortX = fulcrumX + effortArm * unitPx;
  const beamLeft = Math.min(40, loadX - 24);
  const beamRight = Math.max(360, effortX + 24);

  const isEffortSaving = effortArm > loadArm;
  const isEqual = effortArm === loadArm;
  const statusText = isEffortSaving
    ? `施力臂(${effortArm}) ＞ 抗力臂(${loadArm}) → 省力！`
    : isEqual
      ? `施力臂(${effortArm}) ＝ 抗力臂(${loadArm}) → 不省力也不費力`
      : `施力臂(${effortArm}) ＜ 抗力臂(${loadArm}) → 費力但省時！`;
  const statusColor = isEffortSaving
    ? { bg: '#dcfce7', stroke: '#16a34a', text: '#166534' }
    : isEqual
      ? { bg: '#e0f2fe', stroke: '#0284c7', text: '#075985' }
      : { bg: '#ffe4e6', stroke: '#e11d48', text: '#9f1239' };

  return (
    <svg
      viewBox="0 0 430 184"
      className="h-auto w-full max-w-xl"
      role="img"
      aria-label={`槓桿原理圖：${statusText}`}
    >
      {/* 狀態結論橫幅 */}
      <rect
        x="45"
        y="6"
        width="340"
        height="26"
        rx="13"
        fill={statusColor.bg}
        stroke={statusColor.stroke}
        strokeWidth="1.8"
      />
      <text
        x="215"
        y="23"
        textAnchor="middle"
        style={{ fill: statusColor.text }}
        className="text-[11px] font-black"
      >
        {statusText}
      </text>

      {/* 槓桿橫木 */}
      <line
        x1={beamLeft}
        y1={beamY}
        x2={beamRight}
        y2={beamY}
        stroke="#334155"
        strokeWidth="6"
        strokeLinecap="round"
      />

      {/* 抗力臂與施力臂標示線 */}
      <line x1={loadX} y1="98" x2={fulcrumX} y2="98" stroke="#d97706" strokeWidth="2.2" />
      <text
        x={(loadX + fulcrumX) / 2}
        y="112"
        textAnchor="middle"
        className="fill-amber-800 text-[10px] font-black"
      >
        抗力臂 {loadArm}
      </text>

      <line x1={fulcrumX} y1="98" x2={effortX} y2="98" stroke="#0284c7" strokeWidth="2.2" />
      <text
        x={(fulcrumX + effortX) / 2}
        y="112"
        textAnchor="middle"
        className="fill-sky-800 text-[10px] font-black"
      >
        施力臂 {effortArm}
      </text>

      {/* 抗力點（重物） */}
      <g
        role="button"
        tabIndex={0}
        style={{ cursor: 'pointer' }}
        aria-label="抗力點：物體重量所在的位置"
        onClick={() =>
          onSelectNode(0, '抗力點', '抗力點是重物所在的位置，離支點越近越好拿起來！')
        }
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onSelectNode(0, '抗力點', '抗力點是重物所在的位置，離支點越近越好拿起來！');
          }
        }}
      >
        <rect
          x={loadX - 18}
          y={beamY - 36}
          width="36"
          height="30"
          rx="6"
          fill="#fef3c7"
          stroke={activeIndex === 0 ? '#0f172a' : '#d97706'}
          strokeWidth={activeIndex === 0 ? '3' : '2'}
        />
        <text x={loadX} y={beamY - 17} textAnchor="middle" className="fill-amber-950 text-[10px] font-black">
          重物
        </text>
      </g>

      {/* 支點（三角形） */}
      <g
        role="button"
        tabIndex={0}
        style={{ cursor: 'pointer' }}
        aria-label="支點：槓桿支撐旋轉的中心"
        onClick={() =>
          onSelectNode(1, '支點', '支點是槓桿支撐並轉動的中心點，像蹺蹺板中間的軸！')
        }
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onSelectNode(1, '支點', '支點是槓桿支撐並轉動的中心點，像蹺蹺板中間的軸！');
          }
        }}
      >
        <polygon
          points={`${fulcrumX},${beamY + 3} ${fulcrumX - 16},${beamY + 42} ${fulcrumX + 16},${beamY + 42}`}
          fill="#ede9fe"
          stroke={activeIndex === 1 ? '#0f172a' : '#7c3aed'}
          strokeWidth={activeIndex === 1 ? '3' : '2.2'}
        />
        <text x={fulcrumX} y={beamY + 56} textAnchor="middle" className="fill-violet-900 text-[10px] font-black">
          支點
        </text>
      </g>

      {/* 施力點（往下推箭頭） */}
      <g
        role="button"
        tabIndex={0}
        style={{ cursor: 'pointer' }}
        aria-label="施力點：我們手出力的位置"
        onClick={() =>
          onSelectNode(2, '施力點', '施力點是我們出力的位置；離支點越遠（施力臂越長）就越省力！')
        }
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onSelectNode(2, '施力點', '施力點是我們出力的位置；離支點越遠（施力臂越長）就越省力！');
          }
        }}
      >
        <line
          x1={effortX}
          y1={beamY - 38}
          x2={effortX}
          y2={beamY - 8}
          stroke={activeIndex === 2 ? '#0f172a' : '#0284c7'}
          strokeWidth="4"
          strokeLinecap="round"
        />
        <path
          d={`M ${effortX - 7} ${beamY - 16} L ${effortX} ${beamY - 6} L ${effortX + 7} ${beamY - 16}`}
          fill="none"
          stroke={activeIndex === 2 ? '#0f172a' : '#0284c7'}
          strokeWidth="3.2"
          strokeLinecap="round"
        />
        <text x={effortX} y={beamY - 43} textAnchor="middle" className="fill-sky-900 text-[10px] font-black">
          施力點
        </text>
      </g>

      <text x="215" y="172" textAnchor="middle" className="fill-slate-600 text-[11px] font-black">
        {labels[0]?.text ?? '調長施力臂看看省力變化（點三點看說明）'}
      </text>
    </svg>
  );
}

export function CircuitSwitchTemplate({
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
  const closed = Math.round(numParam(params, 'closed', 1)) === 1;

  return (
    <svg
      viewBox="0 0 420 176"
      className="h-auto w-full max-w-lg"
      role="img"
      aria-label={`簡易電路圖：目前為${closed ? '通路，燈泡發亮' : '斷路，燈泡熄滅'}`}
    >
      {/* 狀態橫幅 */}
      <rect
        x="75"
        y="6"
        width="270"
        height="24"
        rx="12"
        fill={closed ? '#fef9c3' : '#f1f5f9'}
        stroke={closed ? '#eab308' : '#94a3b8'}
        strokeWidth="1.8"
      />
      <text
        x="210"
        y="22"
        textAnchor="middle"
        className={`text-[11px] font-black ${closed ? 'fill-amber-900' : 'fill-slate-600'}`}
      >
        {closed ? '⚡ 通路（封閉迴路）：電流流通，燈泡亮！' : '⭕ 斷路（迴路未接通）：電流中斷，燈泡滅'}
      </text>

      {/* 導線外框 */}
      <path
        d="M 90 64 L 90 134 L 330 134 L 330 64 L 245 64"
        fill="none"
        stroke={closed ? '#0284c7' : '#94a3b8'}
        strokeWidth="3.5"
        strokeLinejoin="round"
      />
      <line
        x1="90"
        y1="64"
        x2="165"
        y2="64"
        stroke={closed ? '#0284c7' : '#94a3b8'}
        strokeWidth="3.5"
      />

      {/* 開關 */}
      <g
        role="button"
        tabIndex={0}
        style={{ cursor: 'pointer' }}
        aria-label="開關：控制電路形成通路或斷路"
        onClick={() =>
          onSelectNode(
            0,
            '開關',
            closed
              ? '開關壓下閉合時，電線接成完整圓圈（通路），燈泡就會亮！'
              : '開關打開斷開時，電線沒有接通（斷路），電流過不去，燈泡就不會亮。',
          )
        }
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onSelectNode(
              0,
              '開關',
              closed
                ? '開關壓下閉合時，電線接成完整圓圈（通路），燈泡就會亮！'
                : '開關打開斷開時，電線沒有接通（斷路），電流過不去，燈泡就不會亮。',
            );
          }
        }}
      >
        <circle cx="165" cy="64" r="5" fill="#0f172a" />
        <circle cx="245" cy="64" r="5" fill="#0f172a" />
        <line
          x1="165"
          y1="64"
          x2={closed ? 245 : 235}
          y2={closed ? 64 : 40}
          stroke={activeIndex === 0 ? '#e11d48' : '#0f172a'}
          strokeWidth="4"
          strokeLinecap="round"
        />
        <text x="205" y="54" textAnchor="middle" className="fill-slate-700 text-[10px] font-black">
          開關({closed ? '閉合' : '打開'})
        </text>
      </g>

      {/* 電池 */}
      <g
        role="button"
        tabIndex={0}
        style={{ cursor: 'pointer' }}
        aria-label="電池：提供電力，必須連接正極與負極"
        onClick={() =>
          onSelectNode(1, '電池', '電池有正極（＋）和負極（－），導線必須同時接好兩極才能形成迴路。')
        }
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onSelectNode(1, '電池', '電池有正極（＋）和負極（－），導線必須同時接好兩極才能形成迴路。');
          }
        }}
      >
        <rect
          x="56"
          y="78"
          width="68"
          height="36"
          rx="8"
          fill="#e0f2fe"
          stroke={activeIndex === 1 ? '#0f172a' : '#0284c7'}
          strokeWidth="2.2"
        />
        <text x="90" y="100" textAnchor="middle" className="fill-sky-950 text-[11px] font-black">
          ＋ 電池 －
        </text>
      </g>

      {/* 燈泡 */}
      <g
        role="button"
        tabIndex={0}
        style={{ cursor: 'pointer' }}
        aria-label="燈泡：電流通過燈絲才會發光"
        onClick={() =>
          onSelectNode(2, '燈泡', '燈泡下方有兩個接點，必須接進封閉迴路裡讓電流流過才會發亮！')
        }
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onSelectNode(2, '燈泡', '燈泡下方有兩個接點，必須接進封閉迴路裡讓電流流過才會發亮！');
          }
        }}
      >
        {closed && (
          <circle cx="330" cy="96" r="28" fill="#fef08a" opacity="0.55" />
        )}
        <circle
          cx="330"
          cy="96"
          r="20"
          fill={closed ? '#fde047' : '#f8fafc'}
          stroke={activeIndex === 2 ? '#0f172a' : closed ? '#ca8a04' : '#64748b'}
          strokeWidth="2.5"
        />
        <text x="330" y="100" textAnchor="middle" className="fill-slate-900 text-[11px] font-black">
          {closed ? '💡亮' : '燈泡'}
        </text>
      </g>

      <text x="210" y="164" textAnchor="middle" className="fill-slate-600 text-[11px] font-black">
        {labels[0]?.text ?? '點下方切換「開關狀態」看通路與斷路差異'}
      </text>
    </svg>
  );
}

export function WordPartsTemplate({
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
  const rawItemsVal = params.items;
  const rawItems = Array.isArray(rawItemsVal)
    ? rawItemsVal.map((item) => String(item).trim()).filter(Boolean)
    : typeof rawItemsVal === 'string' && rawItemsVal.trim() !== ''
      ? rawItemsVal
          .split(/[;\n；]+/)
          .map((s) => s.trim())
          .filter(Boolean)
      : listParam(params, 'items');
  const parsedItems = rawItems
    .map((entry) => {
      const [word, part, tip] = entry.split('|');
      if (!word) return null;
      return {
        word: word.trim(),
        part: (part || '部首／讀音').trim(),
        tip: (tip || word).trim(),
      };
    })
    .filter((item): item is { word: string; part: string; tip: string } => item !== null)
    .slice(0, 3);

  const items =
    parsedItems.length >= 2
      ? parsedItems
      : [
          { word: '字組 A', part: '關鍵部件', tip: '觀察部首或讀音差異' },
          { word: '字組 B', part: '對照部件', tip: '放進語詞與句子裡比較' },
        ];

  const palettes = [
    { bg: 'bg-sky-50 border-sky-200', badge: 'bg-sky-600', active: 'ring-2 ring-sky-500 border-sky-500' },
    { bg: 'bg-amber-50 border-amber-200', badge: 'bg-amber-600', active: 'ring-2 ring-amber-500 border-amber-500' },
    { bg: 'bg-emerald-50 border-emerald-200', badge: 'bg-emerald-600', active: 'ring-2 ring-emerald-500 border-emerald-500' },
  ];

  return (
    <div className="w-full space-y-2">
      <div className={`grid gap-3 ${items.length === 3 ? 'sm:grid-cols-3' : 'sm:grid-cols-2'}`}>
        {items.map((item, idx) => {
          const pal = palettes[idx % palettes.length];
          const isActive = activeIndex === idx;
          const detail = `${item.word}（${item.part}）：${item.tip}`;
          return (
            <button
              key={idx}
              type="button"
              onClick={() => onSelectNode(idx, `${item.word}｜${item.part}`, detail)}
              className={`flex flex-col items-center gap-1.5 rounded-2xl border-2 p-3 text-center transition ${pal.bg} ${
                isActive ? pal.active : 'hover:opacity-90'
              }`}
            >
              <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-black text-white ${pal.badge}`}>
                {item.part}
              </span>
              <span className="text-2xl font-black tracking-wide text-slate-900">
                {item.word}
              </span>
              <span className="text-xs font-bold text-slate-700">{item.tip}</span>
            </button>
          );
        })}
      </div>
      {labels[0] && (
        <div className="text-center text-xs font-black text-slate-500">
          {labels[0].text}
        </div>
      )}
    </div>
  );
}

export function PhraseAudioCardsTemplate({
  params,
  labels,
  activeIndex,
  onSelectNode,
}: {
  params: DiagramParams;
  labels: SpatialLabel[];
  activeIndex?: number | null;
  onSelectNode?: NodeSelectHandler;
}) {
  const [flippedMap, setFlippedMap] = useState<Record<number, boolean>>({});
  const rawCards = Array.isArray(params.cards) ? params.cards : [];
  const cards = rawCards.map((entry, idx) => {
    if (typeof entry === 'string') {
      const [phrase = '', pronunciation = '', meaning = ''] = entry.split('|');
      return {
        phrase: phrase.trim(),
        pronunciation: pronunciation.trim(),
        meaning: meaning.trim(),
        lang: typeof params.lang === 'string' ? params.lang : 'en-US',
        idx,
      };
    }
    const obj = (entry && typeof entry === 'object' ? entry : {}) as Record<string, unknown>;
    return {
      phrase: String(obj.phrase ?? '').trim(),
      pronunciation: String(obj.pronunciation ?? '').trim(),
      meaning: String(obj.meaning ?? '').trim(),
      lang: String(obj.lang ?? params.lang ?? 'en-US'),
      idx,
    };
  }).filter((c) => c.phrase);

  const isLocalLang =
    params.lang === 'hakka' || params.lang === 'minnan';

  return (
    <div className="w-full space-y-2.5">
      <div className="grid w-full gap-2.5 sm:grid-cols-2">
        {cards.map((card) => {
          const flipped = Boolean(flippedMap[card.idx]);
          const isActive = activeIndex === card.idx;
          return (
            <div
              key={card.idx}
              className={`flex flex-col justify-between rounded-2xl border-2 p-3.5 transition ${
                isActive
                  ? 'border-sky-400 bg-sky-50'
                  : 'border-slate-200 bg-slate-50/70 hover:border-sky-300'
              }`}
            >
              <button
                type="button"
                onClick={() => {
                  setFlippedMap((prev) => ({
                    ...prev,
                    [card.idx]: !prev[card.idx],
                  }));
                  onSelectNode?.(
                    card.idx,
                    card.phrase,
                    card.meaning || card.phrase,
                  );
                }}
                aria-expanded={flipped}
                className="min-h-[44px] w-full text-left"
              >
                <div className="text-base font-black text-slate-900">
                  <RareGlyphText text={card.phrase} />
                </div>
                {card.pronunciation && (
                  <div className="mt-0.5 text-xs font-bold text-indigo-700">
                    <RareGlyphText text={card.pronunciation} />
                  </div>
                )}
                <div className="mt-2 text-xs font-bold text-slate-600">
                  {flipped ? (
                    <>
                      中文意思：
                      <RareGlyphText text={card.meaning} />
                    </>
                  ) : (
                    '👆 點一下翻看中文意思'
                  )}
                </div>
              </button>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {isLocalLang ? (
                  <a
                    href={
                      params.lang === 'hakka'
                        ? 'https://hakka.dict.edu.tw/'
                        : 'https://sutian.moe.edu.tw/'
                    }
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[40px] items-center rounded-lg border border-amber-300 bg-white px-2.5 py-1 text-xs font-black text-amber-800 hover:bg-amber-50"
                  >
                    📖 查辭典發音
                  </a>
                ) : (
                  onSelectNode && (
                    <button
                      type="button"
                      onClick={() =>
                        onSelectNode(card.idx, card.phrase, card.phrase)
                      }
                      className="inline-flex min-h-[40px] items-center rounded-lg border border-sky-300 bg-white px-2.5 py-1 text-xs font-black text-sky-800 hover:bg-sky-100"
                    >
                      🔊 聽發音
                    </button>
                  )
                )}
              </div>
            </div>
          );
        })}
      </div>
      {labels[0] && (
        <div className="text-center text-xs font-black text-slate-500">
          {labels[0].text}
        </div>
      )}
    </div>
  );
}


