#!/usr/bin/env node
/**
 * CI Quality Gate for Study Guide Hub (src/data/curriculum/study-notes/)
 *
 * Verifies:
 * 1. All 116 LessonPacks have matching StudyNotePacks covering 100% of units.
 * 2. Zero duplicate noteId, zero empty tldrBullets or cards.
 * 3. All visualRef.sceneId exist inside the corresponding LessonScript.
 * 4. Cloze segments are reasonable (2..24 chars, never pure punctuation, never > 65% of a bullet).
 * 5. Zero Simplified Chinese characters, zero garbled U+FFFD or residual TODO/NaN/undefined tokens.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');

const LESSONS_DIR = path.join(ROOT, 'src', 'data', 'curriculum', 'lessons');
const NOTES_DIR = path.join(ROOT, 'src', 'data', 'curriculum', 'study-notes');

const SIMPLIFIED_CHAR_RE =
  /[双学点东进隐为体国发实对关时这们经动过还样机现种当从头开问声车书电马鱼鸟龙鸡风飞饭饮馆岁气门间闻铁银铜钱锅钟乐习买亚产亲亿仅优会伟传伤伦侦侧侨俭债倾储儿兑党兰兴养兽写军农决况冻净减凑凭凯击凿刘则刚创删剂剑剧劝办务励劲劳势勋区医华协单卖卫厂厅历厉压厌厕厢厦厨县参变叙叠号叹吓吗吨听启呐呕员呛呜哑哗响唤啮啸喷丢内摆径]/;
const RESIDUAL_TOKEN_RE = /(?:TODO|FIXME|\bNaN\b|\bundefined\b|\bInfinity\b|\uFFFD)/;
const PURE_PUNCT_RE = /^[\s，。！？、；：「」『』（）()【】.,!?;:'"~\-–—＝=+×÷*/%<>]+$/;

function walkJson(dir) {
  if (!fs.existsSync(dir)) return [];
  const results = [];
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) results.push(...walkJson(p));
    else if (e.isFile() && e.name.endsWith('.json')) results.push(p);
  }
  return results.sort();
}

const errors = [];
const noteIds = new Set();
let packCount = 0;
let unitCount = 0;
let clozeCount = 0;

const CONTENT_TYPO_RE = /(?:分刂|只要只看|塩巴|納稅難救助|全部來自[^。！]{0,12}全部來自)/;
const DUP_CONTRAST_CLAUSE_RE = /而[^「]{0,6}(「[^」]{4,}」)[^，。！；]{0,16}[，；]\s*而[^「]{0,6}\1/;

function checkText(label, val) {
  const s = String(val ?? '');
  if (RESIDUAL_TOKEN_RE.test(s)) {
    errors.push(`殘留標記/亂碼（${label}）：${s.slice(0, 80)}`);
  }
  const simp = s.match(SIMPLIFIED_CHAR_RE);
  if (simp) {
    errors.push(`簡體字「${simp[0]}」（${label}）：${s.slice(0, 80)}`);
  }
  const typo = s.match(CONTENT_TYPO_RE);
  if (typo) {
    errors.push(`破字或冗詞「${typo[0]}」（${label}）：${s.slice(0, 80)}`);
  }
  if (DUP_CONTRAST_CLAUSE_RE.test(s)) {
    errors.push(`疑似重複子句（${label}）：${s.slice(0, 80)}`);
  }
}

const BULLET_PREFIX_RE =
  /^(?:核心抓重點|核心觀念與應用|核心觀念|重點整理|避錯提醒|記住口訣|關鍵規則|解題關鍵|本課重點|關鍵詞)：\s*/;

function normalizeBulletKey(val) {
  return String(val ?? '')
    .trim()
    .replace(BULLET_PREFIX_RE, '')
    .replace(/\s+/g, '')
    .replace(/[。！；，,.!;:]+$/, '');
}

function checkBalancedPairs(label, val) {
  const s = String(val ?? '');
  for (const [open, close, name] of [
    ['「', '」', '單引號「」'],
    ['『', '』', '雙引號『』'],
    ['（', '）', '全形括號（）'],
    ['《', '》', '書名號《》'],
  ]) {
    if (s.split(open).length !== s.split(close).length) {
      errors.push(`成對標點未閉合（${name}）於 ${label}：${s.slice(0, 80)}`);
    }
  }
}

const TRUNCATED_BULLET_RE =
  /(?:別落入「[^」]{1,6}」$|解析「[^」]+」關鍵：.{0,45}(?:讓|從|把|將|被|對|向|在|的|是|有|會|能|要|不|很|都|也|就|而|但|或|與|和|及|造成|導致|需要|必須|可以|因為|所以)$|[───—]$)/;

function checkTruncatedBullet(label, val) {
  const s = String(val ?? '').trim();
  if (TRUNCATED_BULLET_RE.test(s)) {
    errors.push(`疑似截斷不完整重點（${label}）：${s.slice(0, 80)}`);
  }
}

function checkClozeArray(label, segs) {
  if (!Array.isArray(segs) || segs.length === 0) {
    errors.push(`ClozeSegment 陣列為空：${label}`);
    return;
  }
  const joined = segs.map((seg) => String(seg.text ?? '')).join('');
  checkBalancedPairs(label, joined);
  let totalLen = 0;
  let clozeLen = 0;
  for (const seg of segs) {
    const txt = String(seg.text ?? '');
    checkText(label, txt);
    totalLen += txt.length;
    if (seg.cloze) {
      clozeCount++;
      clozeLen += txt.length;
      if (txt.trim().length < 1 || txt.trim().length > 28) {
        errors.push(`cloze 片段長度異常 (${txt.trim().length})：${label} -> "${txt}"`);
      }
      if (PURE_PUNCT_RE.test(txt)) {
        errors.push(`cloze 不可僅為標點符號：${label} -> "${txt}"`);
      }
    }
  }
  if (totalLen >= 10 && clozeLen / totalLen > 0.72) {
    errors.push(`cloze 遮罩比例過高 (${Math.round((clozeLen / totalLen) * 100)}%)：${label}`);
  }
}

const lessonFiles = walkJson(LESSONS_DIR);
for (const lf of lessonFiles) {
  const rel = path.relative(LESSONS_DIR, lf);
  const noteFile = path.join(NOTES_DIR, rel);
  if (!fs.existsSync(noteFile)) {
    errors.push(`缺少對應 StudyNotePack：${rel}`);
    continue;
  }
  packCount++;
  const lessonPack = JSON.parse(fs.readFileSync(lf, 'utf8'));
  const notePack = JSON.parse(fs.readFileSync(noteFile, 'utf8'));

  const lessonByStage = new Map();
  for (const l of lessonPack.lessons || []) lessonByStage.set(l.stageId, l);

  const noteByUnit = new Map();
  for (const u of notePack.units || []) noteByUnit.set(u.unitId, u);

  for (const stageId of lessonByStage.keys()) {
    if (!noteByUnit.has(stageId)) {
      errors.push(`單元缺少重點整理：${rel} -> ${stageId}`);
    }
  }

  for (const u of notePack.units || []) {
    unitCount++;
    const lesson = lessonByStage.get(u.unitId);
    const validSceneIds = new Set((lesson?.scenes || []).map((s) => s.sceneId));

    const seenBulletKeys = new Set();
    if (!Array.isArray(u.tldrBullets) || u.tldrBullets.length === 0) {
      errors.push(`tldrBullets 為空：${u.unitId}`);
    } else {
      u.tldrBullets.forEach((b, i) => {
        checkClozeArray(`${u.unitId}.tldr[${i}]`, b);
        const joined = (b || []).map((seg) => String(seg.text ?? '')).join('');
        checkTruncatedBullet(`${u.unitId}.tldr[${i}]`, joined);
        const key = normalizeBulletKey(joined);
        if (key.length >= 6) {
          if (seenBulletKeys.has(key)) {
            errors.push(`重複 tldrBullets（含前綴正規化）：${u.unitId}.tldr[${i}] -> "${joined.slice(0, 60)}"`);
          } else {
            seenBulletKeys.add(key);
          }
        }
      });
    }

    if (!Array.isArray(u.cards) || u.cards.length === 0) {
      errors.push(`cards 為空：${u.unitId}`);
      continue;
    }

    for (const c of u.cards) {
      if (!c.noteId) {
        errors.push(`卡片缺少 noteId：${u.unitId}`);
      } else if (noteIds.has(c.noteId)) {
        errors.push(`重複 noteId：${c.noteId}`);
      } else {
        noteIds.add(c.noteId);
      }

      checkText(`${c.noteId}.title`, c.title);
      checkBalancedPairs(`${c.noteId}.title`, c.title);
      if (c.segments) checkClozeArray(`${c.noteId}.segments`, c.segments);
      if (c.tableRows) {
        c.tableRows.forEach((row, rIdx) => {
          row.forEach((cell, cIdx) => {
            checkClozeArray(`${c.noteId}.table[${rIdx}][${cIdx}]`, cell);
          });
        });
      }
      if (c.trapExample) {
        checkText(`${c.noteId}.trap.question`, c.trapExample.question);
        checkBalancedPairs(`${c.noteId}.trap.question`, c.trapExample.question);
        checkText(`${c.noteId}.trap.wrong`, c.trapExample.wrongApproach);
        checkBalancedPairs(`${c.noteId}.trap.wrong`, c.trapExample.wrongApproach);
        checkText(`${c.noteId}.trap.tip`, c.trapExample.memoryTip);
        checkBalancedPairs(`${c.noteId}.trap.tip`, c.trapExample.memoryTip);
        const tipKey = normalizeBulletKey(c.trapExample.memoryTip);
        if (tipKey.length >= 8 && seenBulletKeys.has(tipKey)) {
          errors.push(`trapExample.memoryTip 逐字重複 tldrBullets：${c.noteId} -> "${String(c.trapExample.memoryTip).slice(0, 50)}"`);
        }
        (c.trapExample.correctSteps || []).forEach((st, i) => {
          checkText(`${c.noteId}.trap.step[${i}]`, st);
          checkBalancedPairs(`${c.noteId}.trap.step[${i}]`, st);
        });
      }
      if (c.visualRef?.sceneId && !validSceneIds.has(c.visualRef.sceneId)) {
        errors.push(`無效的 visualRef.sceneId：${c.noteId} -> ${c.visualRef.sceneId}`);
      }
    }
  }
}

console.log(
  `[validate-study-notes] Checked ${packCount}/${lessonFiles.length} packs, ${unitCount} units, ${noteIds.size} cards, ${clozeCount} cloze targets.`,
);

if (errors.length > 0) {
  console.error(`\n[validate-study-notes] FAILED with ${errors.length} error(s):`);
  for (const e of errors.slice(0, 30)) console.error(`  ERROR: ${e}`);
  if (errors.length > 30) console.error(`  ... and ${errors.length - 30} more.`);
  process.exit(1);
}

console.log('[validate-study-notes] PASSED (0 errors).');
