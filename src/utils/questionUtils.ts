import type { Question, SubjectId } from '../types/quiz.ts';

export const ORDER_SENSITIVE_RE =
  /以上皆|以下皆|皆正確|皆非|皆是|以上都|上述|兩者皆|都對|都錯|以上選項|全部都|（A）與（B）/;

export interface ShuffleOptions {
  /** 回合內錯題重測用：若洗牌後正解落在原位，從其餘位置均勻隨機挑一格交換 */
  avoidSamePosition?: boolean;
}

export interface ShuffledOptionsResult {
  options: string[];
  answerIndex: number;
}

/**
 * 依傳入選項陣列與正解索引進行均勻洗牌（支援任意選項數量）。
 * 遇到順序敏感選項（如「以上皆是」）時，直接跳過洗牌保留原順序。
 */
export function shuffleOptionsWithIndex(
  options: readonly string[],
  answerIndex: number,
  randomFn: () => number = Math.random,
  shuffleOptions?: ShuffleOptions,
): ShuffledOptionsResult {
  if (
    options.length <= 1 ||
    options.some((opt) => ORDER_SENSITIVE_RE.test(opt))
  ) {
    return {
      options: [...options],
      answerIndex,
    };
  }

  const entries = options.map((text, idx) => ({
    text,
    isCorrect: idx === answerIndex,
  }));

  for (let i = entries.length - 1; i > 0; i--) {
    const j = Math.floor(randomFn() * (i + 1));
    [entries[i], entries[j]] = [entries[j], entries[i]];
  }

  let nextAnswerIndex = entries.findIndex((item) => item.isCorrect);

  if (
    shuffleOptions?.avoidSamePosition &&
    nextAnswerIndex === answerIndex &&
    entries.length > 1
  ) {
    const otherIndices = entries
      .map((_, idx) => idx)
      .filter((idx) => idx !== nextAnswerIndex);
    const pick = Math.min(
      otherIndices.length - 1,
      Math.floor(randomFn() * otherIndices.length),
    );
    const swapIdx = otherIndices[pick];
    [entries[nextAnswerIndex], entries[swapIdx]] = [
      entries[swapIdx],
      entries[nextAnswerIndex],
    ];
    nextAnswerIndex = swapIdx;
  }

  return {
    options: entries.map((item) => item.text),
    answerIndex: nextAnswerIndex >= 0 ? nextAnswerIndex : answerIndex,
  };
}

/**
 * 隨機洗牌題目的選項順序並同步更新 answerIndex。
 * - 遇到「以上皆是／以上皆非」等順序敏感選項時，直接跳過洗牌保留原順序。
 * - 預設採純 Fisher-Yates 均勻洗牌（四格各 25%），消除統計位置偏差。
 * - 傳入 `{ avoidSamePosition: true }`（如回合內錯題重測）時，若正解落在原位，
 *   改從其餘位置隨機均勻挑一格交換（33.3% × 3），既防位置記憶又無相鄰格 50% 偏移。
 */
export function shuffleQuestionOptions(
  question: Question,
  randomFn: () => number = Math.random,
  options?: ShuffleOptions,
): Question {
  if (question.options.some((opt) => ORDER_SENSITIVE_RE.test(opt))) {
    return question;
  }

  const origEntries = question.options.map((text, idx) => ({
    text,
    origIdx: idx as 0 | 1 | 2 | 3,
    isCorrect: idx === question.answerIndex,
  }));

  for (let i = origEntries.length - 1; i > 0; i--) {
    const j = Math.floor(randomFn() * (i + 1));
    [origEntries[i], origEntries[j]] = [origEntries[j], origEntries[i]];
  }

  let nextAnswerIndex = origEntries.findIndex((item) => item.isCorrect);

  if (
    options?.avoidSamePosition &&
    nextAnswerIndex === question.answerIndex &&
    origEntries.length > 1
  ) {
    const otherIndices = origEntries
      .map((_, idx) => idx)
      .filter((idx) => idx !== nextAnswerIndex);
    const pick = Math.min(
      otherIndices.length - 1,
      Math.floor(randomFn() * otherIndices.length),
    );
    const swapIdx = otherIndices[pick];
    [origEntries[nextAnswerIndex], origEntries[swapIdx]] = [
      origEntries[swapIdx],
      origEntries[nextAnswerIndex],
    ];
    nextAnswerIndex = swapIdx;
  }

  let remappedNotes: Question['distractorNotes'];
  if (question.distractorNotes) {
    remappedNotes = {};
    origEntries.forEach((entry, newIdx) => {
      const note = question.distractorNotes?.[entry.origIdx];
      if (note) {
        remappedNotes![newIdx as 0 | 1 | 2 | 3] = note;
      }
    });
  }

  let remappedHints: Question['hints'];
  if (question.hints) {
    remappedHints = { ...question.hints };
    if (Array.isArray(question.hints.eliminateOptionIdx)) {
      remappedHints.eliminateOptionIdx = question.hints.eliminateOptionIdx
        .map((oldIdx) => origEntries.findIndex((item) => item.origIdx === oldIdx))
        .filter((newIdx) => newIdx >= 0);
    }
  }

  return {
    ...question,
    options: origEntries.map((item) => item.text) as Question['options'],
    answerIndex: nextAnswerIndex >= 0 ? nextAnswerIndex : question.answerIndex,
    ...(remappedNotes ? { distractorNotes: remappedNotes } : {}),
    ...(remappedHints ? { hints: remappedHints } : {}),
  };
}

/**
 * 判斷是否需要顯示計算草稿板：數學科一律開啟；自然科僅於計算／數量題按需顯示。
 */
export function shouldShowScratchpadForQuestion(
  subjectId: SubjectId | undefined,
  question: Pick<Question, 'subjectId' | 'prompt' | 'explanation'> | undefined,
): boolean {
  if (!question) return false;
  if (subjectId === 'math' || question.subjectId === 'math') return true;
  if (subjectId === 'science' || question.subjectId === 'science') {
    const text = `${question.prompt} ${question.explanation}`;
    return /計算|算算看|換算|倍率|幾(?:公|秒|分|小時|度|牛頓|公克|公斤|公尺|公分|毫米|毫升|公升|元|倍|年|天)|(?:\d+(?:\.\d+)?\s*(?:×|÷|\+|=|公尺|公分|公里|公斤|公克|毫升|公升|秒|分鐘|小時|°C|℃|N|V|A|W))/.test(
      text,
    );
  }
  return false;
}

/**
 * 解析答題前朗讀內容與語系：
 * 僅當 `isListeningQuestion === true` 且有 `speechText` 時才朗讀 `speechText`；
 * 其餘題目一律朗讀 `prompt`，避免答題前語音直接唸出答案洩題。
 */
export function resolvePreAnswerSpeech(
  question: Pick<
    Question,
    'prompt' | 'speechText' | 'speechLang' | 'isListeningQuestion' | 'subjectId'
  >,
  subjectId?: SubjectId,
): { text: string; lang: string } {
  const isEnglish =
    subjectId === 'english' || question.subjectId === 'english';
  if (question.isListeningQuestion && question.speechText?.trim()) {
    return {
      text: question.speechText,
      lang: question.speechLang || (isEnglish ? 'en-US' : 'zh-TW'),
    };
  }
  const text = question.prompt;
  const hasCjk = /[\u4e00-\u9fff]/.test(text);
  return {
    text,
    lang: hasCjk
      ? 'zh-TW'
      : question.speechLang || (isEnglish ? 'en-US' : 'zh-TW'),
  };
}
