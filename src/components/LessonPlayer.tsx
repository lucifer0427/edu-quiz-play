import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  HelpCircle,
  Info,
  Lightbulb,
  Swords,
  Volume2,
} from 'lucide-react';
import { lazy, Suspense, useEffect, useMemo, useState } from 'react';
import type { LessonScene, LessonScript } from '../types/lesson';
import type { Stage } from '../types/quiz';
import { playCorrect, playTap, playWrong } from '../utils/sound';
import {
  isSpeechSupported,
  resolveTextSpeechLang,
  speakText,
  stopSpeech,
} from '../utils/speech';
import { shuffleOptionsWithIndex } from '../utils/questionUtils';
import { shouldSuppressZhuyinForQuestion } from '../utils/zhuyinRuby';
import { resolveInteractiveExplainer } from '../data/curriculum/papermorphManifest';
import { LessonDiagram } from './lesson-diagrams/LessonDiagram';
import {
  PapermorphLessonFrame,
  type UniversalExplainerPayload,
} from './PapermorphLessonFrame';
import { RubyText } from './RubyText';
import { WorkedExampleSplit } from './WorkedExampleSplit';

const Spatial3DScene = lazy(
  () => import('./lesson-diagrams/Spatial3DScene'),
);

export interface LessonPlayerProps {
  lesson: LessonScript;
  stage: Stage;
  alreadyCompleted: boolean;
  focusMode?: boolean;
  speechSlowMode?: boolean;
  autoReadQuestion?: boolean;
  showZhuyin?: boolean;
  fontScale?: 'sm' | 'md' | 'lg';
  onToggleSpeechSlow?: () => void;
  onToggleAutoRead?: () => void;
  onToggleZhuyin?: () => void;
  onChangeFontScale?: (scale: 'sm' | 'md' | 'lg') => void;
  onCompleteAndStartQuiz: () => void;
  onCompleteAndExit: () => void;
  onSkipToQuizWithoutReward?: () => void;
  onExit: () => void;
}

function getSceneStepLabel(scene: LessonScene, idx: number): string {
  if (scene.componentType === 'WORKED_EXAMPLE_SPLIT') return '跟著做一題';
  if (scene.componentType === 'WARMUP_CHECK') return '小試身手';
  if (scene.componentType === 'TOPIC_SIGNAL_BOX') return '延伸補充';
  if (scene.componentType === 'SPATIAL_3D_SCENE') return '立體觀察';
  return idx === 0 ? '看懂原理' : '重點整理';
}

export function LessonPlayer({
  lesson,
  stage,
  alreadyCompleted,
  speechSlowMode = false,
  autoReadQuestion = false,
  showZhuyin,
  fontScale = 'md',
  onToggleSpeechSlow,
  onToggleAutoRead,
  onToggleZhuyin,
  onChangeFontScale,
  onCompleteAndStartQuiz,
  onCompleteAndExit,
  onSkipToQuizWithoutReward,
  onExit,
}: LessonPlayerProps) {
  const interactiveExplainer = useMemo(
    () => resolveInteractiveExplainer(stage, lesson),
    [stage, lesson],
  );
  const usesDefaultZhuyinSession = Boolean(interactiveExplainer?.defaultZhuyin);
  const [sessionZhuyin, setSessionZhuyin] = useState<boolean>(
    usesDefaultZhuyinSession,
  );
  const [localZhuyin, setLocalZhuyin] = useState(
    () => (stage.curriculum?.grade ?? 5) === 1,
  );
  const effectiveShowZhuyin = usesDefaultZhuyinSession
    ? sessionZhuyin
    : (showZhuyin ?? localZhuyin);
  const handleToggleZhuyinClick = () => {
    playTap();
    if (usesDefaultZhuyinSession) {
      setSessionZhuyin((prev) => !prev);
    } else if (onToggleZhuyin) {
      onToggleZhuyin();
    } else {
      setLocalZhuyin((prev) => !prev);
    }
  };
  const [sceneIndex, setSceneIndex] = useState(0);
  const [warmupSelected, setWarmupSelected] = useState<number | null>(null);
  const [warmupStepIndex, setWarmupStepIndex] = useState<number>(0);
  const [warmupPassedOnce, setWarmupPassedOnce] = useState(false);
  const [warmupFirstResults, setWarmupFirstResults] = useState<Record<number, boolean>>({});
  const [checkedChunks, setCheckedChunks] = useState<Record<string, boolean>>(
    {},
  );
  const [tutorHelpOpen, setTutorHelpOpen] = useState(false);
  const [workedExampleActiveStep, setWorkedExampleActiveStep] =
    useState<number>(0);
  const [useCardFallback, setUseCardFallback] = useState(false);
  const [fallbackNotice, setFallbackNotice] = useState<string | null>(null);
  const isInteractiveMode = Boolean(interactiveExplainer && !useCardFallback);
  const speechAvailable = isSpeechSupported();

  const scenes = lesson.scenes;
  const currentScene = scenes[sceneIndex];
  const isFirst = sceneIndex === 0;
  const isLast = sceneIndex >= scenes.length - 1;
  const isLowerGrade = lesson.ageBand === 'AGE_6_8_LOWER';
  const speechGrade = isLowerGrade ? 2 : 5;
  const isLocalLanguage =
    stage.subjectId === 'minnan' || stage.subjectId === 'hakka';
  const spatial3DIndex = scenes.findIndex(
    (s) => s.componentType === 'SPATIAL_3D_SCENE',
  );

  const universalLessonPayload = useMemo<UniversalExplainerPayload | undefined>(() => {
    if (!interactiveExplainer || interactiveExplainer.tier !== 'universal') {
      return undefined;
    }
    const shuffledScenes: LessonScene[] = lesson.scenes.map((sc) => {
      if (sc.componentType !== 'WARMUP_CHECK') return sc;
      const nextScene: LessonScene = { ...sc };
      if (sc.warmupChecks && sc.warmupChecks.length > 0) {
        nextScene.warmupChecks = sc.warmupChecks.map((wc) => {
          const sh = shuffleOptionsWithIndex(wc.options, wc.answerIndex);
          return { ...wc, options: sh.options, answerIndex: sh.answerIndex };
        });
      }
      if (sc.warmupCheck) {
        const sh = shuffleOptionsWithIndex(
          sc.warmupCheck.options,
          sc.warmupCheck.answerIndex,
        );
        nextScene.warmupCheck = {
          ...sc.warmupCheck,
          options: sh.options,
          answerIndex: sh.answerIndex,
        };
      }
      return nextScene;
    });
    return {
      stageId: stage.id,
      stageTitle: stage.title,
      subjectId: stage.subjectId,
      grade: interactiveExplainer.grade,
      isLocalLanguage,
      has3DScene: spatial3DIndex >= 0,
      scenes: shuffledScenes,
      sharedData: lesson.sharedData,
      glossary: lesson.glossary,
    };
  }, [interactiveExplainer, isLocalLanguage, lesson.glossary, lesson.scenes, lesson.sharedData, spatial3DIndex, stage.id, stage.subjectId, stage.title]);

  const activeWarmupList = useMemo(() => {
    const rawList =
      currentScene?.warmupChecks && currentScene.warmupChecks.length > 0
        ? currentScene.warmupChecks
        : currentScene?.warmupCheck
          ? [currentScene.warmupCheck]
          : [];
    return rawList.map((wc) => {
      const shuffled = shuffleOptionsWithIndex(wc.options, wc.answerIndex);
      return {
        ...wc,
        options: shuffled.options,
        answerIndex: shuffled.answerIndex,
      };
    });
  }, [currentScene, lesson.lessonId]);

  const safeWarmupStep = Math.min(
    warmupStepIndex,
    Math.max(0, activeWarmupList.length - 1),
  );
  const activeWarmup = activeWarmupList[safeWarmupStep] ?? null;
  const isLastWarmupStep = safeWarmupStep >= activeWarmupList.length - 1;

  const hasWarmupScene = scenes.some(
    (scene) => scene.componentType === 'WARMUP_CHECK',
  );
  const warmupPassed =
    !hasWarmupScene ||
    warmupPassedOnce ||
    (currentScene?.componentType === 'WARMUP_CHECK' &&
      activeWarmup !== null &&
      isLastWarmupStep &&
      warmupSelected === activeWarmup.answerIndex);

  const speakLessonText = (
    text: string,
    forceSlow?: boolean,
    onEnd?: () => void,
  ) => {
    const lang = isLocalLanguage
      ? 'zh-TW'
      : resolveTextSpeechLang(text, stage.subjectId);
    speakText(text, lang, {
      grade: speechGrade,
      slowMode: forceSlow ?? speechSlowMode,
      bilingual: !isLocalLanguage,
      onEnd,
    });
  };

  const handleDiagramNodeSpeak = (text: string) => {
    playTap();
    if (!speechAvailable) return;
    speakLessonText(text);
  };

  useEffect(() => {
    setSceneIndex(0);
    setWarmupSelected(null);
    setWarmupStepIndex(0);
    setWarmupPassedOnce(false);
    setWarmupFirstResults({});
    setCheckedChunks({});
    setTutorHelpOpen(false);
    setWorkedExampleActiveStep(0);
    setUseCardFallback(false);
    setFallbackNotice(null);
    setSessionZhuyin(Boolean(interactiveExplainer?.defaultZhuyin));
    return () => {
      stopSpeech();
    };
  }, [interactiveExplainer?.defaultZhuyin, lesson.lessonId]);

  useEffect(() => {
    if (
      isInteractiveMode ||
      !autoReadQuestion ||
      !speechAvailable ||
      !currentScene ||
      isLocalLanguage
    ) {
      return;
    }
    const lang = resolveTextSpeechLang(
      currentScene.narrationText,
      stage.subjectId,
    );
    speakText(currentScene.narrationText, lang, {
      grade: speechGrade,
      slowMode: speechSlowMode,
      bilingual: true,
    });
  }, [
    autoReadQuestion,
    currentScene,
    isInteractiveMode,
    isLocalLanguage,
    sceneIndex,
    speechAvailable,
    speechGrade,
    speechSlowMode,
    stage.subjectId,
  ]);

  if (!currentScene) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-12 text-center">
        <div className="rounded-3xl border-2 border-amber-200 bg-white p-8 shadow-sm">
          <p className="text-base font-black text-slate-700">
            目前沒有可顯示的微課程段落，請先返回地圖。
          </p>
          <button
            type="button"
            onClick={() => {
              playTap();
              stopSpeech();
              onExit();
            }}
            className="mt-4 inline-flex items-center gap-1.5 rounded-2xl bg-slate-800 px-5 py-2.5 text-sm font-black text-white hover:bg-slate-700"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>返回地圖</span>
          </button>
        </div>
      </div>
    );
  }

  const progressPercent = Math.round(((sceneIndex + 1) / scenes.length) * 100);
  const sceneStageLabel = getSceneStepLabel(currentScene, sceneIndex);

  const eliminatedWarmupOptionIndex = (() => {
    if (
      !tutorHelpOpen ||
      currentScene.componentType !== 'WARMUP_CHECK' ||
      !activeWarmup
    ) {
      return null;
    }
    const { options, answerIndex } = activeWarmup;
    const candidate = options.findIndex(
      (_opt, idx) => idx !== answerIndex && idx !== warmupSelected,
    );
    if (candidate >= 0) return candidate;
    const fallback = options.findIndex((_opt, idx) => idx !== answerIndex);
    return fallback >= 0 ? fallback : null;
  })();

  const firstUncheckedChunkIdx = currentScene.cognitiveChunks.findIndex(
    (_chunk, idx) => !checkedChunks[`${currentScene.sceneId}-${idx}`],
  );

  const tutorReexplainText = (() => {
    if (currentScene.componentType === 'WORKED_EXAMPLE_SPLIT') {
      const firstStep = currentScene.workedExampleData?.steps[0];
      const trap = currentScene.workedExampleData?.commonErrorContrast;
      return [
        firstStep ? `先看第 1 步：「${firstStep}」` : '先看「正確思考步驟」第 1 步找線索。',
        trap ? `再特別留意紅框避錯提醒：${trap}` : '',
      ]
        .filter(Boolean)
        .join(' ');
    }
    if (
      currentScene.componentType === 'WARMUP_CHECK' &&
      activeWarmup
    ) {
      const eliminatedHint =
        eliminatedWarmupOptionIndex !== null
          ? `小智老師先幫你排除第 ${eliminatedWarmupOptionIndex + 1} 個選項「${activeWarmup.options[eliminatedWarmupOptionIndex]}」，`
          : '';
      return `${eliminatedHint}試著從剩下的選項中，找出符合本課規則的答案！提示：${activeWarmup.feedbackRetry}`;
    }
    const parts: string[] = [];
    if (currentScene.analogyAnchor) {
      parts.push(`換個方式想像：${currentScene.analogyAnchor}`);
    }
    if (currentScene.cognitiveChunks.length > 0) {
      const targetIdx = firstUncheckedChunkIdx >= 0 ? firstUncheckedChunkIdx : 0;
      parts.push(
        currentScene.visualSpec
          ? `先看上方圖解，再點讀第 ${targetIdx + 1} 條規則：「${currentScene.cognitiveChunks[targetIdx]}」。`
          : `先點讀第 ${targetIdx + 1} 條規則：「${currentScene.cognitiveChunks[targetIdx]}」。`,
      );
    }
    return parts.join(' ');
  })();

  const handlePrev = () => {
    if (isFirst) return;
    playTap();
    stopSpeech();
    setWarmupSelected(null);
    setTutorHelpOpen(false);
    setWorkedExampleActiveStep(0);
    setSceneIndex((prev) => prev - 1);
  };

  const handleNext = () => {
    if (isLast) return;
    playTap();
    stopSpeech();
    setWarmupSelected(null);
    setWarmupStepIndex(0);
    setTutorHelpOpen(false);
    setWorkedExampleActiveStep(0);
    setSceneIndex((prev) => prev + 1);
  };

  const handleSelectWarmup = (idx: number) => {
    if (!activeWarmup) return;
    const isCorrect = idx === activeWarmup.answerIndex;
    setWarmupFirstResults((prev) =>
      Object.prototype.hasOwnProperty.call(prev, safeWarmupStep)
        ? prev
        : { ...prev, [safeWarmupStep]: isCorrect },
    );
    setWarmupSelected(idx);
    if (isCorrect) {
      if (isLastWarmupStep) {
        setWarmupPassedOnce(true);
      }
      playCorrect(1);
    } else {
      playWrong();
    }
  };

  useEffect(() => {
    try {
      window.scrollTo?.({ top: 0, behavior: 'auto' });
    } catch {
      // Ignore in environments without scrollTo support
    }
  }, [lesson.lessonId, sceneIndex]);

  return (
    <div className="mx-auto max-w-3xl scroll-mt-24 space-y-5 px-4 py-6 sm:scroll-mt-28">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-sky-200 bg-white px-4 py-3 shadow-xs">
        <button
          type="button"
          onClick={() => {
            playTap();
            stopSpeech();
            onExit();
          }}
          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-slate-100 px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-200 sm:text-sm"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>返回地圖</span>
        </button>

        {!isInteractiveMode && (
          <div className="flex items-center gap-2.5">
            <span className="rounded-lg bg-sky-50 px-2 py-0.5 text-xs font-black text-sky-700">
              {sceneStageLabel}
            </span>
            <span className="text-xs font-black text-slate-700 sm:text-sm">
              第 {sceneIndex + 1} / {scenes.length} 幕
            </span>
            <div className="h-2.5 w-24 overflow-hidden rounded-full bg-slate-100 sm:w-36">
              <div
                className="h-full rounded-full bg-sky-500 transition-all duration-300"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          </div>
        )}

        <div className="flex flex-wrap items-center gap-2">
          {interactiveExplainer && (
            <button
              type="button"
              onClick={() => {
                playTap();
                stopSpeech();
                setFallbackNotice(null);
                setUseCardFallback((prev) => !prev);
              }}
              className="inline-flex min-h-[44px] items-center gap-1 rounded-xl border border-sky-300 bg-sky-50 px-3 py-2 text-xs font-black text-sky-800 transition hover:bg-sky-100"
            >
              <span>{useCardFallback ? '切回互動解說版' : '切回簡潔卡片版'}</span>
            </button>
          )}
          <button
            type="button"
            onClick={handleToggleZhuyinClick}
            aria-pressed={effectiveShowZhuyin}
            title="切換微課程螢幕注音標註"
            className={`inline-flex min-h-[44px] items-center gap-1 rounded-xl border px-3 py-2 text-xs font-black transition ${
              effectiveShowZhuyin
                ? 'border-amber-400 bg-amber-100 text-amber-900'
                : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100'
            }`}
          >
            <span>{effectiveShowZhuyin ? '注音：開' : '注音：關'}</span>
          </button>
          {speechAvailable && (
            <>
              {!isInteractiveMode && (
                <button
                  type="button"
                  onClick={() => {
                    const speechContent =
                      currentScene.componentType === 'WORKED_EXAMPLE_SPLIT' &&
                      currentScene.workedExampleData?.problemStatement
                        ? `${currentScene.narrationText}。例題：${currentScene.workedExampleData.problemStatement}`
                        : currentScene.narrationText;
                    speakLessonText(speechContent);
                  }}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-violet-200 bg-violet-50 px-3 py-2 text-xs font-black text-violet-700 hover:bg-violet-100"
                  title={
                    stage.subjectId === 'minnan' || stage.subjectId === 'hakka'
                      ? '目前為華語朗讀導讀內容，本土語發音請搭配課本或音檔練習'
                      : '朗讀本幕內容'
                  }
                >
                  <Volume2 className="h-4 w-4" />
                  <span>
                    {stage.subjectId === 'minnan' || stage.subjectId === 'hakka'
                      ? '華語朗讀本幕'
                      : '朗讀本幕'}
                  </span>
                </button>
              )}
              {onToggleSpeechSlow && (
                <button
                  type="button"
                  onClick={() => {
                    playTap();
                    onToggleSpeechSlow();
                  }}
                  aria-pressed={speechSlowMode}
                  title="切換語音朗讀速度"
                  className={`min-h-[44px] rounded-xl border px-3 py-2 text-xs font-black transition ${
                    speechSlowMode
                      ? 'border-violet-300 bg-violet-100 text-violet-800'
                      : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  {speechSlowMode ? '語速：慢速' : '語速：標準'}
                </button>
              )}
              {!isInteractiveMode && onToggleAutoRead && (
                <button
                  type="button"
                  onClick={() => {
                    playTap();
                    onToggleAutoRead();
                  }}
                  aria-pressed={autoReadQuestion}
                  className={`min-h-[44px] rounded-xl border px-3 py-2 text-xs font-black transition ${
                    isLocalLanguage
                      ? 'border-amber-300 bg-amber-50 text-amber-900 hover:bg-amber-100'
                      : autoReadQuestion
                        ? 'border-emerald-300 bg-emerald-100 text-emerald-800'
                        : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100'
                  }`}
                  title={
                    isLocalLanguage
                      ? '本課無原生母語語音已暫停自動朗讀；點擊可切換其他科自動朗讀預設'
                      : '切換進頁自動朗讀'
                  }
                >
                  {isLocalLanguage
                    ? `本課暫停（他科：${autoReadQuestion ? '開' : '關'}）`
                    : autoReadQuestion
                      ? '自動朗讀中'
                      : '自動朗讀'}
                </button>
              )}
            </>
          )}
          {onChangeFontScale && (
            <button
              type="button"
              onClick={() => {
                playTap();
                const next = fontScale === 'sm' ? 'md' : fontScale === 'md' ? 'lg' : 'sm';
                onChangeFontScale(next);
              }}
              title="循環切換微課程字體大小（小／中／大）"
              className={`min-h-[44px] rounded-xl border px-3 py-2 text-xs font-black transition ${
                fontScale === 'lg'
                  ? 'border-sky-400 bg-sky-100 text-sky-900'
                  : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
              }`}
            >
              {fontScale === 'sm' ? '字體：小' : fontScale === 'lg' ? '字體：大' : '字體：中'}
            </button>
          )}
        </div>
      </div>

      {fallbackNotice && (
        <div
          role="status"
          className="rounded-2xl border border-amber-300 bg-amber-50 px-4 py-2.5 text-xs font-black text-amber-900 sm:text-sm"
        >
          {fallbackNotice}
        </div>
      )}

      {interactiveExplainer && !useCardFallback ? (
        <PapermorphLessonFrame
          key={`${interactiveExplainer.slug}:${stage.id}`}
          entry={interactiveExplainer}
          lessonPayload={universalLessonPayload}
          alreadyCompleted={alreadyCompleted}
          showZhuyin={effectiveShowZhuyin}
          speechSlowMode={speechSlowMode}
          fontScale={fontScale}
          onSpeakText={(text, onEnd) => speakLessonText(text, undefined, onEnd)}
          onStopSpeech={() => stopSpeech()}
          onCompleteAndStartQuiz={onCompleteAndStartQuiz}
          onCompleteAndExit={onCompleteAndExit}
          onSkipToQuizWithoutReward={onSkipToQuizWithoutReward}
          onOpen3DScene={
            spatial3DIndex >= 0
              ? () => {
                  setFallbackNotice(null);
                  setSceneIndex(spatial3DIndex);
                  setUseCardFallback(true);
                }
              : undefined
          }
          onFallbackToCard={(reason) => {
            setFallbackNotice(reason);
            setUseCardFallback(true);
          }}
        />
      ) : (
      <article className="space-y-5 rounded-3xl border-2 border-sky-200 bg-white p-5 shadow-sm sm:p-7">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-4">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full bg-sky-50 px-2.5 py-0.5 text-xs font-black text-sky-800">
              <BookOpen className="h-3.5 w-3.5" />
              <span>{stage.title} · 先學觀念微課程</span>
            </div>
            <h2
              className={`mt-1.5 text-xl font-black text-slate-800 sm:text-2xl ${
                effectiveShowZhuyin ? 'pt-1 leading-[2.15]' : ''
              }`}
            >
              <RubyText text={currentScene.title} enabled={effectiveShowZhuyin} />
            </h2>
          </div>

          {!alreadyCompleted && (
            <span className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-1 text-xs font-black text-amber-800">
              讀完可領 +10 XP
            </span>
          )}
        </div>

        {/* 三步學習階梯膠囊列 */}
        {scenes.length > 1 && (
          <div className="flex flex-wrap items-center gap-2">
            {scenes.map((sc, idx) => {
              const isCurrent = idx === sceneIndex;
              const isDone = idx < sceneIndex;
              return (
                <button
                  key={sc.sceneId}
                  type="button"
                  onClick={() => {
                    playTap();
                    stopSpeech();
                    setWarmupSelected(null);
                    setTutorHelpOpen(false);
                    setWorkedExampleActiveStep(0);
                    setSceneIndex(idx);
                  }}
                  className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-full border px-3.5 py-2 text-xs font-black transition ${
                    isCurrent
                      ? 'border-sky-500 bg-sky-500 text-white shadow-xs'
                      : isDone
                        ? 'border-emerald-300 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                        : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  <span>{isDone ? '✓' : `${idx + 1}.`}</span>
                  <span>{getSceneStepLabel(sc, idx)}</span>
                </button>
              );
            })}
          </div>
        )}

        {currentScene.componentType === 'ANCHOR_SCENE' && (
          <div className="space-y-4">
            {currentScene.visualSpec && (
              <LessonDiagram
                key={currentScene.sceneId}
                spec={currentScene.visualSpec}
                onNodeSpeak={handleDiagramNodeSpeak}
              />
            )}

            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
              <p
                className={`font-bold text-slate-800 ${
                  effectiveShowZhuyin ? 'leading-[2.3]' : 'leading-relaxed'
                } ${
                  isLowerGrade ? 'text-base sm:text-lg' : 'text-sm sm:text-base'
                }`}
              >
                <RubyText
                  text={currentScene.narrationText}
                  enabled={effectiveShowZhuyin}
                />
              </p>
            </div>

            {currentScene.analogyAnchor && (
              <div
                className={`flex items-start gap-2.5 rounded-2xl border border-amber-200 bg-amber-50/90 px-4 text-xs font-bold text-amber-950 sm:text-sm ${
                  effectiveShowZhuyin
                    ? 'pt-4 pb-3 leading-[2.3]'
                    : 'py-3 leading-relaxed'
                }`}
              >
                <Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                <div>
                  <span className="font-black text-amber-800">💡 生活想像一下：</span>
                  <span>
                    <RubyText
                      text={currentScene.analogyAnchor}
                      enabled={effectiveShowZhuyin}
                    />
                  </span>
                </div>
              </div>
            )}

            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-black text-slate-500">
                <span>📌 核心規則（點一張可朗讀並記住）：</span>
                <span className="rounded-full bg-sky-100 px-2 py-0.5 text-sky-800">
                  已掌握{' '}
                  {
                    currentScene.cognitiveChunks.filter(
                      (_c, i) => checkedChunks[`${currentScene.sceneId}-${i}`],
                    ).length
                  }{' '}
                  / {currentScene.cognitiveChunks.length}
                </span>
              </div>
              <div className="grid gap-2 sm:grid-cols-2">
                {currentScene.cognitiveChunks.map((chunk, idx) => {
                  const key = `${currentScene.sceneId}-${idx}`;
                  const checked = Boolean(checkedChunks[key]);
                  const isTutorHighlighted =
                    tutorHelpOpen &&
                    !checked &&
                    idx ===
                      (firstUncheckedChunkIdx >= 0 ? firstUncheckedChunkIdx : 0);
                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => {
                        playTap();
                        setCheckedChunks((prev) => ({
                          ...prev,
                          [key]: !prev[key],
                        }));
                        if (speechAvailable) {
                          speakLessonText(chunk);
                        }
                      }}
                      aria-pressed={checked}
                      className={`flex items-start justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-left font-black transition ${
                        isLowerGrade ? 'text-sm' : 'text-xs sm:text-sm'
                      } ${
                        checked
                          ? 'border-emerald-300 bg-emerald-50 text-emerald-900'
                          : isTutorHighlighted
                            ? 'border-amber-400 bg-amber-50/80 text-amber-950 ring-2 ring-amber-400'
                            : 'border-sky-200 bg-sky-50/70 text-sky-900 hover:bg-sky-100/70'
                      }`}
                    >
                      <span className="flex items-start gap-2">
                        <CheckCircle2
                          className={`mt-0.5 h-4 w-4 shrink-0 ${
                            checked ? 'text-emerald-600' : 'text-sky-600'
                          }`}
                        />
                        <span>
                          <RubyText text={chunk} enabled={effectiveShowZhuyin} />
                        </span>
                      </span>
                      <span className="shrink-0 text-xs font-black opacity-80">
                        {checked ? '✓ 懂了' : '點讀'}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {currentScene.componentType === 'WORKED_EXAMPLE_SPLIT' && (
          <div className="space-y-4">
            <p
              className={`rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-bold text-slate-800 sm:text-base ${
                effectiveShowZhuyin ? 'leading-[2.15]' : 'leading-relaxed'
              }`}
            >
              <RubyText
                text={currentScene.narrationText}
                enabled={effectiveShowZhuyin}
              />
            </p>

            {currentScene.visualSpec && (
              <LessonDiagram
                key={currentScene.sceneId}
                spec={currentScene.visualSpec}
                activeStepIndex={workedExampleActiveStep}
                onNodeSpeak={handleDiagramNodeSpeak}
              />
            )}

            {currentScene.workedExampleData && (
              <WorkedExampleSplit
                data={currentScene.workedExampleData}
                showZhuyin={effectiveShowZhuyin}
                title={
                  currentScene.visualSpec
                    ? '正反示範對比（點步驟可同步亮起上方圖解）'
                    : '正反示範對比'
                }
                activeStepIndex={workedExampleActiveStep}
                onActiveStepChange={(stepIdx) => {
                  playTap();
                  setWorkedExampleActiveStep(stepIdx);
                }}
                onSpeakStep={(stepText) => {
                  if (!speechAvailable) return;
                  speakLessonText(stepText);
                }}
              />
            )}

            <div className="flex flex-wrap gap-2">
              {currentScene.cognitiveChunks.map((chunk, idx) => {
                const key = `${currentScene.sceneId}-we-${idx}`;
                const checked = Boolean(checkedChunks[key]);
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => {
                      playTap();
                      setCheckedChunks((prev) => ({
                        ...prev,
                        [key]: !prev[key],
                      }));
                      if (speechAvailable) {
                        speakLessonText(chunk);
                      }
                    }}
                    aria-pressed={checked}
                    className={`min-h-[40px] rounded-xl border px-3 py-1.5 text-xs font-black transition ${
                      checked
                        ? 'border-emerald-400 bg-emerald-100 text-emerald-900'
                        : 'border-emerald-200 bg-emerald-50 text-emerald-900 hover:bg-emerald-100'
                    }`}
                  >
                    {checked ? '✓ 已懂：' : '✓ '}
                    <RubyText text={chunk} enabled={effectiveShowZhuyin} />
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {currentScene.componentType === 'TOPIC_SIGNAL_BOX' && (
          <div className="space-y-4 rounded-2xl border-2 border-indigo-300 bg-indigo-50/60 p-5">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-indigo-600 px-3 py-1 text-xs font-black text-white">
              <Info className="h-3.5 w-3.5" />
              <span>
                延伸補充（非核心考點）
                {currentScene.topicSignalTitle
                  ? ` · ${currentScene.topicSignalTitle}`
                  : ''}
              </span>
            </div>

            <p className="text-sm leading-relaxed font-bold text-slate-800 sm:text-base">
              {currentScene.narrationText}
            </p>

            <ul className="space-y-2">
              {currentScene.cognitiveChunks.map((chunk, idx) => (
                <li
                  key={idx}
                  className="rounded-xl border border-indigo-200 bg-white px-3.5 py-2 text-xs font-bold text-indigo-950 sm:text-sm"
                >
                  • {chunk}
                </li>
              ))}
            </ul>
          </div>
        )}

        {currentScene.componentType === 'SPATIAL_3D_SCENE' && (
          <div className="space-y-4">
            {currentScene.spatial3dSpec && (
              <Suspense
                fallback={
                  <div className="flex h-72 items-center justify-center rounded-2xl border-2 border-slate-200 bg-slate-50 text-sm font-black text-slate-500">
                    正在載入 3D 空間互動模型...
                  </div>
                }
              >
                <Spatial3DScene spec={currentScene.spatial3dSpec} />
              </Suspense>
            )}

            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
              <p className="text-sm leading-relaxed font-bold text-slate-800 sm:text-base">
                {currentScene.narrationText}
              </p>
            </div>

            {currentScene.analogyAnchor && (
              <div className="flex items-start gap-2 rounded-2xl border border-amber-200 bg-amber-50/90 px-4 py-3 text-xs font-bold text-amber-900 sm:text-sm">
                <Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                <span>生活類比：{currentScene.analogyAnchor}</span>
              </div>
            )}

            <div className="grid gap-2 sm:grid-cols-2">
              {currentScene.cognitiveChunks.map((chunk, idx) => (
                <div
                  key={idx}
                  className="flex items-start gap-2 rounded-xl border border-sky-200 bg-sky-50/70 px-3.5 py-2.5 text-xs font-black text-sky-900 sm:text-sm"
                >
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-sky-600" />
                  <span>{chunk}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {currentScene.componentType === 'WARMUP_CHECK' && (
          <div className="space-y-4">
            {currentScene.visualSpec && (
              <LessonDiagram
                key={currentScene.sceneId}
                spec={currentScene.visualSpec}
                onNodeSpeak={handleDiagramNodeSpeak}
              />
            )}

            <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 px-4 py-3 text-xs font-black text-emerald-900 sm:text-sm">
              🎯 進場前零扣血暖身確認：{currentScene.narrationText}
            </div>

            {activeWarmup && (
              <div className="space-y-3 rounded-2xl border-2 border-amber-200 bg-amber-50/40 p-4">
                <div className="text-base font-black text-slate-800 sm:text-lg">
                  <RubyText
                    text={activeWarmup.prompt}
                    enabled={
                      effectiveShowZhuyin &&
                      !shouldSuppressZhuyinForQuestion(activeWarmup)
                    }
                  />
                </div>
                {effectiveShowZhuyin &&
                  shouldSuppressZhuyinForQuestion(activeWarmup) && (
                    <p className="inline-flex rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-xs font-bold text-amber-900">
                      本題測驗讀音，已自動暫停注音標註
                    </p>
                  )}

                <div className="grid gap-2.5 sm:grid-cols-2">
                  {activeWarmup.options.map((opt, idx) => {
                    const isPicked = warmupSelected === idx;
                    const isRight = idx === activeWarmup.answerIndex;
                    const isEliminated = eliminatedWarmupOptionIndex === idx;
                    let cls =
                      'border-slate-200 bg-white text-slate-800 hover:bg-amber-50';
                    if (isPicked) {
                      cls = isRight
                        ? 'border-emerald-500 bg-emerald-500 text-white'
                        : 'border-rose-400 bg-rose-500 text-white';
                    } else if (isEliminated) {
                      cls =
                        'border-slate-200 bg-slate-100 text-slate-400 line-through';
                    }
                    return (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => handleSelectWarmup(idx)}
                        className={`flex min-h-[44px] items-center justify-between gap-2 rounded-xl border-2 px-4 py-3 text-left text-sm font-black transition ${cls}`}
                      >
                        <span>
                          {idx + 1}.{' '}
                          <RubyText
                            text={opt}
                            enabled={
                              effectiveShowZhuyin &&
                              !shouldSuppressZhuyinForQuestion(activeWarmup)
                            }
                          />
                        </span>
                        {isEliminated && !isPicked && (
                          <span className="shrink-0 rounded-md bg-slate-200 px-1.5 py-0.5 text-xs font-black text-slate-600 no-underline">
                            可先排除
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>

                {warmupSelected !== null && (
                  <div
                    className={`flex flex-wrap items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-xs font-bold sm:text-sm ${
                      warmupSelected === activeWarmup.answerIndex
                        ? 'border-emerald-300 bg-emerald-50 text-emerald-900'
                        : 'border-rose-300 bg-rose-50 text-rose-900'
                    }`}
                  >
                  <div className="flex flex-wrap items-center gap-2">
                    <span>
                      {warmupSelected === activeWarmup.answerIndex
                        ? `✅ 小智老師：${activeWarmup.feedbackCorrect}`
                        : `💡 小智老師陪你再想想（零扣血，可直接重選）：${activeWarmup.feedbackRetry}`}
                    </span>
                    {warmupSelected === activeWarmup.answerIndex &&
                      isLastWarmupStep &&
                      activeWarmupList.length > 0 && (() => {
                        const firstCorrect = activeWarmupList.reduce(
                          (sum, _w, i) => sum + (warmupFirstResults[i] ? 1 : 0),
                          0,
                        );
                        return (
                          <span
                            data-testid="warmup-first-score"
                            className="inline-flex items-center rounded-full border border-emerald-300 bg-white px-2.5 py-0.5 text-xs font-black text-emerald-800"
                          >
                            {firstCorrect === activeWarmupList.length
                              ? `首次全對 ${firstCorrect} / ${activeWarmupList.length} 題`
                              : `首次答對 ${firstCorrect} / ${activeWarmupList.length} 題`}
                          </span>
                        );
                      })()}
                    {warmupSelected === activeWarmup.answerIndex &&
                      !isLastWarmupStep && (
                        <button
                          type="button"
                          onClick={() => {
                            playTap();
                            setWarmupSelected(null);
                            setWarmupStepIndex((prev) => prev + 1);
                          }}
                          className="inline-flex min-h-[40px] shrink-0 items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-black text-white hover:bg-emerald-500"
                        >
                          下一題暖身 ({safeWarmupStep + 2}/{activeWarmupList.length}) →
                        </button>
                      )}
                  </div>
                    {speechAvailable && (
                      <button
                        type="button"
                        onClick={() => {
                          playTap();
                          const msg =
                            warmupSelected === activeWarmup.answerIndex
                              ? activeWarmup.feedbackCorrect
                              : activeWarmup.feedbackRetry;
                          speakLessonText(msg);
                        }}
                        className="inline-flex min-h-[40px] shrink-0 items-center gap-1 rounded-lg border border-current/20 bg-white/80 px-2.5 py-1 text-xs font-black hover:bg-white"
                      >
                        <Volume2 className="h-3.5 w-3.5" />
                        <span>聽老師說明</span>
                      </button>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* 底部按需求助（On-Demand Tutor Help） */}
        <div className="rounded-2xl border border-sky-100 bg-sky-50/40 px-3.5 py-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => {
                playTap();
                setTutorHelpOpen((prev) => !prev);
              }}
              aria-expanded={tutorHelpOpen}
              className="inline-flex items-center gap-1.5 text-xs font-black text-sky-800 hover:text-sky-950"
            >
              <HelpCircle className="h-4 w-4 text-sky-600" />
              <span>
                {tutorHelpOpen
                  ? '收起小智老師提示'
                  : '這頁有點卡？點這裡請小智老師換個說法'}
              </span>
            </button>
            {tutorHelpOpen && speechAvailable && (
              <button
                type="button"
                onClick={() => {
                  playTap();
                  speakLessonText(tutorReexplainText, true);
                }}
                className="inline-flex min-h-[40px] items-center gap-1 rounded-lg border border-sky-200 bg-white px-3 py-1.5 text-xs font-black text-sky-800 hover:bg-sky-100"
              >
                <Volume2 className="h-3 w-3" />
                <span>慢速聽提示</span>
              </button>
            )}
          </div>
          {tutorHelpOpen && (
            <p className="mt-2 border-t border-sky-200/70 pt-2 text-xs leading-relaxed font-bold text-slate-700 sm:text-sm">
              💬 小智老師：{tutorReexplainText}
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
          <button
            type="button"
            disabled={isFirst}
            onClick={handlePrev}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-black text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>上一幕</span>
          </button>

          {!isLast ? (
            <button
              type="button"
              onClick={handleNext}
              className="btn-3d inline-flex items-center gap-1.5 rounded-2xl bg-sky-500 px-5 py-2.5 text-sm font-black text-white shadow-[0_3px_0_#0284c7] hover:bg-sky-400"
            >
              <span>下一幕</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          ) : warmupPassed ? (
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => {
                  playTap();
                  stopSpeech();
                  onCompleteAndExit();
                }}
                className="rounded-2xl border-2 border-slate-200 bg-white px-4 py-2.5 text-sm font-black text-slate-700 hover:bg-slate-50"
              >
                完成並返回地圖
              </button>
              <button
                type="button"
                onClick={() => {
                  playTap();
                  stopSpeech();
                  onCompleteAndStartQuiz();
                }}
                className="btn-3d inline-flex items-center gap-2 rounded-2xl bg-amber-400 px-5 py-3 text-sm font-black text-slate-900 shadow-[0_4px_0_#d97706] hover:bg-amber-300 sm:text-base"
              >
                <Swords className="h-5 w-5" />
                <span>
                  完成學習，進入實戰驗證！
                  {!alreadyCompleted ? ' (+10 XP)' : ''}
                </span>
              </button>
            </div>
          ) : (
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                disabled
                className="cursor-not-allowed rounded-2xl border-2 border-slate-200 bg-slate-100 px-4 py-2.5 text-xs font-black text-slate-500 sm:text-sm"
              >
                請先答對上方暖身小試（解鎖 +10 XP）
              </button>
              <button
                type="button"
                onClick={() => {
                  playTap();
                  stopSpeech();
                  if (onSkipToQuizWithoutReward) {
                    onSkipToQuizWithoutReward();
                  } else {
                    onExit();
                  }
                }}
                className="rounded-2xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-black text-slate-600 hover:bg-slate-50 sm:text-sm"
              >
                跳過暖身，直接挑戰測驗
              </button>
            </div>
          )}
        </div>
      </article>
      )}
    </div>
  );
}

export default LessonPlayer;
