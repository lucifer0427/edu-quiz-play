/**
 * Shared normalization helpers for build-study-notes.mjs and validate-study-notes.mjs
 * so deduplication rules stay in a single source of truth.
 */
export const BULLET_PREFIX_RE =
  /^(?:核心抓重點|核心觀念與應用|核心觀念|重點整理|避錯提醒|避錯口訣|考前快檢|記住口訣|關鍵規則|解題關鍵|本課重點|關鍵詞)：\s*/;

export const MIN_BULLET_EXACT_KEY_LEN = 3;

export function normalizeBulletKey(text) {
  return String(text ?? '')
    .trim()
    .replace(BULLET_PREFIX_RE, '')
    .replace(/[＝=]/g, '是')
    .replace(/[\s「」『』《》（）()【】、，。！？；：,.!?;:'"`~\-–—]+/g, '');
}
