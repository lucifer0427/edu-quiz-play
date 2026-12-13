import type { Question } from '../types/quiz.ts';

export const ORDER_SENSITIVE_RE =
  /以上皆|以下皆|皆正確|皆非|皆是|以上都|上述|兩者皆|都對|都錯/;

export interface ShuffleOptions {
  /** 回合內錯題重測用：若洗牌後正解落在原位，從其餘位置均勻隨機挑一格交換 */
  avoidSamePosition?: boolean;
}

/**
 * 隨機洗牌四選一題目的選項順序並同步更新 answerIndex。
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

  const entries = question.options.map((text, idx) => ({
    text,
    isCorrect: idx === question.answerIndex,
  }));

  for (let i = entries.length - 1; i > 0; i--) {
    const j = Math.floor(randomFn() * (i + 1));
    [entries[i], entries[j]] = [entries[j], entries[i]];
  }

  let nextAnswerIndex = entries.findIndex((item) => item.isCorrect);

  if (
    options?.avoidSamePosition &&
    nextAnswerIndex === question.answerIndex &&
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
    ...question,
    options: [
      entries[0]?.text ?? '',
      entries[1]?.text ?? '',
      entries[2]?.text ?? '',
      entries[3]?.text ?? '',
    ],
    answerIndex: nextAnswerIndex >= 0 ? nextAnswerIndex : question.answerIndex,
  };
}
