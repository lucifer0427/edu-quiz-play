import type { KeyboardEvent } from 'react';
import type { SpatialLabel } from '../../../types/lesson';
import {
  compactDiagramLabel,
  listParam,
  numParam,
  strParam,
  type DiagramParams,
  type NodeSelectHandler,
} from '../diagramHelpers';

interface ClickableZone {
  label: string;
  detail: string;
}

function parseParts(params: DiagramParams, defaults: ClickableZone[]): ClickableZone[] {
  const raw = listParam(params, 'parts');
  if (raw.length === 0) return defaults;
  return raw.slice(0, 4).map((entry, idx) => {
    const [lbl, det] = entry.split('|');
    const fb = defaults[idx] ?? defaults[0];
    return {
      label: (lbl || fb.label).trim(),
      detail: (det || lbl || fb.detail).trim(),
    };
  });
}

function zoneButtonProps(
  idx: number,
  zone: ClickableZone,
  onSelectNode: NodeSelectHandler,
) {
  return {
    role: 'button' as const,
    tabIndex: 0,
    style: { cursor: 'pointer' },
    'aria-label': `${zone.label}：${zone.detail}`,
    onClick: () => onSelectNode(idx, zone.label, zone.detail),
    onKeyDown: (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        onSelectNode(idx, zone.label, zone.detail);
      }
    },
  };
}

/**
 * 1. 生物與植物構造互動圖解（植物／水生植物／昆蟲／動物）
 */
export function PlantAnatomyTemplate({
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
  const mode = strParam(params, 'mode', 'plant');
  const defaultsByMode: Record<string, ClickableZone[]> = {
    plant: [
      { label: '花與果實', detail: '花朵授粉後發育成果實與種子，負責植物繁衍下一代。' },
      { label: '葉片製養分', detail: '葉子進行光合作用製造養分，並透過氣孔蒸散水分散熱。' },
      { label: '莖運輸支撐', detail: '莖支撐枝葉，內部維管束負責上下雙向運送水分與養分。' },
      { label: '根吸水固定', detail: '根深入土壤抓牢植株，負責吸收水分與礦物質往上運送。' },
    ],
    aquatic: [
      { label: '挺水植物', detail: '根長在泥土裡，莖與葉挺出水面（例如荷花、香蒲、蘆葦）。' },
      { label: '浮葉植物', detail: '根固定於泥底，長葉柄讓葉片平貼水面接收陽光（如睡蓮）。' },
      { label: '漂浮植物', detail: '整株不著泥土隨水飄流，膨大氣囊幫助浮於水面（如布袋蓮）。' },
      { label: '沉水植物', detail: '整株完全沉在水中生活，葉片柔軟細長不阻擋水流（如水蘊草）。' },
    ],
    insect: [
      { label: '頭部感官', detail: '頭部有觸角（感應氣味振動）、一對複眼與進食的口器。' },
      { label: '胸部運動中心', detail: '昆蟲成蟲有六隻腳（三對）與翅膀，全部長在胸部！' },
      { label: '腹部氣門呼吸', detail: '腹部有分節紋路與氣門，蜘蛛有 8 隻腳所以不是昆蟲喔！' },
    ],
    animal: [
      { label: '運動構造', detail: '動物依據棲地發展不同移動方式：魚鰭游泳、鳥翼飛翔、四肢奔跑。' },
      { label: '保護與偽裝', detail: '保護色、硬殼或群居分工能幫助動物躲避天敵順利生存。' },
      { label: '繁殖育幼', detail: '卵生（產卵孵化）與胎生（母體直接生出幼體）各有適應優勢。' },
    ],
  };
  const zones = parseParts(params, defaultsByMode[mode] ?? defaultsByMode.plant);

  return (
    <svg
      viewBox="0 0 460 198"
      className="h-auto w-full max-w-xl"
      role="img"
      aria-label="生物構造與棲地特徵互動圖解"
    >
      {mode === 'aquatic' ? (
        <>
          <rect x="20" y="24" width="420" height="44" rx="8" fill="#f0f9ff" />
          <rect x="20" y="68" width="420" height="72" fill="#bae6fd" />
          <rect x="20" y="140" width="420" height="32" rx="6" fill="#d6b48a" />
          <line x1="20" y1="68" x2="440" y2="68" stroke="#0284c7" strokeWidth="2.5" strokeDasharray="6 4" />
          <text x="34" y="62" className="fill-sky-800 text-[10px] font-black">水面線</text>
          {/* 挺水 */}
          <g {...zoneButtonProps(0, zones[0], onSelectNode)}>
            <line x1="95" y1="145" x2="95" y2="42" stroke="#15803d" strokeWidth="4" />
            <ellipse cx="95" cy="40" rx="18" ry="12" fill="#fda4af" stroke={activeIndex === 0 ? '#0f172a' : '#e11d48'} strokeWidth="2.2" />
            <rect x="55" y="14" width="80" height="20" rx="8" fill="#fff" stroke={activeIndex === 0 ? '#0f172a' : '#16a34a'} strokeWidth="2" />
            <text x="95" y="28" textAnchor="middle" className="fill-slate-900 text-[11px] font-black">{compactDiagramLabel(zones[0].label, 6)}</text>
          </g>
          {/* 浮葉 */}
          <g {...zoneButtonProps(1, zones[1] ?? zones[0], onSelectNode)}>
            <path d="M 195 144 Q 185 106 195 70" fill="none" stroke="#16a34a" strokeWidth="3" />
            <ellipse cx="195" cy="68" rx="26" ry="7" fill="#4ade80" stroke={activeIndex === 1 ? '#0f172a' : '#15803d'} strokeWidth="2.2" />
            <rect x="155" y="34" width="80" height="20" rx="8" fill="#fff" stroke={activeIndex === 1 ? '#0f172a' : '#0284c7'} strokeWidth="2" />
            <text x="195" y="48" textAnchor="middle" className="fill-slate-900 text-[11px] font-black">{compactDiagramLabel((zones[1] ?? zones[0]).label, 6)}</text>
          </g>
          {/* 漂浮 */}
          <g {...zoneButtonProps(2, zones[2] ?? zones[0], onSelectNode)}>
            <ellipse cx="295" cy="66" rx="20" ry="10" fill="#86efac" stroke={activeIndex === 2 ? '#0f172a' : '#15803d'} strokeWidth="2.2" />
            <path d="M 288 76 L 285 98 M 295 76 L 295 102 M 302 76 L 306 96" stroke="#15803d" strokeWidth="1.8" />
            <rect x="255" y="34" width="80" height="20" rx="8" fill="#fff" stroke={activeIndex === 2 ? '#0f172a' : '#0284c7'} strokeWidth="2" />
            <text x="295" y="48" textAnchor="middle" className="fill-slate-900 text-[11px] font-black">{compactDiagramLabel((zones[2] ?? zones[0]).label, 6)}</text>
          </g>
          {/* 沉水 */}
          <g {...zoneButtonProps(3, zones[3] ?? zones[0], onSelectNode)}>
            <path d="M 385 144 Q 375 112 385 88 M 395 144 Q 405 114 395 92" fill="none" stroke="#15803d" strokeWidth="3.2" />
            <rect x="348" y="88" width="80" height="20" rx="8" fill="#fff" stroke={activeIndex === 3 ? '#0f172a' : '#0369a1'} strokeWidth="2" />
            <text x="388" y="102" textAnchor="middle" className="fill-slate-900 text-[11px] font-black">{compactDiagramLabel((zones[3] ?? zones[0]).label, 6)}</text>
          </g>
        </>
      ) : mode === 'insect' ? (
        <>
          <rect x="18" y="14" width="424" height="156" rx="14" fill="#f7fee7" stroke="#bef264" strokeWidth="2" />
          {/* 觸角與六足 */}
          <path d="M 135 76 Q 112 52 94 56 M 138 84 Q 110 92 94 98" fill="none" stroke="#4d7c0f" strokeWidth="2.5" />
          <path d="M 205 110 L 185 138 M 225 112 L 225 142 M 245 110 L 265 138" stroke="#3f6212" strokeWidth="3" strokeLinecap="round" />
          <path d="M 205 70 L 185 44 M 225 68 L 225 40 M 245 70 L 265 44" stroke="#3f6212" strokeWidth="3" strokeLinecap="round" />
          {/* 頭 */}
          <g {...zoneButtonProps(0, zones[0], onSelectNode)}>
            <circle cx="155" cy="90" r="24" fill="#fef08a" stroke={activeIndex === 0 ? '#0f172a' : '#ca8a04'} strokeWidth="2.5" />
            <text x="155" y="94" textAnchor="middle" className="fill-slate-900 text-xs font-black">{compactDiagramLabel(zones[0].label, 6)}</text>
          </g>
          {/* 胸 */}
          <g {...zoneButtonProps(1, zones[1] ?? zones[0], onSelectNode)}>
            <ellipse cx="225" cy="90" rx="38" ry="26" fill="#bbf7d0" stroke={activeIndex === 1 ? '#0f172a' : '#16a34a'} strokeWidth="2.5" />
            <text x="225" y="94" textAnchor="middle" className="fill-emerald-950 text-xs font-black">{compactDiagramLabel((zones[1] ?? zones[0]).label, 6)}</text>
          </g>
          {/* 腹 */}
          <g {...zoneButtonProps(2, zones[2] ?? zones[0], onSelectNode)}>
            <ellipse cx="322" cy="90" rx="52" ry="28" fill="#fed7aa" stroke={activeIndex === 2 ? '#0f172a' : '#ea580c'} strokeWidth="2.5" />
            <text x="322" y="94" textAnchor="middle" className="fill-orange-950 text-xs font-black">{compactDiagramLabel((zones[2] ?? zones[0]).label, 6)}</text>
          </g>
        </>
      ) : mode === 'animal' ? (
        <>
          <rect x="16" y="16" width="428" height="154" rx="14" fill="#fefce8" stroke="#fde047" strokeWidth="2" />
          {zones.slice(0, 3).map((z, idx) => {
            const x = 32 + idx * 140;
            const palette = ['#dbeafe', '#dcfce7', '#fce7f3'][idx];
            const stroke = ['#0284c7', '#16a34a', '#db2777'][idx];
            const isAct = activeIndex === idx;
            return (
              <g key={idx} {...zoneButtonProps(idx, z, onSelectNode)}>
                <rect x={x} y="34" width="122" height="114" rx="14" fill={palette} stroke={isAct ? '#0f172a' : stroke} strokeWidth={isAct ? '3' : '2.2'} />
                <text x={x + 61} y="74" textAnchor="middle" className="fill-slate-900 text-xs font-black">{compactDiagramLabel(z.label, 7)}</text>
                <text x={x + 61} y="102" textAnchor="middle" className="fill-slate-700 text-[11px] font-bold">點我看特徵解析</text>
              </g>
            );
          })}
        </>
      ) : (
        /* 預設：典型陸生開花植物構造（花／葉／莖／根） */
        <>
          <rect x="20" y="136" width="210" height="36" rx="8" fill="#d6b48a" />
          <line x1="125" y1="44" x2="125" y2="144" stroke="#16a34a" strokeWidth="6" strokeLinecap="round" />
          <path d="M 125 144 L 102 165 M 125 144 L 125 168 M 125 144 L 148 165" stroke="#92400e" strokeWidth="3" strokeLinecap="round" />
          <ellipse cx="94" cy="92" rx="22" ry="10" fill="#4ade80" transform="rotate(-18 94 92)" />
          <ellipse cx="156" cy="100" rx="22" ry="10" fill="#4ade80" transform="rotate(18 156 100)" />
          <circle cx="125" cy="40" r="16" fill="#fda4af" stroke="#e11d48" strokeWidth="2.2" />
          <circle cx="125" cy="40" r="6" fill="#fde047" />
          {zones.map((z, idx) => {
            const y = 18 + idx * 38;
            const py = [40, 92, 118, 152][idx] ?? 90;
            const fill = ['#ffe4e6', '#dcfce7', '#e0f2fe', '#fef3c7'][idx % 4];
            const stroke = ['#e11d48', '#16a34a', '#0284c7', '#d97706'][idx % 4];
            const isAct = activeIndex === idx;
            return (
              <g key={idx} {...zoneButtonProps(idx, z, onSelectNode)}>
                <line x1="175" y1={py} x2="248" y2={y + 15} stroke="#94a3b8" strokeWidth="1.5" strokeDasharray="3 3" />
                <rect x="248" y={y} width="192" height="30" rx="10" fill={fill} stroke={isAct ? '#0f172a' : stroke} strokeWidth={isAct ? '2.8' : '2'} />
                <text x="344" y={y + 19} textAnchor="middle" className="fill-slate-900 text-xs font-black">
                  {compactDiagramLabel(z.label, 10)}
                </text>
              </g>
            );
          })}
        </>
      )}
      <text x="230" y="190" textAnchor="middle" className="fill-slate-600 text-[11px] font-black">
        {labels[0]?.text ?? '點擊上方各構造卡看核心科學功能'}
      </text>
    </svg>
  );
}

/**
 * 2. 磁鐵與力學運動互動圖解（磁極／指北針／重力／摩擦力／齒輪）
 */
export function MagnetForceTemplate({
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
  const mode = strParam(params, 'mode', 'poles');
  const state = Math.round(numParam(params, 'state', 0)) === 1 ? 1 : 0;

  const isRepel = state === 1;
  const zonesByMode: Record<string, ClickableZone[]> = {
    poles: [
      { label: '磁極N與S極', detail: '每塊磁鐵都有 N 極與 S 極；斷成兩截時兩半依然各自有 N、S 兩極。' },
      { label: isRepel ? '同極相斥' : '異極相吸', detail: isRepel ? 'N 對 N 或 S 對 S（相同磁極）靠近會互相推開！' : 'N 極與 S 極（不同磁極）靠近會緊密吸在一起！' },
    ],
    compass: [
      { label: '指北針指向', detail: '受地球磁場影響，靜止不動時指北針指針固定指向北方與南方。' },
      { label: isRepel ? '磁鐵干擾偏轉' : '遠離干擾環境', detail: isRepel ? '鐵製品或磁鐵靠近指北針時會使指針大幅偏轉，測量必須遠離！' : '在空曠處避開鐵窗與電器，指北針就能準確指出北方方位。' },
    ],
    gravity: [
      { label: '地球引力向下', detail: '地球對地面與高空物體都有指向地心的吸引力（重力），物體重量就是引力大小。' },
      { label: isRepel ? '桌面支撐平衡' : '放手垂直落下', detail: isRepel ? '當桌面向上支撐力等於向下重力時，兩力平衡物體就保持靜止。' : '失去支撐時物體受地球引力加速往下掉落！' },
    ],
    friction: [
      { label: isRepel ? '粗糙面摩擦力大' : '光滑面摩擦力小', detail: isRepel ? '凹凸不平的砂紙或草地摩擦力大，鞋底刻紋能幫我們防滑！' : '光滑磁磚與冰面摩擦力小，車輪或物品推一下就能滑得很遠。' },
      { label: '減磨與增磨應用', detail: '塗潤滑油或裝滾珠可減少摩擦省力；踩煞車或鋪防滑墊則要增大摩擦。' },
    ],
    gears: [
      { label: isRepel ? '皮帶同向傳動' : '齒輪反向嚙合', detail: isRepel ? '平行套上同一條皮帶輪時，大小輪轉動方向相同。' : '互相咬合的兩齒輪轉動方向永遠相反（一順時針、一逆時針）。' },
      { label: '齒數與轉速', detail: '齒數較少的小齒輪轉得比大齒輪快，利用輪軸與齒輪能改變力與方向。' },
    ],
  };
  const zones = zonesByMode[mode] ?? zonesByMode.poles;

  const bannerText =
    mode === 'poles'
      ? isRepel
        ? '目前狀態：同極相斥（N ↔ N 互相推開）'
        : '目前狀態：異極相吸（N → ← S 互相吸引）'
      : mode === 'compass'
        ? isRepel
          ? '目前狀態：磁鐵靠近 → 指針偏轉離北方！'
          : '目前狀態：無磁鐵干擾 → 指針穩定指北'
        : mode === 'gravity'
          ? isRepel
            ? '目前狀態：兩力平衡（重力＝支撐力，靜止不動）'
            : '目前狀態：單受重力 → 物體朝地心方向落下'
          : mode === 'friction'
            ? isRepel
              ? '目前狀態：粗糙表面 → 摩擦力大（防滑停得快）'
              : '目前狀態：光滑表面 → 摩擦力小（滑行距離遠）'
            : isRepel
              ? '目前狀態：皮帶連動 → 兩輪朝「相同方向」轉動'
              : '目前狀態：齒輪互咬 → 相鄰兩輪「相反方向」轉動';

  return (
    <svg viewBox="0 0 440 182" className="h-auto w-full max-w-xl" role="img" aria-label={bannerText}>
      <rect x="35" y="8" width="370" height="26" rx="13" fill={isRepel ? '#fff7ed' : '#eff6ff'} stroke={isRepel ? '#ea580c' : '#2563eb'} strokeWidth="2" />
      <text x="220" y="25" textAnchor="middle" className="fill-slate-900 text-xs font-black">{bannerText}</text>

      {/* 左方互動卡片 */}
      <g {...zoneButtonProps(0, zones[0], onSelectNode)}>
        <rect x="28" y="48" width="180" height="96" rx="14" fill="#fee2e2" stroke={activeIndex === 0 ? '#0f172a' : '#dc2626'} strokeWidth="2.4" />
        <text x="118" y="86" textAnchor="middle" className="fill-red-950 text-sm font-black">{zones[0].label}</text>
        <text x="118" y="114" textAnchor="middle" className="fill-red-900 text-[11px] font-bold">
          {mode === 'poles' ? '[ N 極 ]  —  [ S 極 ]' : '點擊查看核心原理'}
        </text>
      </g>

      {/* 中央箭號 */}
      <text x="220" y="102" textAnchor="middle" className="fill-slate-700 text-lg font-black">
        {isRepel ? '↔' : '⇄'}
      </text>

      {/* 右方互動卡片 */}
      <g {...zoneButtonProps(1, zones[1], onSelectNode)}>
        <rect x="232" y="48" width="180" height="96" rx="14" fill="#dbeafe" stroke={activeIndex === 1 ? '#0f172a' : '#0284c7'} strokeWidth="2.4" />
        <text x="322" y="86" textAnchor="middle" className="fill-sky-950 text-sm font-black">{zones[1].label}</text>
        <text x="322" y="114" textAnchor="middle" className="fill-sky-900 text-[11px] font-bold">
          {mode === 'poles' ? (isRepel ? '[ S 極 ] ↔ [ S 極 ]' : '[ N 極 ] → ← [ S 極 ]') : '按下方按鈕切換條件'}
        </text>
      </g>

      <text x="220" y="168" textAnchor="middle" className="fill-slate-600 text-[11px] font-black">
        {labels[0]?.text ?? '切換下方開關比較兩種實驗結果差異'}
      </text>
    </svg>
  );
}

/**
 * 3. 光影、反射、折射與聲音振動互動圖解
 */
export function LightOpticsTemplate({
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
  const mode = strParam(params, 'mode', 'reflection');
  const angle = Math.max(15, Math.min(75, Math.round(numParam(params, 'angle', 45))));
  const rad = (angle * Math.PI) / 180;
  const dx = Math.round(Math.sin(rad) * 78);
  const dy = Math.round(Math.cos(rad) * 68);
  const refrDx = Math.round(Math.sin(rad * 0.68) * 65);
  const shadowLen = Math.max(25, Math.min(130, Math.round(135 - angle * 1.45)));

  const zonesByMode: Record<string, ClickableZone[]> = {
    shadow: [
      { label: '光源仰角', detail: `目前仰角 ${angle}°：太陽位置較高時影子縮短，斜射（仰角小）時影子變長！` },
      { label: '不透明物與影子方向', detail: '光線沿直線前進被不透明物擋住，影子永遠落在光源的「相反方向」。' },
    ],
    reflection: [
      { label: `入射角 ${angle}°`, detail: '光線打在平面鏡上，先過接觸點畫垂直法線量出入射角。' },
      { label: `反射角 ${angle}°`, detail: '反射定律：不管角度怎麼變，入射角永遠等於反射角，光才能進到眼睛！' },
    ],
    refraction: [
      { label: '空氣中光線', detail: '光在同一種均勻介質裡走直線，但斜斜進入水中速度改變會發生偏折！' },
      { label: '水底視深錯覺', detail: '因為光折射進入眼睛，水裡的硬幣或魚看起來會比實際位置「更淺（偏高）」。' },
    ],
    sound: [
      { label: `用力程度 ${angle}°`, detail: '敲擊越用力，物體來回振動的幅度（振幅）越大，發出的聲音就越大聲！' },
      { label: '振動快慢定高低', detail: '音調高低看振動快慢（短、細、緊音高；長、粗、鬆音低），和大小聲無關。' },
    ],
  };
  const zones = zonesByMode[mode] ?? zonesByMode.reflection;

  return (
    <svg viewBox="0 0 440 184" className="h-auto w-full max-w-xl" role="img" aria-label="光線與波動實驗互動圖解">
      <rect x="20" y="14" width="400" height="142" rx="14" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="2" />
      {mode === 'shadow' ? (
        <>
          <line x1="40" y1="132" x2="400" y2="132" stroke="#64748b" strokeWidth="3" />
          <g {...zoneButtonProps(0, zones[0], onSelectNode)}>
            <circle cx={90} cy={125 - Math.round(angle * 1.1)} r="15" fill="#fde047" stroke={activeIndex === 0 ? '#0f172a' : '#ca8a04'} strokeWidth="2.4" />
            <line x1="104" y1={125 - Math.round(angle * 1.1)} x2="210" y2="86" stroke="#f59e0b" strokeWidth="2.5" strokeDasharray="5 3" />
          </g>
          <rect x="204" y="86" width="12" height="46" fill="#0f172a" />
          <g {...zoneButtonProps(1, zones[1], onSelectNode)}>
            <rect x="216" y="126" width={shadowLen} height="8" rx="3" fill="#334155" stroke={activeIndex === 1 ? '#e11d48' : 'none'} strokeWidth="2" />
            <text x={216 + shadowLen / 2} y="120" textAnchor="middle" className="fill-slate-800 text-[11px] font-black">
              影長 {shadowLen} 單位
            </text>
          </g>
        </>
      ) : mode === 'refraction' ? (
        <>
          <rect x="20" y="84" width="400" height="72" rx="0" fill="#bae6fd" opacity="0.65" />
          <line x1="20" y1="84" x2="420" y2="84" stroke="#0284c7" strokeWidth="2" />
          <line x1="220" y1="24" x2="220" y2="148" stroke="#94a3b8" strokeWidth="1.5" strokeDasharray="4 4" />
          <g {...zoneButtonProps(0, zones[0], onSelectNode)}>
            <line x1={220 - dx} y1={84 - dy} x2="220" y2="84" stroke="#f59e0b" strokeWidth="3.5" />
            <text x="115" y="42" textAnchor="middle" className="fill-amber-900 text-xs font-black">{zones[0].label}</text>
          </g>
          <g {...zoneButtonProps(1, zones[1], onSelectNode)}>
            <line x1="220" y1="84" x2={220 + refrDx} y2="144" stroke="#0369a1" strokeWidth="3.5" />
            <text x="330" y="122" textAnchor="middle" className="fill-sky-950 text-xs font-black">{zones[1].label}</text>
          </g>
        </>
      ) : mode === 'sound' ? (
        <>
          <line x1="50" y1="86" x2="390" y2="86" stroke="#cbd5e1" strokeWidth="1.5" strokeDasharray="4 4" />
          <g {...zoneButtonProps(0, zones[0], onSelectNode)}>
            <path
              d={`M 55 86 Q 95 ${86 - Math.round(angle * 0.65)} 135 86 T 215 86 T 295 86 T 375 86`}
              fill="none"
              stroke={activeIndex === 0 ? '#0f172a' : '#2563eb'}
              strokeWidth="3.5"
            />
            <text x="140" y="34" textAnchor="middle" className="fill-sky-900 text-xs font-black">{zones[0].label}</text>
          </g>
          <g {...zoneButtonProps(1, zones[1], onSelectNode)}>
            <rect x="260" y="114" width="140" height="28" rx="8" fill="#fef3c7" stroke={activeIndex === 1 ? '#0f172a' : '#d97706'} strokeWidth="2" />
            <text x="330" y="132" textAnchor="middle" className="fill-amber-950 text-[11px] font-black">{zones[1].label}</text>
          </g>
        </>
      ) : (
        /* reflection 預設 */
        <>
          <rect x="90" y="126" width="260" height="10" rx="4" fill="#64748b" />
          <line x1="220" y1="28" x2="220" y2="126" stroke="#94a3b8" strokeWidth="1.8" strokeDasharray="4 4" />
          <g {...zoneButtonProps(0, zones[0], onSelectNode)}>
            <line x1={220 - dx} y1={126 - dy} x2="220" y2="126" stroke="#f59e0b" strokeWidth="3.5" />
            <rect x="44" y="32" width="108" height="26" rx="8" fill="#fef3c7" stroke={activeIndex === 0 ? '#0f172a' : '#d97706'} strokeWidth="2" />
            <text x="98" y="49" textAnchor="middle" className="fill-amber-950 text-xs font-black">{zones[0].label}</text>
          </g>
          <g {...zoneButtonProps(1, zones[1], onSelectNode)}>
            <line x1="220" y1="126" x2={220 + dx} y2={126 - dy} stroke="#0284c7" strokeWidth="3.5" />
            <rect x="288" y="32" width="108" height="26" rx="8" fill="#e0f2fe" stroke={activeIndex === 1 ? '#0f172a' : '#0284c7'} strokeWidth="2" />
            <text x="342" y="49" textAnchor="middle" className="fill-sky-950 text-xs font-black">{zones[1].label}</text>
          </g>
        </>
      )}

      <text x="220" y="174" textAnchor="middle" className="fill-slate-600 text-[11px] font-black">
        {labels[0]?.text ?? '調動下方數值觀察光影與波動變化'}
      </text>
    </svg>
  );
}

/**
 * 4. 水的三態、毛細／連通管、虹吸、熱傳播與水溶液性質圖解
 */
export function WaterStatesTemplate({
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
  const mode = strParam(params, 'mode', 'states');
  const level = Math.max(0, Math.min(2, Math.round(numParam(params, 'level', 0))));

  const cardsByMode: Record<string, ClickableZone[]> = {
    states: [
      { label: '固態（冰 0℃↓）', detail: '冰塊有固定形狀且體積較水稍大，冰塊融化時溫度會暫時停在 0℃。' },
      { label: '液態（水）', detail: '水沒有固定形狀會隨容器改變，常溫下就會緩慢蒸發成透明水蒸氣！' },
      { label: '氣態（水蒸氣）', detail: '水蒸氣完全透明看不見！沸騰壺口看到的「白煙」其實是遇冷後的小水滴。' },
    ],
    capillary: [
      { label: '細縫極窄（升最高）', detail: '物體細縫越窄小時，水因毛細現象往上爬的高度越高。' },
      { label: '細縫中等（適中）', detail: '毛巾擦水、衛生紙吸水或紅墨水上到植物葉脈，都是毛細現象！' },
      { label: '無孔隙平滑面（不吸）', detail: '塑膠袋或玻璃片沒有細小孔隙，無法靠毛細現象把水吸上去。' },
    ],
    communicating: [
      { label: '粗容器水面高度', detail: '雖然左管比較粗、裝水量較多，水面高度依然和細管完全一樣高！' },
      { label: '底部互相連通', detail: '條件關鍵：只要底部相通且上方有空氣，靜止後各支水面一定等高。' },
      { label: '細容器水面高度', detail: '茶壺壺嘴、熱水瓶水位窗與建築抓水平都是連通管原理的應用。' },
    ],
    siphon: [
      { label: '高處魚缸水面', detail: '管內必須「先裝滿水不能有空氣泡」，虹吸現象才能順利啟動。' },
      { label: '水從高處流過管彎', detail: '水會先往管頂再落下，但整體流出水位一定是由高液面流向低液面！' },
      { label: '出水口低於入水液面', detail: '出水口必須放得比高處液面更低，水才能靠重力持續流出不停止！' },
    ],
    heat: [
      { label: '傳導（固體為主）', detail: '熱在金屬湯匙、鐵鍋中由高溫端直接向低溫端傳遞（金屬導熱最快）。' },
      { label: '對流（液體與氣體）', detail: '受熱的水或熱空氣變輕往上浮、冷水下降補充，形成循環對流！' },
      { label: '輻射（太陽穿透太空）', detail: '不靠空氣和水也能直接傳熱，太陽光穿過真空照射地球就是熱輻射。' },
    ],
    solution: [
      { label: '酸性水溶液（紅變紅/藍變紅）', detail: '醋、檸檬汁、小蘇打相反的汽水屬酸性，會讓「藍色石蕊試紙變紅」！' },
      { label: '中性水溶液（食鹽／糖水）', detail: '食鹽水、純水與糖水是中性，滴到紫高麗菜汁維持原本紫藍原色，試紙不變色。' },
      { label: '鹼性水溶液（小蘇打／肥皂）', detail: '小蘇打水與肥皂水屬鹼性，會讓「紅色石蕊試紙變藍」並使紫色菜汁偏藍綠。' },
    ],
  };

  const cards = cardsByMode[mode] ?? cardsByMode.states;
  const palettes = [
    { bg: '#e0f2fe', stroke: '#0284c7' },
    { bg: '#dcfce7', stroke: '#16a34a' },
    { bg: '#fef3c7', stroke: '#d97706' },
  ];

  return (
    <svg viewBox="0 0 450 176" className="h-auto w-full max-w-xl" role="img" aria-label="物質與水現象科學圖解">
      {cards.map((card, idx) => {
        const x = 18 + idx * 142;
        const isCurrent = level === idx;
        const isFocused = activeIndex === idx;
        const pal = palettes[idx % palettes.length];
        return (
          <g key={idx} {...zoneButtonProps(idx, card, onSelectNode)}>
            <rect
              x={x}
              y={isCurrent ? 18 : 26}
              width="130"
              height={isCurrent ? 116 : 102}
              rx="14"
              fill={pal.bg}
              stroke={isFocused ? '#0f172a' : isCurrent ? '#e11d48' : pal.stroke}
              strokeWidth={isCurrent || isFocused ? '3' : '2'}
            />
            {isCurrent && (
              <rect x={x + 26} y="10" width="78" height="18" rx="9" fill="#e11d48" />
            )}
            {isCurrent && (
              <text x={x + 65} y="22" textAnchor="middle" className="fill-white text-[10px] font-black">
                目前焦點
              </text>
            )}
            <text x={x + 65} y="66" textAnchor="middle" className="fill-slate-900 text-xs font-black">
              {compactDiagramLabel(card.label, 8)}
            </text>
            <text x={x + 65} y="92" textAnchor="middle" className="fill-slate-600 text-[11px] font-bold">
              {mode === 'capillary' && idx === 0
                ? '▲▲▲ 水柱最高'
                : mode === 'capillary' && idx === 1
                  ? '▲▲ 水柱較低'
                  : mode === 'capillary'
                    ? '— 不會上升'
                    : '點擊聽原理說明'}
            </text>
          </g>
        );
      })}
      <text x="225" y="164" textAnchor="middle" className="fill-slate-600 text-[11px] font-black">
        {labels[0]?.text ?? '點卡片看實驗原理，或切下面按鈕比較不同階段'}
      </text>
    </svg>
  );
}
