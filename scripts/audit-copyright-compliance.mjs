#!/usr/bin/env node
/**
 * Copyright, Trademark & Third-Party License Compliance Gate
 *
 * Checks:
 * 1. THIRD_PARTY_NOTICES.md completeness (MOE CC BY-ND 3.0 TW, Arphic, OFL 1.1, GitHub Issues takedown).
 * 2. LICENSE declares third-party asset exception.
 * 3. package-lock.json dependency license allowlist (blocks GPL/AGPL/SSPL/BUSL/CC-NC/UNLICENSED).
 * 4. public/audio/ files are registered in scripts/local-lang-audio-manifest.json with MOE sourceUrl.
 * 5. No unauthorized external image hotlinks in src/ or public/.
 * 6. content/curriculum-sources/ verbatim_excerpt <= 250 chars & no redundant local_file when source_url exists.
 * 7. High-risk copyright infringement phrases absent from packs/, lessons/, study-notes/, study-notes-overrides/.
 * 8. LegalAttributionModal exists, includes disclaimer & MOE attribution, and is mounted in App.tsx.
 *
 * Usage:
 *   node scripts/audit-copyright-compliance.mjs
 *   node scripts/audit-copyright-compliance.mjs --report   # also emit ratchet inventory warnings
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');
const REPORT_MODE = process.argv.includes('--report');

const errors = [];
const warnings = [];

function walkFiles(dir, predicate = () => true) {
  if (!fs.existsSync(dir)) return [];
  const results = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...walkFiles(full, predicate));
    } else if (entry.isFile() && predicate(full)) {
      results.push(full);
    }
  }
  return results.sort();
}

function rel(filePath) {
  return path.relative(ROOT, filePath).replace(/\\/g, '/');
}

// 1. THIRD_PARTY_NOTICES.md completeness
const noticesPath = path.join(ROOT, 'THIRD_PARTY_NOTICES.md');
if (!fs.existsSync(noticesPath)) {
  errors.push('缺少 THIRD_PARTY_NOTICES.md 第三方授權聲明檔');
} else {
  const notices = fs.readFileSync(noticesPath, 'utf8');
  const requiredTokens = [
    ['CC BY-ND 3.0', '缺少 CC BY-ND 3.0 TW 條款說明'],
    ['臺灣台語常用詞辭典', '缺少教育部《臺灣台語常用詞辭典》歸屬'],
    ['臺灣客語辭典', '缺少教育部《臺灣客語辭典》歸屬'],
    ['重編國語辭典修訂本', '缺少教育部《重編國語辭典修訂本》歸屬'],
    ['Arphic', '缺少 Make Me a Hanzi / Arphic Public License 歸屬'],
    ['OFL', '缺少 Google Fonts SIL OFL 1.1 歸屬'],
    ['非出版社官方', '缺少出版社商標非官方免責聲明'],
    ['github.com/lucifer0427/edu-quiz-play/issues', '缺少 GitHub Issues 通知下架窗口連結'],
  ];
  for (const [token, msg] of requiredTokens) {
    if (!notices.includes(token)) errors.push(`THIRD_PARTY_NOTICES.md ${msg}`);
  }
}

// 2. LICENSE third-party exception
const licensePath = path.join(ROOT, 'LICENSE');
if (!fs.existsSync(licensePath)) {
  errors.push('缺少根目錄 LICENSE 檔案');
} else {
  const lic = fs.readFileSync(licensePath, 'utf8');
  if (!lic.includes('THIRD_PARTY_NOTICES.md')) {
    errors.push('LICENSE 尚未加註第三方資料／音檔授權例外（須指向 THIRD_PARTY_NOTICES.md）');
  }
}

// 3. package-lock.json license allowlist
const lockPath = path.join(ROOT, 'package-lock.json');
const BLOCKED_LIC_RE = /\b(GPL|AGPL|SSPL|BUSL|UNLICENSED|PROPRIETARY)\b|CC-BY-NC|NON-COMMERCIAL/i;
let checkedPackages = 0;
if (fs.existsSync(lockPath)) {
  const lock = JSON.parse(fs.readFileSync(lockPath, 'utf8'));
  for (const [pkgKey, meta] of Object.entries(lock.packages || {})) {
    if (!pkgKey) continue;
    checkedPackages++;
    const lic = String(meta.license || '').trim();
    if (lic && BLOCKED_LIC_RE.test(lic)) {
      errors.push(`package-lock.json 含黑名單授權套件：${pkgKey} (${lic})`);
    }
  }
}

// 4. public/audio/ provenance verification
const manifestPath = path.join(ROOT, 'scripts', 'local-lang-audio-manifest.json');
const audioDir = path.join(ROOT, 'public', 'audio');
const registeredAudio = new Set();
let manifestEntries = 0;
if (fs.existsSync(manifestPath)) {
  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  for (const lang of ['minnan', 'hakka']) {
    const group = manifest[lang] || {};
    for (const [stageId, items] of Object.entries(group)) {
      for (const item of items || []) {
        manifestEntries++;
        if (item.file) registeredAudio.add(path.normalize(path.join(ROOT, 'public', item.file)));
        const srcUrl = String(item.sourceUrl || '');
        if (!srcUrl.startsWith('https://sutian.moe.edu.tw/') && !srcUrl.startsWith('https://hakkadict.moe.edu.tw/')) {
          errors.push(`音檔來源非教育部授權網域：${stageId} -> ${srcUrl}`);
        }
      }
    }
  }
}
const audioFiles = walkFiles(audioDir, (p) => /\.(mp3|wav|ogg|m4a)$/i.test(p));
for (const af of audioFiles) {
  if (!registeredAudio.has(path.normalize(af))) {
    errors.push(`發現未登記授權來源之音檔：${rel(af)}`);
  }
}

// 5. No unauthorized external image hotlinks in src/ or public/
const ALLOWED_EXT_IMG_HOSTS = new Set([]);
const EXT_IMG_RE = /https?:\/\/[^\s"'`)>]+\.(?:png|jpe?g|webp|gif|svg)(?:\?[^\s"'`)>]*)?/gi;
const codeFiles = [
  ...walkFiles(path.join(ROOT, 'src'), (p) => /\.(ts|tsx|css|json)$/.test(p) && !p.includes('__tests__')),
  ...walkFiles(path.join(ROOT, 'public'), (p) => /\.(html|js|css)$/.test(p)),
];
let scannedExtUrls = 0;
for (const cf of codeFiles) {
  const text = fs.readFileSync(cf, 'utf8');
  for (const m of text.matchAll(EXT_IMG_RE)) {
    scannedExtUrls++;
    try {
      const u = new URL(m[0]);
      if (!ALLOWED_EXT_IMG_HOSTS.has(u.hostname)) {
        errors.push(`發現未授權外部圖片熱連結：${rel(cf)} -> ${m[0]}`);
      }
    } catch {
      // ignore malformed URL fragments
    }
  }
}

// 6. content/curriculum-sources/ excerpt length & redundant local_file
const sourceFiles = walkFiles(path.join(ROOT, 'content', 'curriculum-sources'), (p) => p.endsWith('.json'));
const MAX_EXCERPT_LEN = 250;
let maxExcerptSeen = 0;
for (const sf of sourceFiles) {
  const data = JSON.parse(fs.readFileSync(sf, 'utf8'));
  for (const s of data.sources || []) {
    if (s.source_url && s.local_file) {
      errors.push(`來源同時存在 source_url 與多餘 local_file（請將 local_file 設為 null）：${rel(sf)} (${s.id}: ${s.local_file})`);
    }
    if (s.local_file && (s.local_file.includes('/') || s.local_file.includes('\\'))) {
      errors.push(`local_file 不可含路徑分隔符：${rel(sf)} -> ${s.local_file}`);
    }
  }
  for (const u of data.units || []) {
    for (const l of u.lessons || []) {
      const ex = String(l.verbatim_excerpt || '');
      if (ex.length > maxExcerptSeen) maxExcerptSeen = ex.length;
      if (ex.length > MAX_EXCERPT_LEN) {
        errors.push(`verbatim_excerpt 超過 ${MAX_EXCERPT_LEN} 字上限（${ex.length} 字）：${rel(sf)} u${u.unit_no} l${l.lesson_no}`);
      }
    }
  }
}

// 7. High-risk copyright phrases in packs/, lessons/, study-notes/, study-notes-overrides/
const INFRINGEMENT_RE = /版權所有|翻印必究|©\s*(?:康軒|南一|翰林|何嘉仁|真平)|摘錄自課文|課文原文|課本第\s*\d+\s*頁|習作第\s*\d+\s*頁/;
const SCHOOL_RATCHET_RE = /大忠/;
const contentDirs = [
  path.join(ROOT, 'src', 'data', 'curriculum', 'packs'),
  path.join(ROOT, 'src', 'data', 'curriculum', 'lessons'),
  path.join(ROOT, 'src', 'data', 'curriculum', 'study-notes'),
  path.join(ROOT, 'src', 'data', 'curriculum', 'study-notes-overrides'),
];
let scannedContentFiles = 0;
let schoolRefCount = 0;
const schoolRefFiles = new Map();
for (const dir of contentDirs) {
  for (const cf of walkFiles(dir, (p) => p.endsWith('.json'))) {
    scannedContentFiles++;
    const raw = fs.readFileSync(cf, 'utf8');
    const hit = raw.match(INFRINGEMENT_RE);
    if (hit) {
      errors.push(`偵測到高風險侵權／照抄字樣「${hit[0]}」：${rel(cf)}`);
    }
    const matches = raw.match(new RegExp(SCHOOL_RATCHET_RE.source, 'g'));
    if (matches) {
      const relPath = rel(cf);
      if (relPath.includes('study-notes/') || relPath.includes('study-notes-overrides/')) {
        errors.push(`新增重點整理不可含特定校名字樣（${matches.length} 處）：${relPath}`);
      } else {
        schoolRefCount += matches.length;
        schoolRefFiles.set(relPath, matches.length);
      }
    }
  }
}
if (schoolRefCount > 0) {
  warnings.push(
    `[棘輪清冊] 既有題庫／微課程尚有 ${schoolRefCount} 處特定校名字樣（分布於 ${schoolRefFiles.size} 檔），建議後續分批去識別化；新增內容禁止再加入。`,
  );
}

// 8. LegalAttributionModal & App.tsx mount + public UI school cleanup
const modalPath = path.join(ROOT, 'src', 'components', 'LegalAttributionModal.tsx');
const appPath = path.join(ROOT, 'src', 'App.tsx');
const filterBarPath = path.join(ROOT, 'src', 'components', 'world-map', 'CurriculumFilterBar.tsx');
if (!fs.existsSync(modalPath)) {
  errors.push('缺少 src/components/LegalAttributionModal.tsx');
} else {
  const modal = fs.readFileSync(modalPath, 'utf8');
  for (const token of ['CC BY-ND 3.0', '非出版社官方', 'Arphic', 'OFL', 'github.com/lucifer0427/edu-quiz-play/issues']) {
    if (!modal.includes(token)) {
      errors.push(`LegalAttributionModal.tsx 缺少必要揭露文字：${token}`);
    }
  }
}
if (fs.existsSync(appPath)) {
  const app = fs.readFileSync(appPath, 'utf8');
  if (!app.includes('LegalAttributionModal')) {
    errors.push('src/App.tsx 尚未掛載 LegalAttributionModal');
  }
}
if (fs.existsSync(filterBarPath)) {
  const fb = fs.readFileSync(filterBarPath, 'utf8');
  if (fb.includes('{school}')) {
    errors.push('CurriculumFilterBar.tsx 仍在公開 UI 直接輸出特定校名 {school}');
  }
  if (!fb.includes('非出版社官方')) {
    errors.push('CurriculumFilterBar.tsx 缺少「非出版社官方」標示');
  }
}

console.log(
  `[audit:copyright] Checked ${checkedPackages} locked packages, ${audioFiles.length} audio files (${manifestEntries} refs), ${sourceFiles.length} sources (max excerpt ${maxExcerptSeen} chars), ${scannedContentFiles} content packs, ${scannedExtUrls} ext image URLs.`,
);

if (REPORT_MODE && warnings.length > 0) {
  console.log('\n=== Ratchet Inventory Report ===');
  for (const w of warnings) console.warn(`  WARN: ${w}`);
  if (schoolRefFiles.size > 0) {
    for (const [file, cnt] of schoolRefFiles.entries()) {
      console.warn(`    - ${file} (${cnt})`);
    }
  }
} else if (warnings.length > 0) {
  console.log(`  INFO: ${warnings.length} ratchet inventory item(s) tracked (run with --report for details).`);
}

if (errors.length > 0) {
  console.error(`\n[audit:copyright] FAILED with ${errors.length} error(s):`);
  for (const e of errors) console.error(`  ERROR: ${e}`);
  process.exit(1);
}

console.log('[audit:copyright] PASSED (0 compliance errors).');
