export interface SpeakOptions {
  grade?: number;
  slowMode?: boolean;
  audioUrl?: string;
  onEnd?: () => void;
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
    .replace(/_{2,}/g, ' 空格 ')
    .replace(/□+/g, ' 空格 ')
    .replace(/→|->/g, ' 變成 ')
    .replace(/\s+/g, ' ')
    .trim();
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

  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(cleanText);
  activeUtterance = utterance;
  utterance.lang = lang;
  utterance.rate = resolveSpeechRate(lang, options?.grade, options?.slowMode);
  utterance.pitch = 1.05;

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

  const handleFinish = () => {
    if (activeUtterance === utterance) {
      activeUtterance = null;
    }
    if (sessionId !== speechSessionId) return;
    options?.onEnd?.();
  };
  utterance.onend = handleFinish;
  utterance.onerror = handleFinish;

  window.speechSynthesis.speak(utterance);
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
      const audio = new Audio(audioUrl);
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
    }
  }

  speakWithSynthesis(text, lang, sessionId, options);
}
