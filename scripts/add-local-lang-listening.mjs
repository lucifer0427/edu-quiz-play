import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');

const PACKS_DIR = path.join(ROOT, 'src', 'data', 'curriculum', 'packs');
const MANIFEST_PATH = path.join(ROOT, 'scripts', 'local-lang-audio-manifest.json');
const UPDATE_EXISTING = process.argv.includes('--update-existing');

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
  const parts = s.split(/[、，,\/／]/).map((x) => x.trim()).filter(Boolean);
  s = parts[0] || s;
  if (s.length > 8) s = s.slice(0, 8);
  return s || fallbackTerm;
}

// Concise, accurate Taiwan Traditional Chinese glosses & topic tags for verified local MP3 terms
const CANONICAL_TERMS = {
  hakka: {
    '食飯': { gloss: '吃飯', topics: ['food', 'daily'] },
    '正來尞': { gloss: '再見', topics: ['greeting', 'daily'] },
    '屋下': { gloss: '家裡', topics: ['family', 'daily'] },
    '朋友': { gloss: '朋友', topics: ['school', 'family', 'greeting'] },
    '水': { gloss: '開水', topics: ['food', 'daily', 'nature'] },
    '大': { gloss: '很大', topics: ['daily'] },
    '鼻公': { gloss: '鼻子', topics: ['body'] },
    '嘴': { gloss: '嘴巴', topics: ['body'] },
    '著衫': { gloss: '穿衣服', topics: ['clothing', 'daily'] },
    '衫': { gloss: '上衣', topics: ['clothing'] },
    '甜粄': { gloss: '年糕', topics: ['food', 'festival'] },
    '圍爐': { gloss: '吃年夜飯', topics: ['festival', 'family', 'food'] },
    '掃把': { gloss: '掃把', topics: ['school', 'daily'] },
    '淨俐': { gloss: '乾淨', topics: ['daily', 'body'] },
    '嘴嘟嘟': { gloss: '嘟著嘴', topics: ['body', 'daily'] },
    '燒': { gloss: '很熱', topics: ['nature', 'daily'] },
    '天光日': { gloss: '明天', topics: ['daily'] },
    '烏': { gloss: '黑色', topics: ['clothing', 'nature'] },
    '豬仔': { gloss: '小豬', topics: ['animal'] },
    '青': { gloss: '綠色', topics: ['nature', 'clothing'] },
    '朝晨': { gloss: '早上', topics: ['daily', 'greeting'] },
    '市場': { gloss: '市場', topics: ['food', 'daily'] },
    '書店': { gloss: '書店', topics: ['school', 'daily'] },
    '覆菜': { gloss: '客家醃菜', topics: ['food', 'festival'] },
    '洗手': { gloss: '洗手', topics: ['body', 'daily'] },
    '睡目': { gloss: '睡覺', topics: ['daily'] },
    '樹': { gloss: '樹木', topics: ['nature'] },
    '跳舞': { gloss: '跳舞', topics: ['school', 'festival'] },
    '桌仔': { gloss: '桌子', topics: ['school', 'daily'] },
    '山': { gloss: '高山', topics: ['nature'] },
    '書包': { gloss: '書包', topics: ['school'] },
    '掌牛哥仔': { gloss: '牧童', topics: ['animal', 'family'] },
    '掌牛': { gloss: '放牛', topics: ['animal', 'nature'] },
    '地動': { gloss: '地震', topics: ['nature'] },
    '遮仔': { gloss: '雨傘', topics: ['daily', 'nature'] },
    '頭那': { gloss: '頭部', topics: ['body'] },
    '天公': { gloss: '老天', topics: ['nature', 'festival'] },
    '細義': { gloss: '客氣', topics: ['greeting', 'family'] },
    '心': { gloss: '心臟', topics: ['body'] },
    '洗身': { gloss: '洗澡', topics: ['body', 'daily'] },
    '水衣': { gloss: '雨衣', topics: ['clothing', 'nature'] },
    '仙草': { gloss: '仙草', topics: ['food', 'nature'] },
    '叔公': { gloss: '叔公', topics: ['family'] },
    '揚蝶仔': { gloss: '蝴蝶', topics: ['animal', 'nature'] },
    '碗公': { gloss: '大碗', topics: ['food', 'daily'] },
    '泅水': { gloss: '游泳', topics: ['daily', 'body'] },
    '踢': { gloss: '踢球', topics: ['school', 'body'] },
    '正月半': { gloss: '元宵節', topics: ['festival'] },
    '粽': { gloss: '粽子', topics: ['food', 'festival'] },
    '電火': { gloss: '電燈', topics: ['daily'] },
    '傷心': { gloss: '傷心', topics: ['daily', 'greeting'] },
    '手藝': { gloss: '手藝', topics: ['school', 'daily'] },
    '真靚': { gloss: '很漂亮', topics: ['greeting', 'clothing'] },
    '平安': { gloss: '平安', topics: ['greeting', 'festival'] },
    '烏青': { gloss: '瘀青', topics: ['body'] },
  },
  minnan: {
    '冊包': { gloss: '書包', topics: ['school'] },
    '鉛筆': { gloss: '鉛筆', topics: ['school'] },
    '古錐': { gloss: '可愛', topics: ['greeting', 'animal', 'family'] },
    '鳥仔': { gloss: '小鳥', topics: ['animal', 'nature'] },
    '多謝': { gloss: '謝謝', topics: ['greeting'] },
    '再會': { gloss: '再見', topics: ['greeting'] },
    '歡喜': { gloss: '高興', topics: ['greeting', 'daily'] },
    '鬱卒': { gloss: '悶悶不樂', topics: ['daily'] },
    '圍爐': { gloss: '吃年夜飯', topics: ['festival', 'family', 'food'] },
    '玉蘭花': { gloss: '玉蘭花', topics: ['nature'] },
    '刺毛蟲': { gloss: '毛毛蟲', topics: ['animal', 'nature'] },
    '客廳': { gloss: '客廳', topics: ['family', 'daily'] },
    '灶跤': { gloss: '廚房', topics: ['family', 'food'] },
    '早頓': { gloss: '早餐', topics: ['food', 'daily'] },
    '食晝': { gloss: '吃午餐', topics: ['food', 'daily'] },
    '囡仔歌': { gloss: '童謠', topics: ['school', 'festival'] },
    '蠓仔': { gloss: '蚊子', topics: ['animal', 'nature'] },
    '上': { gloss: '登上', topics: ['daily'] },
    '拍球': { gloss: '打球', topics: ['school', 'daily'] },
    '菜市仔': { gloss: '菜市場', topics: ['food', 'daily'] },
    '冊店': { gloss: '書店', topics: ['school', 'daily'] },
    '鬥鬧熱': { gloss: '湊熱鬧', topics: ['festival'] },
    '好日': { gloss: '好日子', topics: ['festival', 'greeting'] },
    '清氣': { gloss: '乾淨', topics: ['daily', 'body'] },
    '洗身軀': { gloss: '洗澡', topics: ['body', 'daily'] },
    '受氣': { gloss: '生氣', topics: ['daily'] },
    '手機仔': { gloss: '手機', topics: ['daily'] },
    '目睭': { gloss: '眼睛', topics: ['body'] },
    '認捌': { gloss: '認識', topics: ['school', 'greeting'] },
    '海翁': { gloss: '鯨魚', topics: ['animal', 'nature'] },
    '看覓': { gloss: '看一看', topics: ['daily'] },
    '箍': { gloss: '圈子', topics: ['daily'] },
    '青紅燈': { gloss: '紅綠燈', topics: ['transport', 'daily'] },
    '我': { gloss: '自己', topics: ['family', 'greeting'] },
    '無仝': { gloss: '不一樣', topics: ['daily'] },
    '鬥': { gloss: '相爭', topics: ['daily'] },
    '食桌': { gloss: '喝喜酒', topics: ['festival', 'food'] },
    '好料': { gloss: '好料理', topics: ['food'] },
    '當咧': { gloss: '正在', topics: ['daily'] },
    '鬥相共': { gloss: '幫忙', topics: ['greeting', 'family', 'school'] },
    '哪會': { gloss: '怎麼會', topics: ['daily'] },
    '袂記得': { gloss: '忘記', topics: ['daily', 'school'] },
    '耳仔': { gloss: '耳朵', topics: ['body'] },
    '鳥鼠': { gloss: '老鼠', topics: ['animal'] },
    '菝仔': { gloss: '番石榴', topics: ['food', 'nature'] },
    '菜頭': { gloss: '蘿蔔', topics: ['food', 'nature'] },
    '菜蔬': { gloss: '蔬菜', topics: ['food'] },
    '圖書館': { gloss: '圖書館', topics: ['school'] },
    '運動': { gloss: '運動', topics: ['school', 'body', 'daily'] },
    '天頂': { gloss: '天上', topics: ['nature'] },
    '身軀': { gloss: '身體', topics: ['body'] },
    '月娘': { gloss: '月亮', topics: ['nature', 'festival'] },
    '西北雨': { gloss: '熱雷雨', topics: ['nature'] },
    '雷公': { gloss: '雷神', topics: ['nature'] },
    '爍爁': { gloss: '閃電', topics: ['nature'] },
    '做伙': { gloss: '一起', topics: ['school', 'family', 'greeting'] },
    '歇睏日': { gloss: '假日', topics: ['daily', 'festival'] },
    '跋倒': { gloss: '跌倒', topics: ['body', 'daily'] },
    '車廂': { gloss: '車廂', topics: ['transport'] },
    '利便': { gloss: '方便', topics: ['transport', 'daily'] },
    '扒龍船': { gloss: '划龍舟', topics: ['festival'] },
    '艾草': { gloss: '艾草', topics: ['festival', 'nature'] },
    '草地': { gloss: '鄉下', topics: ['nature', 'daily'] },
    '爽快': { gloss: '開心', topics: ['greeting', 'daily'] },
    '寶惜': { gloss: '珍惜', topics: ['greeting', 'family'] },
    '烏白': { gloss: '亂來', topics: ['daily'] },
    '時刻': { gloss: '時時', topics: ['daily'] },
    '拖沙': { gloss: '拖泥帶水', topics: ['daily'] },
    '透早': { gloss: '大清早', topics: ['daily'] },
    '中晝': { gloss: '中午', topics: ['daily', 'food'] },
    '呵咾': { gloss: '讚美', topics: ['greeting', 'school'] },
    '骨力': { gloss: '勤勞', topics: ['school', 'family'] },
    '光景': { gloss: '情況', topics: ['daily'] },
    '島嶼': { gloss: '島嶼', topics: ['nature'] },
    '捏': { gloss: '揉捏', topics: ['body', 'daily'] },
    '尪仔': { gloss: '人偶', topics: ['festival', 'daily'] },
    '大學': { gloss: '大學', topics: ['school'] },
    '大細': { gloss: '大小', topics: ['daily'] },
    '拍拚': { gloss: '努力', topics: ['school', 'daily'] },
    '苦楝': { gloss: '苦楝樹', topics: ['nature'] },
    '春天': { gloss: '春季', topics: ['nature'] },
    '順勢': { gloss: '順勢', topics: ['daily'] },
    '食飯': { gloss: '吃飯', topics: ['food', 'daily'] },
  },
};

// Length-bucketed everyday distractors so all 4 options always share the exact same character length
const DISTRACTOR_BUCKETS = {
  2: [
    '爺爺', '奶奶', '爸爸', '媽媽', '老師', '同學', '朋友', '哥哥', '姊姊', '弟弟', '妹妹',
    '學校', '教室', '書店', '市場', '公園', '醫院', '車站', '回家', '上學', '讀書', '寫字',
    '唱歌', '跳舞', '跑步', '走路', '洗手', '刷牙', '吃飯', '喝水', '喝茶', '睡覺', '起床',
    '水果', '白飯', '早餐', '青菜', '牛奶', '書包', '鉛筆', '橡皮', '桌子', '椅子', '窗戶',
    '雨傘', '衣服', '鞋子', '眼鏡', '眼睛', '耳朵', '鼻子', '嘴巴', '雙手', '雙腳', '小狗',
    '小貓', '小鳥', '小魚', '青蛙', '蝴蝶', '兔子', '太陽', '月亮', '白雲', '下雨', '彩虹',
    '大樹', '花朵', '高山', '大海', '河流', '風扇', '電燈', '快樂', '難過', '生氣', '緊張',
    '謝謝', '再見', '早安', '晚安', '今天', '明天', '昨天', '早上', '晚上', '中午', '紅色',
    '白色', '黑色', '綠色', '黃色', '很熱', '很冷', '很大', '很小', '火車', '公車', '腳車',
  ],
  3: [
    '吃午餐', '吃晚餐', '喝開水', '洗碗筷', '看書本', '寫作業', '聽音樂', '吹冷氣', '擦桌子',
    '倒垃圾', '關電燈', '開窗戶', '穿外套', '換鞋子', '坐公車', '搭火車', '騎單車', '過馬路',
    '逛市場', '去公園', '回外婆', '上體育', '畫圖畫', '拍皮球', '跳繩子', '放風箏', '毛毛蟲',
    '小花貓', '大象群', '梅花鹿', '小金魚', '向日葵', '玉蘭花', '大紅燈', '菜市場', '圖書館',
    '便利店', '警察局', '郵局前', '紅綠燈', '斑馬線', '好朋友', '新同學', '大清早', '傍晚時',
    '中秋節', '端午節', '過新年', '划龍舟', '看一看', '聽一聽', '說一說', '想一想', '不一樣',
    '很漂亮', '真好吃', '非常棒', '大風雨', '出太陽', '起大霧', '下大雨', '熱雷雨', '小樹苗',
  ],
  4: [
    '吃年夜飯', '包小粽子', '看花燈會', '放煙火秀', '拜訪親友', '打掃家裡', '整理書包',
    '準備上課', '認真聽講', '舉手發問', '開心玩耍', '互相幫忙', '排隊走路', '遵守規則',
    '注意安全', '小心過街', '天氣晴朗', '微風吹拂', '大雨滂沱', '雷聲隆隆', '悶悶不樂',
    '高高興興', '安安靜靜', '認認真真', '拖泥帶水', '馬馬虎虎', '早睡早起', '準時出門',
  ],
};

const TOPIC_KEYWORDS = {
  school: ['上課', '學校', '學用品', '讀書', '冊', '圖書館', '學習', '作業', '老師', '同學', '書包', '鉛筆', '數字', '歌謠', '童謠', '拍球', '運動'],
  family: ['家人', '阿公', '阿婆', '阿爸', '阿姆', '爺爺', '奶奶', '爸爸', '媽媽', '屋下', '家庭', '親戚', '叔公', '長輩', '孝順', '圍爐', '客廳'],
  animal: ['動物', '蟲', '貓', '狗', '鳥', '牛', '豬', '魚', '鯨', '蝴蝶', '揚蝶', '蚊', '鼠', '毛毛蟲', '自然生態'],
  food: ['食', '吃', '飯', '果子', '菜', '水果', '早餐', '午餐', '晚餐', '灶跤', '廚房', '市場', '甜粄', '粽', '仙草', '喝', '美食', '料理'],
  greeting: ['問好', '招呼', '早安', '再見', '謝謝', '禮貌', '朋友', '細義', '歡迎', '開心', '高興', '祝福', '珍惜', '稱讚', '呵咾'],
  nature: ['花', '樹', '山', '海', '河', '天氣', '風', '雨', '太陽', '月', '星', '雲', '四季', '春天', '熱天', '秋天', '冬天', '油桐', '油菜', '島嶼', '雷', '閃電', '地震', '植物'],
  body: ['身', '臉', '面', '目', '眼睛', '耳', '鼻', '嘴', '手', '腳', '頭', '心', '洗手', '洗澡', '清潔', '衛生', '健康', '跌倒', '受傷'],
  clothing: ['衫', '衣', '鞋', '帽', '顏色', '彩色', '穿', '打扮', '雨衣'],
  transport: ['車', '路', '交通', '燈', '紅綠燈', '搭', '火車', '公車', '車站', '旅行', '方便', '出門'],
  festival: ['過年', '新年', '節', '端午', '中秋', '元宵', '正月半', '龍舟', '鬧熱', '媽祖', '習俗', '傳統', '歌謠', '慶祝', '假日'],
  daily: ['生活', '日常', '時間', '早上', '中午', '晚上', '明天', '家裡', '整理', '習慣', '快樂', '情緒', '努力', '幫忙'],
};

function inferStageTopics(stage) {
  const text = `${stage.title || ''} ${(stage.questions || [])
    .filter((q) => !q.isListeningQuestion)
    .slice(0, 8)
    .map((q) => `${q.prompt || ''} ${(q.options || []).join(' ')}`)
    .join(' ')}`;
  const scores = {};
  for (const [topic, kws] of Object.entries(TOPIC_KEYWORDS)) {
    let score = 0;
    for (const kw of kws) {
      if ((stage.title || '').includes(kw)) score += 4;
      else if (text.includes(kw)) score += 1;
    }
    if (score > 0) scores[topic] = score;
  }
  return scores;
}

function buildDistractors(correctText, seed) {
  const targetLen = [...correctText].length;
  const exactPool = (DISTRACTOR_BUCKETS[targetLen] || []).filter(
    (g) => g !== correctText && !correctText.includes(g) && !g.includes(correctText),
  );
  let candidates = exactPool;
  if (candidates.length < 3) {
    // Fallback to nearest length bucket
    const all = [
      ...DISTRACTOR_BUCKETS[2],
      ...DISTRACTOR_BUCKETS[3],
      ...DISTRACTOR_BUCKETS[4],
    ].filter((g) => g !== correctText && !correctText.includes(g) && !g.includes(correctText));
    all.sort((a, b) => Math.abs([...a].length - targetLen) - Math.abs([...b].length - targetLen));
    candidates = all.slice(0, 24);
  }
  const picked = [];
  let cursor = seed % candidates.length;
  const step = candidates.length > 7 ? 7 : 3;
  while (picked.length < 3 && picked.length < candidates.length) {
    const item = candidates[cursor % candidates.length];
    if (!picked.includes(item)) picked.push(item);
    cursor += step;
  }
  return picked;
}

function buildCleanPrompt(lang, unitTitle, idx, grade, semester) {
  const cleanUnit = String(unitTitle || '')
    .replace(/^(?:第[一二三四五六七八九十\d]+單元|單元)\s*[：:．.\s]*/, '')
    .trim();
  const gradeCn = ['', '一', '二', '三', '四', '五', '六'][grade] || String(grade);
  const semCn = semester === 1 ? '上' : '下';
  const langLabel = lang === 'minnan' ? '閩南語' : '客語';
  const templates = [
    `【${gradeCn}${semCn}・${cleanUnit}】請點選朗讀按鈕聽第 ${idx + 1} 段${langLabel}發音，選出最符合語意的中文意思。`,
    `【${gradeCn}${semCn}・${cleanUnit}】仔細聽第 ${idx + 1} 段${langLabel}詞彙原音（可按朗讀重聽），這個詞是什麼意思？`,
  ];
  return templates[idx % templates.length];
}

function buildPoolByLang(manifest, lang) {
  const uniq = new Map();
  const canonical = CANONICAL_TERMS[lang] || {};
  for (const [origStageId, arr] of Object.entries(manifest[lang] || {})) {
    for (const entry of arr) {
      if (!entry.file || uniq.has(entry.file)) continue;
      // Skip known mismatched manifest entries
      if (!canonical[entry.term]) continue;
      const absAudio = path.join(ROOT, 'public', entry.file);
      if (!fs.existsSync(absAudio) || fs.statSync(absAudio).size <= 1024) continue;
      const meta = canonical[entry.term];
      uniq.set(entry.file, {
        ...entry,
        origStageId,
        cleanMeaning: meta.gloss,
        topics: meta.topics,
      });
    }
  }
  return [...uniq.values()];
}

const manifest = JSON.parse(fs.readFileSync(MANIFEST_PATH, 'utf8'));
const pools = {
  minnan: buildPoolByLang(manifest, 'minnan'),
  hakka: buildPoolByLang(manifest, 'hakka'),
};

let minnanUpdated = 0;
let hakkaUpdated = 0;
let minnanAdded = 0;
let hakkaAdded = 0;
let updatedFiles = 0;
let seed = 0;
const usageCount = { minnan: {}, hakka: {} };

for (const file of walkJson(PACKS_DIR)) {
  const pack = JSON.parse(fs.readFileSync(file, 'utf8'));
  const lang = pack.subjectId;
  if (lang !== 'minnan' && lang !== 'hakka') continue;
  const pool = pools[lang];
  const langUsage = usageCount[lang];
  let changed = false;

  for (const stage of pack.stages || []) {
    const existingListening = (stage.questions || []).filter(
      (q) => q.isListeningQuestion && q.audioUrl,
    );
    if (existingListening.length > 0 && !UPDATE_EXISTING) continue;

    const targetCount = existingListening.length > 0 ? existingListening.length : 2;
    const stageTopics = inferStageTopics(stage);
    const chosenFiles = new Set();

    // Score every pool entry by topic affinity, slight original-stage bonus, and diversity penalty
    const selected = [];
    for (let k = 0; k < targetCount; k++) {
      const scored = pool
        .filter((e) => !chosenFiles.has(e.file))
        .map((e, i) => {
          let topicScore = 0;
          for (const t of e.topics) {
            topicScore += stageTopics[t] || 0;
          }
          // Avoid overusing the same term across many stages
          const used = langUsage[e.file] || 0;
          const penalty = used * 3;
          // Deterministic tie-breaker so different stages pick varied terms
          const tie = ((seed * 13 + i * 7 + k * 5) % 11) * 0.05;
          return { entry: e, score: topicScore - penalty + tie, topicScore };
        });
      scored.sort((a, b) => b.score - a.score);
      if (scored.length === 0) break;
      const pick = scored[0].entry;
      chosenFiles.add(pick.file);
      langUsage[pick.file] = (langUsage[pick.file] || 0) + 1;
      selected.push(pick);
    }

    if (selected.length === 0) continue;

    const langLabel = lang === 'minnan' ? '閩南語' : '客語';
    const dictSource = lang === 'minnan' ? '教育部臺灣台語常用詞辭典' : '教育部臺灣客語辭典';

    if (existingListening.length > 0 && UPDATE_EXISTING) {
      existingListening.forEach((q, idx) => {
        const entry = selected[idx];
        if (!entry) return;
        const correctMeaning = entry.cleanMeaning || cleanGloss(entry.gloss, entry.term);
        const distractors = buildDistractors(correctMeaning, seed);
        if (distractors.length < 3) return;
        const ansIdx = seed % 4;
        const options = new Array(4);
        options[ansIdx] = correctMeaning;
        let di = 0;
        for (let i = 0; i < 4; i++) {
          if (i !== ansIdx) options[i] = distractors[di++];
        }
        const prompt = buildCleanPrompt(lang, stage.title, idx, pack.grade, pack.semester);
        // Strictly preserve q.id and q.tags
        q.prompt = prompt;
        q.options = options;
        q.answerIndex = ansIdx;
        q.explanation = `音檔發音為${langLabel}「${entry.term}」，意思是「${correctMeaning}」（音檔來源：${dictSource}）。`;
        q.hint = '先閉眼仔細聽一次發音，再試著用生活經驗聯想意思。';
        q.isListeningQuestion = true;
        q.audioUrl = entry.file;
        q.speechText = prompt;
        q.speechLang = 'zh-TW';
        q.answerSpeechText = `${entry.term}，意思是${correctMeaning}`;
        changed = true;
        seed++;
        if (lang === 'minnan') minnanUpdated++;
        else hakkaUpdated++;
      });
    } else {
      let maxN = nextQuestionId(stage);
      selected.forEach((entry, idx) => {
        const correctMeaning = entry.cleanMeaning || cleanGloss(entry.gloss, entry.term);
        const distractors = buildDistractors(correctMeaning, seed);
        if (distractors.length < 3) return;
        const ansIdx = seed % 4;
        const options = new Array(4);
        options[ansIdx] = correctMeaning;
        let di = 0;
        for (let i = 0; i < 4; i++) {
          if (i !== ansIdx) options[i] = distractors[di++];
        }
        const prompt = buildCleanPrompt(lang, stage.title, idx, pack.grade, pack.semester);
        stage.questions.push({
          id: `${stage.id}-q${++maxN}`,
          prompt,
          options,
          answerIndex: ansIdx,
          explanation: `音檔發音為${langLabel}「${entry.term}」，意思是「${correctMeaning}」（音檔來源：${dictSource}）。`,
          hint: '先閉眼仔細聽一次發音，再試著用生活經驗聯想意思。',
          isListeningQuestion: true,
          audioUrl: entry.file,
          speechText: prompt,
          speechLang: 'zh-TW',
          answerSpeechText: `${entry.term}，意思是${correctMeaning}`,
          tags: ['listening', lang, `g${pack.grade}`],
        });
        changed = true;
        seed++;
        if (lang === 'minnan') minnanAdded++;
        else hakkaAdded++;
      });
    }
  }

  if (changed) {
    fs.writeFileSync(file, JSON.stringify(pack, null, 2) + '\n', 'utf8');
    updatedFiles++;
  }
}

console.log(
  JSON.stringify(
    {
      mode: UPDATE_EXISTING ? 'update-existing' : 'add-missing',
      updatedFiles,
      minnanUpdated,
      hakkaUpdated,
      minnanAdded,
      hakkaAdded,
      poolSizes: { minnan: pools.minnan.length, hakka: pools.hakka.length },
    },
    null,
    2,
  ),
);
