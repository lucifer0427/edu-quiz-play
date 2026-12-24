import { useEffect } from 'react';
import { playTap } from '../utils/sound';

interface UseBattleKeyboardParams {
  isOverlayOpen: boolean;
  hasFinishedResult: boolean;
  isLoadingQuestions: boolean;
  conceptDrawerOpen: boolean;
  selectedOption: number | null;
  isNumericFillActive: boolean;
  isNextLocked: boolean;
  visibleOptionEntries: Array<{ option: string; origIndex: number }>;
  manualEliminatedSet: Set<number>;
  onCloseConceptDrawer: () => void;
  onNumericInputChange: (updater: (prev: string) => string) => void;
  onSubmitNumericInput: () => void;
  onSelectOption: (optionIndex: number) => void;
  onNext: () => void;
}

export function useBattleKeyboard({
  isOverlayOpen,
  hasFinishedResult,
  isLoadingQuestions,
  conceptDrawerOpen,
  selectedOption,
  isNumericFillActive,
  isNextLocked,
  visibleOptionEntries,
  manualEliminatedSet,
  onCloseConceptDrawer,
  onNumericInputChange,
  onSubmitNumericInput,
  onSelectOption,
  onNext,
}: UseBattleKeyboardParams) {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (isOverlayOpen || hasFinishedResult || isLoadingQuestions) return;
      if (conceptDrawerOpen) {
        if (e.key === 'Escape') {
          e.preventDefault();
          playTap();
          onCloseConceptDrawer();
        }
        return;
      }
      const eventTarget = e.target as HTMLElement | null;
      if (
        eventTarget &&
        (eventTarget.tagName === 'INPUT' ||
          eventTarget.tagName === 'TEXTAREA' ||
          eventTarget.tagName === 'SELECT' ||
          eventTarget.isContentEditable)
      ) {
        return;
      }
      if (selectedOption === null) {
        if (isNumericFillActive) {
          if (/^[0-9]$/.test(e.key)) {
            e.preventDefault();
            onNumericInputChange((prev) =>
              prev.length < 12 ? prev + e.key : prev,
            );
          } else if (e.key === '.') {
            e.preventDefault();
            onNumericInputChange((prev) =>
              prev.includes('.') ? prev : `${prev || '0'}.`,
            );
          } else if (e.key === '-') {
            e.preventDefault();
            onNumericInputChange((prev) =>
              prev.startsWith('-') ? prev.slice(1) : `-${prev}`,
            );
          } else if (e.key === 'Backspace') {
            e.preventDefault();
            onNumericInputChange((prev) => prev.slice(0, -1));
          } else if (e.key === 'Enter') {
            e.preventDefault();
            onSubmitNumericInput();
          }
          return;
        }
        const keyPos = ['1', '2', '3', '4'].indexOf(e.key);
        const target = keyPos !== -1 ? visibleOptionEntries[keyPos] : undefined;
        if (target && !manualEliminatedSet.has(target.origIndex)) {
          onSelectOption(target.origIndex);
        }
      } else if ((e.key === 'Enter' || e.key === ' ') && !isNextLocked) {
        if (eventTarget?.closest('button, a, [role="button"]')) return;
        e.preventDefault();
        onNext();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    conceptDrawerOpen,
    hasFinishedResult,
    isLoadingQuestions,
    isNextLocked,
    isNumericFillActive,
    isOverlayOpen,
    manualEliminatedSet,
    onCloseConceptDrawer,
    onNext,
    onNumericInputChange,
    onSelectOption,
    onSubmitNumericInput,
    selectedOption,
    visibleOptionEntries,
  ]);
}
