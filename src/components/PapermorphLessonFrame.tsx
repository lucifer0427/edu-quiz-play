import { useEffect, useRef, useState } from 'react';
import type { InteractiveExplainerEntry } from '../data/curriculum/papermorphManifest';
import type { LessonScene } from '../types/lesson';
import {
  annotateToRubySegments,
  loadZhuyinDict,
  type RubySegment,
} from '../utils/zhuyinRuby';

export interface UniversalExplainerPayload {
  stageId: string;
  stageTitle: string;
  subjectId: string;
  grade: number;
  isLocalLanguage: boolean;
  has3DScene: boolean;
  scenes: LessonScene[];
  sharedData?: {
    chartTitle?: string;
    unit?: string;
    series: Array<{ label: string; value: number; note?: string }>;
  };
  glossary?: Record<string, string>;
}

export interface PapermorphLessonFrameProps {
  entry: InteractiveExplainerEntry;
  lessonPayload?: UniversalExplainerPayload;
  alreadyCompleted: boolean;
  showZhuyin: boolean;
  speechSlowMode: boolean;
  fontScale?: 'sm' | 'md' | 'lg';
  onSpeakText: (text: string, onEnd?: () => void) => void;
  onStopSpeech: () => void;
  onCompleteAndStartQuiz: () => void;
  onCompleteAndExit: () => void;
  onSkipToQuizWithoutReward?: () => void;
  onOpen3DScene?: () => void;
  onFallbackToCard: (reason: string) => void;
}

const READY_TIMEOUT_MS = 4500;
const MIN_FRAME_HEIGHT = 480;
const MAX_FRAME_HEIGHT = 2400;
const ALLOWED_EXTERNAL_ORIGINS = new Set([
  'https://sutian.moe.edu.tw',
  'https://hakka.dict.edu.tw',
]);

function openWhitelistedExternalUrl(rawUrl: string): void {
  try {
    const parsed = new URL(rawUrl);
    if (
      parsed.protocol === 'https:' &&
      ALLOWED_EXTERNAL_ORIGINS.has(parsed.origin)
    ) {
      window.open(parsed.href, '_blank', 'noopener,noreferrer');
    }
  } catch {
    // 忽略無效網址
  }
}

export function PapermorphLessonFrame({
  entry,
  lessonPayload,
  alreadyCompleted,
  showZhuyin,
  speechSlowMode,
  fontScale = 'md',
  onSpeakText,
  onStopSpeech,
  onCompleteAndStartQuiz,
  onCompleteAndExit,
  onSkipToQuizWithoutReward,
  onOpen3DScene,
  onFallbackToCard,
}: PapermorphLessonFrameProps) {
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const [isReady, setIsReady] = useState(false);
  const [frameHeight, setFrameHeight] = useState(640);
  const isReadyRef = useRef(false);
  const fellBackRef = useRef(false);

  const callbacksRef = useRef({
    lessonPayload,
    alreadyCompleted,
    showZhuyin,
    speechSlowMode,
    fontScale,
    onSpeakText,
    onStopSpeech,
    onCompleteAndStartQuiz,
    onCompleteAndExit,
    onSkipToQuizWithoutReward,
    onOpen3DScene,
    onFallbackToCard,
  });
  callbacksRef.current = {
    lessonPayload,
    alreadyCompleted,
    showZhuyin,
    speechSlowMode,
    fontScale,
    onSpeakText,
    onStopSpeech,
    onCompleteAndStartQuiz,
    onCompleteAndExit,
    onSkipToQuizWithoutReward,
    onOpen3DScene,
    onFallbackToCard,
  };

  const baseUrl = import.meta.env.BASE_URL || '/';
  const normalizedBase = baseUrl.endsWith('/') ? baseUrl : `${baseUrl}/`;
  const iframeSrc = `${normalizedBase}papermorph/${entry.slug}/`;

  const postToFrame = (type: string, payload: Record<string, unknown>) => {
    const win = iframeRef.current?.contentWindow;
    if (!win) return;
    win.postMessage(
      { source: 'edu-quiz-play', type, payload },
      window.location.origin,
    );
  };

  const triggerFallback = (reason: string) => {
    if (fellBackRef.current) return;
    fellBackRef.current = true;
    callbacksRef.current.onStopSpeech();
    callbacksRef.current.onFallbackToCard(reason);
  };

  useEffect(() => {
    isReadyRef.current = false;
    fellBackRef.current = false;
    setIsReady(false);
    setFrameHeight(640);

    const timer = window.setTimeout(() => {
      if (!isReadyRef.current) {
        triggerFallback('互動解說載入逾時或目前離線，已自動切回簡潔卡片版。');
      }
    }, READY_TIMEOUT_MS);

    const handleMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin) return;
      const frameWin = iframeRef.current?.contentWindow;
      if (!frameWin || event.source !== frameWin) return;
      const data = event.data;
      if (!data || data.source !== 'edu-explainer' || typeof data.type !== 'string') {
        return;
      }

      const payload = (data.payload ?? {}) as Record<string, unknown>;
      const cb = callbacksRef.current;

      if (data.type === 'READY') {
        isReadyRef.current = true;
        setIsReady(true);
        window.clearTimeout(timer);
        if (cb.lessonPayload) {
          postToFrame('INIT_LESSON_PAYLOAD', {
            lessonPayload: cb.lessonPayload,
            alreadyCompleted: cb.alreadyCompleted,
            showZhuyin: cb.showZhuyin,
            speechSlowMode: cb.speechSlowMode,
            fontScale: cb.fontScale,
          });
        }
        postToFrame('INIT_PREFS', {
          alreadyCompleted: cb.alreadyCompleted,
          showZhuyin: cb.showZhuyin,
          speechSlowMode: cb.speechSlowMode,
          fontScale: cb.fontScale,
        });
        return;
      }

      if (data.type === 'RESIZE') {
        const raw = Number(payload.height);
        if (Number.isFinite(raw)) {
          const clamped = Math.max(
            MIN_FRAME_HEIGHT,
            Math.min(MAX_FRAME_HEIGHT, Math.ceil(raw)),
          );
          setFrameHeight(clamped);
        }
        return;
      }

      if (data.type === 'SPEAK_TEXT') {
        const text = String(payload.text ?? '').trim();
        if (text) cb.onSpeakText(text);
        return;
      }

      if (data.type === 'SPEAK_CHUNK') {
        const chunkId = String(payload.chunkId ?? '');
        const text = String(payload.text ?? '').trim();
        if (text && chunkId) {
          cb.onSpeakText(text, () => {
            postToFrame('SPEECH_CHUNK_ENDED', { chunkId });
          });
        }
        return;
      }

      if (data.type === 'STOP_SPEECH') {
        cb.onStopSpeech();
        return;
      }

      if (data.type === 'REQUEST_ZHUYIN') {
        const requestId = String(payload.requestId ?? '');
        const textsByKey = (payload.textsByKey ?? {}) as Record<string, string>;
        if (!requestId) return;
        void loadZhuyinDict().then((dict) => {
          const segmentsByKey: Record<string, RubySegment[]> = {};
          for (const [k, rawText] of Object.entries(textsByKey)) {
            segmentsByKey[k] = annotateToRubySegments(String(rawText ?? ''), dict);
          }
          postToFrame('ZHUYIN_DATA', { requestId, segmentsByKey });
        });
        return;
      }

      if (data.type === 'REQUEST_START_QUIZ') {
        cb.onCompleteAndStartQuiz();
        return;
      }

      if (data.type === 'REQUEST_EXIT_COMPLETED') {
        cb.onCompleteAndExit();
        return;
      }

      if (data.type === 'REQUEST_SKIP_TO_QUIZ') {
        if (cb.onSkipToQuizWithoutReward) {
          cb.onSkipToQuizWithoutReward();
        } else {
          cb.onCompleteAndExit();
        }
        return;
      }

      if (data.type === 'REQUEST_OPEN_3D') {
        cb.onStopSpeech();
        cb.onOpen3DScene?.();
        return;
      }

      if (data.type === 'OPEN_EXTERNAL_LINK') {
        const url = String(payload.url ?? '').trim();
        if (url) openWhitelistedExternalUrl(url);
        return;
      }

      if (data.type === 'RUNTIME_ERROR') {
        triggerFallback('互動解說發生暫時錯誤，已自動切回簡潔卡片版。');
      }
    };

    window.addEventListener('message', handleMessage);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('message', handleMessage);
    };
  }, [entry.slug, entry.stageId]);

  useEffect(() => {
    if (!isReady) return;
    postToFrame('PREFS_UPDATE', {
      alreadyCompleted,
      showZhuyin,
      speechSlowMode,
      fontScale,
    });
  }, [alreadyCompleted, fontScale, isReady, showZhuyin, speechSlowMode]);

  const handleIframeLoad = () => {
    try {
      const doc = iframeRef.current?.contentDocument;
      if (!doc) return;
      const bodyText = doc.body?.textContent ?? '';
      if (
        bodyText.includes('Offline explainer unavailable') ||
        (!doc.getElementById('app') && !doc.querySelector('.exp-shell'))
      ) {
        triggerFallback('目前離線或互動解說尚未下載，已自動切回簡潔卡片版。');
      }
    } catch {
      // 若環境限制讀取 contentDocument，交由 READY timeout 處理
    }
  };

  return (
    <div className="relative w-full" data-testid="papermorph-explainer-container">
      {!isReady && (
        <div
          className="flex min-h-[520px] flex-col items-center justify-center gap-3 rounded-3xl border-2 border-sky-200 bg-white p-6 text-center shadow-sm"
          role="status"
          aria-live="polite"
        >
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-sky-200 border-t-sky-500" />
          <p className="text-sm font-black text-slate-700">
            正在準備「{entry.title}」互動解說...
          </p>
        </div>
      )}
      <iframe
        ref={iframeRef}
        src={iframeSrc}
        title={`${entry.title} 互動解說`}
        sandbox="allow-scripts allow-same-origin"
        onLoad={handleIframeLoad}
        onError={() =>
          triggerFallback('無法載入互動解說，已自動切回簡潔卡片版。')
        }
        style={{ height: `${frameHeight}px` }}
        className={`w-full rounded-3xl border-0 bg-transparent transition-opacity duration-200 ${
          isReady ? 'opacity-100' : 'pointer-events-none absolute inset-0 opacity-0'
        }`}
      />
    </div>
  );
}

