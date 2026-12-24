import { useCallback, useEffect, useRef, useState } from 'react';
import {
  READ_LOCK_MS,
  type FloatingDamage,
} from '../components/battle/battleTypes';
import { stopSpeech } from '../utils/speech';

export function useBattleEffects(focusMode: boolean) {
  const [readLockRemainingMs, setReadLockRemainingMs] = useState(0);
  const [heroAttacking, setHeroAttacking] = useState(false);
  const [heroHurt, setHeroHurt] = useState(false);
  const [monsterHit, setMonsterHit] = useState(false);
  const [floatingDmg, setFloatingDmg] = useState<FloatingDamage | null>(null);

  const isMountedRef = useRef(true);
  const readLockTimerRef = useRef<number | null>(null);
  const animTimersRef = useRef<number[]>([]);

  const clearAnimTimers = useCallback(() => {
    for (const id of animTimersRef.current) {
      window.clearTimeout(id);
    }
    animTimersRef.current = [];
  }, []);

  const scheduleAnimTimer = useCallback((fn: () => void, delayMs: number) => {
    const id = window.setTimeout(() => {
      animTimersRef.current = animTimersRef.current.filter((t) => t !== id);
      if (isMountedRef.current) fn();
    }, delayMs);
    animTimersRef.current.push(id);
  }, []);

  const clearReadLock = useCallback(() => {
    if (readLockTimerRef.current !== null) {
      window.clearInterval(readLockTimerRef.current);
      readLockTimerRef.current = null;
    }
    setReadLockRemainingMs(0);
  }, []);

  const startReadLock = useCallback(() => {
    clearReadLock();
    const lockUntil = Date.now() + READ_LOCK_MS;
    setReadLockRemainingMs(READ_LOCK_MS);
    readLockTimerRef.current = window.setInterval(() => {
      const remaining = Math.max(0, lockUntil - Date.now());
      setReadLockRemainingMs(remaining);
      if (remaining <= 0) {
        clearReadLock();
      }
    }, 100);
  }, [clearReadLock]);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      clearAnimTimers();
      clearReadLock();
      stopSpeech();
    };
  }, [clearAnimTimers, clearReadLock]);

  const triggerHitAnimation = useCallback(
    (text: string, isCrit: boolean) => {
      if (focusMode) return;
      setHeroAttacking(true);
      setMonsterHit(true);
      setFloatingDmg({ id: Date.now(), text, isCrit });
      scheduleAnimTimer(() => {
        setHeroAttacking(false);
        setMonsterHit(false);
      }, 450);
      scheduleAnimTimer(() => {
        setFloatingDmg(null);
      }, 950);
    },
    [focusMode, scheduleAnimTimer],
  );

  const triggerHurtAnimation = useCallback(() => {
    if (focusMode) return;
    setHeroHurt(true);
    scheduleAnimTimer(() => setHeroHurt(false), 450);
  }, [focusMode, scheduleAnimTimer]);

  const resetVisualEffects = useCallback(() => {
    clearAnimTimers();
    clearReadLock();
    setFloatingDmg(null);
    setHeroAttacking(false);
    setHeroHurt(false);
    setMonsterHit(false);
  }, [clearAnimTimers, clearReadLock]);

  const isNextLocked = readLockRemainingMs > 0;
  const heroAnimClass = focusMode
    ? ''
    : heroAttacking
      ? 'animate-attack'
      : heroHurt
        ? 'animate-shake'
        : 'animate-bob';
  const monsterAnimClass = focusMode
    ? ''
    : monsterHit
      ? 'animate-shake'
      : 'animate-bob';

  return {
    isMountedRef,
    readLockRemainingMs,
    isNextLocked,
    monsterHit,
    floatingDmg,
    heroAnimClass,
    monsterAnimClass,
    clearReadLock,
    startReadLock,
    triggerHitAnimation,
    triggerHurtAnimation,
    resetVisualEffects,
  };
}
