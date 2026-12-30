import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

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
  }

  if (file.endsWith('.js') && /\binnerHTML\s*=/.test(content)) {
    errors.push(`禁止直接指派 innerHTML（請改用 DOM createElement / textContent）：${rel}`);
  }
}

// 4. Verify public/_headers permits same-origin framing of /papermorph/*
const headersPath = path.join(ROOT, 'public', '_headers');
if (fs.existsSync(headersPath)) {
  const headersTxt = fs.readFileSync(headersPath, 'utf8');
  if (!headersTxt.includes("frame-src 'self'")) {
    errors.push("public/_headers 缺少 frame-src 'self'，將阻擋同源互動解說 iframe");
  }
  if (!headersTxt.includes('/papermorph/*') || !headersTxt.includes('SAMEORIGIN')) {
    errors.push('public/_headers 缺少 /papermorph/* SAMEORIGIN 覆寫區塊');
  }
}

console.log(
  `[validate-explainers] chapters=${chapters.length}, libJs=${libJsBytes} bytes, scannedFiles=${allExplainerFiles.length}`,
);

if (errors.length > 0) {
  console.error(`\n❌ 純 HTML 互動解說稽核失敗（${errors.length} 項問題）：`);
  for (const err of errors) {
    console.error(`  - ${err}`);
  }
  process.exit(1);
}

console.log('✅ 純 HTML 互動解說稽核通過（0 錯誤）');
