import type { Question } from '../types/quiz';

export interface SpellingWordItem {
  word: string;
  hint: string;
}

export function extractSpellingWords(questions: Question[]): SpellingWordItem[] {
  const seen = new Set<string>();
  const items: SpellingWordItem[] = [];
  for (const q of questions) {
    const ans = q.options[q.answerIndex]?.trim();
    if (!ans || !/^[a-zA-Z]{2,14}$/.test(ans)) continue;
    const lower = ans.toLowerCase();
    if (seen.has(lower)) continue;
    seen.add(lower);
    items.push({
      word: ans,
      hint: q.prompt.replace(/Listen and choose:\s*/i, ''),
    });
  }
  return items;
}
