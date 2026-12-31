import { useCallback, useEffect, useRef, useState } from 'react';

export const DEFAULT_EYE_CARE_INTERVAL_SECONDS = 1500; // 25 minutes (configurable by parent)

export function useEyeCareTimer(options: {
  enabled: boolean;
  paused?: boolean;
  resetKey: string;
  intervalSeconds?: number;
}) {
  const {
    enabled,
    paused = false,
    resetKey,
    intervalSeconds = DEFAULT_EYE_CARE_INTERVAL_SECONDS,
  } = options;
  const [eyeCareOpen, setEyeCareOpen] = useState(false);
  const activeSecondsRef = useRef(0);

  useEffect(() => {
    activeSecondsRef.current = 0;
  }, [resetKey]);

  useEffect(() => {
    if (!enabled || paused || eyeCareOpen) return;
    const interval = window.setInterval(() => {
      if (typeof document !== 'undefined' && document.hidden) return;
      activeSecondsRef.current += 1;
      if (activeSecondsRef.current >= intervalSeconds) {
        activeSecondsRef.current = 0;
        setEyeCareOpen(true);
      }
    }, 1000);
    return () => window.clearInterval(interval);
  }, [enabled, paused, eyeCareOpen, intervalSeconds]);

  const dismissEyeCare = useCallback(() => {
    activeSecondsRef.current = 0;
    setEyeCareOpen(false);
  }, []);

  return {
    eyeCareOpen,
    setEyeCareOpen,
    dismissEyeCare,
  };
}
