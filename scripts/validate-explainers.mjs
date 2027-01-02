import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { runExplainerSmokeTest } from './smoke-explainers.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');

const MANIFEST_PATH = path.join(ROOT, 'src', 'data', 'curriculum', 'papermorphManifest.json');
const LESSONS_DIR = path.join(ROOT, 'src', 'data', 'curriculum', 'lessons');
const PAPERMORPH_ROOT = path.join(ROOT, 'public', 'papermorph');
const LIB_DIR = path.join(PAPERMORPH_ROOT, 'lib');

const MAX_LIB_JS_BYTES = 40 * 1024;
const MAX_CHAPTER_BYTES = 300 * 1024;
const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const ALLOWED_FORMATS = new Set(['lesson', 'scroll', 'explore', 'picture-book']);

// 與 verify-question-accuracy.mjs 對齊之常見專屬簡體字（嚴格排除繁體共用字）
const SIMPLIFIED_CHAR_RE =
  /[双学点东进隐为体国发实对关时这们经动过还样机现种当从头开问声车书电马鱼鸟龙鸡风飞饭饮馆岁气门间闻铁银铜钱锅钟乐习买亚产亲亿仅优会伟传伤伦侦侧侨俭债倾储儿兑党兰兴养兽写军农决况冻净减凑凭凯击凿刘则刚创删剂剑剧劝办务励劲劳势勋区医华协单卖卫厂厅历厉压厌厕厢厦厨县参变叙叠号叹吓吗吨听启呐呕员呛呜哑哗响唤啮啸喷丢内摆径]/;
const CONTENT_RESIDUAL_RE = /(?:TODO|FIXME|\bNaN\b|\bundefined\b|\bInfinity\b|\uFFFD)/;
const JS_RESIDUAL_RE = /(?:TODO|FIXME|\bNaN\b|\bInfinity\b|\uFFFD)/;
const INLINE_SCRIPT_RE = /<script(?![^>]*\bsrc=)[^>]*>[\s\S]*?\S[\s\S]*?<\/script>/i;
const ROOT_REL_ATTR_RE = /\b(?:src|href)\s*=\s*["']\/(?!\/)/i;

function walkFiles(dir) {
  if (!fs.existsSync(dir)) return [];
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walkFiles(full));
    else out.push(full);
  }
  return out;
}

function collectLessonStageIds() {
  const stageIds = new Set();
  for (const file of walkFiles(LESSONS_DIR)) {
    if (!file.endsWith('.json')) continue;
    const data = JSON.parse(fs.readFileSync(file, 'utf8'));
    for (const lesson of data.lessons ?? []) {
      if (lesson?.stageId) stageIds.add(String(lesson.stageId));
    }
  }
  return stageIds;
}

const errors = [];

// 1. Validate shared library files and JS size budget
const requiredLibFiles = ['theme-tw.css', 'bridge.js', 'primitives.js', 'explainer-core.js'];
let libJsBytes = 0;
for (const name of requiredLibFiles) {
  const full = path.join(LIB_DIR, name);
  if (!fs.existsSync(full)) {
    errors.push(`缺少共用解說引擎檔案：public/papermorph/lib/${name}`);
    continue;
  }
  if (name.endsWith('.js')) {
    libJsBytes += fs.statSync(full).size;
  }
}
if (libJsBytes > MAX_LIB_JS_BYTES) {
  errors.push(`共用引擎 JS 總體積超過上限（${libJsBytes} bytes > ${MAX_LIB_JS_BYTES} bytes）`);
}

// 2. Validate manifest schema & cross-reference with lessons
let chapters = [];
if (!fs.existsSync(MANIFEST_PATH)) {
  errors.push('找不到 src/data/curriculum/papermorphManifest.json');
} else {
  const manifest = JSON.parse(fs.readFileSync(MANIFEST_PATH, 'utf8'));
  if (!manifest || !Array.isArray(manifest.chapters)) {
    errors.push('papermorphManifest.json 缺少 chapters 陣列');
  } else {
    chapters = manifest.chapters;
  }
}

const validStageIds = collectLessonStageIds();
const seenStageIds = new Set();
const seenSlugs = new Set();

for (const ch of chapters) {
  const label = ch?.slug ?? ch?.stageId ?? 'unknown';
  if (!ch || typeof ch !== 'object') {
    errors.push('manifest chapter 項目格式不正確');
    continue;
  }
  if (!ch.stageId || !validStageIds.has(ch.stageId)) {
    errors.push(`manifest stageId 不存在於微課程包：${ch.stageId}（${label}）`);
  }
  if (seenStageIds.has(ch.stageId)) {
    errors.push(`manifest stageId 重複：${ch.stageId}`);
  }
  seenStageIds.add(ch.stageId);

  if (!ch.slug || !SLUG_RE.test(ch.slug)) {
    errors.push(`manifest slug 格式不合法（僅限小寫英數與 -）：${ch.slug}`);
  }
  if (seenSlugs.has(ch.slug)) {
    errors.push(`manifest slug 重複：${ch.slug}`);
  }
  seenSlugs.add(ch.slug);

  if (!ALLOWED_FORMATS.has(ch.format)) {
    errors.push(`manifest format 不合法（${ch.format}）：${label}`);
  }
  if (!Number.isInteger(ch.stepCount) || ch.stepCount < 1 || ch.stepCount > 12) {
    errors.push(`manifest stepCount 須為 1–12 整數（${ch.stepCount}）：${label}`);
  }
  if (!Number.isInteger(ch.academicYear) || ch.academicYear < 100) {
    errors.push(`manifest academicYear 須為有效學年度整數（${ch.academicYear}）：${label}`);
  }
  if (!Number.isInteger(ch.grade) || ch.grade < 1 || ch.grade > 6) {
    errors.push(`manifest grade 須為 1–6 整數（${ch.grade}）：${label}`);
  }
  if (ch.semester !== 1 && ch.semester !== 2) {
    errors.push(`manifest semester 須為 1 或 2（${ch.semester}）：${label}`);
  }
  if (typeof ch.subjectId !== 'string' || !ch.subjectId.trim() || ch.subjectId === 'custom') {
    errors.push(`manifest subjectId 不合法（${ch.subjectId}）：${label}`);
  }
  if (ch.defaultZhuyin !== undefined && typeof ch.defaultZhuyin !== 'boolean') {
    errors.push(`manifest defaultZhuyin 若有填寫須為布林值：${label}`);
  }

  const chapterDir = path.join(PAPERMORPH_ROOT, String(ch.slug));
  const indexPath = path.join(chapterDir, 'index.html');
  const scriptPath = path.join(chapterDir, 'chapter.js');
  if (!fs.existsSync(indexPath)) {
    errors.push(`缺少互動解說進入頁：public/papermorph/${ch.slug}/index.html`);
  }
  if (!fs.existsSync(scriptPath)) {
    errors.push(`缺少互動解說主腳本：public/papermorph/${ch.slug}/chapter.js`);
  }

  if (fs.existsSync(chapterDir)) {
    let totalBytes = 0;
    for (const f of walkFiles(chapterDir)) {
      totalBytes += fs.statSync(f).size;
    }
    if (totalBytes > MAX_CHAPTER_BYTES) {
      errors.push(
        `互動解說章節體積超限（${totalBytes} bytes > ${MAX_CHAPTER_BYTES} bytes）：public/papermorph/${ch.slug}`,
      );
    }
  }
}

// 3. Scan all files under public/papermorph/ for CSP, relative paths, Simplified chars & residuals
const allExplainerFiles = walkFiles(PAPERMORPH_ROOT);
for (const file of allExplainerFiles) {
  const rel = path.relative(ROOT, file).replace(/\\/g, '/');
  if (!/\.(html|js|css|json|svg)$/i.test(file)) continue;
  const content = fs.readFileSync(file, 'utf8');

  const residualRe = file.endsWith('.js') ? JS_RESIDUAL_RE : CONTENT_RESIDUAL_RE;
  if (residualRe.test(content)) {
    errors.push(`偵測到亂碼或異常殘留標記：${rel}`);
  }
  const simp = content.match(SIMPLIFIED_CHAR_RE);
  if (simp) {
    errors.push(`偵測到簡體字「${simp[0]}」：${rel}`);
  }

  if (file.endsWith('.html')) {
    if (INLINE_SCRIPT_RE.test(content)) {
      errors.push(`禁止 inline <script>（違反嚴格 CSP script-src 'self'）：${rel}`);
    }
    if (ROOT_REL_ATTR_RE.test(content)) {
      errors.push(`禁止硬編碼 / 開頭之絕對資源路徑（須用相對路徑相容雙站台）：${rel}`);
    }
    if (!/<link\b[^>]*\brel\s*=\s*["']icon["'][^>]*>/i.test(content)) {
      errors.push(`互動解說 HTML 缺少相對路徑 <link rel="icon">（避免直開產生 /favicon.ico 404）：${rel}`);
    }
  }

  if (file.endsWith('.js') && /\binnerHTML\s*=/.test(content)) {
    errors.push(`禁止直接指派 innerHTML（請改用 DOM createElement / textContent）：${rel}`);
  }
}

// 4. Simulate Cloudflare Workers _headers evaluation (additive rules, UTF-8 byte order, '! ' detach syntax)
function parseCfHeaders(text) {
  const blocks = [];
  let current = null;
  const lines = text.split(/\r?\n/);
  for (let i = 0; i < lines.length; i += 1) {
    const raw = lines[i];
    const trimmed = raw.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    if (!/^\s/.test(raw)) {
      current = { pattern: trimmed, entries: [] };
      blocks.push(current);
      continue;
    }
    if (!current) {
      errors.push(`public/_headers 第 ${i + 1} 行缺少路徑樣式標題：${trimmed}`);
      continue;
    }
    if (trimmed.startsWith('!')) {
      if (!/^!\s+\S+$/.test(trimmed)) {
        errors.push(`public/_headers 第 ${i + 1} 行 detach 語法錯誤（"!" 後必須加一個空白）：${trimmed}`);
      } else {
        current.entries.push({ detach: true, name: trimmed.slice(1).trim().toLowerCase() });
      }
      continue;
    }
    const colonIdx = trimmed.indexOf(':');
    if (colonIdx <= 0) {
      errors.push(`public/_headers 第 ${i + 1} 行標頭格式錯誤（缺少冒號）：${trimmed}`);
      continue;
    }
    const name = trimmed.slice(0, colonIdx).trim().toLowerCase();
    const value = trimmed.slice(colonIdx + 1).trim();
    current.entries.push({ detach: false, name, value });
  }
  return blocks;
}

function matchCfPattern(pattern, targetPath) {
  const escaped = pattern.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*');
  return new RegExp(`^${escaped}$`).test(targetPath);
}

function evalCfHeaders(blocks, targetPath) {
  const enc = new TextEncoder();
  const matched = blocks
    .filter((b) => matchCfPattern(b.pattern, targetPath))
    .sort((a, b) => {
      const ba = enc.encode(a.pattern);
      const bb = enc.encode(b.pattern);
      const len = Math.min(ba.length, bb.length);
      for (let i = 0; i < len; i += 1) {
        if (ba[i] !== bb[i]) return ba[i] - bb[i];
      }
      return ba.length - bb.length;
    });
  const headers = new Map();
  for (const block of matched) {
    for (const entry of block.entries) {
      if (entry.detach) {
        headers.delete(entry.name);
      } else {
        const list = headers.get(entry.name) ?? [];
        list.push(entry.value);
        headers.set(entry.name, list);
      }
    }
  }
  return headers;
}

const headersPath = path.join(ROOT, 'public', '_headers');
if (fs.existsSync(headersPath)) {
  const headersTxt = fs.readFileSync(headersPath, 'utf8');
  const blocks = parseCfHeaders(headersTxt);

  const rootHeaders = evalCfHeaders(blocks, '/');
  const rootXfo = rootHeaders.get('x-frame-options') ?? [];
  const rootCsp = rootHeaders.get('content-security-policy') ?? [];
  if (rootXfo.length !== 1 || rootXfo[0] !== 'DENY') {
    errors.push(`public/_headers 根路徑 "/" 的 X-Frame-Options 應僅為 ["DENY"]，實際：${JSON.stringify(rootXfo)}`);
  }
  if (rootCsp.length !== 1 || !rootCsp[0].includes("frame-src 'self'") || !rootCsp[0].includes("frame-ancestors 'none'")) {
    errors.push(`public/_headers 根路徑 "/" 的 CSP 須為單一標頭且同時含 frame-src 'self' 與 frame-ancestors 'none'，實際：${JSON.stringify(rootCsp)}`);
  }

  const expHeaders = evalCfHeaders(blocks, '/papermorph/g6-math-circle-area/');
  const expXfo = expHeaders.get('x-frame-options') ?? [];
  const expCsp = expHeaders.get('content-security-policy') ?? [];
  if (expXfo.length !== 1 || expXfo[0] !== 'SAMEORIGIN') {
    errors.push(`public/_headers "/papermorph/g6-math-circle-area/" 的 X-Frame-Options 應僅為 ["SAMEORIGIN"]（不可疊加 DENY），實際：${JSON.stringify(expXfo)}`);
  }
  if (
    expCsp.length !== 1 ||
    !expCsp[0].includes("frame-ancestors 'self'") ||
    expCsp[0].includes("frame-ancestors 'none'")
  ) {
    errors.push(`public/_headers "/papermorph/g6-math-circle-area/" 的 CSP 須為單一標頭、含 frame-ancestors 'self' 且不可含 frame-ancestors 'none'，實際：${JSON.stringify(expCsp)}`);
  }
  for (const hName of ['x-content-type-options', 'referrer-policy', 'permissions-policy']) {
    const vals = expHeaders.get(hName) ?? [];
    if (vals.length > 1) {
      errors.push(`public/_headers "/papermorph/g6-math-circle-area/" 的標頭 ${hName} 發生重複疊加（${vals.length} 筆）`);
    }
  }
  // 驗證 /papermorph/universal/
  const univHeaders = evalCfHeaders(blocks, '/papermorph/universal/');
  const univXfo = univHeaders.get('x-frame-options') ?? [];
  const univCsp = univHeaders.get('content-security-policy') ?? [];
  if (univXfo.length !== 1 || univXfo[0] !== 'SAMEORIGIN') {
    errors.push(`public/_headers "/papermorph/universal/" 的 X-Frame-Options 應僅為 ["SAMEORIGIN"]，實際：${JSON.stringify(univXfo)}`);
  }
  if (univCsp.length !== 1 || !univCsp[0].includes("frame-ancestors 'self'") || univCsp[0].includes("frame-ancestors 'none'")) {
    errors.push(`public/_headers "/papermorph/universal/" 的 CSP 須含 frame-ancestors 'self' 且不可含 'none'，實際：${JSON.stringify(univCsp)}`);
  }
}

// 5. Validate Tier 1 universal engine files, budget (<= 120 KB), and 100% templateId coverage
const UNIV_DIR = path.join(PAPERMORPH_ROOT, 'universal');
const MAX_UNIV_BYTES = 120 * 1024;
const requiredUnivFiles = [
  'index.html',
  'universal.css',
  'stage-math.js',
  'stage-science.js',
  'stage-concept.js',
  'universal-enhancements.js',
  'universal-chapter.js',
];
let univBytes = 0;
let univJsCombined = '';
for (const name of requiredUnivFiles) {
  const full = path.join(UNIV_DIR, name);
  if (!fs.existsSync(full)) {
    errors.push(`缺少通用互動解說引擎檔案：public/papermorph/universal/${name}`);
    continue;
  }
  univBytes += fs.statSync(full).size;
  if (name.startsWith('stage-') && name.endsWith('.js')) {
    univJsCombined += '\n' + fs.readFileSync(full, 'utf8');
  }
}
if (univBytes > MAX_UNIV_BYTES) {
  errors.push(`通用引擎總體積超過上限（${univBytes} bytes > ${MAX_UNIV_BYTES} bytes）`);
}
const usedTemplates = new Set();
const usedSciModes = { light_optics: new Set(), water_states: new Set(), magnet_force: new Set() };
const usedRectShapes = new Set();
const sampleSpecsByTemplate = new Map();
let totalLessonsCount = 0;
for (const file of walkFiles(LESSONS_DIR)) {
  if (!file.endsWith('.json')) continue;
  const data = JSON.parse(fs.readFileSync(file, 'utf8'));
  for (const lesson of data.lessons ?? []) {
    totalLessonsCount += 1;
    for (const scene of lesson.scenes ?? []) {
      const vs = scene?.visualSpec;
      const tpl = vs?.templateId;
      if (!tpl) continue;
      const tplKey = String(tpl);
      usedTemplates.add(tplKey);
      const modeVal = vs?.params?.mode ? String(vs.params.mode) : '';
      const shapeVal = vs?.params?.shape ? String(vs.params.shape) : '';
      if (tplKey in usedSciModes && modeVal) {
        usedSciModes[tplKey].add(modeVal);
      }
      if (tplKey === 'rect_geometry' && shapeVal) {
        usedRectShapes.add(shapeVal);
      }
      const sampleKey = modeVal
        ? `${tplKey}:${modeVal}`
        : shapeVal
          ? `${tplKey}:${shapeVal}`
          : tplKey;
      if (!sampleSpecsByTemplate.has(sampleKey)) {
        sampleSpecsByTemplate.set(sampleKey, { templateId: tplKey, spec: vs });
      }
    }
  }
}
const missingTemplates = [];
for (const tpl of usedTemplates) {
  if (!new RegExp(`\\b${tpl}\\s*:`).test(univJsCombined)) {
    missingTemplates.push(tpl);
  }
}
if (missingTemplates.length > 0) {
  errors.push(`通用引擎缺少以下 visualSpec.templateId 渲染器：${missingTemplates.join(', ')}`);
}

// 5b. Verify sub-mode coverage in stage-science.js & shape coverage in stage-math.js & numeric red lines
const stageSciencePath = path.join(UNIV_DIR, 'stage-science.js');
const stageMathPath = path.join(UNIV_DIR, 'stage-math.js');
const stageScienceSrc = fs.existsSync(stageSciencePath) ? fs.readFileSync(stageSciencePath, 'utf8') : '';
const stageMathSrc = fs.existsSync(stageMathPath) ? fs.readFileSync(stageMathPath, 'utf8') : '';
const DEFAULT_SCI_MODES = new Set(['states', 'reflection', 'poles']);
for (const [tplKey, modes] of Object.entries(usedSciModes)) {
  for (const mode of modes) {
    if (DEFAULT_SCI_MODES.has(mode)) continue;
    if (!stageScienceSrc.includes(`mode === '${mode}'`)) {
      errors.push(`stage-science.js 缺少子模式分支：${tplKey} params.mode="${mode}"`);
    }
  }
}
for (const shape of usedRectShapes) {
  if (shape === 'rect') continue;
  if (!stageMathSrc.includes(`shape === '${shape}'`)) {
    errors.push(`stage-math.js 缺少幾何形狀分支：rect_geometry params.shape="${shape}"`);
  }
}
if (/Math\.min\(\s*999\s*,\s*Math\.round\(rawVal\)\s*\)/.test(stageMathSrc) || !stageMathSrc.includes('千位')) {
  errors.push('stage-math.js place_value 不可將數值截斷於 999，須支援四位數與「千位」');
}
if (/Math\.min\(\s*denom\s*,\s*Math\.max\(\s*0\s*,\s*Math\.round\(num\(p\.numerator/.test(stageMathSrc)) {
  errors.push('stage-math.js fraction_bar 不可將 numerator 截斷於 denom，須支援假分數與帶分數');
}

// 5c. Runtime VM smoke execution across all flagships & all 19 universal templates + sub-modes
const smokeErrors = runExplainerSmokeTest({
  root: ROOT,
  chapters,
  sampleSpecsByTemplate,
});
errors.push(...smokeErrors);

// 6. Verify all classic BUILTIN_STAGES in src/data/quizzes.ts are covered by CLASSIC_ADVENTURE_STAGE_IDS
const quizzesPath = path.join(ROOT, 'src', 'data', 'quizzes.ts');
const manifestTsPath = path.join(ROOT, 'src', 'data', 'curriculum', 'papermorphManifest.ts');
let classicStageCount = 0;
if (fs.existsSync(quizzesPath) && fs.existsSync(manifestTsPath)) {
  const quizzesSrc = fs.readFileSync(quizzesPath, 'utf8');
  const manifestTsSrc = fs.readFileSync(manifestTsPath, 'utf8');
  const classicMatches = quizzesSrc.match(/^\s{4}id:\s*'([^']+)'/gm) ?? [];
  const classicIds = classicMatches
    .map((m) => m.match(/'([^']+)'/)?.[1])
    .filter(Boolean);
  classicStageCount = classicIds.length;
  for (const cid of classicIds) {
    if (!manifestTsSrc.includes(`'${cid}'`)) {
      errors.push(`綜合冒險關卡缺少通用互動解說支援（請加入 CLASSIC_ADVENTURE_STAGE_IDS）：${cid}`);
    }
  }
}

const totalSciModes = Object.values(usedSciModes).reduce((acc, s) => acc + s.size, 0);
console.log(
  `[validate-explainers] flagships=${chapters.length}, universal=${totalLessonsCount} curriculum + ${classicStageCount} classic (${usedTemplates.size} templates, ${totalSciModes} sci-modes, ${usedRectShapes.size} shapes, ${sampleSpecsByTemplate.size} smoke cases, ${univBytes} bytes), libJs=${libJsBytes} bytes, scannedFiles=${allExplainerFiles.length}`,
);

if (errors.length > 0) {
  console.error(`\n❌ 純 HTML 互動解說稽核失敗（${errors.length} 項問題）：`);
  for (const err of errors) {
    console.error(`  - ${err}`);
  }
  process.exit(1);
}

console.log('✅ 純 HTML 互動解說稽核與冒煙執行通過（0 錯誤）');

