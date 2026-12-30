import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');

const AUDIO_ROOT = path.join(ROOT, 'public', 'audio');
const PACKS_DIR = path.join(ROOT, 'src', 'data', 'curriculum', 'packs');
const LESSONS_DIR = path.join(ROOT, 'src', 'data', 'curriculum', 'lessons');
const MANIFEST_PATH = path.join(ROOT, 'scripts', 'local-lang-audio-manifest.json');
const MIN_AUDIO_BYTES = 1024;
const AUDIO_REF_RE = /\/?(audio\/[a-z0-9_/-]+\.mp3)/gi;

function walkFiles(dir) {
  if (!fs.existsSync(dir)) return [];
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      out.push(...walkFiles(full));
    } else {
      out.push(full);
    }
  }
  return out;
}

const errors = [];

// 1. Collect all actual MP3 files under public/audio/
const diskAudioMap = new Map();
for (const file of walkFiles(AUDIO_ROOT)) {
  if (!file.toLowerCase().endsWith('.mp3')) continue;
  const rel = path.relative(path.join(ROOT, 'public'), file).replace(/\\/g, '/');
  const stat = fs.statSync(file);
  diskAudioMap.set(rel, stat.size);
  if (stat.size <= MIN_AUDIO_BYTES) {
    errors.push(`音檔過小或損壞（${stat.size} bytes ≤ ${MIN_AUDIO_BYTES}）：public/${rel}`);
  }
}

// 2. Collect all audio references from packs and lessons JSON
const curriculumRefs = new Set();
const curriculumFiles = [
  ...walkFiles(PACKS_DIR).filter((f) => f.endsWith('.json')),
  ...walkFiles(LESSONS_DIR).filter((f) => f.endsWith('.json')),
];
for (const file of curriculumFiles) {
  const txt = fs.readFileSync(file, 'utf8');
  AUDIO_REF_RE.lastIndex = 0;
  let match;
  while ((match = AUDIO_REF_RE.exec(txt)) !== null) {
    curriculumRefs.add(match[1]);
  }
}

// 3. Collect all manifest references (read local `file` field only, ignore remote `sourceUrl`)
const manifestRefs = new Set();
if (fs.existsSync(MANIFEST_PATH)) {
  const manifestData = JSON.parse(fs.readFileSync(MANIFEST_PATH, 'utf8'));
  for (const lang of ['minnan', 'hakka']) {
    const byStage = manifestData?.[lang];
    if (!byStage || typeof byStage !== 'object') continue;
    for (const entries of Object.values(byStage)) {
      if (!Array.isArray(entries)) continue;
      for (const entry of entries) {
        const rel = String(entry?.file ?? '').trim().replace(/^\/+/, '');
        if (rel) manifestRefs.add(rel);
      }
    }
  }
}

// 4. Orphan check: files on disk not referenced by any curriculum pack/lesson
for (const rel of [...diskAudioMap.keys()].sort()) {
  if (!curriculumRefs.has(rel)) {
    errors.push(`孤兒音檔（未被任何題庫或微課程引用）：public/${rel}`);
  }
}

// 5. Missing check: curriculum refs missing on disk
for (const rel of [...curriculumRefs].sort()) {
  if (!diskAudioMap.has(rel)) {
    errors.push(`題庫／微課程引用的音檔不存在：public/${rel}`);
  }
}

// 6. Manifest check: manifest entries missing on disk
for (const rel of [...manifestRefs].sort()) {
  if (!diskAudioMap.has(rel)) {
    errors.push(`local-lang-audio-manifest.json 引用的音檔不存在：public/${rel}`);
  }
}

console.log(
  `[audit-orphan-assets] disk=${diskAudioMap.size} mp3, curriculumRefs=${curriculumRefs.size}, manifestRefs=${manifestRefs.size}`,
);

if (errors.length > 0) {
  console.error(`\n❌ 靜態音檔資產稽核失敗（${errors.length} 項問題）：`);
  for (const err of errors.slice(0, 50)) {
    console.error(`  - ${err}`);
  }
  if (errors.length > 50) {
    console.error(`  ... 其餘 ${errors.length - 50} 項省略`);
  }
  process.exit(1);
}

console.log('✅ 靜態音檔資產稽核通過（0 孤兒、0 遺失、0 損壞）');
