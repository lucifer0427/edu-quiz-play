import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');

const args = process.argv.slice(2);
const targetArg = args.find((a) => a.startsWith('--target='));
const target = targetArg ? targetArg.split('=')[1] : 'workers';
const strictSw = args.includes('--strict-sw');

if (target !== 'workers' && target !== 'pages') {
  console.error(`❌ 不支援的部署目標：${target}（僅支援 workers 或 pages）`);
  process.exit(1);
}

const errors = [];
const warnings = [];

const distIndexPath = path.join(ROOT, 'dist', 'index.html');
const distSwPath = path.join(ROOT, 'dist', 'sw.js');
const publicSwPath = path.join(ROOT, 'public', 'sw.js');

if (!fs.existsSync(distIndexPath)) {
  errors.push('找不到 dist/index.html，請先執行 npm run build');
} else {
  const html = fs.readFileSync(distIndexPath, 'utf8');
  const hasSubpath = html.includes('/edu-quiz-play/');

  if (target === 'workers') {
    if (hasSubpath) {
      errors.push(
        'dist/index.html 包含 /edu-quiz-play/ 子路徑，禁止部署至 Cloudflare Workers 根路徑！請移除 VITE_BASE_PATH 重新執行 npm run build。',
      );
    }
    const manifestPath = path.join(ROOT, 'dist', 'manifest.webmanifest');
    if (fs.existsSync(manifestPath)) {
      const manifest = fs.readFileSync(manifestPath, 'utf8');
      if (manifest.includes('/edu-quiz-play/')) {
        errors.push('dist/manifest.webmanifest 包含 /edu-quiz-play/ 子路徑污染。');
      }
    }
  } else if (target === 'pages') {
    if (!hasSubpath) {
      errors.push(
        'dist/index.html 缺少 /edu-quiz-play/ 子路徑，不符合 GitHub Pages 部署規範！請帶入 VITE_BASE_PATH=/edu-quiz-play/ 重新建置。',
      );
    }
  }
}

const CACHE_NAME_RE = /const\s+CACHE_NAME\s*=\s*['"](edu-quiz-play-v\d+)['"]\s*;/;
let publicCacheName = null;
let distCacheName = null;

if (!fs.existsSync(publicSwPath)) {
  errors.push('找不到 public/sw.js');
} else {
  const publicSw = fs.readFileSync(publicSwPath, 'utf8');
  const m = publicSw.match(CACHE_NAME_RE);
  if (!m) {
    errors.push("public/sw.js 缺少有效的 const CACHE_NAME = 'edu-quiz-play-v<N>';");
  } else {
    publicCacheName = m[1];
  }
}

if (!fs.existsSync(distSwPath)) {
  errors.push('找不到 dist/sw.js（請先執行 npm run build）');
} else {
  const distSw = fs.readFileSync(distSwPath, 'utf8');
  const m = distSw.match(CACHE_NAME_RE);
  if (!m) {
    errors.push("dist/sw.js 缺少有效的 const CACHE_NAME = 'edu-quiz-play-v<N>';");
  } else {
    distCacheName = m[1];
  }
}

if (publicCacheName && distCacheName && publicCacheName !== distCacheName) {
  errors.push(
    `dist/sw.js（${distCacheName}）與 public/sw.js（${publicCacheName}）快取版本不一致，請重新執行 npm run build`,
  );
}

// 檢查 src/ 或 public/ 異動是否已同步升級 sw.js CACHE_NAME
try {
  const dirty = execFileSync('git', ['status', '--porcelain'], {
    cwd: ROOT,
    encoding: 'utf8',
  }).trim();
  const changedFiles = dirty
    ? execFileSync('git', ['diff', '--name-only', 'HEAD'], {
        cwd: ROOT,
        encoding: 'utf8',
      })
        .trim()
        .split('\n')
        .filter(Boolean)
    : execFileSync('git', ['diff', '--name-only', 'HEAD~1..HEAD'], {
        cwd: ROOT,
        encoding: 'utf8',
      })
        .trim()
        .split('\n')
        .filter(Boolean);

  const hasAppChange = changedFiles.some(
    (f) => f.startsWith('src/') || (f.startsWith('public/') && f !== 'public/sw.js'),
  );
  const swChanged = changedFiles.includes('public/sw.js');

  if (hasAppChange && !swChanged) {
    const msg = `偵測到 src/ 或 public/ 有異動但 public/sw.js（${publicCacheName ?? 'unknown'}）未同步升版；發布前請確認是否需要遞增 CACHE_NAME 以避免舊快取殘留。`;
    if (strictSw) {
      errors.push(msg);
    } else {
      warnings.push(msg);
    }
  }
} catch {
  // 若於淺層 clone 或無 HEAD~1 環境略過 git 比較
}

console.log(
  `[check-deploy-safety] target=${target}, CACHE_NAME=${publicCacheName ?? 'missing'}`,
);

if (warnings.length > 0) {
  console.warn('\n⚠️ 部署提醒：');
  for (const w of warnings) {
    console.warn(`  - ${w}`);
  }
}

if (errors.length > 0) {
  console.error(`\n❌ 部署安全檢查失敗（${errors.length} 項問題）：`);
  for (const err of errors) {
    console.error(`  - ${err}`);
  }
  process.exit(1);
}

console.log(`✅ 部署安全檢查通過（target=${target}）`);
