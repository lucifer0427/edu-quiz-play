import type { SubjectId } from '../types/quiz.ts';

export interface SpeakOptions {
  grade?: number;
  slowMode?: boolean;
  audioUrl?: string;
  bilingual?: boolean;
  disableSynthesisFallback?: boolean;
  onEnd?: () => void;
}

export interface SpeechSegment {
  text: string;
  lang: string;
}

let activeAudio: HTMLAudioElement | null = null;
let activeUtterance: SpeechSynthesisUtterance | null = null;
let speechSessionId = 0;
let cachedVoices: SpeechSynthesisVoice[] = [];
let voicesListenerRegistered = false;

export function sanitizeForSpeech(text: string): string {
  return text
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/\*\*/g, '')
    .replace(/__([^_]+)__/g, '$1')
    .replace(/~~([^~]+)~~/g, '$1')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/[\u3105-\u312F\u02D9\u02CA\u02C7\u02CB]/g, '')
    .replace(/_{2,}/g, ' 空格 ')
    .replace(/□+/g, ' 空格 ')
    .replace(/→|->/g, ' 變成 ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * 依據文字內容與科目解析適合的 TTS 語系。
 * 無中文字元且含英文字母時回傳 'en-US'；其餘回傳 fallbackLang 或 'zh-TW'。
 */
export function resolveTextSpeechLang(
  text: string,
  subjectId?: SubjectId,
  fallbackLang = 'zh-TW',
): string {
  const clean = sanitizeForSpeech(text);
  const hasCjk = /[\u4e00-\u9fff]/.test(clean);
  const hasLatin = /[A-Za-z]/.test(clean);
  if (!hasCjk && hasLatin) {
    return 'en-US';
  }
  if (subjectId === 'english' && !hasCjk && hasLatin) {
    return 'en-US';
  }
  return fallbackLang || 'zh-TW';
}

/**
 * 將中英夾雜的句子拆為連續語系分段，避免整句以 zh-TW 硬唸英文或以 en-US 略過中文。
 * 純中文或純英文句子直接回傳單一分段，保持單次 SpeechSynthesisUtterance 播報行為。
 */
export function splitBilingualSegments(
  text: string,
  defaultLang = 'zh-TW',
): SpeechSegment[] {
  const cleanText = sanitizeForSpeech(text);
  if (!cleanText) return [];

  const hasCjk = /[\u4e00-\u9fff]/.test(cleanText);
  // 含變音符號多為台羅／客語拼音，不視為英文分段
  const hasRomanizedTone = /[\u0300-\u036f\u00C0-\u024F\u1E00-\u1EFF]/.test(
    cleanText,
  );
  // 須含小寫字母之英文詞彙或兩個以上相連英文單字才觸發雙語分段，避免干擾科專有名詞縮寫（如 LED）
  const hasSubstantialEnglish =
    /[A-Za-z]*[a-z][A-Za-z]*/.test(cleanText) ||
    /[A-Za-z]{2,}\s+[A-Za-z]{2,}/.test(cleanText);

  if (!hasCjk || !hasSubstantialEnglish || hasRomanizedTone) {
    return [{ text: cleanText, lang: defaultLang }];
  }

  const enChunkRe =
    /[A-Za-z][A-Za-z0-9'’-]*(?:[\s,.;:!?/'"’\-]+[A-Za-z0-9'’\-]+)*/g;
  const segments: SpeechSegment[] = [];
  let cursor = 0;
  let match: RegExpExecArray | null;

  const pushPart = (raw: string, lang: string) => {
    const trimmed = raw
      .replace(/^[\s「」『』()（）【】]+|[\s「」『』()（）【】]+$/g, '')
      .trim();
    if (!trimmed) return;
    if (/^[.,!?;:、。，！？；：「」『』()（）\-/]+$/.test(trimmed)) return;
    const prev = segments[segments.length - 1];
    if (prev && prev.lang === lang) {
      prev.text = `${prev.text} ${trimmed}`;
    } else {
      segments.push({ text: trimmed, lang });
    }
  };

  while ((match = enChunkRe.exec(cleanText)) !== null) {
    const idx = match.index;
    if (idx > cursor) {
      pushPart(cleanText.slice(cursor, idx), 'zh-TW');
    }
    const enText = match[0].trim();
    // 單一大寫縮寫詞（如 LED、AI）留在中文段中即可，不獨立切換引擎
    if (/^[A-Z0-9]{1,4}$/.test(enText)) {
      pushPart(enText, 'zh-TW');
    } else {
      pushPart(enText, 'en-US');
    }
    cursor = idx + match[0].length;
  }

  if (cursor < cleanText.length) {
    pushPart(cleanText.slice(cursor), 'zh-TW');
  }

  return segments.length > 0
    ? segments
    : [{ text: cleanText, lang: defaultLang }];
}

function getAvailableVoices(): SpeechSynthesisVoice[] {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    return [];
  }
  if (!voicesListenerRegistered) {
    voicesListenerRegistered = true;
    try {
      window.speechSynthesis.addEventListener('voiceschanged', () => {
        cachedVoices = window.speechSynthesis.getVoices();
      });
    } catch {
      // Ignore browsers where speechSynthesis does not support addEventListener
    }
  }
  const current = window.speechSynthesis.getVoices();
  if (current.length > 0) {
    cachedVoices = current;
  }
  return cachedVoices;
}

export function isSpeechSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    'speechSynthesis' in window &&
    typeof SpeechSynthesisUtterance !== 'undefined'
  );
}

/**
 * 依語言、年級與慢速模式計算清晰朗讀語速（G1–G2 中文預設 0.85，符合 0.80–0.90 實證建議）。
 */
export function resolveSpeechRate(
  lang = 'zh-TW',
  grade?: number,
  slowMode = false,
): number {
  const isEnglish = lang.toLowerCase().startsWith('en');
  if (slowMode) {
    return isEnglish ? 0.75 : 0.78;
  }
  if (grade !== undefined && grade <= 2) {
    return isEnglish ? 0.82 : 0.85;
  }
  return isEnglish ? 0.88 : 0.95;
}

export function stopSpeech(): void {
  speechSessionId += 1;
  activeUtterance = null;
  if (activeAudio) {
    activeAudio.pause();
    activeAudio.currentTime = 0;
    activeAudio = null;
  }
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }
}

function applyVoiceToUtterance(
  utterance: SpeechSynthesisUtterance,
  lang: string,
): void {
  const targetLang = lang.replace('_', '-').toLowerCase();
  const targetPrefix = targetLang.slice(0, 2);
  const voices = getAvailableVoices();
  if (voices.length > 0) {
    const exact = voices.find(
      (v) => v.lang.replace('_', '-').toLowerCase() === targetLang,
    );
    const prefix = voices.find((v) =>
      v.lang.replace('_', '-').toLowerCase().startsWith(targetPrefix),
    );
    if (exact) {
      utterance.voice = exact;
    } else if (prefix) {
      utterance.voice = prefix;
    }
  }
}

function speakWithSynthesis(
  text: string,
  lang: string,
  sessionId: number,
  options?: SpeakOptions,
): void {
  const cleanText = sanitizeForSpeech(text);
  if (
    sessionId !== speechSessionId ||
    typeof window === 'undefined' ||
    !('speechSynthesis' in window) ||
    typeof SpeechSynthesisUtterance === 'undefined' ||
    !cleanText
  ) {
    if (sessionId === speechSessionId) {
      options?.onEnd?.();
    }
    return;
  }

  const segments =
    options?.bilingual === false
      ? [{ text: cleanText, lang }]
      : splitBilingualSegments(cleanText, lang);

  if (segments.length === 0) {
    if (sessionId === speechSessionId) {
      options?.onEnd?.();
    }
    return;
  }

  window.speechSynthesis.cancel();

  const speakSegment = (index: number) => {
    if (sessionId !== speechSessionId) return;
    const seg = segments[index];
    if (!seg) {
      activeUtterance = null;
      options?.onEnd?.();
      return;
    }

    const utterance = new SpeechSynthesisUtterance(seg.text);
    activeUtterance = utterance;
    utterance.lang = seg.lang;
    utterance.rate = resolveSpeechRate(
      seg.lang,
      options?.grade,
      options?.slowMode,
    );
    utterance.pitch = 1.05;
    applyVoiceToUtterance(utterance, seg.lang);

    const handleFinish = () => {
      if (activeUtterance === utterance) {
        activeUtterance = null;
      }
      if (sessionId !== speechSessionId) return;
      if (index + 1 < segments.length) {
        speakSegment(index + 1);
      } else {
        options?.onEnd?.();
      }
    };
    utterance.onend = handleFinish;
    utterance.onerror = handleFinish;

    window.speechSynthesis.speak(utterance);
  };

  speakSegment(0);
}

/**
 * 解析站內音檔路徑，自動拼接 Vite BASE_URL（相容 GitHub Pages `/edu-quiz-play/` 與 Workers `/`）。
 * 外部 URL（http/https/data/blob）原樣回傳。
 */
export function resolveAudioUrl(
  rawUrl: string,
  baseUrl: string = import.meta.env?.BASE_URL ?? '/',
): string {
  const trimmed = rawUrl.trim();
  if (!trimmed) return '';
  if (/^(https?:|data:|blob:)/i.test(trimmed)) {
    return trimmed;
  }
  const normalizedBase = baseUrl.endsWith('/') ? baseUrl : `${baseUrl}/`;
  const relative = trimmed.replace(/^\/+/, '');
  return `${normalizedBase}${relative}`;
}

export function speakText(
  text: string,
  lang = 'zh-TW',
  options?: SpeakOptions,
): void {
  stopSpeech();
  const sessionId = speechSessionId;

  const audioUrl = options?.audioUrl?.trim();
  if (audioUrl && typeof Audio !== 'undefined') {
    try {
      const resolvedUrl = resolveAudioUrl(audioUrl);
      const audio = new Audio(resolvedUrl);
      audio.playbackRate = options?.slowMode ? 0.85 : 1.0;
      activeAudio = audio;
      let fellBack = false;

      const fallbackToSynthesis = () => {
        if (fellBack) return;
        fellBack = true;
        if (activeAudio === audio) {
          activeAudio = null;
        }
        if (sessionId !== speechSessionId) return;
        if (options?.disableSynthesisFallback) {
          options?.onEnd?.();
          return;
        }
        speakWithSynthesis(text, lang, sessionId, options);
      };

      audio.addEventListener(
        'ended',
        () => {
          if (activeAudio === audio) {
            activeAudio = null;
          }
          if (sessionId !== speechSessionId) return;
          options?.onEnd?.();
        },
        { once: true },
      );
      audio.addEventListener('error', fallbackToSynthesis, { once: true });
      const playResult = audio.play();
      if (playResult && typeof playResult.catch === 'function') {
        playResult.catch(fallbackToSynthesis);
      }
      return;
    } catch {
      activeAudio = null;
      if (options?.disableSynthesisFallback) {
        if (sessionId === speechSessionId) {
          options?.onEnd?.();
        }
        return;
      }
    }
  }

  if (options?.disableSynthesisFallback) {
    if (sessionId === speechSessionId) {
      options?.onEnd?.();
    }
    return;
  }

  speakWithSynthesis(text, lang, sessionId, options);
}
