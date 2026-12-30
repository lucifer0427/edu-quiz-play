import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GRADE_HANZI_VOCAB } from '../src/data/hanziVocab.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');
const ZHUYIN_DICT_PATH = path.join(ROOT, 'src', 'data', 'zhuyinDict.json');

// 與 verify-question-accuracy.mjs 對齊之常見專屬簡體字（排除繁體共用字）
const SIMPLIFIED_CHAR_RE =
  /[双学点东进隐为体国发实对关时这们经动过还样机现种当从头开问声车书电马鱼鸟龙鸡风飞饭饮馆岁气门间闻铁银铜钱锅钟乐习买亚产亲亿仅优会伟传伤伦侦侧侨俭债倾储儿兑党兰兴养兽写军农决况冻净减凑凭凯击凿刘则刚创删剂剑剧劝办务励劲劳势勋区医华协单卖卫厂厅历厉压厌厕厢厦厨县参变叙叠号叹吓吗吨听启呐呕员呛呜哑哗响唤啮啸喷丢内摆径]/;
const RESIDUAL_TOKEN_RE = /(?:TODO|FIXME|\bNaN\b|\bundefined\b|\bInfinity\b|\uFFFD)/;
const BOPOMOFO_SYLLABLE_RE = /^[ㄅ-ㄩ˙ˊˇˋ]+$/;

function checkTextCommon(label, value, errors) {
  const s = String(value ?? '');
  if (RESIDUAL_TOKEN_RE.test(s)) {
    errors.push(`偵測到亂碼或異常殘留標記（${label}）：${s}`);
  }
  const simp = s.match(SIMPLIFIED_CHAR_RE);
  if (simp) {
    errors.push(`偵測到簡體字「${simp[0]}」（${label}）：${s}`);
  }
}

function isValidZhuyinSpec(raw) {
  const cleaned = String(raw ?? '').trim();
  if (!cleaned) return false;
  const parts = cleaned.split(/\s*[/／、]\s*/).filter(Boolean);
  if (parts.length === 0) return false;
  return parts.every((part) => {
    const syllables = part.trim().split(/\s+/).filter(Boolean);
    return syllables.length > 0 && syllables.every((syl) => BOPOMOFO_SYLLABLE_RE.test(syl));
  });
}

const errors = [];

// 1. Audit src/data/zhuyinDict.json
if (!fs.existsSync(ZHUYIN_DICT_PATH)) {
  errors.push('找不到 src/data/zhuyinDict.json');
} else {
  const raw = fs.readFileSync(ZHUYIN_DICT_PATH, 'utf8');
  if (raw.includes('\uFFFD')) {
    errors.push('src/data/zhuyinDict.json 包含 U+FFFD 亂碼字元');
  }
  const dict = JSON.parse(raw);

  if (!dict || typeof dict !== 'object' || !dict.chars || typeof dict.chars !== 'object') {
    errors.push('zhuyinDict.json 缺少 chars 物件');
  } else {
    const charEntries = Object.entries(dict.chars);
    if (charEntries.length === 0) {
      errors.push('zhuyinDict.chars 為空');
    }
    for (const [ch, reading] of charEntries) {
      if ([...ch].length !== 1) {
        errors.push(`zhuyinDict.chars key 必須為單字：「${ch}」`);
      }
      checkTextCommon(`zhuyinDict.chars[${ch}] key`, ch, errors);
      checkTextCommon(`zhuyinDict.chars[${ch}] val`, reading, errors);
      if (typeof reading !== 'string' || !BOPOMOFO_SYLLABLE_RE.test(reading.trim())) {
        errors.push(`zhuyinDict.chars[${ch}] 注音格式不合法：「${reading}」`);
      }
    }
  }

  if (!dict || typeof dict !== 'object' || !dict.phrases || typeof dict.phrases !== 'object') {
    errors.push('zhuyinDict.json 缺少 phrases 物件');
  } else {
    const phraseEntries = Object.entries(dict.phrases);
    if (phraseEntries.length === 0) {
      errors.push('zhuyinDict.phrases 為空');
    }
    for (const [phrase, reading] of phraseEntries) {
      const charLen = [...phrase].length;
      if (charLen < 2) {
        errors.push(`zhuyinDict.phrases key 至少須 2 字：「${phrase}」`);
      }
      checkTextCommon(`zhuyinDict.phrases[${phrase}] key`, phrase, errors);
      checkTextCommon(`zhuyinDict.phrases[${phrase}] val`, reading, errors);
      if (typeof reading !== 'string' || !reading.trim()) {
        errors.push(`zhuyinDict.phrases[${phrase}] 注音為空`);
        continue;
      }
      const syllables = reading.trim().split(/\s+/);
      if (syllables.length !== charLen) {
        errors.push(
          `zhuyinDict.phrases[${phrase}] 注音音節數（${syllables.length}）與字數（${charLen}）不符：「${reading}」`,
        );
      }
      for (const syl of syllables) {
        if (!BOPOMOFO_SYLLABLE_RE.test(syl)) {
          errors.push(`zhuyinDict.phrases[${phrase}] 注音音節不合法：「${syl}」（${reading}）`);
        }
      }
    }
  }

  console.log(
    `[audit-zhuyin-hanzi] zhuyinDict.json: ${Object.keys(dict.chars ?? {}).length} chars, ${Object.keys(dict.phrases ?? {}).length} phrases`,
  );
}

// 2. Audit src/data/hanziVocab.ts
let totalHanzi = 0;
for (const grade of [1, 2, 3, 4, 5, 6]) {
  const list = GRADE_HANZI_VOCAB[grade];
  if (!Array.isArray(list) || list.length === 0) {
    errors.push(`GRADE_HANZI_VOCAB[${grade}] 缺失或為空陣列`);
    continue;
  }
  const seenGradeSemChar = new Set();
  for (let i = 0; i < list.length; i += 1) {
    const entry = list[i];
    const loc = `hanziVocab G${grade}[${i}]`;
    if (!entry || typeof entry !== 'object') {
      errors.push(`${loc} 資料格式非物件`);
      continue;
    }
    const ch = String(entry.char ?? '').trim();
    if ([...ch].length !== 1) {
      errors.push(`${loc} char 必須為單字：「${entry.char}」`);
    }
    const word = String(entry.word ?? '').trim();
    if (!word) {
      errors.push(`${loc}（${ch}）缺少 word 例詞`);
    }
    if (entry.zhuyin !== undefined && !isValidZhuyinSpec(entry.zhuyin)) {
      errors.push(`${loc}（${ch}）zhuyin 格式不合法：「${entry.zhuyin}」`);
    }
    if (entry.semester !== undefined && entry.semester !== 1 && entry.semester !== 2) {
      errors.push(`${loc}（${ch}）semester 必須為 1 或 2：「${entry.semester}」`);
    }
    checkTextCommon(`${loc} char`, ch, errors);
    checkTextCommon(`${loc} word`, word, errors);
    if (entry.lesson !== undefined) {
      checkTextCommon(`${loc} lesson`, entry.lesson, errors);
    }
    const dupKey = `${grade}:${entry.semester ?? 'x'}:${ch}`;
    if (seenGradeSemChar.has(dupKey)) {
      errors.push(`${loc}（${ch}）同一年級與學期出現重複生字`);
    }
    seenGradeSemChar.add(dupKey);
    totalHanzi += 1;
  }
}

console.log(`[audit-zhuyin-hanzi] hanziVocab.ts: ${totalHanzi} entries across grades 1–6`);

if (errors.length > 0) {
  console.error(`\n❌ 注音字典與生字庫稽核失敗（${errors.length} 項問題）：`);
  for (const err of errors.slice(0, 50)) {
    console.error(`  - ${err}`);
  }
  if (errors.length > 50) {
    console.error(`  ... 其餘 ${errors.length - 50} 項省略`);
  }
  process.exit(1);
}

console.log('✅ 注音字典與生字庫稽核通過（0 錯誤）');
