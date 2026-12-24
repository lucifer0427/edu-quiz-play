import { useCallback, useEffect, useRef } from 'react';
import type { Question, Stage } from '../types/quiz';
import { resolvePreAnswerSpeech } from '../utils/questionUtils';
import { isSpeechSupported, speakText } from '../utils/speech';

export function getPreAnswerSpeech(
  question: Question,
  stageSubjectId: Stage['subjectId'],
): { text: string; lang: string } {
  return resolvePreAnswerSpeech(question, stageSubjectId);
}

export function getPostAnswerSpeech(
  question: Question,
  stageSubjectId: Stage['subjectId'],
): { text: string; lang: string } | null {
  const demoText =
    question.answerSpeechText?.trim() ||
    (!question.isListeningQuestion &&
    question.speechText?.trim() &&
    question.speechText.trim() !== question.prompt.trim()
      ? question.speechText.trim()
      : '');
  if (!demoText) return null;
  const isEnglish =
    stageSubjectId === 'english' || question.subjectId === 'english';
  const hasCjk = /[\u4e00-\u9fff]/.test(demoText);
  return {
    text: demoText,
    lang: hasCjk ? 'zh-TW' : isEnglish ? 'en-US' : question.speechLang || 'zh-TW',
  };
}

export function isLocalLanguageQuestion(
  stageSubjectId: Stage['subjectId'],
  question?: Question,
): boolean {
  return (
    stageSubjectId === 'minnan' ||
    stageSubjectId === 'hakka' ||
    question?.subjectId === 'minnan' ||
    question?.subjectId === 'hakka'
  );
}

interface UseQuestionAudioParams {
  stageSubjectId: Stage['subjectId'];
  stageGrade?: number;
  currentQuestion?: Question;
  currentIndex: number;
  autoReadQuestion: boolean;
  listeningMode: boolean;
  speechSlowMode: boolean;
  isLoadingQuestions: boolean;
  hasFinishedResult: boolean;
  isAnswered: boolean;
}

export function useQuestionAudio({
  stageSubjectId,
  stageGrade,
  currentQuestion,
  currentIndex,
  autoReadQuestion,
  listeningMode,
  speechSlowMode,
  isLoadingQuestions,
  hasFinishedResult,
  isAnswered,
}: UseQuestionAudioParams) {
  const speechAvailable = isSpeechSupported();
  const canPlayQuestionAudio =
    speechAvailable || Boolean(currentQuestion?.audioUrl);
  const isLocalLang = isLocalLanguageQuestion(stageSubjectId, currentQuestion);

  // Keep isAnswered in a ref so selecting an option never re-triggers auto-read
  const isAnsweredRef = useRef(isAnswered);
  isAnsweredRef.current = isAnswered;

  useEffect(() => {
    if (
      (!autoReadQuestion && !listeningMode) ||
      !canPlayQuestionAudio ||
      isLoadingQuestions ||
      hasFinishedResult ||
      isAnsweredRef.current ||
      !currentQuestion
    ) {
      return;
    }
    const localLang = isLocalLanguageQuestion(stageSubjectId, currentQuestion);
    if (localLang && !currentQuestion.audioUrl) {
      return;
    }
    const preSpeech = getPreAnswerSpeech(currentQuestion, stageSubjectId);
    speakText(preSpeech.text, preSpeech.lang, {
      grade: stageGrade,
      slowMode: speechSlowMode,
      audioUrl: currentQuestion.audioUrl,
      bilingual: !localLang,
      disableSynthesisFallback: localLang,
    });
  }, [
    autoReadQuestion,
    canPlayQuestionAudio,
    currentIndex,
    currentQuestion,
    hasFinishedResult,
    isLoadingQuestions,
    listeningMode,
    speechSlowMode,
    stageSubjectId,
    stageGrade,
  ]);

  const speakPrompt = useCallback(() => {
    if (!currentQuestion) return;
    const localLang = isLocalLanguageQuestion(stageSubjectId, currentQuestion);
    const preSpeech = getPreAnswerSpeech(currentQuestion, stageSubjectId);
    speakText(preSpeech.text, preSpeech.lang, {
      grade: stageGrade,
      slowMode: speechSlowMode,
      audioUrl: currentQuestion.audioUrl,
      bilingual: !localLang,
      disableSynthesisFallback: localLang,
    });
  }, [currentQuestion, speechSlowMode, stageGrade, stageSubjectId]);

  const speakListeningPrompt = useCallback(() => {
    if (!currentQuestion) return;
    const preSpeech = getPreAnswerSpeech(currentQuestion, stageSubjectId);
    speakText(preSpeech.text, preSpeech.lang, {
      grade: stageGrade,
      slowMode: speechSlowMode,
      audioUrl: currentQuestion.audioUrl,
    });
  }, [currentQuestion, speechSlowMode, stageGrade, stageSubjectId]);

  return {
    speechAvailable,
    canPlayQuestionAudio,
    isLocalLang,
    speakPrompt,
    speakListeningPrompt,
  };
}
