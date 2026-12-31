import { Pause, Play, RotateCcw } from 'lucide-react';
import { useEffect, useState } from 'react';

type MotionMode = 'meet' | 'chase';

export function SpeedNumberLineTool() {
  const [mode, setMode] = useState<MotionMode>('meet');
  const [speedA, setSpeedA] = useState(60); // 公尺/分
  const [speedB, setSpeedB] = useState(40);
  const [distance, setDistance] = useState(600); // 公尺
  const [elapsed, setElapsed] = useState(0); // 分鐘
  const [playing, setPlaying] = useState(false);

  const relSpeed = mode === 'meet' ? speedA + speedB : speedA - speedB;
  const targetTime = relSpeed > 0 ? distance / relSpeed : null;
  const maxTime = targetTime ? Math.min(30, Math.ceil(targetTime * 1.2)) : 12;

  useEffect(() => {
    if (!playing) return;
    const timer = window.setInterval(() => {
      setElapsed((prev) => {
        const next = Number((prev + 0.2).toFixed(2));
        if (targetTime !== null && next >= targetTime) {
          setPlaying(false);
          return Number(targetTime.toFixed(2));
        }
        if (next >= maxTime) {
          setPlaying(false);
          return maxTime;
        }
        return next;
      });
    }, 80);
    return () => window.clearInterval(timer);
  }, [maxTime, playing, targetTime]);

  const scaleMax = mode === 'meet' ? distance : Math.max(distance * 1.6, targetTime ? speedA * targetTime * 1.1 : distance * 2);
  const posA = Math.min(scaleMax, speedA * elapsed);
  const posB =
    mode === 'meet'
      ? Math.max(0, distance - speedB * elapsed)
      : Math.min(scaleMax, distance + speedB * elapsed);

  const pctA = Math.max(0, Math.min(100, (posA / scaleMax) * 100));
  const pctB = Math.max(0, Math.min(100, (posB / scaleMax) * 100));

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => {
            setMode('meet');
            setPlaying(false);
            setElapsed(0);
          }}
          aria-pressed={mode === 'meet'}
          className={`min-h-[44px] rounded-xl border px-3.5 text-xs font-black ${
            mode === 'meet' ? 'border-sky-500 bg-sky-100 text-sky-900' : 'border-slate-200 bg-white text-slate-600'
          }`}
        >
          相向而行（相遇）
        </button>
        <button
          type="button"
          onClick={() => {
            setMode('chase');
            setPlaying(false);
            setElapsed(0);
          }}
          aria-pressed={mode === 'chase'}
          className={`min-h-[44px] rounded-xl border px-3.5 text-xs font-black ${
            mode === 'chase' ? 'border-amber-500 bg-amber-100 text-amber-900' : 'border-slate-200 bg-white text-slate-600'
          }`}
        >
          同向追趕（追上）
        </button>
      </div>

      <div className="grid gap-3 sm:grid-cols-3 text-xs">
        <label className="rounded-xl border border-sky-200 bg-sky-50/50 p-2.5 font-bold text-slate-700">
          <div>甲速率：{speedA} 公尺/分</div>
          <input
            type="range"
            min={20}
            max={120}
            step={10}
            value={speedA}
            onChange={(e) => {
              setSpeedA(Number(e.target.value));
              setElapsed(0);
              setPlaying(false);
            }}
            className="mt-1 w-full"
          />
        </label>
        <label className="rounded-xl border border-rose-200 bg-rose-50/50 p-2.5 font-bold text-slate-700">
          <div>乙速率：{speedB} 公尺/分</div>
          <input
            type="range"
            min={10}
            max={100}
            step={10}
            value={speedB}
            onChange={(e) => {
              setSpeedB(Number(e.target.value));
              setElapsed(0);
              setPlaying(false);
            }}
            className="mt-1 w-full"
          />
        </label>
        <label className="rounded-xl border border-slate-200 bg-slate-50 p-2.5 font-bold text-slate-700">
          <div>初始距離：{distance} 公尺</div>
          <input
            type="range"
            min={200}
            max={1200}
            step={100}
            value={distance}
            onChange={(e) => {
              setDistance(Number(e.target.value));
              setElapsed(0);
              setPlaying(false);
            }}
            className="mt-1 w-full"
          />
        </label>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-4">
        <div className="relative h-16">
          <div className="absolute right-0 bottom-4 left-0 h-2 rounded-full bg-slate-200" />
          <div
            className="absolute bottom-2 flex h-8 w-8 -translate-x-1/2 items-center justify-center rounded-full bg-sky-600 text-xs font-black text-white shadow-sm transition-all"
            style={{ left: `${pctA}%` }}
            title={`甲位置：${Math.round(posA)} 公尺`}
          >
            甲
          </div>
          <div
            className="absolute bottom-2 flex h-8 w-8 -translate-x-1/2 items-center justify-center rounded-full bg-rose-500 text-xs font-black text-white shadow-sm transition-all"
            style={{ left: `${pctB}%` }}
            title={`乙位置：${Math.round(posB)} 公尺`}
          >
            乙
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold text-slate-700">
          <span>經過時間：{elapsed.toFixed(1)} 分鐘</span>
          <span>甲：{Math.round(posA)} 公尺 · 乙：{Math.round(posB)} 公尺</span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              if (targetTime !== null && elapsed >= targetTime) setElapsed(0);
              setPlaying((p) => !p);
            }}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-sky-700 px-4 text-xs font-black text-white hover:bg-sky-600"
          >
            {playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
            <span>{playing ? '暫停' : '播放動態模擬'}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setPlaying(false);
              setElapsed(0);
            }}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 text-xs font-black text-slate-700 hover:bg-slate-50"
          >
            <RotateCcw className="h-4 w-4" />
            <span>重置</span>
          </button>
        </div>
      </div>

      <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-black text-emerald-950">
        {targetTime !== null
          ? mode === 'meet'
            ? `相遇時間 = 總距離 ÷ 速率和 = ${distance} ÷ (${speedA} + ${speedB}) = ${targetTime.toFixed(2)} 分鐘`
            : `追上時間 = 差距 ÷ 速率差 = ${distance} ÷ (${speedA} - ${speedB}) = ${targetTime.toFixed(2)} 分鐘`
          : '同向追趕時，後方（甲）速率必須大於前方（乙）才能追上喔！'}
      </div>
    </div>
  );
}
