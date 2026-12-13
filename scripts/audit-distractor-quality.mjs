#!/usr/bin/env node
/**
 * EduQuiz Play 防猜題品質稽核與盲猜基準測試腳本
 *
 * 用法：
 *   node scripts/audit-distractor-quality.mjs --report --blind-guess
 *   node scripts/audit-distractor-quality.mjs --strict-p0
 *   node scripts/audit-distractor-quality.mjs --strict
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PACKS_DIR = path.resolve(__dirname, '../src/data/curriculum/packs');

const args = new Set(process.argv.slice(2));
const FLAG_REPORT = args.has('--report') || args.size === 0;
const FLAG_BLIND = args.has('--blind-guess') || args.size === 0;
const FLAG_STRICT_P0 = args.has('--strict-p0');
const FLAG_STRICT = args.has('--strict');

// 負面／極端詞彙（用於 F2 語氣不對稱與盲猜評分）
const NEGATIVE_EXTREME_RE =
  /(永遠不|完全不|絕對不|從來不|從此不再|故意|嘲笑|打同學|揍|摔門|大吼大叫|亂丟|砸爛|撕破|偷看|作弊|報復|不管|不理會|不刷牙|不睡覺|不寫作業|逃避現實|放棄所有|一無是處|隨便亂|全部丟|趕走|欺負|罵人|撒謊|說謊|搶走|破壞|弄髒|踢倒|推倒|不洗澡|都不洗|全都不|永遠只|只剩一種|毫無作用|完全沒有用|根本不需要|直接丟水溝|丟進垃圾桶)/;

// 荒謬搞笑黑名單（用於 F4 與盲猜評分）
const ABSURD_RE =
  /(飛向月球|去月球|外星人|南極買冰塊|鋪設冰塊|360\s*度(?:轉身|翻滾|旋轉跳)|路邊野貓|跟貓咪|一萬年|一百萬年|一億年|恐龍一起|無人深海底|傾倒大型建築廢土|把國界海岸全部築起高牆|倒立寫|跳起來翻跟斗|變成超人|魔法棒|咒語變出|吃掉課本|把書燒掉|把電腦砸|把手機丟海裡|太陽從西邊出來|地球是方的|把老師鎖在門外)/;

// 合理字面出現題型白名單（如大小寫字母轉換、注音／部首指稱原字）
const PROMPT_LEAK_ALLOW_RE =
  /(把大寫字母|把小寫字母|換成小寫|換成大寫|國字「|字母「|部首|筆畫|共有幾畫|發什麼音|讀音是|注音是|拼讀|算式|等於多少|共有幾|剩下幾|現在有幾)/;

function norm(str) {
  return String(str ?? '').trim().toLowerCase();
}

function getOptionFormat(opt) {
  const s = opt.trim();
  if (/^[A-Za-z0-9\s.,!?'"/-]+$/.test(s)) return 'latin';
  if (/《[^》]+》/.test(s)) return 'book_title';
  if (/[A-Za-z]{2,}/.test(s) && /[\u4e00-\u9fff]/.test(s)) return 'mixed_en_zh';
  return 'zh';
}

function hasUniqueStructure(opt, others) {
  const checks = [
    (s) => /（[^（）]{3,}）/.test(s),
    (s) => /──|——/.test(s),
    (s) => (s.match(/、/g) || []).length >= 2,
  ];
  for (const fn of checks) {
    if (fn(opt) && !others.some(fn)) return true;
  }
  return false;
}

function containsWholeToken(haystack, needle) {
  const h = norm(haystack);
  const n = norm(needle);
  if (!h || !n || n.length < 2) return false;
  if (/^[a-z0-9\s'.,!?-]+$/i.test(n)) {
    const escaped = n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return new RegExp(`(^|[^a-z0-9])${escaped}($|[^a-z0-9])`, 'i').test(h);
  }
  return h.includes(n);
}

/**
 * 評估單題是否命中 F1–F10 防猜規則
 */
function auditQuestion(q, subjectId) {
  const flags = [];
  const options = Array.isArray(q.options) ? q.options.map((o) => String(o ?? '').trim()) : [];
  if (options.length !== 4 || q.answerIndex < 0 || q.answerIndex > 3) return flags;

  const ans = options[q.answerIndex];
  const others = options.filter((_, i) => i !== q.answerIndex);
  const otherAvg = others.reduce((s, o) => s + o.length, 0) / 3;

  // F1: 字數倍率（非數學題）
  if (subjectId !== 'math' && ans.length >= otherAvg * 1.4 && ans.length - otherAvg >= 6) {
    flags.push('F1_LENGTH_RATIO');
  }

  // F2: 語氣不對稱（正解無負面極端詞，但 >= 2 錯選項含負面極端詞）
  const ansNeg = NEGATIVE_EXTREME_RE.test(ans);
  const otherNegCount = others.filter((o) => NEGATIVE_EXTREME_RE.test(o)).length;
  if (!ansNeg && otherNegCount >= 2) {
    flags.push('F2_TONE_ASYMMETRY');
  }

  // F3: 正解獨有括號／破折號／雙頓號結構
  if (hasUniqueStructure(ans, others)) {
    flags.push('F3_STRUCTURAL_UNIQUE');
  }

  // F4: 錯選項命中荒謬搞笑黑名單
  if (others.some((o) => ABSURD_RE.test(o))) {
    flags.push('F4_ABSURD_DISTRACTOR');
  }

  // F5: 格式獨佔（純中文／英數混排／書名號）
  const ansFmt = getOptionFormat(ans);
  const otherFmts = others.map(getOptionFormat);
  if (otherFmts.every((f) => f === otherFmts[0]) && ansFmt !== otherFmts[0]) {
    flags.push('F5_FORMAT_MISMATCH');
  }

  // F6: 非聽力題之 speechText 獨佔包含正解原字且不等於 prompt
  const sp = String(q.speechText ?? '').trim();
  if (
    !q.isListeningQuestion &&
    sp &&
    norm(sp) !== norm(q.prompt) &&
    containsWholeToken(sp, ans) &&
    !others.some((o) => containsWholeToken(sp, o))
  ) {
    flags.push('F6_SPEECH_LEAK');
  }

  // F7: hint 獨佔包含正解原字
  const hint = String(q.hint ?? '').trim();
  if (
    hint &&
    containsWholeToken(hint, ans) &&
    !others.some((o) => containsWholeToken(hint, o))
  ) {
    flags.push('F7_HINT_LEAK');
  }

  // F8: prompt 獨佔包含正解原字（排除數學已知數值、①～④ 實驗列舉與合理字形白名單）
  const prompt = String(q.prompt ?? '').trim();
  if (
    subjectId !== 'math' &&
    prompt &&
    !PROMPT_LEAK_ALLOW_RE.test(prompt) &&
    !(prompt.includes('①') && prompt.includes('②') && prompt.includes('③')) &&
    ans.length >= 2 &&
    containsWholeToken(prompt, ans) &&
    !others.some((o) => containsWholeToken(prompt, o))
  ) {
    flags.push('F8_PROMPT_LEAK');
  }

  // F9: 題幹截斷標題（ · 」）
  if (prompt.includes(' · 」')) {
    flags.push('F9_TRUNCATED_TITLE');
  }

  return flags;
}

/**
 * 不看題幹盲猜評分器：僅憑四個選項的表面特徵給分，挑選最高分選項（平手取第一個）
 */
function blindGuessIndex(options, subjectId) {
  const lens = options.map((o) => o.trim().length);
  const avgLen = lens.reduce((a, b) => a + b, 0) / lens.length;
  const fmts = options.map(getOptionFormat);

  const scores = options.map((opt, idx) => {
    let score = 0;
    const s = opt.trim();
    const others = options.filter((_, i) => i !== idx);

    // 1. 負面／極端詞懲罰
    if (NEGATIVE_EXTREME_RE.test(s)) score -= 4.0;

    // 2. 荒謬詞懲罰
    if (ABSURD_RE.test(s)) score -= 6.0;

    // 3. 顯著偏長加分（非數學）
    if (subjectId !== 'math') {
      if (s.length >= avgLen * 1.25 && s.length - avgLen >= 3) score += 2.2;
      else if (s.length > avgLen) score += 0.6;
    }

    // 4. 獨有括號／破折號／列舉結構加分
    if (hasUniqueStructure(s, others)) score += 2.5;

    // 5. 獨有格式加分（如唯一英數混排）
    const otherFmts = fmts.filter((_, i) => i !== idx);
    if (otherFmts.every((f) => f === otherFmts[0]) && fmts[idx] !== otherFmts[0]) {
      score += 1.5;
    }

    return score;
  });

  // 若四個選項同分，代表無法靠特徵猜測，計為均勻期望 0.25 命中（用確定性 index 0 模擬隨機）
  const maxScore = Math.max(...scores);
  const topIndices = scores
    .map((sc, i) => (sc === maxScore ? i : -1))
    .filter((i) => i >= 0);

  return {
    predicted: topIndices[0],
    tieCount: topIndices.length,
    topIndices,
  };
}

function walkPacks(dir, list = []) {
  for (const ent of fs.readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
    const full = path.join(dir, ent.name);
    if (ent.isDirectory()) walkPacks(full, list);
    else if (ent.name.endsWith('.json')) list.push(full);
  }
  return list;
}

const files = walkPacks(PACKS_DIR);
let totalQuestions = 0;
let blindHitsExpected = 0;
const ruleCounts = {};
const bySubject = {};
const p0List = [];

for (const file of files) {
  const subjectId = path.basename(file, '.json');
  if (!bySubject[subjectId]) {
    bySubject[subjectId] = { total: 0, blindHits: 0, p0: 0, p1: 0, flagged: 0 };
  }
  const data = JSON.parse(fs.readFileSync(file, 'utf8'));
  for (const stage of data.stages || []) {
    for (const q of stage.questions || []) {
      totalQuestions++;
      bySubject[subjectId].total++;

      const flags = auditQuestion(q, subjectId);
      for (const f of flags) {
        ruleCounts[f] = (ruleCounts[f] || 0) + 1;
      }

      const isP0 =
        flags.includes('F6_SPEECH_LEAK') ||
        flags.includes('F7_HINT_LEAK') ||
        flags.includes('F8_PROMPT_LEAK') ||
        flags.includes('F9_TRUNCATED_TITLE') ||
        flags.length >= 2;

      if (flags.length > 0) {
        bySubject[subjectId].flagged++;
        if (isP0) {
          bySubject[subjectId].p0++;
          p0List.push({ file: path.relative(PACKS_DIR, file), id: q.id, flags });
        } else {
          bySubject[subjectId].p1++;
        }
      }

      const bg = blindGuessIndex(q.options || [], subjectId);
      const hitProb = bg.topIndices.includes(q.answerIndex) ? 1 / bg.tieCount : 0;
      blindHitsExpected += hitProb;
      bySubject[subjectId].blindHits += hitProb;
    }
  }
}

const overallBlindRate = (blindHitsExpected / Math.max(1, totalQuestions)) * 100;
const p0SystemCount =
  (ruleCounts.F6_SPEECH_LEAK || 0) +
  (ruleCounts.F7_HINT_LEAK || 0) +
  (ruleCounts.F8_PROMPT_LEAK || 0) +
  (ruleCounts.F9_TRUNCATED_TITLE || 0);

if (FLAG_REPORT || FLAG_BLIND) {
  console.log(`\n=== EduQuiz Play 防猜題品質稽核報表（共 ${files.length} 份題庫包 / ${totalQuestions} 題） ===`);
  console.log(`全題庫不看題幹盲猜期望正確率：${overallBlindRate.toFixed(1)}%（目標 ≤ 28.0%，隨機基準 25.0%）`);
  console.log('\n--- 規則違規統計 ---');
  for (const key of [
    'F6_SPEECH_LEAK',
    'F7_HINT_LEAK',
    'F8_PROMPT_LEAK',
    'F9_TRUNCATED_TITLE',
    'F1_LENGTH_RATIO',
    'F2_TONE_ASYMMETRY',
    'F3_STRUCTURAL_UNIQUE',
    'F4_ABSURD_DISTRACTOR',
    'F5_FORMAT_MISMATCH',
  ]) {
    console.log(`  ${key.padEnd(24)}: ${ruleCounts[key] || 0}`);
  }
  console.log('\n--- 12 科分科盲猜正確率與違規摘要 ---');
  const sortedSubjs = Object.entries(bySubject).sort(
    (a, b) => b[1].blindHits / b[1].total - a[1].blindHits / a[1].total,
  );
  for (const [subj, st] of sortedSubjs) {
    const rate = (st.blindHits / Math.max(1, st.total)) * 100;
    const mark = rate <= 30.0 ? '✓' : '✗';
    console.log(
      `  ${mark} ${subj.padEnd(13)} | 盲猜 ${rate.toFixed(1).padStart(5)}% | 總題數 ${String(st.total).padStart(4)} | P0 ${String(st.p0).padStart(3)} | P1 ${String(st.p1).padStart(3)}`,
    );
  }
}

if (FLAG_STRICT_P0 && p0SystemCount > 0) {
  console.error(
    `\n❌ 防猜守門（--strict-p0）未通過：尚有 ${p0SystemCount} 筆 P0 系統洩題／截斷標題違規！`,
  );
  process.exit(1);
}

if (FLAG_STRICT) {
  const overSubjs = Object.entries(bySubject).filter(
    ([, st]) => (st.blindHits / Math.max(1, st.total)) * 100 > 30.0,
  );
  if (p0SystemCount > 0 || overallBlindRate > 28.0 || overSubjs.length > 0) {
    console.error(
      `\n❌ 防猜守門（--strict）未通過：P0=${p0SystemCount}，全站盲猜=${overallBlindRate.toFixed(1)}%（門檻 ≤28%），超標科目=${overSubjs.map(([s]) => s).join(', ') || '無'}`,
    );
    process.exit(1);
  }
  console.log('\n✅ 防猜守門（--strict）全數通過！');
}
