import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');

function extractQuestionIds(packJson, fileLabel = '') {
  const ids = new Set();
  if (!packJson || !Array.isArray(packJson.stages)) return ids;
  for (const stage of packJson.stages) {
    if (!stage || !Array.isArray(stage.questions)) continue;
    for (const q of stage.questions) {
      if (q && typeof q.id === 'string' && q.id.trim()) {
        ids.add(q.id.trim());
      } else if (fileLabel) {
        throw new Error(`題目缺少有效 id：${fileLabel} (${stage?.id ?? 'unknown-stage'})`);
      }
    }
  }
  return ids;
}

function diffPackQuestionIds(basePack, currentPack, filePath) {
  const baseIds = extractQuestionIds(basePack, filePath);
  const currentIds = extractQuestionIds(currentPack, filePath);
  const removedIds = [...baseIds].filter((id) => !currentIds.has(id)).sort();
  const addedIds = [...currentIds].filter((id) => !baseIds.has(id)).sort();
  return { baseCount: baseIds.size, currentCount: currentIds.size, removedIds, addedIds };
}

function runSelfTest() {
  const base = {
    stages: [
      { id: 's1', questions: [{ id: 'q-1' }, { id: 'q-2' }] },
      { id: 's2', questions: [{ id: 'q-3' }] },
    ],
  };
  const addedOnly = {
    stages: [
      { id: 's1', questions: [{ id: 'q-1' }, { id: 'q-2' }, { id: 'q-4' }] },
      { id: 's2', questions: [{ id: 'q-3' }] },
    ],
  };
  const resAdd = diffPackQuestionIds(base, addedOnly, 'self-test.json');
  assert.deepEqual(resAdd.removedIds, []);
  assert.deepEqual(resAdd.addedIds, ['q-4']);

  const renamed = {
    stages: [
      { id: 's1', questions: [{ id: 'q-1' }, { id: 'q-2-renamed' }] },
      { id: 's2', questions: [{ id: 'q-3' }] },
    ],
  };
  const resRename = diffPackQuestionIds(base, renamed, 'self-test.json');
  assert.deepEqual(resRename.removedIds, ['q-2']);
  assert.deepEqual(resRename.addedIds, ['q-2-renamed']);

  const deleted = {
    stages: [
      { id: 's1', questions: [{ id: 'q-1' }] },
      { id: 's2', questions: [] },
    ],
  };
  const resDelete = diffPackQuestionIds(base, deleted, 'self-test.json');
  assert.deepEqual(resDelete.removedIds, ['q-2', 'q-3']);

  console.log('✅ check-question-ids self-test 通過（新增放行、改名攔截、刪除攔截）');
}

function git(args) {
  return execFileSync('git', args, { cwd: ROOT, encoding: 'utf8' });
}

const args = process.argv.slice(2);
if (args.includes('--self-test')) {
  runSelfTest();
  process.exit(0);
}

const baseIdx = args.indexOf('--base');
const baseRef = baseIdx >= 0 ? args[baseIdx + 1] : null;
if (baseIdx >= 0 && !baseRef) {
  console.error('❌ --base 需要指定 git ref（例如 --base origin/main）');
  process.exit(1);
}

const compareBase = baseRef
  ? git(['merge-base', baseRef, 'HEAD']).trim()
  : 'HEAD';
const diffRange = baseRef
  ? ['diff', '--name-status', `${compareBase}...HEAD`, '--', 'src/data/curriculum/packs']
  : ['diff', '--name-status', 'HEAD', '--', 'src/data/curriculum/packs'];

const rawStatus = git(diffRange).trim();
if (!rawStatus) {
  console.log(
    `✅ 既有題目 id 鎖定檢查通過（相對 ${baseRef ?? 'HEAD'} 無異動題庫包）`,
  );
  process.exit(0);
}

const violations = [];
let checkedFiles = 0;

for (const line of rawStatus.split('\n')) {
  const parts = line.split('\t');
  const status = parts[0];
  const relPath = parts[status.startsWith('R') ? 2 : 1];
  const oldRelPath = parts[1];
  if (!oldRelPath || !oldRelPath.endsWith('.json')) continue;

  if (status === 'A') {
    continue; // 新增題庫包無既有 ID 風險
  }
  if (status === 'D') {
    violations.push(`既有題庫包被刪除：${oldRelPath}`);
    continue;
  }

  checkedFiles += 1;
  const baseRaw = git(['show', `${compareBase}:${oldRelPath}`]);
  const basePack = JSON.parse(baseRaw);

  const currentRaw = baseRef
    ? git(['show', `HEAD:${relPath}`])
    : fs.readFileSync(path.join(ROOT, relPath), 'utf8');
  const currentPack = JSON.parse(currentRaw);

  const { removedIds, addedIds } = diffPackQuestionIds(basePack, currentPack, relPath);
  if (removedIds.length > 0) {
    violations.push(
      `${relPath} 異動或刪除了 ${removedIds.length} 個既有題目 id：${removedIds.slice(0, 10).join(', ')}${removedIds.length > 10 ? ' ...' : ''}`,
    );
  } else if (addedIds.length > 0) {
    console.log(`[check-question-ids] ${relPath}: +${addedIds.length} 新題目（既有 id 全數保留）`);
  }
}

if (violations.length > 0) {
  console.error(`\n❌ 既有題目 id 鎖定檢查失敗（${violations.length} 項違規）：`);
  for (const v of violations) {
    console.error(`  - ${v}`);
  }
  console.error('說明：既有題目 id 連動學童錯題本與 FSRS 記憶樹紀錄，禁止改名或刪除。');
  process.exit(1);
}

console.log(
  `✅ 既有題目 id 鎖定檢查通過（已檢核 ${checkedFiles} 份異動題庫包，0 既有 id 遺失）`,
);
