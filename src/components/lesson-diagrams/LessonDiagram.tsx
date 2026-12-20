import { Minus, Plus, Volume2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { LessonVisualSpec } from '../../types/lesson';
import {
  numParam,
  strParam,
  type DiagramParams,
  type NodeFocusState,
  type NodeSelectHandler,
} from './diagramHelpers';
import {
  CircuitSwitchTemplate,
  ConceptCompareTemplate,
  ConceptMapTemplate,
  CycleLoopTemplate,
  FlowCauseTemplate,
  LeverBalanceTemplate,
  PhraseAudioCardsTemplate,
  TimelineTemplate,
  WordPartsTemplate,
} from './templates/ConceptDiagrams';
import {
  ClockFaceTemplate,
  FractionBarTemplate,
  LineChartTemplate,
  NumberLineTemplate,
  PlaceValueTemplate,
  RectGeometryTemplate,
} from './templates/MathDiagrams';
import {
  LightOpticsTemplate,
  MagnetForceTemplate,
  PlantAnatomyTemplate,
  WaterStatesTemplate,
} from './templates/ScienceDiagrams';

interface LessonDiagramProps {
  spec: LessonVisualSpec;
  activeStepIndex?: number;
  onNodeSpeak?: (text: string) => void;
}

function resolveDefaultInteractiveParam(spec: LessonVisualSpec) {
  if (spec.interactiveParam) return spec.interactiveParam;
  const p = spec.params ?? {};
  if (spec.templateId === 'lever_balance') {
    return {
      key: 'effortArm',
      label: '調整施力臂長度',
      min: 1,
      max: 6,
      step: 1,
      unit: '格',
    };
  }
  if (spec.templateId === 'circuit_switch') {
    return {
      key: 'closed',
      label: '切換開關 (0斷 / 1通)',
      min: 0,
      max: 1,
      step: 1,
    };
  }
  if (spec.templateId === 'line_chart') {
    const pts = Array.isArray(p.points) ? p.points.length : 4;
    if (pts >= 3) {
      return {
        key: 'highlightSegment',
        label: '切換觀察區間',
        min: 0,
        max: pts - 2,
        step: 1,
      };
    }
    return undefined;
  }
  if (spec.templateId === 'place_value') {
    const val = Math.round(numParam(p, 'value', 1204));
    return {
      key: 'value',
      label: '調整數值看積木',
      min: 0,
      max: 9999,
      step: val >= 100 ? 100 : 10,
    };
  }
  if (spec.templateId === 'rect_geometry') {
    const unitText = strParam(p, 'unit', strParam(p, 'unitLabel', 'cm'));
    return {
      key: 'base',
      label: '調整底邊長度',
      min: 2,
      max: 16,
      step: 1,
      unit: unitText,
    };
  }
  if (spec.templateId === 'number_line') {
    const min = numParam(p, 'min', 0);
    const rawMax = numParam(p, 'max', 12);
    const max = rawMax > min ? rawMax : min + 2;
    const span = max - min;
    const hasMarkers = Array.isArray(p.markers) && p.markers.length >= 2;
    const hasRange = p.highlightStart !== undefined && p.highlightEnd !== undefined;
    if (hasRange || Array.isArray(p.highlight) || (hasMarkers && span >= 50)) {
      return undefined;
    }
    const step = numParam(p, 'step', span <= 2 ? 0.2 : 1);
    return {
      key: 'highlight',
      label: '數線跳格位置',
      min,
      max,
      step: step > 0 ? step : 1,
    };
  }
  if (spec.templateId === 'clock_face') {
    if (p.angle !== undefined) {
      return {
        key: 'angle',
        label: '調整圓心角',
        min: 15,
        max: 360,
        step: 15,
        unit: '°',
      };
    }
    if (p.startHour !== undefined && p.endHour !== undefined && p.endHour !== p.startHour) {
      return undefined;
    }
    return {
      key: 'minute',
      label: '轉動分針',
      min: 0,
      max: 55,
      step: 5,
      unit: '分',
    };
  }
  if (spec.templateId === 'fraction_bar') {
    const rawDen = Math.max(1, Math.min(1000, Math.round(numParam(p, 'denominator', 4))));
    if (rawDen > 12) {
      return {
        key: 'numerator',
        label: '塗色分子數',
        min: 0,
        max: rawDen,
        step: rawDen === 100 ? 5 : 1,
      };
    }
    const initNum = Math.round(numParam(p, 'numerator', 1));
    return {
      key: 'numerator',
      label: '塗色分子數',
      min: 0,
      max: initNum > rawDen ? rawDen * 4 : rawDen,
      step: 1,
    };
  }
  if (spec.templateId === 'magnet_force') {
    return {
      key: 'state',
      label: '切換實驗情境 (0 / 1)',
      min: 0,
      max: 1,
      step: 1,
    };
  }
  if (spec.templateId === 'light_optics') {
    return {
      key: 'angle',
      label: '調整角度／力度',
      min: 15,
      max: 75,
      step: 15,
      unit: '°',
    };
  }
  if (spec.templateId === 'water_states') {
    return {
      key: 'level',
      label: '切換現象焦點',
      min: 0,
      max: 2,
      step: 1,
    };
  }
  return undefined;
}

export function LessonDiagram({
  spec,
  activeStepIndex,
  onNodeSpeak,
}: LessonDiagramProps) {
  const activeInteractive = resolveDefaultInteractiveParam(spec);
  const readInitialVal = () => {
    if (!activeInteractive) return 0;
    const p = spec.params ?? {};
    if (activeInteractive.key === 'base') {
      return numParam(p, 'base', numParam(p, 'width', activeInteractive.min));
    }
    if (activeInteractive.key === 'minute') {
      return numParam(p, 'minute', numParam(p, 'minutes', activeInteractive.min));
    }
    if (activeInteractive.key === 'angle') {
      return numParam(p, 'angle', 45);
    }
    if (activeInteractive.key === 'highlightSegment' && p.highlightSegment === undefined) {
      return typeof activeStepIndex === 'number' ? activeStepIndex : activeInteractive.min;
    }
    return numParam(p, activeInteractive.key, activeInteractive.min);
  };

  const [interactiveVal, setInteractiveVal] = useState<number>(readInitialVal);
  const [focusedNode, setFocusedNode] = useState<NodeFocusState | null>(null);
  const [stepperOverride, setStepperOverride] = useState<number | null>(null);
  const [hasInteracted, setHasInteracted] = useState<boolean>(false);

  useEffect(() => {
    setFocusedNode(null);
    setStepperOverride(null);
    setHasInteracted(false);
    if (activeInteractive) {
      setInteractiveVal(readInitialVal());
    }
  }, [spec]);

  const effectiveParams: DiagramParams = activeInteractive
    ? { ...(spec.params ?? {}), [activeInteractive.key]: interactiveVal }
    : (spec.params ?? {});

  const labels = spec.spatialLabels ?? [];
  const activeIndex =
    spec.templateId === 'line_chart' && stepperOverride !== null
      ? stepperOverride
      : focusedNode !== null
        ? focusedNode.index
        : typeof activeStepIndex === 'number'
          ? activeStepIndex
          : null;

  const handleSelectNode: NodeSelectHandler = (index, label, detail) => {
    setFocusedNode({ index, label, detail });
    setStepperOverride(null);
    if (spec.templateId === 'line_chart') {
      setInteractiveVal(index);
    }
    onNodeSpeak?.(detail);
  };

  const renderTemplate = () => {
    switch (spec.templateId) {
      case 'fraction_bar':
        return (
          <FractionBarTemplate
            params={effectiveParams}
            labels={labels}
            useStaticLabels={!hasInteracted}
          />
        );
      case 'rect_geometry':
        return (
          <RectGeometryTemplate
            params={effectiveParams}
            labels={labels}
            useStaticLabels={!hasInteracted}
          />
        );
      case 'number_line':
        return <NumberLineTemplate params={effectiveParams} labels={labels} />;
      case 'line_chart':
        return (
          <LineChartTemplate
            params={effectiveParams}
            labels={labels}
            activeIndex={activeIndex}
            onSelectNode={handleSelectNode}
          />
        );
      case 'place_value':
        return (
          <PlaceValueTemplate
            params={effectiveParams}
            labels={labels}
            activeIndex={activeIndex}
            useStaticLabels={!hasInteracted}
            onSelectNode={handleSelectNode}
          />
        );
      case 'lever_balance':
        return (
          <LeverBalanceTemplate
            params={effectiveParams}
            labels={labels}
            activeIndex={activeIndex}
            onSelectNode={handleSelectNode}
          />
        );
      case 'circuit_switch':
        return (
          <CircuitSwitchTemplate
            params={effectiveParams}
            labels={labels}
            activeIndex={activeIndex}
            onSelectNode={handleSelectNode}
          />
        );
      case 'word_parts':
        return (
          <WordPartsTemplate
            params={effectiveParams}
            labels={labels}
            activeIndex={activeIndex}
            onSelectNode={handleSelectNode}
          />
        );
      case 'cycle_loop':
        return (
          <CycleLoopTemplate
            params={effectiveParams}
            labels={labels}
            activeIndex={activeIndex}
            onSelectNode={handleSelectNode}
          />
        );
      case 'timeline':
        return (
          <TimelineTemplate
            params={effectiveParams}
            labels={labels}
            activeIndex={activeIndex}
            onSelectNode={handleSelectNode}
          />
        );
      case 'flow_cause':
        return (
          <FlowCauseTemplate
            params={effectiveParams}
            labels={labels}
            activeIndex={activeIndex}
            onSelectNode={handleSelectNode}
          />
        );
      case 'concept_compare':
        return (
          <ConceptCompareTemplate
            params={effectiveParams}
            labels={labels}
            activeIndex={activeIndex}
            onSelectNode={handleSelectNode}
          />
        );
      case 'concept_map':
        return (
          <ConceptMapTemplate
            params={effectiveParams}
            labels={labels}
            activeIndex={activeIndex}
            onSelectNode={handleSelectNode}
          />
        );
      case 'clock_face':
        return <ClockFaceTemplate params={effectiveParams} labels={labels} />;
      case 'plant_anatomy':
        return (
          <PlantAnatomyTemplate
            params={effectiveParams}
            labels={labels}
            activeIndex={activeIndex}
            onSelectNode={handleSelectNode}
          />
        );
      case 'magnet_force':
        return (
          <MagnetForceTemplate
            params={effectiveParams}
            labels={labels}
            activeIndex={activeIndex}
            onSelectNode={handleSelectNode}
          />
        );
      case 'light_optics':
        return (
          <LightOpticsTemplate
            params={effectiveParams}
            labels={labels}
            activeIndex={activeIndex}
            onSelectNode={handleSelectNode}
          />
        );
      case 'water_states':
        return (
          <WaterStatesTemplate
            params={effectiveParams}
            labels={labels}
            activeIndex={activeIndex}
            onSelectNode={handleSelectNode}
          />
        );
      case 'phrase_audio_cards':
        return (
          <PhraseAudioCardsTemplate
            params={effectiveParams}
            labels={labels}
            activeIndex={activeIndex}
            onSelectNode={handleSelectNode}
          />
        );
      default:
        return null;
    }
  };

  return (
    <div className="flex flex-col items-center gap-3 rounded-2xl border-2 border-slate-200 bg-white p-4">
      {renderTemplate()}

      {focusedNode && (
        <div className="flex w-full items-center justify-between gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2 text-xs font-bold text-amber-950 sm:text-sm">
          <span>
            💡 <strong className="font-black">{focusedNode.label}</strong>：
            {focusedNode.detail}
          </span>
          {onNodeSpeak && (
            <button
              type="button"
              onClick={() => onNodeSpeak(focusedNode.detail)}
              aria-label="再聽一次節點說明"
              className="inline-flex min-h-[40px] shrink-0 items-center gap-1 rounded-lg border border-amber-300 bg-white px-2.5 py-1.5 text-xs font-black text-amber-900 hover:bg-amber-100"
            >
              <Volume2 className="h-3 w-3" />
              <span>朗讀</span>
            </button>
          )}
        </div>
      )}

      {activeInteractive && (
        <div className="flex items-center gap-3 rounded-xl border border-sky-200 bg-sky-50 px-3.5 py-2">
          <span className="text-xs font-black text-sky-900">
            {activeInteractive.label}：
          </span>
          <button
            type="button"
            disabled={interactiveVal <= activeInteractive.min}
            onClick={() => {
              const nextVal = Number(
                Math.max(
                  activeInteractive.min,
                  interactiveVal - activeInteractive.step,
                ).toFixed(4),
              );
              setHasInteracted(true);
              setInteractiveVal(nextVal);
              if (spec.templateId === 'line_chart' && activeInteractive.key === 'highlightSegment') {
                setFocusedNode(null);
                setStepperOverride(nextVal);
              }
            }}
            aria-label={`減少 ${activeInteractive.label}`}
            className="flex h-7 w-7 items-center justify-center rounded-lg border border-sky-300 bg-white text-sky-800 hover:bg-sky-100 disabled:opacity-40"
          >
            <Minus className="h-3.5 w-3.5" />
          </button>
          <span className="min-w-[3.5rem] text-center text-sm font-black text-slate-900">
            {interactiveVal}
            {activeInteractive.unit ? ` ${activeInteractive.unit}` : ''}
          </span>
          <button
            type="button"
            disabled={interactiveVal >= activeInteractive.max}
            onClick={() => {
              const nextVal = Number(
                Math.min(
                  activeInteractive.max,
                  interactiveVal + activeInteractive.step,
                ).toFixed(4),
              );
              setHasInteracted(true);
              setInteractiveVal(nextVal);
              if (spec.templateId === 'line_chart' && activeInteractive.key === 'highlightSegment') {
                setFocusedNode(null);
                setStepperOverride(nextVal);
              }
            }}
            aria-label={`增加 ${activeInteractive.label}`}
            className="flex h-7 w-7 items-center justify-center rounded-lg border border-sky-300 bg-white text-sky-800 hover:bg-sky-100 disabled:opacity-40"
          >
            <Plus className="h-3.5 w-3.5" />
          </button>
        </div>
      )}
    </div>
  );
}
