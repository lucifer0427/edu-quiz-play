import type { Grade } from '../../types/quiz';

export const GRADES: Grade[] = [1, 2, 3, 4, 5, 6];

export const GRADE_LABELS: Record<Grade, string> = {
  1: '一年級',
  2: '二年級',
  3: '三年級',
  4: '四年級',
  5: '五年級',
  6: '六年級',
};

export function formatPublisherBadge(publisher?: string): string {
  if (!publisher) return '';
  if (/學校自編|校本|彈性/.test(publisher)) return '校本彈性';
  if (publisher.includes('康軒')) return '康軒版';
  if (publisher.includes('翰林')) return '翰林版';
  if (publisher.includes('南一')) return '南一版';
  if (publisher.includes('真平')) return '真平版';
  return publisher;
}
