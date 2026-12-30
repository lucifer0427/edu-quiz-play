/**
 * NOTICE (Copyright & License Compliance — see THIRD_PARTY_NOTICES.md):
 * Audio recordings from MOE Taiwan Taiwanese/Hakka Dictionaries
 * (sutian.moe.edu.tw, hakkadict.moe.edu.tw) are licensed under CC BY-ND 3.0 TW.
 * - Preserve full attribution in THIRD_PARTY_NOTICES.md & LegalAttributionModal.
 * - Do NOT trim, speed-change, re-encode, or modify the original MP3 files (ND clause).
 * - For future bulk updates, prefer the official downloadable resource packages
 *   published on MOE dictionary sites rather than scraping HTML pages.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');

const PACKS_DIR = path.join(ROOT, 'src', 'data', 'curriculum', 'packs');
const LESSONS_DIR = path.join(ROOT, 'src', 'data', 'curriculum', 'lessons');
const AUDIO_ROOT = path.join(ROOT, 'public', 'audio');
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

function isValidMp3(buf) {
  if (!buf || buf.length <= 1024) return false;
  // ID3 tag header
  if (buf[0] === 0x49 && buf[1] === 0x44 && buf[2] === 0x33) return true;
  // MPEG Audio frame sync (0xFF followed by 0xE0..0xFF)
  if (buf[0] === 0xff && (buf[1] & 0xe0) === 0xe0) return true;
  return false;
}

async function fetchWithTimeout(url, timeoutMs = 12000, retries = 3) {
  let lastErr;
  for (let attempt = 1; attempt <= retries; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const res = await fetch(url, {
        signal: controller.signal,
        headers: {
          'User-Agent': 'EduQuizPlay-AudioCollector/1.0 (+https://github.com/lucifer0427/edu-quiz-play)',
        },
      });
      clearTimeout(timer);
      return res;
    } catch (err) {
      clearTimeout(timer);
      lastErr = err;
      if (attempt < retries) {
        await new Promise((r) => setTimeout(r, 800 * attempt));
      }
    }
  }
  throw lastErr;
}

function extractCandidates(stage, lesson) {
  const seen = new Set();
  const list = [];
  const push = (term, meaningHint = '') => {
    const clean = String(term || '')
      .replace(/[「」『』()（）【】、，。！？!?\s:：;；/／=~～]/g, '')
      .trim();
    if (!clean || clean.length < 1 || clean.length > 6) return;
    if (!/^[\u4e00-\u9fff]+$/.test(clean)) return;
    if (seen.has(clean)) return;
    seen.add(clean);
    list.push({ term: clean, meaningHint: String(meaningHint || '').trim() });
  };

  // 1. From lesson visualSpec.params.cards
  for (const s of lesson?.scenes || []) {
    const cards = s.visualSpec?.params?.cards;
    if (Array.isArray(cards)) {
      for (const c of cards) {
        const text = `${c.pronunciation || ''} ${c.meaning || ''}`;
        for (const m of text.matchAll(/「([\u4e00-\u9fff]{1,5})」/g)) {
          push(m[1], c.meaning || '');
        }
        for (const m of text.matchAll(/([\u4e00-\u9fff]{2,4})\s*[a-zA-Zāáǎàēéěèīíǐìōóǒòūúǔùḿńň]/g)) {
          push(m[1], c.meaning || '');
        }
      }
    }
    for (const chunk of s.cognitiveChunks || []) {
      for (const m of String(chunk).matchAll(/([\u4e00-\u9fff]{2,4})[＝=]([\u4e00-\u9fff]{1,8})/g)) {
        push(m[1], m[2]);
      }
      for (const m of String(chunk).matchAll(/「([\u4e00-\u9fff]{1,4})」/g)) {
        push(m[1], chunk);
      }
    }
    for (const m of String(s.narrationText || '').matchAll(/「([\u4e00-\u9fff]{1,4})」/g)) {
      push(m[1], '');
    }
  }

  // 2. From stage questions (quoted vocabulary terms)
  for (const q of stage.questions || []) {
    for (const m of String(q.prompt || '').matchAll(/「([\u4e00-\u9fff]{1,4})」/g)) {
      push(m[1], q.options?.[q.answerIndex] || '');
    }
  }

  return list;
}

// Curated universal fallback terms verified in MOE dictionaries (used only if a stage's lesson terms fail lookup)
const MINNAN_FALLBACK_TERMS = [
  ['食飯', '吃飯'], ['多謝', '謝謝'], ['敖早', '早安'], ['再會', '再見'],
  ['阿公', '爺爺'], ['阿媽', '奶奶'], ['阿爸', '爸爸'], ['阿母', '媽媽'],
  ['老師', '老師'], ['朋友', '朋友'], ['學校', '學校'], ['讀冊', '讀書'],
  ['歡喜', '開心'], ['天氣', '天氣'], ['落雨', '下雨'], ['出日頭', '出太陽'],
  ['水果', '水果'], ['白飯', '白飯'], ['茶', '茶'], ['水', '水'],
  ['貓', '貓咪'], ['狗', '小狗'], ['鳥仔', '小鳥'], ['魚仔', '小魚'],
  ['大', '很大'], ['細', '很小'], ['燒', '很熱'], ['冷', '很冷'],
  ['紅', '紅色'], ['白', '白色'], ['烏', '黑色'], ['青', '綠色'],
  ['早起', '早上'], ['暗時', '晚上'], ['禮拜', '星期'], ['今仔日', '今天'],
  ['明仔載', '明天'], ['昨昏', '昨天'], ['厝', '房子'], ['市場', '市場'],
  ['公園', '公園'], ['醫院', '醫院'], ['書店', '書店'], ['火車', '火車'],
  ['公車', '公車'], ['腳踏車', '腳踏車'], ['洗手', '洗手'], ['食水', '喝水'],
  ['轉去', '回去'], ['出來', '出來'], ['起來', '起床'], ['睏', '睡覺'],
  ['寫字', '寫字'], ['看冊', '看書'], ['聽', '聆聽'], ['講話', '說話'],
  ['行路', '走路'], ['走', '跑步'], ['跳舞', '跳舞'], ['唱歌', '唱歌'],
  ['台灣', '臺灣'], ['台北', '臺北'], ['台南', '臺南'], ['高雄', '高雄'],
  ['春夏', '春夏'], ['秋天', '秋天'], ['寒天', '冬天'], ['風', '風'],
  ['花', '花朵'], ['樹', '樹木'], ['山', '高山'], ['海', '大海'],
  ['河', '河流'], ['橋', '橋樑'], ['路', '道路'], ['門', '大門'],
  ['窗仔', '窗戶'], ['桌仔', '桌子'], ['椅仔', '椅子'], ['筆', '鉛筆'],
  ['冊包', '書包'], ['雨傘', '雨傘'], ['鞋仔', '鞋子'], ['衫', '衣服'],
  ['頭', '頭部'], ['目睭', '眼睛'], ['鼻', '鼻子'], ['耳仔', '耳朵'],
  ['手', '雙手'], ['腳', '雙腳'], ['心', '心臟'], ['嘴', '嘴巴'],
];

const HAKKA_FALLBACK_TERMS = [
  ['食飯', '吃飯'], ['承蒙你', '謝謝你'], ['恁早', '早安'], ['正來尞', '再見'],
  ['阿公', '爺爺'], ['阿婆', '奶奶'], ['阿爸', '爸爸'], ['阿姆', '媽媽'],
  ['先生', '老師'], ['朋友', '朋友'], ['學校', '學校'], ['讀書', '讀書'],
  ['歡喜', '開心'], ['天氣', '天氣'], ['落水', '下雨'], ['日頭', '太陽'],
  ['果子', '水果'], ['飯', '白飯'], ['茶', '茶水'], ['水', '開水'],
  ['貓仔', '貓咪'], ['狗仔', '小狗'], ['鳥仔', '小鳥'], ['魚仔', '小魚'],
  ['大', '很大'], ['細', '很小'], ['燒', '很熱'], ['冷', '很冷'],
  ['紅', '紅色'], ['白', '白色'], ['烏', '黑色'], ['青', '綠色'],
  ['朝晨', '早上'], ['暗晡', '晚上'], ['禮拜', '星期'], ['今晡日', '今天'],
  ['天光日', '明天'], ['昨晡日', '昨天'], ['屋下', '家裡'], ['市場', '市場'],
  ['公園', '公園'], ['醫院', '醫院'], ['書店', '書店'], ['火車', '火車'],
  ['公車', '公車'], ['洗手', '洗手'], ['食水', '喝水'], ['轉屋下', '回家'],
  ['出來', '出來'], ['起來', '起床'], ['睡目', '睡覺'], ['寫字', '寫字'],
  ['看書', '看書'], ['聽', '聆聽'], ['講話', '說話'], ['行路', '走路'],
  ['跳舞', '跳舞'], ['唱歌', '唱歌'], ['臺灣', '臺灣'], ['風', '風'],
  ['花', '花朵'], ['樹', '樹木'], ['山', '高山'], ['海', '大海'],
  ['河', '河流'], ['橋', '橋樑'], ['路', '道路'], ['門', '大門'],
  ['桌仔', '桌子'], ['凳仔', '椅子'], ['筆', '鉛筆'], ['書包', '書包'],
  ['遮仔', '雨傘'], ['鞋仔', '鞋子'], ['衫', '衣服'], ['頭那', '頭部'],
  ['目珠', '眼睛'], ['鼻公', '鼻子'], ['耳公', '耳朵'], ['手', '雙手'],
  ['腳', '雙腳'], ['心', '心臟'], ['嘴', '嘴巴'], ['阿哥', '哥哥'],
  ['阿姊', '姊姊'], ['老弟', '弟弟'], ['老妹', '妹妹'], ['叔公', '叔公'],
];

const sutianCache = new Map(); // term -> { mp3Url, meaning, suId } | null
const hakkaCache = new Map();  // term -> { mp3Url, meaning, id } | null

async function lookupMinnan(term) {
  if (sutianCache.has(term)) return sutianCache.get(term);
  try {
    const searchUrl = `https://sutian.moe.edu.tw/zh-hant/tshiau/?lui=tai_su&tsha=${encodeURIComponent(term)}`;
    const rs = await fetchWithTimeout(searchUrl, 12000, 2);
    if (!rs.ok) { sutianCache.set(term, null); return null; }
    const hs = await rs.text();
    const m = hs.match(/\/zh-hant\/su\/(\d+)\//);
    if (!m) { sutianCache.set(term, null); return null; }
    const suId = m[1];
    const entryUrl = `https://sutian.moe.edu.tw/zh-hant/su/${suId}/`;
    const re = await fetchWithTimeout(entryUrl, 12000, 2);
    if (!re.ok) { sutianCache.set(term, null); return null; }
    const he = await re.text();
    const am = he.match(/data-src="(\/media\/senn\/mp3\/imtong\/subak\/\d+\/\d+\.mp3)"/);
    if (!am) { sutianCache.set(term, null); return null; }

    // Try to fetch clean Chinese gloss from moedict
    let gloss = '';
    try {
      const rm = await fetchWithTimeout(`https://www.moedict.tw/t/${encodeURIComponent(term)}.json`, 8000, 1);
      if (rm.ok) {
        const jm = await rm.json();
        const def = jm?.h?.[0]?.d?.[0]?.f || '';
        gloss = def.replace(/`/g, '').replace(/~/g, '').replace(/[。；].*$/, '').trim().slice(0, 16);
      }
    } catch { /* optional */ }

    const info = { mp3Url: `https://sutian.moe.edu.tw${am[1]}`, suId, gloss };
    sutianCache.set(term, info);
    return info;
  } catch {
    sutianCache.set(term, null);
    return null;
  }
}

async function lookupHakka(term) {
  if (hakkaCache.has(term)) return hakkaCache.get(term);
  try {
    const rm = await fetchWithTimeout(`https://www.moedict.tw/h/${encodeURIComponent(term)}.json`, 10000, 2);
    if (!rm.ok) { hakkaCache.set(term, null); return null; }
    const jm = await rm.json();
    const id = jm?.h?.[0]?.['='];
    if (!id) { hakkaCache.set(term, null); return null; }
    const def = jm?.h?.[0]?.d?.[0]?.f || '';
    const gloss = def.replace(/`/g, '').replace(/~/g, '').replace(/[。；].*$/, '').trim().slice(0, 16);

    const rh = await fetchWithTimeout(`https://hakkadict.moe.edu.tw/search_result?id=${id}`, 12000, 3);
    if (!rh.ok) { hakkaCache.set(term, null); return null; }
    const th = await rh.text();
    const calls = [...th.matchAll(/playAudio\('([^']+)'\)/g)].map((m) => m[1]);
    if (calls.length === 0) { hakkaCache.set(term, null); return null; }
    // Prefer Sixian (-1-1) primary pronunciation
    const chosen = calls.find((c) => c.endsWith('-1-1')) || calls[0];
    const file = /\.(mp3|wav)$/i.test(chosen) ? chosen : `${chosen}.mp3`;
    const info = { mp3Url: `https://hakkadict.moe.edu.tw/static/audio/${file}`, id, gloss };
    hakkaCache.set(term, info);
    return info;
  } catch {
    hakkaCache.set(term, null);
    return null;
  }
}

async function downloadMp3(url, destPath) {
  if (fs.existsSync(destPath)) {
    const buf = fs.readFileSync(destPath);
    if (isValidMp3(buf)) return buf.length;
  }
  try {
    const res = await fetchWithTimeout(url, 12000, 3);
    if (!res.ok) return 0;
    const buf = Buffer.from(await res.arrayBuffer());
    if (!isValidMp3(buf)) return 0;
    fs.mkdirSync(path.dirname(destPath), { recursive: true });
    fs.writeFileSync(destPath, buf);
    return buf.length;
  } catch {
    return 0;
  }
}

async function runPool(items, concurrency, worker) {
  let idx = 0;
  const workers = Array.from({ length: concurrency }, async () => {
    while (idx < items.length) {
      const current = idx++;
      await worker(items[current], current);
    }
  });
  await Promise.all(workers);
}

// Build lesson map
const lessonMap = new Map();
for (const lf of walkJson(LESSONS_DIR)) {
  if (!lf.endsWith('/minnan.json') && !lf.endsWith('/hakka.json')) continue;
  const d = JSON.parse(fs.readFileSync(lf, 'utf8'));
  for (const l of d.lessons || []) {
    if (l.stageId) lessonMap.set(l.stageId, l);
  }
}

async function processLanguage(lang, fallbackTerms, concurrency) {
  const stages = [];
  for (const pf of walkJson(PACKS_DIR)) {
    if (!pf.endsWith(`/${lang}.json`)) continue;
    const p = JSON.parse(fs.readFileSync(pf, 'utf8'));
    for (const st of p.stages || []) {
      stages.push({ stage: st, lesson: lessonMap.get(st.id), grade: p.grade, sem: p.semester });
    }
  }

  console.log(`[${lang}] Collecting audio for ${stages.length} stages (concurrency=${concurrency})...`);
  const results = {};
  let fallbackCursor = 0;
  const usedTermsGlobally = new Map(); // term -> { file, bytes, gloss, sourceUrl }
  let totalBytes = 0;
  let stagesComplete = 0;

  // Build unique fallback pool for stages that need extra terms
  await runPool(stages, concurrency, async ({ stage }) => {
    const lesson = lessonMap.get(stage.id);
    const candidates = extractCandidates(stage, lesson);
    const picked = [];
    const lookupFn = lang === 'minnan' ? lookupMinnan : lookupHakka;

    // Try stage candidates first (up to 10 candidates)
    for (const cand of candidates.slice(0, 10)) {
      if (picked.length >= 2) break;
      const existing = usedTermsGlobally.get(cand.term);
      if (existing) {
        if (!picked.some((x) => x.term === cand.term)) {
          picked.push({ term: cand.term, ...existing, meaningHint: cand.meaningHint || existing.gloss });
        }
        continue;
      }
      const info = await lookupFn(cand.term);
      if (!info) continue;
      const slug = `${lang}-${info.suId || info.id}`;
      const relFile = `audio/${lang}/${slug}.mp3`;
      const absFile = path.join(AUDIO_ROOT, lang, `${slug}.mp3`);
      const bytes = await downloadMp3(info.mp3Url, absFile);
      if (bytes > 1024) {
        const entry = { file: relFile, bytes, gloss: info.gloss || cand.meaningHint || cand.term, sourceUrl: info.mp3Url };
        usedTermsGlobally.set(cand.term, entry);
        totalBytes += bytes;
        picked.push({ term: cand.term, ...entry, meaningHint: cand.meaningHint || entry.gloss });
      }
    }

    // Fill from verified fallback terms if fewer than 2
    let safety = 0;
    while (picked.length < 2 && safety < fallbackTerms.length) {
      const [ft, fm] = fallbackTerms[(fallbackCursor++) % fallbackTerms.length];
      safety++;
      if (picked.some((x) => x.term === ft)) continue;
      const existing = usedTermsGlobally.get(ft);
      if (existing) {
        picked.push({ term: ft, ...existing, meaningHint: fm });
        continue;
      }
      const info = await lookupFn(ft);
      if (!info) continue;
      const slug = `${lang}-${info.suId || info.id}`;
      const relFile = `audio/${lang}/${slug}.mp3`;
      const absFile = path.join(AUDIO_ROOT, lang, `${slug}.mp3`);
      const bytes = await downloadMp3(info.mp3Url, absFile);
      if (bytes > 1024) {
        const entry = { file: relFile, bytes, gloss: fm || info.gloss || ft, sourceUrl: info.mp3Url };
        usedTermsGlobally.set(ft, entry);
        totalBytes += bytes;
        picked.push({ term: ft, ...entry, meaningHint: fm });
      }
    }

    if (picked.length >= 2) stagesComplete++;
    results[stage.id] = picked;
    if (Object.keys(results).length % 10 === 0) {
      console.log(`  [${lang}] ${Object.keys(results).length}/${stages.length} stages processed (${usedTermsGlobally.size} unique files, ${(totalBytes / 1024).toFixed(1)} KB)`);
    }
  });

  console.log(`[${lang}] Done: ${stagesComplete}/${stages.length} stages have >=2 real MP3s, ${usedTermsGlobally.size} unique files, ${(totalBytes / 1024).toFixed(1)} KB`);
  return { results, uniqueFiles: usedTermsGlobally.size, totalBytes, stagesComplete, totalStages: stages.length };
}

async function main() {
  const minnan = await processLanguage('minnan', MINNAN_FALLBACK_TERMS, 4);
  const hakka = await processLanguage('hakka', HAKKA_FALLBACK_TERMS, 2);

  const manifest = {
    generatedAt: new Date().toISOString(),
    minnan: minnan.results,
    hakka: hakka.results,
    stats: {
      minnan: { stagesComplete: minnan.stagesComplete, totalStages: minnan.totalStages, uniqueFiles: minnan.uniqueFiles, totalKB: Number((minnan.totalBytes / 1024).toFixed(1)) },
      hakka: { stagesComplete: hakka.stagesComplete, totalStages: hakka.totalStages, uniqueFiles: hakka.uniqueFiles, totalKB: Number((hakka.totalBytes / 1024).toFixed(1)) },
    },
  };
  fs.writeFileSync(MANIFEST_PATH, JSON.stringify(manifest, null, 2) + '\n', 'utf8');
  console.log('Manifest written to', MANIFEST_PATH);
  console.log(JSON.stringify(manifest.stats, null, 2));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
