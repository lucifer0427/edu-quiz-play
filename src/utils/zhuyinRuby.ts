export interface ZhuyinDict {
  chars: Record<string, string>;
  phrases: Record<string, string>;
}

export interface RubySegment {
  text: string;
  zhuyin?: string;
}

const CJK_RE = /[\u4e00-\u9fff]/;
const ZHUYIN_CHAR_RE = /[\u3105-\u3129]/;
const ZHUYIN_QUESTION_PROMPT_RE =
  /注音|讀音|破音字|發什麼音|怎麼[念唸]|拼讀|聲調/;

let cachedDict: ZhuyinDict | null = null;
let loadingPromise: Promise<ZhuyinDict> | null = null;

export function getLoadedZhuyinDictSync(): ZhuyinDict | null {
  return cachedDict;
}

export function loadZhuyinDict(): Promise<ZhuyinDict> {
  if (cachedDict) return Promise.resolve(cachedDict);
  if (!loadingPromise) {
    loadingPromise = import('../data/zhuyinDict.json')
      .then((mod) => {
        const data = (mod.default ?? mod) as ZhuyinDict;
        cachedDict = data;
        return data;
      })
      .catch(() => {
        loadingPromise = null;
        return { chars: {}, phrases: {} };
      });
  }
  return loadingPromise;
}

export function shouldSuppressZhuyinForQuestion(
  question: { prompt?: string; options?: readonly string[] },
): boolean {
  if (ZHUYIN_QUESTION_PROMPT_RE.test(question.prompt ?? '')) {
    return true;
  }
  return (question.options ?? []).some((opt) =>
    ZHUYIN_CHAR_RE.test(String(opt ?? '')),
  );
}

function hasInlineZhuyinAfter(text: string, index: number): boolean {
  const next = text[index + 1];
  if (!next) return false;
  if (ZHUYIN_CHAR_RE.test(next)) return true;
  if (next === '（' || next === '(') {
    const closeIdx = text.indexOf(next === '（' ? '）' : ')', index + 2);
    if (closeIdx > index + 2 && closeIdx <= index + 8) {
      const inner = text.slice(index + 2, closeIdx);
      if (/^[\u3105-\u3129ˊˇˋ˙\s]+$/.test(inner)) {
        return true;
      }
    }
  }
  return false;
}

export function annotateToRubySegments(
  text: string,
  dict: ZhuyinDict,
): RubySegment[] {
  if (!text) return [];
  const segments: RubySegment[] = [];
  let plainBuf = '';
  let i = 0;

  const flushPlain = () => {
    if (plainBuf) {
      segments.push({ text: plainBuf });
      plainBuf = '';
    }
  };

  while (i < text.length) {
    const ch = text[i];
    if (!CJK_RE.test(ch)) {
      plainBuf += ch;
      i += 1;
      continue;
    }

    // Greedy max-match (4 -> 3 -> 2) for heteronym phrases
    let matchedLen = 0;
    let matchedSyllables: string[] | null = null;
    for (let len = 4; len >= 2; len--) {
      if (i + len > text.length) continue;
      const sub = text.slice(i, i + len);
      const bp = dict.phrases[sub];
      if (!bp) continue;
      const syllables = bp.split(' ');
      if (syllables.length !== len) continue;
      matchedLen = len;
      matchedSyllables = syllables;
      break;
    }

    if (matchedLen > 0 && matchedSyllables) {
      for (let k = 0; k < matchedLen; k++) {
        const idx = i + k;
        const c = text[idx];
        if (hasInlineZhuyinAfter(text, idx)) {
          plainBuf += c;
        } else {
          flushPlain();
          segments.push({ text: c, zhuyin: matchedSyllables[k] });
        }
      }
      i += matchedLen;
      continue;
    }

    const single = dict.chars[ch];
    if (single && !hasInlineZhuyinAfter(text, i)) {
      flushPlain();
      segments.push({ text: ch, zhuyin: single });
    } else {
      plainBuf += ch;
    }
    i += 1;
  }

  flushPlain();
  return segments;
}
