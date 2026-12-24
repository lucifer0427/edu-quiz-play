import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  buildExamQuestions,
  buildMockExamFinishPayload,
  clearMockExamDraft,
  readMockExamDraft,
  writeMockExamDraft,
  type MockExamFinishPayload,
} from '../components/mock-exam/mockExamTypes';
import type { Grade, MockExamRecord, Question, Semester, Stage } from '../types/quiz';
import { playCorrect, playTap, playVictory } from '../utils/sound';
import { stopSpeech } from '../utils/speech';

interface UseMockExamSessionParams {
  stage: Stage;
  grade: Grade;
  semester: Semester;
  timeLimitSec?: number;
  previousRecord?: MockExamRecord;
  onFinishExam: (payload: MockExamFinishPayload) => void;
  onExit: () => void;
}

export function useMockExamSession({
  stage,
  grade,
  semester,
  timeLimitSec,
  previousRecord,
  onFinishExam,
  onExit,
}: UseMockExamSessionParams) {
  const draftStorageKey = `edu-quiz-mock-draft-${stage.id}`;

  const [examState, setExamState] = useState<{
    questions: Question[];
    optionOrders: number[][];
  }>(() => buildExamQuestions(stage.questions));
  const questions = examState.questions;
  const totalCount = questions.length;

  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [flagged, setFlagged] = useState<Record<number, boolean>>({});
  const [scratchpadOpen, setScratchpadOpen] = useState(false);
  const [confirmSubmitOpen, setConfirmSubmitOpen] = useState(false);
  const [confirmExitOpen, setConfirmExitOpen] = useState(false);
  const [restoredFromDraft, setRestoredFromDraft] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [submittedPayload, setSubmittedPayload] =
    useState<MockExamFinishPayload | null>(null);

  const submittedRef = useRef(false);
  const startedAtRef = useRef(Date.now());
  const draftHydratedRef = useRef(false);
  const confirmDialogRef = useRef<HTMLDivElement>(null);
  const baselinePrevRecordRef = useRef<MockExamRecord | undefined>(
    previousRecord,
  );
  const prevStageIdRef = useRef(stage.id);
  if (prevStageIdRef.current !== stage.id) {
    prevStageIdRef.current = stage.id;
    baselinePrevRecordRef.current = previousRecord;
  }

  useEffect(() => {
    draftHydratedRef.current = false;
    setScratchpadOpen(false);
    setConfirmSubmitOpen(false);
    setConfirmExitOpen(false);
    setSubmittedPayload(null);
    submittedRef.current = false;

    let restored = false;
    const parsed = readMockExamDraft(draftStorageKey);
    if (parsed) {
      const restoredAnswers =
        parsed.answers && typeof parsed.answers === 'object'
          ? parsed.answers
          : {};
      const restoredFlagged =
        parsed.flagged && typeof parsed.flagged === 'object'
          ? parsed.flagged
          : {};
      const hasProgress =
        Object.keys(restoredAnswers).length > 0 ||
        Object.values(restoredFlagged).some(Boolean);
      if (hasProgress) {
        const safeElapsed =
          typeof parsed.elapsedSec === 'number' &&
          Number.isFinite(parsed.elapsedSec) &&
          parsed.elapsedSec >= 0
            ? Math.floor(parsed.elapsedSec)
            : 0;
        const safeIdx =
          typeof parsed.currentIndex === 'number' &&
          Number.isInteger(parsed.currentIndex)
            ? Math.max(0, Math.min(stage.questions.length - 1, parsed.currentIndex))
            : 0;
        setExamState(buildExamQuestions(stage.questions, parsed.optionOrders));
        setAnswers(restoredAnswers);
        setFlagged(restoredFlagged);
        setElapsedSec(safeElapsed);
        setCurrentIndex(safeIdx);
        startedAtRef.current = Date.now() - safeElapsed * 1000;
        restored = true;
      }
    }

    if (!restored) {
      setExamState(buildExamQuestions(stage.questions));
      setCurrentIndex(0);
      setAnswers({});
      setFlagged({});
      setElapsedSec(0);
      startedAtRef.current = Date.now();
    }
    setRestoredFromDraft(restored);
    draftHydratedRef.current = true;

    return () => {
      stopSpeech();
    };
  }, [draftStorageKey, stage.id, stage.questions]);

  useEffect(() => {
    if (!draftHydratedRef.current || submittedPayload) return;
    const hasProgress =
      Object.keys(answers).length > 0 || Object.values(flagged).some(Boolean);
    if (!hasProgress) return;
    writeMockExamDraft(draftStorageKey, {
      answers,
      flagged,
      elapsedSec,
      currentIndex,
      optionOrders: examState.optionOrders,
    });
  }, [
    answers,
    currentIndex,
    draftStorageKey,
    elapsedSec,
    examState.optionOrders,
    flagged,
    submittedPayload,
  ]);

  useEffect(() => {
    if (!confirmSubmitOpen && !confirmExitOpen) return;
    confirmDialogRef.current?.focus();
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        playTap();
        setConfirmSubmitOpen(false);
        setConfirmExitOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [confirmExitOpen, confirmSubmitOpen]);

  const submitExam = useCallback(() => {
    if (submittedRef.current) return;
    submittedRef.current = true;
    stopSpeech();
    setConfirmSubmitOpen(false);
    setConfirmExitOpen(false);
    clearMockExamDraft(draftStorageKey);

    const payload = buildMockExamFinishPayload({
      stage,
      grade,
      semester,
      timeLimitSec,
      questions,
      answers,
      startedAtMs: startedAtRef.current,
    });

    setSubmittedPayload(payload);
    onFinishExam(payload);

    if (payload.record.score >= 60) {
      playVictory();
    } else {
      playCorrect(1);
    }
  }, [
    answers,
    draftStorageKey,
    grade,
    onFinishExam,
    questions,
    semester,
    stage,
    timeLimitSec,
  ]);

  useEffect(() => {
    if (submittedPayload) return;
    const timer = window.setInterval(() => {
      const nextElapsed = Math.floor(
        (Date.now() - startedAtRef.current) / 1000,
      );
      setElapsedSec(nextElapsed);
      if (timeLimitSec && timeLimitSec > 0 && nextElapsed >= timeLimitSec) {
        submitExam();
      }
    }, 500);
    return () => window.clearInterval(timer);
  }, [submitExam, submittedPayload, timeLimitSec]);

  const unansweredIndices = useMemo(
    () =>
      questions
        .map((_, idx) => idx)
        .filter((idx) => answers[idx] === undefined),
    [answers, questions],
  );
  const flaggedIndices = useMemo(
    () =>
      questions
        .map((_, idx) => idx)
        .filter((idx) => Boolean(flagged[idx])),
    [flagged, questions],
  );

  const answeredCount = Object.keys(answers).length;
  const remainingSec =
    timeLimitSec && timeLimitSec > 0
      ? Math.max(0, timeLimitSec - elapsedSec)
      : null;
  const isTimeLow = remainingSec !== null && remainingSec <= 180;

  const handleRequestSubmit = () => {
    playTap();
    if (unansweredIndices.length > 0 || flaggedIndices.length > 0) {
      setConfirmSubmitOpen(true);
    } else {
      submitExam();
    }
  };

  const handleRequestExit = () => {
    playTap();
    if (answeredCount > 0 && !submittedPayload) {
      setConfirmExitOpen(true);
      return;
    }
    stopSpeech();
    clearMockExamDraft(draftStorageKey);
    onExit();
  };

  const handleSaveAndExit = () => {
    playTap();
    stopSpeech();
    writeMockExamDraft(draftStorageKey, {
      answers,
      flagged,
      elapsedSec,
      currentIndex,
      optionOrders: examState.optionOrders,
    });
    setConfirmExitOpen(false);
    onExit();
  };

  const handleDiscardAndExit = () => {
    playTap();
    stopSpeech();
    clearMockExamDraft(draftStorageKey);
    setConfirmExitOpen(false);
    onExit();
  };

  return {
    questions,
    totalCount,
    currentIndex,
    setCurrentIndex,
    answers,
    setAnswers,
    flagged,
    setFlagged,
    scratchpadOpen,
    setScratchpadOpen,
    confirmSubmitOpen,
    setConfirmSubmitOpen,
    confirmExitOpen,
    setConfirmExitOpen,
    restoredFromDraft,
    setRestoredFromDraft,
    elapsedSec,
    remainingSec,
    isTimeLow,
    answeredCount,
    submittedPayload,
    baselinePrevRecord: baselinePrevRecordRef.current,
    confirmDialogRef,
    unansweredIndices,
    flaggedIndices,
    submitExam,
    handleRequestSubmit,
    handleRequestExit,
    handleSaveAndExit,
    handleDiscardAndExit,
  };
}
