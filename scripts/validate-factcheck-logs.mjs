#!/usr/bin/env node
/**
 * Fact-Check Log Validator for edu-quiz-factcheck-enrich
 *
 * Validates all JSON logs under content/factcheck-logs/:
 * 1. Top-level schema & valid subject/semester/grade metadata
 * 2. Source tier rules (tier1 | tier2 only, no tier3, valid URL or relative local_file)
 * 3. Mandatory provenance (source_refs exist in sources[], >= 1 tier1 OR >= 2 distinct tier2)
 * 4. Copyright gate (verbatim_excerpt <= 250 chars)
 * 5. Honest status rules (disputed/unverified -> needs_user_review + recommended_action)
 * 6. Residual / placeholder / absolute path / simplified char guards
 * 7. target_path existence check inside repository
 *
 * Usage:
 *   node scripts/validate-factcheck-logs.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');
const LOGS_ROOT = path.join(ROOT, 'content', 'factcheck-logs');

const VALID_SUBJECTS = new Set([
  'mandarin',
  'math',
  'english',
  'life',
  'science',
  'social',
  'arts',
  'health-pe',
  'integrative',
  'computer',
  'minnan',
  'hakka',
]);

const VALID_TIERS = new Set(['tier1', 'tier2']);
const VALID_DOC_STATUS = new Set(['verified', 'partial', 'disputed']);
const VALID_CATEGORIES = new Set([
  'fact_date',
  'historical_person',
  'science_concept',
  'math_formula',
  'data_consistency',
  'pronunciation',
  'polyphone',
  'radical_stroke',
  'idiom_meaning',
  'english_usage',
  'local_lang',
  'health_safety',
  'law_civics',
  'curriculum_alignment',
  'quantity_match',
]);
const VALID_VERDICTS = new Set([
  'verified',
  'incorrect',
  'misleading',
  'inconsistent',
  'disputed',
  'unverified',
]);
const VALID_FIX_STATUS = new Set([
  'none',
  'pending_fix',
  'fixed',
  'needs_user_review',
]);

const MAX_EXCERPT_LEN = 250;
const ABS_PATH_RE = /^(?:[A-Za-z]:\\|\/(?:home|Users|root|tmp|var|opt|etc)\/)/;
const RESIDUAL_RE = /\b(?:TODO|FIXME|NaN|undefined|Infinity)\b|\uFFFD/;
// 與 validate-explainers.mjs / verify-question-accuracy.mjs 對齊之常見專屬簡體字（嚴格排除繁體共用字）
const SIMPLIFIED_CHARS_RE =
  /[双学点东进隐为体国发实对关时这们经动过还样机现种当从头开问声车书电马鱼鸟龙鸡风飞饭饮馆岁气门间闻铁银铜钱锅钟乐习买亚产亲亿仅优会伟传伤伦侦侧侨俭债倾储儿兑党兰兴养兽写军农决况冻净减凑凭凯击凿刘则刚创删剂剑剧劝办务励劲劳势勋区医华协单卖卫厂厅历厉压厌厕厢厦厨县参变叙叠号叹吓吗吨听启呐呕员呛呜哑哗响唤啮啸喷丢内摆径]/;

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

function isValidIsoDate(val) {
  return typeof val === 'string' && !Number.isNaN(Date.parse(val));
}

function isValidHttpUrl(val) {
  try {
    const u = new URL(val);
    return u.protocol === 'https:' || u.protocol === 'http:';
  } catch {
    return false;
  }
}

const files = walkJsonFiles(LOGS_ROOT);
const errors = [];
let totalChecks = 0;

if (files.length === 0) {
  console.log('✓ content/factcheck-logs/ 尚無查核紀錄檔（0 錯誤）');
  process.exit(0);
}

for (const filePath of files) {
  const rel = path.relative(ROOT, filePath).replace(/\\/g, '/');
  let doc;
  try {
    doc = JSON.parse(fs.readFileSync(filePath, 'utf8'));
  } catch (err) {
    errors.push(`${rel}: JSON 解析失敗 (${err.message})`);
    continue;
  }

  if (doc.schema_version !== '1.0.0') {
    errors.push(`${rel}: schema_version 必須為 "1.0.0"`);
  }
  if (!Number.isInteger(doc.academic_year) || doc.academic_year < 108) {
    errors.push(`${rel}: academic_year 無效 (${doc.academic_year})`);
  }
  if (doc.semester !== 1 && doc.semester !== 2) {
    errors.push(`${rel}: semester 必須為 1 或 2`);
  }
  if (!Number.isInteger(doc.grade) || doc.grade < 1 || doc.grade > 6) {
    errors.push(`${rel}: grade 必須為 1–6`);
  }
  if (!VALID_SUBJECTS.has(doc.subject)) {
    errors.push(`${rel}: subject 無效 (${doc.subject})`);
  }
  if (!isValidIsoDate(doc.checked_at)) {
    errors.push(`${rel}: checked_at 必須為有效 ISO 8601 時間`);
  }
  if (!VALID_DOC_STATUS.has(doc.status)) {
    errors.push(`${rel}: status 無效 (${doc.status})`);
  }

  const sourceMap = new Map();
  if (!Array.isArray(doc.sources)) {
    errors.push(`${rel}: sources 必須為陣列`);
  } else {
    for (const [idx, src] of doc.sources.entries()) {
      const where = `${rel} sources[${idx}]`;
      if (!src || typeof src !== 'object') {
        errors.push(`${where}: 項目必須為物件`);
        continue;
      }
      if (!src.id || typeof src.id !== 'string') {
        errors.push(`${where}: 缺少 id`);
      } else if (sourceMap.has(src.id)) {
        errors.push(`${where}: source id 重複 (${src.id})`);
      } else {
        sourceMap.set(src.id, src);
      }
      if (!VALID_TIERS.has(src.source_tier)) {
        errors.push(`${where}: source_tier 必須為 tier1 或 tier2（嚴禁 tier3）`);
      }
      if (!src.source_title || typeof src.source_title !== 'string') {
        errors.push(`${where}: 缺少 source_title`);
      }
      const hasUrl = typeof src.source_url === 'string' && src.source_url.trim() !== '';
      const hasLocal = typeof src.local_file === 'string' && src.local_file.trim() !== '';
      if (!hasUrl && !hasLocal) {
        errors.push(`${where}: source_url 與 local_file 不可同時為空`);
      }
      if (hasUrl && !isValidHttpUrl(src.source_url)) {
        errors.push(`${where}: source_url 非有效 http(s) 網址 (${src.source_url})`);
      }
      if (hasLocal && ABS_PATH_RE.test(src.local_file)) {
        errors.push(`${where}: local_file 不可包含作業系統絕對路徑 (${src.local_file})`);
      }
      if (!isValidIsoDate(src.retrieved_at)) {
        errors.push(`${where}: retrieved_at 必須為有效 ISO 8601 時間`);
      }
    }
  }

  if (!Array.isArray(doc.checks) || doc.checks.length === 0) {
    errors.push(`${rel}: checks 必須為非空陣列`);
    continue;
  }

  const checkIds = new Set();
  let hasDisputed = false;
  let hasUnresolved = false;

  for (const [idx, chk] of doc.checks.entries()) {
    totalChecks += 1;
    const where = `${rel} checks[${idx}]`;
    if (!chk || typeof chk !== 'object') {
      errors.push(`${where}: 項目必須為物件`);
      continue;
    }
    if (!chk.id || typeof chk.id !== 'string') {
      errors.push(`${where}: 缺少 id`);
    } else if (checkIds.has(chk.id)) {
      errors.push(`${where}: check id 重複 (${chk.id})`);
    } else {
      checkIds.add(chk.id);
    }

    if (!chk.target_path || typeof chk.target_path !== 'string') {
      errors.push(`${where}: 缺少 target_path`);
    } else if (ABS_PATH_RE.test(chk.target_path)) {
      errors.push(`${where}: target_path 不可為絕對路徑`);
    } else if (!fs.existsSync(path.join(ROOT, chk.target_path))) {
      errors.push(`${where}: target_path 不存在 (${chk.target_path})`);
    }

    if (!VALID_CATEGORIES.has(chk.category)) {
      errors.push(`${where}: category 無效 (${chk.category})`);
    }
    if (!VALID_VERDICTS.has(chk.verdict)) {
      errors.push(`${where}: verdict 無效 (${chk.verdict})`);
    }
    if (!VALID_FIX_STATUS.has(chk.fix_status)) {
      errors.push(`${where}: fix_status 無效 (${chk.fix_status})`);
    }
    if (!chk.claim || typeof chk.claim !== 'string') {
      errors.push(`${where}: 缺少 claim`);
    }

    if (chk.verdict === 'disputed') hasDisputed = true;
    if (
      chk.verdict === 'disputed' ||
      chk.verdict === 'unverified' ||
      chk.fix_status === 'pending_fix' ||
      chk.fix_status === 'needs_user_review'
    ) {
      hasUnresolved = true;
    }

    const refs = Array.isArray(chk.source_refs) ? [...new Set(chk.source_refs)] : [];
    let tier1Count = 0;
    let tier2Count = 0;
    for (const ref of refs) {
      const s = sourceMap.get(ref);
      if (!s) {
        errors.push(`${where}: source_refs 引用不存在的 id (${ref})`);
      } else if (s.source_tier === 'tier1') {
        tier1Count += 1;
      } else if (s.source_tier === 'tier2') {
        tier2Count += 1;
      }
    }

    if (
      (chk.verdict === 'verified' ||
        chk.verdict === 'incorrect' ||
        chk.verdict === 'misleading' ||
        chk.verdict === 'inconsistent') &&
      tier1Count < 1 &&
      tier2Count < 2
    ) {
      errors.push(
        `${where}: 佐證不足（須至少 1 筆 tier1 或 2 筆獨立 tier2；目前 tier1=${tier1Count}, tier2=${tier2Count}）`,
      );
    }

    if (typeof chk.verbatim_excerpt === 'string' && chk.verbatim_excerpt.length > MAX_EXCERPT_LEN) {
      errors.push(
        `${where}: verbatim_excerpt 超過著作權摘錄上限（${chk.verbatim_excerpt.length} > ${MAX_EXCERPT_LEN} 字元）`,
      );
    }

    if (chk.verdict === 'disputed' || chk.verdict === 'unverified') {
      if (chk.fix_status !== 'needs_user_review') {
        errors.push(`${where}: verdict 為 ${chk.verdict} 時 fix_status 必須為 needs_user_review`);
      }
      if (!chk.recommended_action || typeof chk.recommended_action !== 'string') {
        errors.push(`${where}: verdict 為 ${chk.verdict} 時必須填寫 recommended_action`);
      }
    }

    if (
      chk.verdict === 'incorrect' ||
      chk.verdict === 'misleading' ||
      chk.verdict === 'inconsistent'
    ) {
      if (!chk.before && !chk.after && !chk.recommended_action) {
        errors.push(`${where}: 發現問題時必須填寫 before/after 或 recommended_action`);
      }
    }

    // Check residual tokens & simplified chars in authored enrichment text (skip verbatim_excerpt quoting foreign/raw if needed)
    for (const field of ['claim', 'enrichment_note', 'recommended_action']) {
      const val = chk[field];
      if (typeof val !== 'string') continue;
      if (RESIDUAL_RE.test(val)) {
        errors.push(`${where}: ${field} 含殘留標記（TODO/FIXME/NaN/undefined/U+FFFD）`);
      }
      if (SIMPLIFIED_CHARS_RE.test(val)) {
        // Double-check against common Traditional characters accidentally listed? Wait: keep strict list only!
        errors.push(`${where}: ${field} 含疑似簡體字（請檢查臺灣正體用字）`);
      }
    }
  }

  if (doc.status === 'verified' && (hasDisputed || hasUnresolved)) {
    errors.push(`${rel}: 尚含 disputed/unverified/pending_fix 項目時，頂層 status 不可標為 "verified"`);
  }
  if (hasDisputed && doc.status !== 'disputed') {
    errors.push(`${rel}: 含有 disputed 條目時，頂層 status 必須為 "disputed"`);
  }
}

if (errors.length > 0) {
  console.error(`✗ 事實查核紀錄驗證失敗（${errors.length} 錯誤）：`);
  for (const e of errors) console.error(`  - ${e}`);
  process.exit(1);
}

console.log(`✓ 事實查核紀錄驗證通過（${files.length} 份檔案，共 ${totalChecks} 筆查核條目，0 錯誤）`);
