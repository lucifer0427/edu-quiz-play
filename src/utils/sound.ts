let audioCtx: AudioContext | null = null;
let soundEnabled = true;

export const BGM_STORAGE_KEY = 'edu_bgm_enabled_v1';
let bgmEnabled: boolean | null = null;
let bgmFocusMuted = false;
let bgmTimer: ReturnType<typeof setInterval> | null = null;
let bgmStep = 0;

// 輕柔五聲音階（C 大調）循環旋律：首頁／地圖活潑明亮，答題中更輕柔以免干擾閱讀
export type BgmMood = 'home' | 'battle';
let bgmMood: BgmMood = 'home';

const BGM_NOTES_HOME = [
  261.63, 329.63, 392.0, 523.25,
  392.0, 329.63, 293.66, 392.0,
  329.63, 440.0, 523.25, 440.0,
  392.0, 329.63, 293.66, 261.63,
];

const BGM_NOTES_BATTLE = [
  261.63, 293.66, 329.63, 392.0,
  329.63, 293.66, 261.63, 220.0,
];

function readStoredBgmEnabled(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(BGM_STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

function getBgmEnabledInternal(): boolean {
  if (bgmEnabled === null) {
    bgmEnabled = readStoredBgmEnabled();
  }
  return bgmEnabled;
}

function stopBgmLoop(): void {
  if (bgmTimer !== null) {
    clearInterval(bgmTimer);
    bgmTimer = null;
  }
}

export function setBgmMood(mood: BgmMood): void {
  if (bgmMood === mood) return;
  bgmMood = mood;
  bgmStep = 0;
  stopBgmLoop();
  syncBgmPlayback();
}

function syncBgmPlayback(): void {
  const shouldPlay =
    typeof window !== 'undefined' &&
    soundEnabled &&
    !bgmFocusMuted &&
    getBgmEnabledInternal();
  if (!shouldPlay) {
    stopBgmLoop();
    return;
  }
  if (bgmTimer !== null) return;
  const intervalMs = bgmMood === 'battle' ? 920 : 680;
  bgmTimer = setInterval(() => {
    if (!soundEnabled || bgmFocusMuted || !getBgmEnabledInternal()) {
      stopBgmLoop();
      return;
    }
    const notes = bgmMood === 'battle' ? BGM_NOTES_BATTLE : BGM_NOTES_HOME;
    const freq = notes[bgmStep % notes.length];
    bgmStep = (bgmStep + 1) % notes.length;
    const vol = bgmMood === 'battle' ? 0.015 : 0.025;
    playTone(freq, bgmMood === 'battle' ? 0.72 : 0.55, 'sine', vol, 0);
  }, intervalMs);
}

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (audioCtx && audioCtx.state === 'closed') {
    audioCtx = null;
  }
  if (!audioCtx) {
    try {
      const AudioContextClass =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioContextClass) return null;
      audioCtx = new AudioContextClass();
    } catch {
      return null;
    }
  }
  if (audioCtx.state === 'suspended') {
    try {
      void audioCtx.resume().catch(() => undefined);
    } catch {
      // Ignore autoplay resume errors
    }
  }
  return audioCtx;
}

export function setSoundEnabled(enabled: boolean): void {
  soundEnabled = enabled;
  syncBgmPlayback();
}

export function isSoundEnabled(): boolean {
  return soundEnabled;
}

export function isBgmEnabled(): boolean {
  return getBgmEnabledInternal();
}

export function setBgmEnabled(enabled: boolean): void {
  bgmEnabled = enabled;
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(BGM_STORAGE_KEY, enabled ? '1' : '0');
    } catch {
      // Ignore storage quota errors
    }
  }
  if (enabled) {
    // 使用者主動開啟時解鎖 AudioContext（若環境允許）
    getAudioContext();
  }
  syncBgmPlayback();
}

export function toggleBgm(): boolean {
  const next = !getBgmEnabledInternal();
  setBgmEnabled(next);
  return next;
}

export function setBgmFocusMuted(muted: boolean): void {
  bgmFocusMuted = muted;
  syncBgmPlayback();
}

function playTone(
  frequency: number,
  duration: number,
  type: OscillatorType = 'sine',
  volume = 0.14,
  delay = 0,
  endFrequency?: number,
): void {
  if (!soundEnabled) return;
  const ctx = getAudioContext();
  if (!ctx || ctx.state !== 'running') return;

  try {
    const safeDuration = Math.max(0.02, duration);
    const attack = Math.min(0.015, safeDuration * 0.4);
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(frequency, now);
    if (endFrequency !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(
        Math.max(40, endFrequency),
        now + safeDuration,
      );
    }

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(volume, now + attack);
    gain.gain.exponentialRampToValueAtTime(0.001, now + safeDuration);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + safeDuration + 0.02);
  } catch {
    // Ignore Web Audio scheduling errors on restricted browsers
  }
}

export function playTap(): void {
  playTone(540, 0.06, 'triangle', 0.08, 0, 680);
}

export function playCorrect(combo = 1): void {
  const boost = Math.min(combo - 1, 6) * 35;
  playTone(523.25 + boost, 0.12, 'triangle', 0.14, 0);
  playTone(659.25 + boost, 0.14, 'triangle', 0.14, 0.07);
  playTone(783.99 + boost, 0.2, 'sine', 0.16, 0.14);
}

export function playCrit(): void {
  playTone(587.33, 0.09, 'triangle', 0.15, 0);
  playTone(783.99, 0.09, 'triangle', 0.15, 0.06);
  playTone(1046.5, 0.25, 'sine', 0.18, 0.12);
  playTone(1318.5, 0.28, 'triangle', 0.12, 0.18);
}

export function playWrong(): void {
  playTone(260, 0.16, 'sawtooth', 0.07, 0, 190);
  playTone(190, 0.22, 'triangle', 0.1, 0.11, 140);
}

export function playBuzzer(): void {
  playTone(185, 0.14, 'sawtooth', 0.06, 0, 160);
  playTone(165, 0.18, 'triangle', 0.08, 0.12, 130);
}

export function playCoin(): void {
  playTone(987.77, 0.07, 'sine', 0.11, 0);
  playTone(1318.51, 0.18, 'sine', 0.12, 0.06);
}

export function playStarChime(index = 0): void {
  const baseNotes = [523.25, 659.25, 783.99];
  const base = baseNotes[Math.min(Math.max(0, index), baseNotes.length - 1)];
  playTone(base, 0.18, 'triangle', 0.13, 0);
  playTone(base * 1.5, 0.26, 'sine', 0.08, 0.05);
}

export function playFanfare(): void {
  const seq: Array<[number, number, number]> = [
    [523.25, 0, 0.12],
    [659.25, 0.09, 0.12],
    [783.99, 0.18, 0.12],
    [1046.5, 0.28, 0.28],
    [783.99, 0.42, 0.12],
    [1046.5, 0.52, 0.42],
  ];
  for (const [freq, delay, dur] of seq) {
    playTone(freq, dur, 'triangle', 0.13, delay);
  }
  playTone(1318.51, 0.45, 'sine', 0.09, 0.52);
}

export function playVictory(): void {
  const notes = [523.25, 659.25, 783.99, 1046.5];
  notes.forEach((freq, idx) => {
    playTone(freq, 0.22, 'triangle', 0.15, idx * 0.1);
  });
  playTone(1046.5, 0.4, 'sine', 0.16, 0.42);
}

export function playDefeat(): void {
  const notes = [392, 349.23, 311.13, 261.63];
  notes.forEach((freq, idx) => {
    playTone(freq, 0.24, 'triangle', 0.12, idx * 0.13);
  });
}

export function playUnlock(): void {
  playTone(659.25, 0.12, 'sine', 0.14, 0);
  playTone(880, 0.14, 'sine', 0.14, 0.08);
  playTone(1174.66, 0.26, 'triangle', 0.16, 0.16);
}
