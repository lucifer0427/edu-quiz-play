import fs from 'node:fs';
import path from 'node:path';
import { HOLLOW_QUESTION_PATTERNS } from './purge-hollow-questions.mjs';

const ROOT = process.cwd();
const PACKS_DIR = path.join(ROOT, 'src', 'data', 'curriculum', 'packs');
const LESSONS_DIR = path.join(ROOT, 'src', 'data', 'curriculum', 'lessons');

const FORBIDDEN_TOKENS = ['NaN', 'Infinity', 'undefined', 'null', 'TODO', '\uFFFD'];
const NEG_PROMPT_RE =
  /(不正確|錯誤|不是|最應該避免|不恰當|違背|不符合|最容易造成理解錯誤|哪一個說法其實是錯誤|不應該|不可以|不可)/;
const POS_PROMPT_RE = /(最正確|最值得|最符合|最能|最有效|最恰當|正確示範)/;
const TEMP_CONTEXT_RE = /(?:零下|氣溫|溫度|攝氏|℃|°C)/;
const DIV_REMAINDER_RE =
  /(\d+)\s*÷\s*(\d+)\s*(?:=|＝)\s*(\d+)\s*(?:⋯|\.{3}|…|餘)\s*(\d+)/g;
const PERCENT_EQ_RE =
  /(\d+(?:\.\d+)?)\s*÷\s*(\d+(?:\.\d+)?)(?:\s*[×*]\s*100%?)?\s*(?:=|＝)\s*(\d+(?:\.\d+)?)%/g;
const FRAC100_RE =
  /(\d+(?:\.\d+)?)\s*÷\s*(\d+(?:\.\d+)?)\s*(?:=|＝)\s*(\d+(?:\.\d+)?)\s*\/\s*100/g;
const CHAINED_EQ_RE =
  /(?:^|[，。、；：（）「」『』\n])(\d+(?:\.\d+)?)\s*([+\-×÷])\s*(\d+(?:\.\d+)?)\s*(?:=|＝)\s*(\d+(?:\.\d+)?)\s*([+\-×÷])\s*(\d+(?:\.\d+)?)\s*(?:=|＝)/g;
const QUANTIFIER_RE = /下面([二三四五六七八九十兩\d]+)[種個項條張]/;
const CIRCLED_NUMS = ['①', '②', '③', '④', '⑤', '⑥', '⑦', '⑧', '⑨', '⑩'];
const CN_NUM_MAP = {
  二: 2,
  兩: 2,
  三: 3,
  四: 4,
  五: 5,
  六: 6,
  七: 7,
  八: 8,
  九: 9,
  十: 10,
};
const KNOWN_TYPOS = [
  ['大復眼', '大複眼'],
  ['一昧', '一味'],
  ['帳蓬', '帳篷'],
  ['渡假', '度假'],
  ['値日生', '值日生'],
  ['全力心挺', '全心力挺'],
  ['團結和作樂無', '團結合作樂無窮'],
  ['却', '卻'],
];

const stagePromptSeen = new Map();
function normAccuracyPrompt(s) {
  return String(s ?? '')
    .trim()
    .toLowerCase()
    .replace(/[\s，。？！、；：「」『』（）()《》〈〉,.?!;:'"~～—─…]/g, '');
}
const EDITORIAL_LEAK_RE = /(?:架構表|進度表作|進度表誤植|進度總表|課程架構表|未擷取文字)/;
const OUTDATED_AGENCY_RE = /農委會/;
const NON_TW_TERM_RE = /(?:水里(?!鄉)|網絡|小學生守則)/;
// 常見專屬簡體字（嚴格排除繁體共用字）
const SIMPLIFIED_CHAR_RE =
  /[双学点东进隐为体国发实对关时这们经动过还样机现种当从头开问声车书电马鱼鸟龙鸡风飞饭饮馆岁气门间闻铁银铜钱锅钟乐习买亚产亲亿仅优会伟传伤伦侦侧侨俭债倾储儿兑党兰兴养兽写军农决况冻净减凑凭凯击凿刘则刚创删剂剑剧劝办务励劲劳势勋区医华协单卖卫厂厅历厉压厌厕厢厦厨县参变叙叠号叹吓吗吨听启呐呕员呛呜哑哗响唤啮啸喷丢内摆径]/;

function findUnbalancedPunctuation(str) {
  const pairs = [
    ['「', '」'],
    ['『', '』'],
    ['（', '）'],
    ['(', ')'],
  ];
  const issues = [];
  for (const [open, close] of pairs) {
    let bal = 0;
    for (const ch of String(str ?? '')) {
      if (ch === open) bal += 1;
      else if (ch === close) {
        bal -= 1;
        if (bal < 0) {
          issues.push(`${open}${close}`);
          bal = 0;
        }
      }
    }
    if (bal > 0) issues.push(`${open}${close}`);
  }
  return [...new Set(issues)];
}

function findJsonDuplicateKeys(raw) {
  const dups = [];
  const stack = [];
  let i = 0;
  const n = raw.length;
  while (i < n) {
    const c = raw[i];
    if (c === '"') {
      let j = i + 1;
      while (j < n && raw[j] !== '"') {
        if (raw[j] === '\\') j += 1;
        j += 1;
      }
      const str = raw.slice(i + 1, j);
      let k = j + 1;
      while (k < n && /\s/.test(raw[k])) k += 1;
      if (raw[k] === ':' && stack.length > 0 && stack[stack.length - 1].type === 'obj') {
        const keys = stack[stack.length - 1].keys;
        if (keys.has(str)) dups.push(str);
        keys.add(str);
      }
      i = j + 1;
      continue;
    }
    if (c === '{') stack.push({ type: 'obj', keys: new Set() });
    else if (c === '[') stack.push({ type: 'arr' });
    else if (c === '}' || c === ']') stack.pop();
    i += 1;
  }
  return dups;
}

function evalBinaryOp(a, op, b) {
  if (op === '+') return a + b;
  if (op === '-') return a - b;
  if (op === '×') return a * b;
  if (op === '÷' && b !== 0) return a / b;
  return NaN;
}

function walkJsonFiles(dir) {
  if (!fs.existsSync(dir)) return [];
  const results = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...walkJsonFiles(full));
    } else if (entry.isFile() && entry.name.endsWith('.json')) {
      results.push(full);
    }
  }
  return results.sort();
}

function evalSimpleMath(prompt) {
  const m = prompt.match(
    /^\s*(\d+(?:\.\d+)?)\s*([+\-×÷*/])\s*(\d+(?:\.\d+)?)\s*=\s*[?？]\s*$/,
  );
  if (!m) return null;
  const a = parseFloat(m[1]);
  const op = m[2];
  const b = parseFloat(m[3]);
  if (op === '+') return Math.round((a + b) * 1e6) / 1e6;
  if (op === '-') return Math.round((a - b) * 1e6) / 1e6;
  if (op === '×' || op === '*') return Math.round(a * b * 1e6) / 1e6;
  if ((op === '÷' || op === '/') && b !== 0) {
    return Math.round((a / b) * 1e6) / 1e6;
  }
  return null;
}

const errors = [];
const seenQuestionIds = new Set();
let totalQuestions = 0;
let totalWarmups = 0;
let hollowQuestions = 0;

for (const file of walkJsonFiles(PACKS_DIR)) {
  const rel = path.relative(ROOT, file).replace(/\\/g, '/');
  const raw = fs.readFileSync(file, 'utf8');
  for (const dupKey of findJsonDuplicateKeys(raw)) {
    errors.push(`JSON 物件含重複鍵「${dupKey}」：${rel}`);
  }
  const pack = JSON.parse(raw);

  for (const stage of pack.stages || []) {
    const stageHeader = `${stage.title || ''}\n${stage.description || ''}`;
    if (EDITORIAL_LEAK_RE.test(stageHeader)) {
      errors.push(`關卡標題或簡介外洩內部編輯備註：${rel} (${stage.id})`);
    }
    for (const [wrong, right] of KNOWN_TYPOS) {
      if (stageHeader.includes(wrong)) {
        errors.push(`關卡標題或簡介含已知錯別字「${wrong}」（應為「${right}」）：${rel} (${stage.id})`);
      }
    }
    const questions = stage.questions || [];
    if (!stage.generatorId && !stage.isDynamicMath && questions.length < 8) {
      errors.push(
        `靜態關卡題數不足 8 題（僅 ${questions.length} 題）：${rel} (${stage.id})`,
      );
    }
    for (const q of questions) {
      totalQuestions += 1;
      const qid = typeof q.id === 'string' ? q.id.trim() : '';
      if (!qid) {
        errors.push(`題目缺少 id：${rel} (${stage.id})`);
      } else if (seenQuestionIds.has(qid)) {
        errors.push(`題目 id 重複：${qid}（${rel}）`);
      } else {
        seenQuestionIds.add(qid);
      }

      const opts = Array.isArray(q.options)
        ? q.options.map((o) => String(o).trim())
        : [];
      const ansIdx = q.answerIndex;

      if (
        opts.length !== 4 ||
        opts.some((o) => !o) ||
        new Set(opts).size !== 4 ||
        !Number.isInteger(ansIdx) ||
        ansIdx < 0 ||
        ansIdx >= opts.length
      ) {
        errors.push(`選項重複／缺漏或 answerIndex 異常：${rel} (${q.id})`);
        continue;
      }

      const ans = opts[ansIdx];
      const prompt = String(q.prompt || '').trim();
      const explanation = String(q.explanation || '').trim();
      const hint = String(q.hint || '').trim();

      if (!prompt || !explanation || !hint) {
        errors.push(`題目缺少必要欄位（prompt／explanation／hint）：${rel} (${q.id})`);
      }

      if (
        prompt.includes('**') ||
        explanation.includes('**') ||
        hint.includes('**') ||
        opts.some((o) => o.includes('**'))
      ) {
        errors.push(`題目內容含未解析 Markdown（**）：${rel} (${q.id})`);
      }

      if (HOLLOW_QUESTION_PATTERNS.some((re) => re.test(prompt))) {
        hollowQuestions += 1;
        errors.push(`命中空泛樣板題：${rel} (${q.id}) -> ${prompt.slice(0, 40)}`);
      }

      // 1. Forbidden tokens or placeholder options
      for (const opt of opts) {
        if (/^其他選項\s*\d+$/.test(opt)) {
          errors.push(`出現佔位選項「${opt}」：${rel} (${q.id})`);
        }
        for (const tok of FORBIDDEN_TOKENS) {
          if (opt.includes(tok)) {
            errors.push(`選項含非法字串「${tok}」：${rel} (${q.id})`);
          }
        }
      }
      for (const tok of FORBIDDEN_TOKENS) {
        if (
          prompt.includes(tok) ||
          explanation.includes(tok) ||
          hint.includes(tok)
        ) {
          errors.push(`題幹／解析／提示含非法字串「${tok}」：${rel} (${q.id})`);
        }
      }

      // 2. Explicit answer quote in explanation must match options[answerIndex]
      const explicitMatch = explanation.match(
        /(?:正確答案(?:為|是)|正解(?:為|是)|答案(?:為|是)|應選|正確的是)[「]([^」]+)[」]/,
      );
      if (explicitMatch) {
        const quoted = explicitMatch[1].trim();
        if (quoted !== ans && opts.includes(quoted)) {
          errors.push(
            `解析明確指出「${quoted}」但 answerIndex 指向「${ans}」：${rel} (${q.id})`,
          );
        }
      }

      // 3. Direct arithmetic equation evaluation
      const computed = evalSimpleMath(prompt);
      if (computed !== null) {
        const ansNum = parseFloat(ans.replace(/,/g, ''));
        if (!Number.isNaN(ansNum) && Math.abs(ansNum - computed) > 1e-4) {
          errors.push(
            `算式驗算不符（${prompt} 應為 ${computed}，標註為 ${ans}）：${rel} (${q.id})`,
          );
        }
      }

      // 4. Negation polarity sanity check
      if (NEG_PROMPT_RE.test(prompt) && !POS_PROMPT_RE.test(prompt)) {
        if (/^(?:正確|最能幫助|我能做到)/.test(ans)) {
          errors.push(
            `反向提問但正解疑似正向描述（「${ans}」）：${rel} (${q.id})`,
          );
        }
      }

      // 5. Elementary math (G1-G6) red-line checks
      if (pack.subjectId === 'math') {
        const mathCombined = `${prompt}\n${explanation}\n${opts.join('\n')}`;
        const isTemp = TEMP_CONTEXT_RE.test(mathCombined);
        if (!isTemp) {
          if (
            /(?:＝|=)\s*-\d+/.test(prompt) ||
            /(?:＝|=)\s*-\d+/.test(explanation) ||
            opts.some((o) => /(?:^|\s)-\d+\s*(?:＋|\+|－|-|＝|=)/.test(o))
          ) {
            errors.push(`國小數學題含超綱負數算式：${rel} (${q.id})`);
          }
        }

        for (const text of [prompt, explanation]) {
          DIV_REMAINDER_RE.lastIndex = 0;
          let dm;
          while ((dm = DIV_REMAINDER_RE.exec(text)) !== null) {
            const dividend = Number(dm[1]);
            const divisor = Number(dm[2]);
            const quotient = Number(dm[3]);
            const remainder = Number(dm[4]);
            if (
              divisor <= 0 ||
              remainder < 0 ||
              remainder >= divisor ||
              quotient * divisor + remainder !== dividend
            ) {
              errors.push(`除法餘數算式錯誤（「${dm[0]}」）：${rel} (${q.id})`);
            }
          }

          PERCENT_EQ_RE.lastIndex = 0;
          let pm;
          while ((pm = PERCENT_EQ_RE.exec(text)) !== null) {
            const numerator = Number(pm[1]);
            const denominator = Number(pm[2]);
            const shownPct = Number(pm[3]);
            if (denominator > 0) {
              const exactPct = (numerator / denominator) * 100;
              if (Math.abs(exactPct - shownPct) > 1e-4) {
                errors.push(
                  `百分率等式含隱性四捨五入誤差（「${pm[0]}」，精確值 ${exactPct}%）：${rel} (${q.id})`,
                );
              }
            }
          }

          FRAC100_RE.lastIndex = 0;
          let fm;
          while ((fm = FRAC100_RE.exec(text)) !== null) {
            const numerator = Number(fm[1]);
            const denominator = Number(fm[2]);
            const shownNum100 = Number(fm[3]);
            if (denominator > 0) {
              const exactNum100 = (numerator / denominator) * 100;
              if (Math.abs(exactNum100 - shownNum100) > 1e-4) {
                errors.push(
                  `百分率分數等式不成立（「${fm[0]}」，精確值 ${exactNum100}/100）：${rel} (${q.id})`,
                );
              }
            }
          }

          CHAINED_EQ_RE.lastIndex = 0;
          let cm;
          while ((cm = CHAINED_EQ_RE.exec(text)) !== null) {
            const lhs = evalBinaryOp(Number(cm[1]), cm[2], Number(cm[3]));
            const rhs = evalBinaryOp(Number(cm[4]), cm[5], Number(cm[6]));
            if (!Number.isNaN(lhs) && !Number.isNaN(rhs) && Math.abs(lhs - rhs) > 1e-4) {
              errors.push(`數學連等式不成立（「${cm[0]}」）：${rel} (${q.id})`);
            }
          }
        }
      }

      // 6. Mandarin character-recognition prompt must not directly leak 1-char answer
      if (
        pack.subjectId === 'mandarin' &&
        ans.length === 1 &&
        /[\u4e00-\u9fff]/.test(ans) &&
        prompt.includes('下列哪一個國字與「')
      ) {
        const mLeak = prompt.match(/下列哪一個國字與「([^」]+)」/);
        if (mLeak && mLeak[1].includes(ans)) {
          errors.push(`國語識字題題幹直接洩漏正解「${ans}」：${rel} (${q.id})`);
        }
      }

      // 7. Quantifier vs circled-number enumeration count
      const qMatch = prompt.match(QUANTIFIER_RE);
      if (qMatch) {
        const rawCount = qMatch[1];
        const expectedCount = CN_NUM_MAP[rawCount] ?? Number(rawCount);
        const presentCircled = CIRCLED_NUMS.filter((sym) => prompt.includes(sym));
        if (
          Number.isInteger(expectedCount) &&
          presentCircled.length >= 2 &&
          presentCircled.length !== expectedCount
        ) {
          errors.push(
            `題幹數量詞（${rawCount}）與列舉項目數（${presentCircled.length}）不符：${rel} (${q.id})`,
          );
        }
      }

      // 8. Known typo / polyphone / Simplified Chinese regression guards
      const speechText = String(q.speechText || '');
      const fullText = `${prompt}\n${explanation}\n${hint}\n${speechText}\n${opts.join('\n')}`;
      for (const [wrong, right] of KNOWN_TYPOS) {
        if (fullText.includes(wrong)) {
          errors.push(`題目含已知錯別字「${wrong}」（應為「${right}」）：${rel} (${q.id})`);
        }
      }
      if (fullText.includes('挑戰、挑選')) {
        errors.push(`題目含已知破音字誤植（挑戰讀作 ㄊㄧㄠ）：${rel} (${q.id})`);
      }
      const simpMatch = fullText.match(SIMPLIFIED_CHAR_RE);
      if (simpMatch) {
        errors.push(`題目夾雜簡體字「${simpMatch[0]}」：${rel} (${q.id})`);
      }
      const nonTwMatch = fullText.match(NON_TW_TERM_RE);
      if (nonTwMatch) {
        errors.push(`題目含非臺灣慣用語或簡體詞「${nonTwMatch[0]}」：${rel} (${q.id})`);
      }
      if (EDITORIAL_LEAK_RE.test(fullText)) {
        errors.push(`題目外洩內部編輯備註：${rel} (${q.id})`);
      }
      if (OUTDATED_AGENCY_RE.test(fullText)) {
        errors.push(`題目使用過時機關名稱「農委會」（應為「農業部」）：${rel} (${q.id})`);
      }
      const promptPunctIssues = findUnbalancedPunctuation(q.prompt);
      if (promptPunctIssues.length > 0) {
        errors.push(`題幹成對標點未閉合（${promptPunctIssues.join('、')}）：${rel} (${q.id})`);
      }
      (q.options || []).forEach((opt, optIdx) => {
        const optPunctIssues = findUnbalancedPunctuation(opt);
        if (optPunctIssues.length > 0) {
          errors.push(`選項 ${optIdx} 成對標點未閉合（${optPunctIssues.join('、')}）：${rel} (${q.id})`);
        }
      });
      const expPunctIssues = findUnbalancedPunctuation(q.explanation);
      if (expPunctIssues.length > 0) {
        errors.push(`解析成對標點未閉合（${expPunctIssues.join('、')}）：${rel} (${q.id})`);
      }
      const dupSuppMatches = String(q.explanation ?? '').match(/（(?:原補充|完整重點)：/g) || [];
      if (dupSuppMatches.length > 1) {
        errors.push(`解析含重複補充區塊（${dupSuppMatches.length} 次）：${rel} (${q.id})`);
      }
      // P0-3 守門：speechLang 標為 en-US 但 speechText 含中文字元
      if (q.speechLang === 'en-US' && /[\u4e00-\u9fff]/.test(String(q.speechText ?? ''))) {
        errors.push(`英語題 speechText 含中文卻錯標 speechLang="en-US"：${rel} (${q.id})`);
      }
      // distractorNotes 完整性守門
      if (q.distractorNotes !== undefined) {
        if (!q.distractorNotes || typeof q.distractorNotes !== 'object' || Array.isArray(q.distractorNotes)) {
          errors.push(`distractorNotes 格式無效：${rel} (${q.id})`);
        } else {
          for (const [key, val] of Object.entries(q.distractorNotes)) {
            if (!['0', '1', '2', '3'].includes(key)) {
              errors.push(`distractorNotes 含非法 key「${key}」：${rel} (${q.id})`);
            } else if (Number(key) === ansIdx) {
              errors.push(`distractorNotes 不可指向正解索引 ${key}：${rel} (${q.id})`);
            }
            const noteStr = String(val ?? '').trim();
            if (noteStr.length < 8) {
              errors.push(`distractorNotes[${key}] 內容過短（<8 字）：${rel} (${q.id})`);
            }
            if (SIMPLIFIED_CHAR_RE.test(noteStr)) {
              errors.push(`distractorNotes[${key}] 夾雜簡體字：${rel} (${q.id})`);
            }
            if (noteStr.includes('undefined') || noteStr.includes('NaN') || noteStr.includes('\uFFFD')) {
              errors.push(`distractorNotes[${key}] 含非法字元或佔位符：${rel} (${q.id})`);
            }
          }
        }
      }
      // audioUrl 與本土語聽力題守門
      const qSubj = q.subjectId || stage.subjectId || pack.subjectId;
      if (q.audioUrl) {
        const rawAudio = String(q.audioUrl).trim();
        if (!/^(https?:|data:|blob:)/.test(rawAudio)) {
          const audioRel = rawAudio.replace(/^\/+/, '');
          const audioPath = path.join(ROOT, 'public', audioRel);
          if (!fs.existsSync(audioPath)) {
            errors.push(`audioUrl 指向不存在的檔案「${rawAudio}」：${rel} (${q.id})`);
          } else {
            const stat = fs.statSync(audioPath);
            if (stat.size <= 1024) {
              errors.push(`audioUrl 音檔過小（${stat.size} bytes ≤ 1024）：${rel} (${q.id})`);
            }
          }
        }
      }
      if ((qSubj === 'minnan' || qSubj === 'hakka') && q.isListeningQuestion === true && !String(q.audioUrl || '').trim()) {
        errors.push(`本土語聽力題缺少真實音檔 audioUrl：${rel} (${q.id})`);
      }
      // P0-1 守門：無讀音限定之「語詞配對練習」開放數字槽含 ≥2 個數字選項
      if (
        String(q.prompt ?? '').includes('語詞配對練習') &&
        !String(q.prompt ?? '').includes('讀音') &&
        /(?:（ ）月|十（ ）|星期（ ）|（ ）個)/.test(String(q.prompt ?? ''))
      ) {
        const numOptCount = (q.options || []).filter((o) =>
          /^[一二三四五六七八九十]$/.test(String(o ?? '').trim()),
        ).length;
        if (numOptCount >= 2) {
          errors.push(`疑似多解數字填字題（未限定讀音且含多個數字選項）：${rel} (${q.id})`);
        }
      }
      // P0-2 守門：題幹問完整通順句子但正解過短（≤ 5 字）且解析存有更長原句（排除成語＋括號解釋）
      if (
        /(?:完整|通順|哪一句|造句|句子)/.test(String(q.prompt ?? '')) &&
        /（(?:完整重點|原補充|完整語意)：/.test(String(q.explanation ?? ''))
      ) {
        const ansText = String(q.options?.[q.answerIndex] ?? '').trim();
        const isIdiomWithParen = String(q.explanation ?? '').includes(`：${ansText}（`);
        if (ansText.length > 0 && ansText.length <= 5 && !isIdiomWithParen) {
          errors.push(`正解疑似被截短為殘缺碎句（${ansText}）：${rel} (${q.id})`);
        }
      }
      // 防倒退守門：選項殘留 (選項 N)、同關重複題目、殘缺機械標點/假名/破句、英語前綴與純英 speechLang
      if (Array.isArray(q.options) && q.options.some((o) => /[（(]\s*選項\s*\d+\s*[）)]/.test(String(o ?? '')))) {
        errors.push(`選項含系統殘留「(選項 N)」：${rel} (${q.id})`);
      }
      const stKey = `${rel}::${String(q.id || '').replace(/-q\d+$/, '')}`;
      if (!stagePromptSeen.has(stKey)) stagePromptSeen.set(stKey, new Set());
      const normP = normAccuracyPrompt(q.prompt);
      if (normP) {
        if (stagePromptSeen.get(stKey).has(normP)) {
          errors.push(`同關卡出現重複題幹：${rel} (${q.id})`);
        }
        stagePromptSeen.get(stKey).add(normP);
      }
      const combinedQText = [q.prompt, ...(q.options || []), q.explanation, q.hint, q.speechText]
        .map((x) => String(x ?? ''))
        .join(' ');
      if (/！。|。。|！！|？？|乖乖乖/.test(combinedQText)) {
        errors.push(`題目含異常重複標點或錯別字（！。/！！/？？/乖乖乖）：${rel} (${q.id})`);
      }
      if (/[\u3040-\u309f\u30a0-\u30fa\u30fc-\u30ff]/.test(combinedQText)) {
        errors.push(`題目夾雜日文假名：${rel} (${q.id})`);
      }
      if (/較少(?:同|動|算|配|像|受|再|講話)/.test(combinedQText)) {
        errors.push(`題目含機械替換語病（較少同/動/算）：${rel} (${q.id})`);
      }
      const promptStr = String(q.prompt ?? '').trim();
      if (
        /^(?:形近字與用字辨析|句型與表達練習|語文應用與閱讀策略|閱讀與表達策略|修辭與寫作技巧|文法挑戰|運用文本習得的知識解決生活問題|配合安全教育|搭配家庭教育|配合環境教育|配合戶外教育|節慶教學)[（(]/.test(
          promptStr,
        )
      ) {
        errors.push(`題幹殘留教師版／課綱機械前綴：${rel} (${q.id})`);
      }
      if (promptStr.includes('））')) {
        errors.push(`題幹殘留雙右括號（）：${rel} (${q.id})`);
      }
      if (/(?:【元：|【閱讀短文：元|〈元〔|【元〔)/.test(`${promptStr} ${String(q.speechText ?? '')} ${String(q.passage ?? '')}`)) {
        errors.push(`題目／語音／短文殘留截斷單元前綴（「元：」或「元〔」）：${rel} (${q.id})`);
      }
      if (path.basename(file) === 'mandarin.json' && q.distractorNotes && typeof q.distractorNotes === 'object') {
        for (const [noteIdx, noteText] of Object.entries(q.distractorNotes)) {
          const optText = String(q.options?.[Number(noteIdx)] ?? '').trim();
          if ([...optText].length === 1 && String(noteText ?? '').includes('感情色彩')) {
            errors.push(`國語單字選項 distractorNotes 誤套用「感情色彩」：${rel} (${q.id} opt=${optText})`);
          }
        }
      }
      if (path.basename(file) === 'english.json') {
        const pStr = promptStr;
        const spStr = String(q.speechText ?? '').trim();
        if (
          (pack.grade === 1 || pack.grade === 2) &&
          !/[\u4e00-\u9fff]/.test(pStr)
        ) {
          errors.push(`低年級英語題幹不得為純英文：${rel} (${q.id})`);
        }
        if (/^(?:配合「[^」]+」英語練習：|Let's practice:)/i.test(pStr) || /^(?:配合「[^」]+」英語練習：|Let's practice:)/i.test(spStr)) {
          errors.push(`英語題殘留冗長練習前綴：${rel} (${q.id})`);
        }
        if ((spStr.match(/[A-Za-z]/g) || []).length >= 10 && !/[\u4e00-\u9fff]/.test(spStr) && q.speechLang !== 'en-US') {
          errors.push(`純英語 speechText 未標註 speechLang="en-US"：${rel} (${q.id})`);
        }
      }
    }
  }
}

for (const file of walkJsonFiles(LESSONS_DIR)) {
  const rel = path.relative(ROOT, file).replace(/\\/g, '/');
  const raw = fs.readFileSync(file, 'utf8');
  for (const dupKey of findJsonDuplicateKeys(raw)) {
    errors.push(`微課程 JSON 物件含重複鍵「${dupKey}」：${rel}`);
  }
  const pack = JSON.parse(raw);

  for (const lesson of pack.lessons || []) {
    const lessonText = JSON.stringify(lesson);
    const lessonSimp = lessonText.match(SIMPLIFIED_CHAR_RE);
    if (lessonSimp) {
      errors.push(`微課程內容夾雜簡體字「${lessonSimp[0]}」：${rel} (${lesson.lessonId})`);
    }
    const lessonNonTw = lessonText.match(NON_TW_TERM_RE);
    if (lessonNonTw) {
      errors.push(`微課程內容含非臺灣慣用語或簡體詞「${lessonNonTw[0]}」：${rel} (${lesson.lessonId})`);
    }
    if (EDITORIAL_LEAK_RE.test(lessonText)) {
      errors.push(`微課程內容外洩內部編輯備註：${rel} (${lesson.lessonId})`);
    }
    if (OUTDATED_AGENCY_RE.test(lessonText)) {
      errors.push(`微課程內容使用過時機關名稱「農委會」（應為「農業部」）：${rel} (${lesson.lessonId})`);
    }
    for (const [wrong, right] of KNOWN_TYPOS) {
      if (lessonText.includes(wrong)) {
        errors.push(`微課程內容含已知錯別字「${wrong}」（應為「${right}」）：${rel} (${lesson.lessonId})`);
      }
    }
    if (/！。|。。|！！|？？|乖乖乖/.test(lessonText)) {
      errors.push(`微課程含異常重複標點或錯別字（！。/！！/？？/乖乖乖）：${rel} (${lesson.lessonId})`);
    }
    if (/[\u3040-\u309f\u30a0-\u30fa\u30fc-\u30ff]/.test(lessonText)) {
      errors.push(`微課程夾雜日文假名：${rel} (${lesson.lessonId})`);
    }
    if (/較少(?:同|動|算|配|像|受|再)/.test(lessonText)) {
      errors.push(`微課程含機械替換語病（較少同/動/算）：${rel} (${lesson.lessonId})`);
    }
    for (const scene of lesson.scenes || []) {
      if (
        scene.visualSpec?.templateId === 'fraction_bar' &&
        scene.visualSpec?.params &&
        'splitFactor' in scene.visualSpec.params
      ) {
        errors.push(
          `微課程 fraction_bar 圖解誤用參數 splitFactor（應為 scaleFactor）：${rel} (${lesson.lessonId}/${scene.sceneId})`,
        );
      }
      if (scene.componentType === 'WARMUP_CHECK' && scene.warmupCheck) {
        totalWarmups += 1;
        const wc = scene.warmupCheck;
        const wcPrompt = String(wc.prompt || '').trim();
        const wcCorrect = String(wc.feedbackCorrect || '').trim();
        const wcRetry = String(wc.feedbackRetry || '').trim();
        const opts = Array.isArray(wc.options)
          ? wc.options.map((o) => String(o).trim())
          : [];
        if (!wcPrompt || !wcCorrect || !wcRetry) {
          errors.push(
            `微課程暖身題缺少必要欄位：${rel} (${lesson.lessonId})`,
          );
        }
        const wcCombined = `${wcPrompt}\n${wcCorrect}\n${wcRetry}\n${opts.join('\n')}`;
        for (const tok of FORBIDDEN_TOKENS) {
          if (wcCombined.includes(tok)) {
            errors.push(
              `微課程暖身題含非法字串「${tok}」：${rel} (${lesson.lessonId})`,
            );
          }
        }
        for (const [wrong, right] of KNOWN_TYPOS) {
          if (wcCombined.includes(wrong)) {
            errors.push(
              `微課程暖身題含已知錯別字「${wrong}」（應為「${right}」）：${rel} (${lesson.lessonId})`,
            );
          }
        }
        if (
          wcPrompt.includes('**') ||
          wcCorrect.includes('**') ||
          wcRetry.includes('**') ||
          opts.some((o) => o.includes('**'))
        ) {
          errors.push(
            `微課程暖身題含未解析 Markdown（**）：${rel} (${lesson.lessonId})`,
          );
        }
        if (
          opts.length < 3 ||
          opts.length > 4 ||
          opts.some((o) => !o) ||
          new Set(opts).size !== opts.length ||
          !Number.isInteger(wc.answerIndex) ||
          wc.answerIndex < 0 ||
          wc.answerIndex >= opts.length
        ) {
          errors.push(
            `微課程暖身題選項或 answerIndex 異常：${rel} (${lesson.lessonId})`,
          );
        }
      }
    }
  }
}

const distractorTailCounts = new Map();
for (const file of walkJsonFiles(PACKS_DIR)) {
  const pack = JSON.parse(fs.readFileSync(file, 'utf8'));
  for (const stage of pack.stages || []) {
    for (const q of stage.questions || []) {
      const opts = Array.isArray(q.options) ? q.options : [];
      opts.forEach((opt, idx) => {
        if (idx === q.answerIndex) return;
        const s = String(opt).trim();
        if (s.length >= 14) {
          const tail = s.slice(-14);
          distractorTailCounts.set(tail, (distractorTailCounts.get(tail) ?? 0) + 1);
        }
      });
    }
  }
}
for (const [tail, count] of distractorTailCounts.entries()) {
  if (count >= 25) {
    errors.push(
      `偵測到高頻制式誘答尾句「...${tail}」出現 ${count} 次，禁止機械式拉長錯誤選項`,
    );
  }
}

// 選項殘句斷尾與已知事實回歸守門
const DANGLING_OPT_END_RE =
  /(?:不僅|而且|但是|因為|所以|如果|或是|以及|怎麼花|未經正當法律程序|為了|透過)$/;
const DANGLING_NOT_ONLY_RE = /^不僅/;
const FACTUAL_REGRESSION_RE =
  /(高雄山界|花蓮礁溪溫泉|花蓮礁溪|嘉南大圳[^。！？]*濁水溪|二十歲選舉罷免創制複決)/;
const ANACHRONISTIC_ABSURD_RE =
  /(臺北一零一|潛水提煉|太陽能精密矽晶片|高速光纖寬頻|兩萬顆高麗菜|選任警察出任民主最高大法官|進階詞彙辨析先描寫眼前的自然|言論與政；|生字詞義重點[\u4e00-\u9fff]+[\u3105-\u3129ˊˇˋ˙]+)/;
const HAKKA_DONG_PLUS_RE = /\b(?:[a-z]+\+|pháng-liùng|sang-tshì|yù-chṳ́-san)/i;
const NESTED_DOUBLE_QUOTE_RE = /『[^』]*『/;
for (const file of walkJsonFiles(PACKS_DIR)) {
  const pack = JSON.parse(fs.readFileSync(file, 'utf8'));
  const isComputerPack = path.basename(file) === 'computer.json';
  const isMathPack = path.basename(file) === 'math.json';
  const isHakkaPack = path.basename(file) === 'hakka.json';
  for (const stage of pack.stages || []) {
    for (const q of stage.questions || []) {
      const exp = String(q.explanation ?? '');
      const opts = Array.isArray(q.options) ? q.options : [];
      const combined = `${q.prompt ?? ''}${opts.join('')}${exp}`;
      if (FACTUAL_REGRESSION_RE.test(combined)) {
        errors.push(`[${q.id}] 偵測到已修正之事實錯誤回歸`);
      }
      if (!isComputerPack && ANACHRONISTIC_ABSURD_RE.test(combined)) {
        errors.push(`[${q.id}] 偵測到已移除之穿越時代／荒謬干擾詞`);
      }
      if (isHakkaPack && HAKKA_DONG_PLUS_RE.test(combined)) {
        errors.push(`[${q.id}] 客語題庫誤含大埔調號（+）或非四縣腔舊拼寫，請依教育部辭典核對`);
      }
      for (const fieldVal of [q.prompt, q.passage, q.hint, exp, ...opts]) {
        if (typeof fieldVal === 'string' && NESTED_DOUBLE_QUOTE_RE.test(fieldVal)) {
          errors.push(`[${q.id}] 偵測到巢狀雙引號「『…『…」`);
          break;
        }
      }
      if (typeof q.passage === 'string' && /(?:連結前幕原理|前幕)/.test(q.passage)) {
        errors.push(`[${q.id}] passage 殘留微課程內部用語（前幕）`);
      }
      if (typeof q.answerAudioUrl === 'string' && q.answerAudioUrl.trim() !== '') {
        const audioAbs = path.join(ROOT, 'public', q.answerAudioUrl.trim().replace(/^\//, ''));
        if (!fs.existsSync(audioAbs) || fs.statSync(audioAbs).size <= 1024) {
          errors.push(`[${q.id}] answerAudioUrl 指向不存在或損毀音檔：${q.answerAudioUrl}`);
        }
      }
      for (const rawOpt of opts) {
        const o = String(rawOpt ?? '').trim();
        if (o.endsWith('→')) {
          errors.push(`[${q.id}] 選項以未完成箭頭「→」結尾：「${o}」`);
        }
        if (o.length > 1 && /[：；]$/.test(o)) {
          errors.push(`[${q.id}] 選項以未完成標點結尾：「${o}」`);
        }
        if (!isComputerPack && /(?<!…)…$/.test(o)) {
          errors.push(`[${q.id}] 選項以單一截斷省略號「…」結尾：「${o}」`);
        }
      }
      if (q.distractorNotes && typeof q.distractorNotes === 'object') {
        if (opts.length === 4) {
          if (String(q.answerIndex) in q.distractorNotes) {
            errors.push(`[${q.id}] distractorNotes 誤含正確答案索引 ${q.answerIndex}`);
          }
          for (let i = 0; i < 4; i++) {
            if (i === q.answerIndex) continue;
            const val = q.distractorNotes[String(i)];
            if (typeof val !== 'string' || !val.trim()) {
              errors.push(`[${q.id}] distractorNotes 缺少干擾選項 ${i} 的解析`);
            }
          }
        }
        for (const [noteIdx, rawNote] of Object.entries(q.distractorNotes)) {
          const note = String(rawNote ?? '');
          if (/(?<!…)…(?!…)/.test(note)) {
            errors.push(`[${q.id}] distractorNotes[${noteIdx}] 含單一截斷省略號「…」`);
          }
          if (isMathPack) {
            if (
              pack.grade <= 2 &&
              /(?:量角器|銳角|鈍角|對稱軸|先乘除後加減|面積是乘積|通分)/.test(note)
            ) {
              errors.push(`[${q.id}] 低年級數學 distractorNotes[${noteIdx}] 含超綱術語`);
            } else if (pack.grade === 3 && /(?:量角器|對稱軸|通分)/.test(note)) {
              errors.push(`[${q.id}] 三年級數學 distractorNotes[${noteIdx}] 含超綱術語`);
            }
          }
        }
      }
      {
        const ans = String(opts[q.answerIndex] ?? '').trim();
        const idiomM = exp.match(/「([^」]{2,6})」的意思是「([^」]+)」/);
        if (idiomM && idiomM[2].startsWith(ans) && idiomM[2].length > ans.length + 2) {
          errors.push(`[${q.id}] 成語正確選項遭截斷：「${ans}」（完整釋義：「${idiomM[2]}」）`);
        }
      }
      if (isMathPack && exp.includes('個位不夠減時，從十位借 1')) {
        const subM = String(q.prompt ?? '').match(/(\d+)\s*[-－−]\s*(\d+)/);
        if (subM) {
          const a = Number(subM[1]);
          const b = Number(subM[2]);
          if (a >= b && a < 1000 && a % 10 >= b % 10) {
            errors.push(`[${q.id}] 減法題 ${a}-${b} 無須借位卻寫「個位不夠減時，從十位借 1」`);
          }
        }
      }
      if (exp.includes('（完整重點：')) {
        const ans = String(opts[q.answerIndex] ?? '').trim();
        if (
          DANGLING_OPT_END_RE.test(ans) ||
          (DANGLING_NOT_ONLY_RE.test(ans) && !/[，,；;。！？!]/.test(ans))
        ) {
          errors.push(`[${q.id}] 正確選項疑似截斷殘句：「${ans}」`);
        }
      }
    }
  }
}
for (const file of walkJsonFiles(LESSONS_DIR)) {
  const rel = path.relative(ROOT, file).replace(/\\/g, '/');
  const raw = fs.readFileSync(file, 'utf8');
  if (FACTUAL_REGRESSION_RE.test(raw)) {
    errors.push(`微課程偵測到已修正之事實錯誤回歸：${rel}`);
  }
}

const HANZI_VOCAB_PATH = path.join(ROOT, 'src', 'data', 'hanziVocab.ts');
if (fs.existsSync(HANZI_VOCAB_PATH)) {
  const hanziRaw = fs.readFileSync(HANZI_VOCAB_PATH, 'utf8');
  const hanziEntryRe = /\{\s*char:\s*'([^']+)',\s*zhuyin:\s*'([^']+)',\s*word:\s*'([^']+)'\s*\}/g;
  let hm;
  while ((hm = hanziEntryRe.exec(hanziRaw)) !== null) {
    const [, ch, zhuyin, wordStr] = hm;
    const words = wordStr.split('、').map((w) => w.trim()).filter(Boolean);
    for (const w of words) {
      if (!w.includes(ch)) {
        errors.push(`hanziVocab 例詞「${w}」未包含目標國字「${ch}」`);
      }
    }
    if (ch === '縫' && zhuyin === 'ㄈㄥˊ' && words.includes('裂縫')) {
      errors.push(`hanziVocab 破音字誤植：「縫（ㄈㄥˊ）」不可配「裂縫（ㄈㄥˋ）」`);
    }
    if (ch === '挑' && zhuyin === 'ㄊㄧㄠ' && words.includes('挑戰')) {
      errors.push(`hanziVocab 破音字誤植：「挑（ㄊㄧㄠ）」不可配「挑戰（ㄊㄧㄠˇ）」`);
    }
  }
}

if (errors.length > 0) {
  console.error(`題庫正確性驗證失敗（共 ${errors.length} 項）：`);
  for (const err of errors.slice(0, 30)) {
    console.error(`  - ${err}`);
  }
  process.exit(1);
}

console.log(
  `題庫正確性驗證通過：${totalQuestions} 題靜態題 + ${totalWarmups} 題微課程暖身題（0 錯誤，樣板題 ${hollowQuestions} 題）`,
);
