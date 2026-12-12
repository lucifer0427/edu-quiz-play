import fs from 'node:fs';
import path from 'node:path';
import { HOLLOW_QUESTION_PATTERNS } from './purge-hollow-questions.mjs';

const ROOT = process.cwd();
const PACKS_DIR = path.join(ROOT, 'src', 'data', 'curriculum', 'packs');
const LESSONS_DIR = path.join(ROOT, 'src', 'data', 'curriculum', 'lessons');

const FORBIDDEN_TOKENS = ['NaN', 'Infinity', 'undefined', 'null'];
const NEG_PROMPT_RE =
  /(不正確|錯誤|不是|最應該避免|不恰當|違背|不符合|最容易造成理解錯誤|哪一個說法其實是錯誤|不應該|不可以|不可)/;
const POS_PROMPT_RE = /(最正確|最值得|最符合|最能|最有效|最恰當|正確示範)/;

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
let totalQuestions = 0;
let totalWarmups = 0;
let hollowQuestions = 0;

for (const file of walkJsonFiles(PACKS_DIR)) {
  const rel = path.relative(ROOT, file).replace(/\\/g, '/');
  const pack = JSON.parse(fs.readFileSync(file, 'utf8'));

  for (const stage of pack.stages || []) {
    const questions = stage.questions || [];
    if (!stage.generatorId && !stage.isDynamicMath && questions.length < 8) {
      errors.push(
        `靜態關卡題數不足 8 題（僅 ${questions.length} 題）：${rel} (${stage.id})`,
      );
    }
    for (const q of questions) {
      totalQuestions += 1;
      const opts = Array.isArray(q.options)
        ? q.options.map((o) => String(o).trim())
        : [];
      const ansIdx = q.answerIndex;

      if (
        opts.length !== 4 ||
        !Number.isInteger(ansIdx) ||
        ansIdx < 0 ||
        ansIdx >= opts.length
      ) {
        errors.push(`選項或 answerIndex 異常：${rel} (${q.id})`);
        continue;
      }

      const ans = opts[ansIdx];
      const prompt = String(q.prompt || '').trim();
      const explanation = String(q.explanation || '').trim();
      const hint = String(q.hint || '').trim();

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

      // 5. Elementary math (G1-G6) must not have negative numbers in equations
      if (pack.subjectId === 'math') {
        if (/(?:＝|=)\s*-\d+/.test(prompt) || opts.some((o) => /(?:^|\s)-\d+\s*(?:＋|\+|－|-|＝|=)/.test(o))) {
          errors.push(`國小數學題含超綱負數算式：${rel} (${q.id})`);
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

      // 7. Known typo / polyphone regression guards
      const fullText = `${prompt}\n${explanation}\n${hint}`;
      if (fullText.includes('大復眼') || fullText.includes('一昧')) {
        errors.push(`題目含已知錯別字（大復眼／一昧）：${rel} (${q.id})`);
      }
      if (fullText.includes('挑戰、挑選')) {
        errors.push(`題目含已知破音字誤植（挑戰讀作 ㄊㄧㄠ）：${rel} (${q.id})`);
      }
    }
  }
}

for (const file of walkJsonFiles(LESSONS_DIR)) {
  const rel = path.relative(ROOT, file).replace(/\\/g, '/');
  const pack = JSON.parse(fs.readFileSync(file, 'utf8'));

  for (const lesson of pack.lessons || []) {
    for (const scene of lesson.scenes || []) {
      if (scene.componentType === 'WARMUP_CHECK' && scene.warmupCheck) {
        totalWarmups += 1;
        const wc = scene.warmupCheck;
        const opts = Array.isArray(wc.options)
          ? wc.options.map((o) => String(o).trim())
          : [];
        if (
          String(wc.prompt || '').includes('**') ||
          String(wc.feedbackCorrect || '').includes('**') ||
          String(wc.feedbackRetry || '').includes('**') ||
          opts.some((o) => o.includes('**'))
        ) {
          errors.push(
            `微課程暖身題含未解析 Markdown（**）：${rel} (${lesson.lessonId})`,
          );
        }
        if (
          opts.length < 3 ||
          opts.length > 4 ||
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
