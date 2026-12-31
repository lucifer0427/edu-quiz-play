import { useId } from 'react';

export type MascotState =
  | 'idle'
  | 'correct'
  | 'wrong'
  | 'combo'
  | 'victory'
  | 'sleep';

export interface EquippedCosmetics {
  hat?: string;
  glasses?: string;
  outfit?: string;
  backdrop?: string;
}

interface MascotCompanionProps {
  state?: MascotState;
  size?: number;
  cosmetics?: EquippedCosmetics;
  focusMode?: boolean;
  className?: string;
  label?: string;
}

const STATE_LABEL: Record<MascotState, string> = {
  idle: '黑熊阿福待機陪伴中',
  correct: '黑熊阿福答對歡呼中',
  wrong: '黑熊阿福溫柔安慰中',
  combo: '黑熊阿福連對興奮中',
  victory: '黑熊阿福結算跳舞中',
  sleep: '黑熊阿福休息睡覺中',
};

const STATE_CLASS: Record<MascotState, string> = {
  idle: 'animate-mascot-idle',
  correct: 'animate-mascot-cheer',
  wrong: 'animate-mascot-comfort',
  combo: 'animate-mascot-combo',
  victory: 'animate-mascot-dance',
  sleep: 'animate-mascot-sleep',
};

function renderBackdrop(backdrop?: string) {
  switch (backdrop) {
    case 'backdrop-meadow':
      return (
        <>
          <circle cx="60" cy="60" r="56" fill="#d1fae5" />
          <path d="M10 88 Q38 68 68 82 T112 80 L112 110 L8 110 Z" fill="#6ee7b7" />
          <circle cx="94" cy="28" r="10" fill="#fde047" opacity="0.9" />
        </>
      );
    case 'backdrop-sky':
      return (
        <>
          <circle cx="60" cy="60" r="56" fill="#bae6fd" />
          <ellipse cx="28" cy="36" rx="14" ry="7" fill="#ffffff" opacity="0.9" />
          <ellipse cx="92" cy="42" rx="16" ry="8" fill="#ffffff" opacity="0.85" />
          <ellipse cx="60" cy="100" rx="44" ry="12" fill="#e0f2fe" />
        </>
      );
    case 'backdrop-aurora':
      return (
        <>
          <circle cx="60" cy="60" r="56" fill="#1e1b4b" />
          <path d="M12 46 Q45 20 75 40 T110 28" stroke="#a78bfa" strokeWidth="9" fill="none" opacity="0.45" strokeLinecap="round" />
          <path d="M16 58 Q50 32 82 52 T108 40" stroke="#34d399" strokeWidth="6" fill="none" opacity="0.35" strokeLinecap="round" />
          <circle cx="24" cy="28" r="2" fill="#fde047" />
          <circle cx="96" cy="26" r="2.4" fill="#ffffff" />
          <circle cx="84" cy="46" r="1.6" fill="#fde047" />
          <circle cx="30" cy="54" r="1.5" fill="#c4b5fd" />
        </>
      );
    default:
      return (
        <>
          <circle cx="60" cy="60" r="55" fill="#fef3c7" />
          <circle cx="60" cy="64" r="42" fill="#fde68a" opacity="0.55" />
        </>
      );
  }
}

function renderHat(hat?: string) {
  switch (hat) {
    case 'hat-cap':
      return (
        <g>
          <path d="M36 42 C36 22, 84 22, 84 42 Z" fill="#facc15" stroke="#ca8a04" strokeWidth="2" />
          <path d="M30 42 Q60 36 92 43 L92 47 Q60 41 30 46 Z" fill="#eab308" />
          <circle cx="60" cy="23" r="3.5" fill="#ef4444" />
        </g>
      );
    case 'hat-leaf':
      return (
        <g>
          <path d="M60 34 Q58 20 62 16" stroke="#15803d" strokeWidth="3.2" strokeLinecap="round" fill="none" />
          <path d="M61 20 Q46 10 42 22 Q54 27 61 20 Z" fill="#22c55e" stroke="#15803d" strokeWidth="1.5" />
          <path d="M61 19 Q76 9 80 21 Q68 26 61 19 Z" fill="#4ade80" stroke="#15803d" strokeWidth="1.5" />
        </g>
      );
    case 'hat-grad':
      return (
        <g>
          <rect x="42" y="29" width="36" height="10" rx="3" fill="#1e293b" />
          <polygon points="60,12 94,26 60,34 26,26" fill="#334155" />
          <line x1="90" y1="26" x2="94" y2="42" stroke="#facc15" strokeWidth="2.5" strokeLinecap="round" />
          <circle cx="94" cy="43" r="3" fill="#f59e0b" />
        </g>
      );
    case 'hat-crown':
      return (
        <g>
          <polygon points="36,39 38,16 50,28 60,12 70,28 82,16 84,39" fill="#fbbf24" stroke="#b45309" strokeWidth="2" strokeLinejoin="round" />
          <circle cx="60" cy="30" r="3.5" fill="#ef4444" />
          <circle cx="46" cy="32" r="2.4" fill="#38bdf8" />
          <circle cx="74" cy="32" r="2.4" fill="#38bdf8" />
        </g>
      );
    default:
      return null;
  }
}

function renderGlasses(glasses?: string) {
  switch (glasses) {
    case 'glasses-round':
      return (
        <g stroke="#334155" strokeWidth="2.8" fill="none">
          <circle cx="49" cy="57" r="8.5" fill="#ffffff" fillOpacity="0.18" />
          <circle cx="71" cy="57" r="8.5" fill="#ffffff" fillOpacity="0.18" />
          <line x1="57.5" y1="57" x2="62.5" y2="57" />
        </g>
      );
    case 'glasses-sun':
      return (
        <g>
          <rect x="39" y="50" width="19" height="12" rx="5" fill="#0f172a" stroke="#38bdf8" strokeWidth="2" />
          <rect x="62" y="50" width="19" height="12" rx="5" fill="#0f172a" stroke="#38bdf8" strokeWidth="2" />
          <line x1="58" y1="55" x2="62" y2="55" stroke="#38bdf8" strokeWidth="2.5" />
          <line x1="42" y1="53" x2="48" y2="53" stroke="#bae6fd" strokeWidth="1.5" strokeLinecap="round" opacity="0.8" />
          <line x1="65" y1="53" x2="71" y2="53" stroke="#bae6fd" strokeWidth="1.5" strokeLinecap="round" opacity="0.8" />
        </g>
      );
    case 'glasses-star':
      return (
        <g>
          <polygon points="49,47 52,54 59,54 53.5,58 55.5,65 49,61 42.5,65 44.5,58 39,54 46,54" fill="#c4b5fd" fillOpacity="0.45" stroke="#7c3aed" strokeWidth="2" />
          <polygon points="71,47 74,54 81,54 75.5,58 77.5,65 71,61 64.5,65 66.5,58 61,54 68,54" fill="#c4b5fd" fillOpacity="0.45" stroke="#7c3aed" strokeWidth="2" />
          <line x1="58" y1="56" x2="62" y2="56" stroke="#7c3aed" strokeWidth="2.5" />
        </g>
      );
    default:
      return null;
  }
}

function renderOutfit(outfit?: string) {
  switch (outfit) {
    case 'outfit-scarf':
      return (
        <g>
          <path d="M36 82 Q60 91 84 82 L82 90 Q60 99 38 90 Z" fill="#ef4444" />
          <rect x="64" y="86" width="9" height="16" rx="3" fill="#dc2626" />
          <line x1="64" y1="92" x2="73" y2="92" stroke="#ffffff" strokeWidth="2" />
        </g>
      );
    case 'outfit-bowtie':
      return (
        <g>
          <polygon points="60,86 48,80 48,92" fill="#ec4899" />
          <polygon points="60,86 72,80 72,92" fill="#ec4899" />
          <circle cx="60" cy="86" r="3.8" fill="#be185d" />
        </g>
      );
    case 'outfit-cape':
      return (
        <g>
          <path d="M34 80 L18 110 L42 108 Z" fill="#4f46e5" opacity="0.92" />
          <path d="M86 80 L102 110 L78 108 Z" fill="#4f46e5" opacity="0.92" />
          <circle cx="60" cy="84" r="4" fill="#fbbf24" stroke="#b45309" strokeWidth="1.2" />
        </g>
      );
    default:
      return null;
  }
}

export function MascotCompanion({
  state = 'idle',
  size = 84,
  cosmetics,
  focusMode = false,
  className = '',
  label,
}: MascotCompanionProps) {
  const animClass = focusMode ? '' : STATE_CLASS[state];
  const clipId = useId();
  const isSleep = state === 'sleep';
  const isHappy = state === 'correct' || state === 'combo' || state === 'victory';
  const isWrong = state === 'wrong';

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 120 120"
      role="img"
      data-mascot-state={state}
      aria-label={label ?? STATE_LABEL[state]}
      className={`shrink-0 select-none ${animClass} ${className}`}
    >
      <defs>
        <clipPath id={clipId}>
          <circle cx="60" cy="60" r="56" />
        </clipPath>
      </defs>

      <g clipPath={`url(#${clipId})`}>
        {renderBackdrop(cosmetics?.backdrop)}

        {/* 星光披風後擺 */}
        {cosmetics?.outfit === 'outfit-cape' && renderOutfit('outfit-cape')}

        {/* 台灣黑熊耳朵 */}
        <circle cx="34" cy="39" r="12" fill="#1e293b" />
        <circle cx="86" cy="39" r="12" fill="#1e293b" />
        <circle cx="34" cy="39" r="6" fill="#475569" />
        <circle cx="86" cy="39" r="6" fill="#475569" />

        {/* 身體與經典 V 字白胸毛 */}
        <ellipse cx="60" cy="96" rx="28" ry="20" fill="#1e293b" />
        <path
          d="M47 86 L60 99 L73 86"
          stroke="#ffffff"
          strokeWidth="6.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
        />

        {/* 手臂依狀態擺動 */}
        {isHappy ? (
          <>
            <ellipse cx="28" cy="78" rx="8" ry="12" transform="rotate(-35 28 78)" fill="#1e293b" />
            <ellipse cx="92" cy="78" rx="8" ry="12" transform="rotate(35 92 78)" fill="#1e293b" />
          </>
        ) : isWrong ? (
          <>
            <ellipse cx="36" cy="86" rx="7" ry="11" transform="rotate(20 36 86)" fill="#1e293b" />
            <ellipse cx="84" cy="86" rx="7" ry="11" transform="rotate(-20 84 86)" fill="#1e293b" />
          </>
        ) : (
          <>
            <ellipse cx="33" cy="90" rx="7" ry="10" transform="rotate(14 33 90)" fill="#1e293b" />
            <ellipse cx="87" cy="90" rx="7" ry="10" transform="rotate(-14 87 90)" fill="#1e293b" />
          </>
        )}

        {/* 圓滾滾臉部 */}
        <ellipse cx="60" cy="60" rx="30" ry="26" fill="#1e293b" />
        {/* 淺棕鼻吻 */}
        <ellipse cx="60" cy="68" rx="14" ry="10.5" fill="#fde68a" />
        {/* 紅潤臉頰 */}
        <circle cx="40" cy="65" r="4.5" fill="#fda4af" opacity={isHappy ? '0.85' : '0.55'} />
        <circle cx="80" cy="65" r="4.5" fill="#fda4af" opacity={isHappy ? '0.85' : '0.55'} />

        {/* 眼睛表情 */}
        {isSleep ? (
          <>
            <path d="M44 57 Q49 61 54 57" stroke="#f8fafc" strokeWidth="2.8" fill="none" strokeLinecap="round" />
            <path d="M66 57 Q71 61 76 57" stroke="#f8fafc" strokeWidth="2.8" fill="none" strokeLinecap="round" />
          </>
        ) : isHappy ? (
          <>
            <path d="M44 58 Q49 51 54 58" stroke="#f8fafc" strokeWidth="3.2" fill="none" strokeLinecap="round" />
            <path d="M66 58 Q71 51 76 58" stroke="#f8fafc" strokeWidth="3.2" fill="none" strokeLinecap="round" />
          </>
        ) : isWrong ? (
          <>
            <circle cx="49" cy="57" r="4" fill="#f8fafc" />
            <circle cx="71" cy="57" r="4" fill="#f8fafc" />
            <circle cx="49" cy="58" r="2.2" fill="#0f172a" />
            <circle cx="71" cy="58" r="2.2" fill="#0f172a" />
            <path d="M44 50 L53 52" stroke="#cbd5e1" strokeWidth="2" strokeLinecap="round" />
            <path d="M76 50 L67 52" stroke="#cbd5e1" strokeWidth="2" strokeLinecap="round" />
          </>
        ) : (
          <g className={focusMode ? '' : 'animate-mascot-blink'}>
            <circle cx="49" cy="56.5" r="4.5" fill="#ffffff" />
            <circle cx="71" cy="56.5" r="4.5" fill="#ffffff" />
            <circle cx="49.5" cy="56.5" r="2.5" fill="#0f172a" />
            <circle cx="71.5" cy="56.5" r="2.5" fill="#0f172a" />
            <circle cx="50.5" cy="55.3" r="1.1" fill="#ffffff" />
            <circle cx="72.5" cy="55.3" r="1.1" fill="#ffffff" />
          </g>
        )}

        {/* 鼻子與嘴巴 */}
        <ellipse cx="60" cy="64.5" rx="5" ry="3.4" fill="#0f172a" />
        {isHappy ? (
          <path d="M53 71 Q60 78 67 71 Z" fill="#fb7185" stroke="#0f172a" strokeWidth="2" strokeLinejoin="round" />
        ) : isWrong ? (
          <path d="M54 73 Q60 69 66 73" stroke="#0f172a" strokeWidth="2.4" fill="none" strokeLinecap="round" />
        ) : isSleep ? (
          <circle cx="60" cy="72" r="2.5" fill="#0f172a" />
        ) : (
          <path d="M54 70.5 Q60 75 66 70.5" stroke="#0f172a" strokeWidth="2.4" fill="none" strokeLinecap="round" />
        )}

        {/* 眼鏡、領巾/領結、帽子 */}
        {renderGlasses(cosmetics?.glasses)}
        {cosmetics?.outfit !== 'outfit-cape' && renderOutfit(cosmetics?.outfit)}
        {renderHat(cosmetics?.hat)}

        {/* 狀態特效 */}
        {(state === 'combo' || state === 'victory') && (
          <g>
            <polygon points="18,22 20,27 25,29 20,31 18,36 16,31 11,29 16,27" fill="#f59e0b" />
            <polygon points="102,20 104,25 109,27 104,29 102,34 100,29 95,27 100,25" fill="#ec4899" />
          </g>
        )}
        {state === 'correct' && (
          <g>
            <circle cx="20" cy="34" r="3.5" fill="#10b981" />
            <circle cx="100" cy="34" r="3.5" fill="#f59e0b" />
          </g>
        )}
        {isSleep && (
          <text x="84" y="34" fill="#475569" fontSize="13" fontWeight="900">
            Zzz
          </text>
        )}
      </g>

      <circle cx="60" cy="60" r="56" fill="none" stroke="#f59e0b" strokeWidth="3" opacity="0.45" />
    </svg>
  );
}

export default MascotCompanion;
