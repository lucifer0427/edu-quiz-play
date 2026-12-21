import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');

const PACKS_DIR = path.join(ROOT, 'src', 'data', 'curriculum', 'packs');
const MANIFEST_PATH = path.join(ROOT, 'scripts', 'local-lang-audio-manifest.json');

function walkJson(dir) {
  let res = [];
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) res = res.concat(walkJson(p));
    else if (e.name.endsWith('.json')) res.push(p);
  }
  return res.sort();
}

function nextQuestionId(stage) {
  let maxN = stage.questions.length;
  for (const q of stage.questions) {
    const m = /-q(\d+)$/.exec(q.id || '');
    if (m) {
      const n = Number(m[1]);
      if (n > maxN) maxN = n;
    }
  }
  return maxN;
}

function cleanGloss(raw, fallbackTerm) {
  let s = String(raw || '')
    .replace(/\*\*/g, '')
    .replace(/（[^）]*）/g, '')
    .replace(/\([^)]*\)/g, '')
    .replace(/[「」『』《》〈〉【】]/g, '')
    .replace(/[。！!？?；;：:].*$/, '')
    .replace(/^[，,、\s]+|[，,、\s]+$/g, '')
    .trim();
  // Prefer short clean meaning
  const parts = s.split(/[、，,\/／]/).map((x) => x.trim()).filter(Boolean);
  s = parts[0] || s;
  if (s.length > 8) s = s.slice(0, 8);
  return s || fallbackTerm;
}

const DISTRACTOR_GLOSSES = [
  '早上問好', '謝謝幫忙', '再見道別', '爺爺', '奶奶', '爸爸', '媽媽', '老師',
  '好朋友', '學校', '讀書', '開心', '下雨', '出太陽', '水果', '白飯',
  '喝茶', '喝水', '貓咪', '小狗', '小鳥', '小魚', '很大', '很小',
  '很熱', '很冷', '紅色', '白色', '黑色', '綠色', '早上', '晚上',
  '今天', '明天', '昨天', '房子', '市場', '公園', '醫院', '書店',
  '火車', '公車', '洗手', '回家', '起床', '睡覺', '寫字', '看書',
  '走路', '唱歌', '跳舞', '高山', '大海', '河流', '花朵', '樹木',
  '窗戶', '桌子', '椅子', '鉛筆', '書包', '雨傘', '鞋子', '衣服',
  '眼睛', '鼻子', '耳朵', '雙手', '雙腳', '嘴巴', '哥哥', '姊姊',
  '弟弟', '妹妹', '吃飯', '說話', '聆聽', '跑步', '道路', '橋樑',
];

function buildDistractors(correctText, seed) {
  const targetLen = correctText.length;
  // Prefer distractors close in length to avoid blind-guess bias
  const candidates = DISTRACTOR_GLOSSES.filter(
    (g) => g !== correctText && !correctText.includes(g) && !g.includes(correctText),
  );
  candidates.sort((a, b) => Math.abs(a.length - targetLen) - Math.abs(b.length - targetLen));
  const topPool = candidates.slice(0, 24);
  const picked = [];
  let cursor = seed % topPool.length;
  while (picked.length < 3 && topPool.length > 0) {
    const item = topPool[cursor % topPool.length];
    if (!picked.includes(item)) picked.push(item);
    cursor += 5;
  }
  return picked;
}

const manifest = JSON.parse(fs.readFileSync(MANIFEST_PATH, 'utf8'));
let minnanAdded = 0;
let hakkaAdded = 0;
let updatedFiles = 0;
let seed = 0;

const promptTemplates = {
  minnan: [
    '請點選朗讀按鈕聽這段閩南語發音，選出最符合語意的中文意思。',
    '仔細聽一段閩南語詞彙原音（可按朗讀重聽），這個詞是什麼意思？',
  ],
  hakka: [
    '請點選朗讀按鈕聽這段客語發音，選出最符合語意的中文意思。',
    '仔細聽一段客語詞彙原音（可按朗讀重聽），這個詞是什麼意思？',
  ],
};

for (const file of walkJson(PACKS_DIR)) {
  const pack = JSON.parse(fs.readFileSync(file, 'utf8'));
  const lang = pack.subjectId;
  if (lang !== 'minnan' && lang !== 'hakka') continue;
  const langManifest = manifest[lang] || {};
  let changed = false;

  for (const stage of pack.stages || []) {
    const entries = (langManifest[stage.id] || []).slice(0, 2);
    if (entries.length === 0) continue;
    // Skip if already has listening questions with audioUrl
    if ((stage.questions || []).some((q) => q.isListeningQuestion && q.audioUrl)) continue;

    let maxN = nextQuestionId(stage);
    entries.forEach((entry, idx) => {
      const absAudio = path.join(ROOT, 'public', entry.file);
      if (!fs.existsSync(absAudio) || fs.statSync(absAudio).size <= 1024) return;

      const correctMeaning = cleanGloss(entry.gloss || entry.meaningHint, entry.term);
      const distractors = buildDistractors(correctMeaning, seed);
      if (distractors.length < 3) return;

      const ansIdx = seed % 4;
      const options = new Array(4);
      options[ansIdx] = correctMeaning;
      let k = 0;
      for (let i = 0; i < 4; i++) {
        if (i !== ansIdx) options[i] = distractors[k++];
      }

      const prompt = promptTemplates[lang][idx % promptTemplates[lang].length];
      const langLabel = lang === 'minnan' ? '閩南語' : '客語';
      const dictSource = lang === 'minnan' ? '教育部臺灣台語常用詞辭典' : '教育部臺灣客語辭典';
      const q = {
        id: `${stage.id}-q${++maxN}`,
        prompt,
        options,
        answerIndex: ansIdx,
        explanation: `音檔發音為${langLabel}「${entry.term}」，意思是「${correctMeaning}」（音檔來源：${dictSource}）。`,
        hint: `先閉眼仔細聽一次發音，再試著用生活經驗聯想意思。`,
        isListeningQuestion: true,
        audioUrl: entry.file,
        speechText: prompt,
        speechLang: 'zh-TW',
        answerSpeechText: `${entry.term}，意思是${correctMeaning}`,
        tags: ['listening', lang, `g${pack.grade}`],
      };

      stage.questions.push(q);
      changed = true;
      seed++;
      if (lang === 'minnan') minnanAdded++;
      else hakkaAdded++;
    });
  }

  if (changed) {
    fs.writeFileSync(file, JSON.stringify(pack, null, 2) + '\n', 'utf8');
    updatedFiles++;
  }
}

console.log(JSON.stringify({ updatedFiles, minnanAdded, hakkaAdded, totalAdded: minnanAdded + hakkaAdded }, null, 2));
