#!/usr/bin/env node
/**
 * Build-time SSOT Study Note Synthesizer
 *
 * Synthesizes 116 StudyNotePack JSON files under src/data/curriculum/study-notes/
 * strictly from original micro-lessons (src/data/curriculum/lessons/), quiz pack
 * tags/metadata (src/data/curriculum/packs/), and grade catalog metadata
 * (src/data/curriculum/catalog-g*.json).
 *
 * COPYRIGHT GUARANTEE:
 * - NEVER reads content/curriculum-sources/ verbatim_excerpt as study note prose.
 * - Merges curated 100%-original overrides from src/data/curriculum/study-notes-overrides/.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  MIN_BULLET_EXACT_KEY_LEN,
  normalizeBulletKey,
} from './study-note-utils.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');

const LESSONS_DIR = path.join(ROOT, 'src', 'data', 'curriculum', 'lessons');
const PACKS_DIR = path.join(ROOT, 'src', 'data', 'curriculum', 'packs');
const CATALOG_DIR = path.join(ROOT, 'src', 'data', 'curriculum');
const OVERRIDES_DIR = path.join(ROOT, 'src', 'data', 'curriculum', 'study-notes-overrides');
const OUT_DIR = path.join(ROOT, 'src', 'data', 'curriculum', 'study-notes');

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

const PURE_PUNCT_RE = /^[\s，。！？、；：「」『』（）()【】.,!?;:'"~\-–—＝=+×÷*/%<>]+$/;
const CLOZE_TARGET_RE = /(「[^「」]{2,18}」|『[^『』]{2,18}』|\d+(?:[.,]\d+)?\s*(?:%|°C|公分|公尺|公里|毫升|公升|公克|公斤|平方公分|平方公尺|立方公分|小時|分鐘|秒|度|元|個)?)/g;

/**
 * Splits text into ClozeSegment[] keeping cloze ratio <= 55% and excluding
 * pure punctuation or overly short/long spans.
 */
function buildClozeSegments(rawText) {
  const text = String(rawText || '').trim();
  if (!text) return [];
  if (text.length < 6) return [{ text }];

  const segments = [];
  let lastIndex = 0;
  let clozeChars = 0;

  for (const match of text.matchAll(CLOZE_TARGET_RE)) {
    const idx = match.index ?? 0;
    const token = match[0];
    if (idx > lastIndex) {
      segments.push({ text: text.slice(lastIndex, idx) });
    }

    const stripped = token.replace(/^[「『]|[」』]$/g, '').trim();
    const validCloze =
      stripped.length >= 2 &&
      stripped.length <= 20 &&
      !PURE_PUNCT_RE.test(stripped) &&
      (clozeChars + stripped.length) / text.length <= 0.52;

    if (validCloze && (token.startsWith('「') || token.startsWith('『'))) {
      segments.push({ text: token.slice(0, 1) });
      segments.push({ text: stripped, cloze: true });
      segments.push({ text: token.slice(-1) });
      clozeChars += stripped.length;
    } else if (validCloze) {
      segments.push({ text: token, cloze: true });
      clozeChars += token.length;
    } else {
      segments.push({ text: token });
    }

    lastIndex = idx + token.length;
  }

  if (lastIndex < text.length) {
    segments.push({ text: text.slice(lastIndex) });
  }

  // Fallback: if no cloze target matched in a medium-length definition sentence,
  // gently mask the final clause after ＝ / = / ： / 是 if concise (2..16 chars).
  const hasAnyCloze = segments.some((s) => s.cloze);
  if (!hasAnyCloze && text.length >= 10 && text.length <= 80) {
    const sepMatch = text.match(/^(.*[＝=:：])([^，。！？；]{2,16})([。！]?)$/);
    if (sepMatch && !PURE_PUNCT_RE.test(sepMatch[2].trim())) {
      const target = sepMatch[2].trim();
      if (target.length / text.length <= 0.5) {
        return [
          { text: sepMatch[1] },
          { text: target, cloze: true },
          ...(sepMatch[3] ? [{ text: sepMatch[3] }] : []),
        ];
      }
    }
  }

  return segments.length > 0 ? segments : [{ text }];
}

function loadPublisherMap() {
  const map = new Map();
  for (let g = 1; g <= 6; g++) {
    const catPath = path.join(CATALOG_DIR, `catalog-g${g}.json`);
    if (!fs.existsSync(catPath)) continue;
    const cat = JSON.parse(fs.readFileSync(catPath, 'utf8'));
    for (const entry of cat.entries || []) {
      const key = `${entry.academicYear}-s${entry.semester}-g${entry.grade}-${entry.subjectId}`;
      const pub = String(entry.publisher || '').split('（')[0].trim();
      if (pub) map.set(key, pub);
    }
  }
  return map;
}

function extractEnglishWords(questions) {
  const words = new Set();
  const WORD_RE = /\b([a-zA-Z]{2,18})\b/g;
  const STOP = new Set([
    'the', 'and', 'for', 'are', 'but', 'not', 'you', 'all', 'can', 'her', 'was',
    'one', 'our', 'out', 'day', 'get', 'has', 'him', 'his', 'how', 'man', 'new',
    'now', 'old', 'see', 'two', 'way', 'who', 'did', 'its', 'let', 'put', 'say',
    'she', 'too', 'use', 'what', 'when', 'where', 'which', 'your', 'with', 'this',
    'that', 'from', 'they', 'have', 'does', 'will', 'about', 'there', 'into',
    'quiz', 'practice', 'quick', 'dialogue', 'grammar', 'vocabulary', 'boost',
    'spotlight', 'reading', 'word', 'sentence', 'blank', 'choose', 'correct',
    'answer', 'best', 'option', 'english', 'mean', 'means',
  ]);
  for (const q of questions || []) {
    const ans = String(q.options?.[q.answerIndex] || '').trim();
    if (/^[a-zA-Z][a-zA-Z\s'-]{1,20}$/.test(ans) && !ans.includes(' ')) {
      const low = ans.toLowerCase();
      if (!STOP.has(low)) words.add(ans);
    }
    for (const m of String(q.prompt || '').matchAll(/["「]([a-zA-Z]{2,18})["」]/g)) {
      const w = m[1];
      if (!STOP.has(w.toLowerCase())) words.add(w);
    }
    if (words.size >= 8) break;
  }
  return [...words].slice(0, 8);
}

function extractHanziChars(stage, lesson) {
  const chars = new Set();
  const textPool = [
    stage?.title || '',
    ...(lesson?.scenes || []).flatMap((s) => s.cognitiveChunks || []),
  ].join('');
  for (const ch of textPool) {
    if (/[\u4e00-\u9fff]/.test(ch)) {
      if (!'第課單元章節的了是在有和也就都而不與對把被為從向個之嗎呢吧喔呀啊一二三四五六七八九十'.includes(ch)) {
        chars.add(ch);
      }
    }
    if (chars.size >= 8) break;
  }
  return [...chars].slice(0, 8);
}

function cleanTags(questions) {
  const set = new Set();
  for (const q of questions || []) {
    for (const t of q.tags || []) {
      const clean = String(t).trim();
      if (clean && clean.length <= 20) set.add(clean);
      if (set.size >= 6) break;
    }
    if (set.size >= 6) break;
  }
  return [...set];
}

function inferExamScope(idx, total) {
  if (total <= 1) return 'midterm';
  return idx < Math.ceil(total / 2) ? 'midterm' : 'final';
}

function clampBulletCleanly(text, maxLen = 72) {
  const clean = String(text || '').trim();
  if (clean.length <= maxLen) return clean;
  let depthSingle = 0;
  let depthDouble = 0;
  let depthParen = 0;
  let depthBook = 0;
  let bestSent = -1;
  let bestClause = -1;
  for (let i = 0; i < Math.min(clean.length, maxLen); i++) {
    const ch = clean[i];
    if (ch === '「') depthSingle++;
    else if (ch === '」') depthSingle = Math.max(0, depthSingle - 1);
    else if (ch === '『') depthDouble++;
    else if (ch === '』') depthDouble = Math.max(0, depthDouble - 1);
    else if (ch === '（') depthParen++;
    else if (ch === '）') depthParen = Math.max(0, depthParen - 1);
    else if (ch === '《') depthBook++;
    else if (ch === '》') depthBook = Math.max(0, depthBook - 1);
    if (depthSingle === 0 && depthDouble === 0 && depthParen === 0 && depthBook === 0 && i >= 18) {
      if ('。！？'.includes(ch)) bestSent = i;
      else if ('；，'.includes(ch)) bestClause = i;
    }
  }
  let cut = bestSent !== -1 ? clean.slice(0, bestSent + 1) : bestClause !== -1 ? clean.slice(0, bestClause) : clean.slice(0, maxLen);
  for (const [open, close] of [
    ['「', '」'],
    ['『', '』'],
    ['（', '）'],
    ['《', '》'],
  ]) {
    while (cut.split(open).length > cut.split(close).length) {
      const idx = cut.lastIndexOf(open);
      cut = idx > 0 ? cut.slice(0, idx) : cut.replace(open, '');
    }
  }
  cut = cut
    .replace(/[，、；：──]+$/, '')
    .replace(/(?:必須|造成|導致|需要|可以|因為|所以|的|地|得|把|將|被|與|和|或|及|且|並|而|但|卻|讓|使|對|向|能|就|在|於|是|有)+$/, '')
    .trim();
  return cut && !/[。！？]$/.test(cut) ? `${cut}。` : cut;
}

function bigramSimilarity(a, b) {
  if (!a || !b) return 0;
  if (a.length < 2 || b.length < 2) return a === b ? 1 : 0;
  const setA = new Set();
  for (let i = 0; i < a.length - 1; i++) setA.add(a.slice(i, i + 2));
  const setB = new Set();
  for (let i = 0; i < b.length - 1; i++) setB.add(b.slice(i, i + 2));
  let inter = 0;
  for (const bg of setA) if (setB.has(bg)) inter++;
  const union = setA.size + setB.size - inter;
  return union === 0 ? 0 : inter / union;
}

function charOverlap(a, b) {
  if (!a || !b) return 0;
  const setA = new Set(a);
  const setB = new Set(b);
  const minSize = Math.min(setA.size, setB.size);
  if (minSize < 6) return 0;
  let inter = 0;
  for (const ch of setA) if (setB.has(ch)) inter++;
  return inter / minSize;
}

function synthesizeUnit(lesson, stage, meta, idx, total) {
  const unitId = lesson.stageId;
  const scenes = Array.isArray(lesson.scenes) ? lesson.scenes : [];
  const tags = cleanTags(stage?.questions);
  const trapKey = normalizeBulletKey(
    scenes
      .find((s) => s.workedExampleData?.commonErrorContrast)
      ?.workedExampleData?.commonErrorContrast?.replace(/^常見錯誤[:：]?\s*/, '') || '',
  );

  const isBoilerplateChunk = (text) =>
    /^梳理「核心概念：.*」觀察重點，連結前幕原理加深理解[。！]?$/.test(text) ||
    /^確認「.*」細節：別落入「/.test(text);
  const stripBoilerplatePrefix = (text) =>
    text.replace(/^核心觀念與應用[:：]\s*/, '').trim();

  // Collect TL;DR bullets from cognitiveChunks (3-5 concise, non-duplicate bullets)
  const chunkPool = [];
  const chunkKeys = [];
  for (const s of scenes) {
    for (const c of s.cognitiveChunks || []) {
      const rawTrimmed = String(c || '').trim();
      if (isBoilerplateChunk(rawTrimmed)) continue;
      const trimmed = stripBoilerplatePrefix(rawTrimmed);
      const key = normalizeBulletKey(trimmed);
      if (trimmed.length < 4 || key.length < 4) continue;
      if (
        trapKey &&
        trapKey.length >= 8 &&
        (key === trapKey ||
          key.includes(trapKey) ||
          trapKey.includes(key) ||
          bigramSimilarity(key, trapKey) >= 0.6)
      ) {
        continue;
      }
      const dupIdx = chunkKeys.findIndex(
        (existing) =>
          existing === key ||
          existing.includes(key) ||
          key.includes(existing) ||
          bigramSimilarity(existing, key) >= 0.42 ||
          (existing.length >= 6 && key.length >= 6 && charOverlap(existing, key) >= 0.68),
      );
      if (dupIdx !== -1) {
        if (key.length > chunkKeys[dupIdx].length && trimmed.length <= 76) {
          chunkPool[dupIdx] = trimmed;
          chunkKeys[dupIdx] = key;
        }
        continue;
      }
      chunkPool.push(trimmed);
      chunkKeys.push(key);
    }
  }
  if (chunkPool.length === 0 && scenes[0]?.narrationText) {
    chunkPool.push(clampBulletCleanly(scenes[0].narrationText, 72));
  }
  const tldrBullets = chunkPool.slice(0, 5).map((line) => buildClozeSegments(line));

  const cards = [];
  let cardSeq = 1;
  const nextNoteId = () => `note-${unitId}-c${cardSeq++}`;

  // Card 1: Core takeaways from anchor / topic signal scenes
  const anchorScene = scenes.find((s) => s.componentType === 'ANCHOR_SCENE') || scenes[0];
  if (anchorScene) {
    const coreLines = [
      anchorScene.narrationText,
      anchorScene.analogyAnchor ? `生活比喻：${anchorScene.analogyAnchor}` : '',
    ].filter(Boolean);
    cards.push({
      noteId: nextNoteId(),
      type: 'key_takeaways',
      title: anchorScene.title || '核心概念導讀',
      segments: buildClozeSegments(coreLines.join(' ')),
      linkedQuestionTags: tags,
    });
  }

  // Card 2: Visual diagram reference if any scene carries visualSpec
  const visualScene = scenes.find((s) => s.visualSpec?.templateId);
  if (visualScene) {
    cards.push({
      noteId: nextNoteId(),
      type: 'visual_diagram',
      title: `${visualScene.title || '觀念圖解'}（互動圖表）`,
      segments: buildClozeSegments(
        (visualScene.cognitiveChunks || []).slice(0, 2).join('；') ||
          '搭配互動圖表觀察數值與結構變化。',
      ),
      visualRef: { sceneId: visualScene.sceneId },
      linkedQuestionTags: tags,
    });
  }

  // Card 3: Subject-adaptive cheat sheet / comparison / formula / vocab table
  const topicScene = scenes.find((s) => s.componentType === 'TOPIC_SIGNAL_BOX');
  if (meta.subjectId === 'math' || meta.subjectId === 'science' || meta.subjectId === 'social') {
    const findTopLevelSep = (text) => {
      let dSingle = 0;
      let dDouble = 0;
      let dParen = 0;
      let dBook = 0;
      for (let k = 0; k < text.length; k++) {
        const ch = text[k];
        if (ch === '「') dSingle++;
        else if (ch === '」') dSingle = Math.max(0, dSingle - 1);
        else if (ch === '『') dDouble++;
        else if (ch === '』') dDouble = Math.max(0, dDouble - 1);
        else if (ch === '（') dParen++;
        else if (ch === '）') dParen = Math.max(0, dParen - 1);
        else if (ch === '《') dBook++;
        else if (ch === '》') dBook = Math.max(0, dBook - 1);
        else if (
          dSingle === 0 &&
          dDouble === 0 &&
          dParen === 0 &&
          dBook === 0 &&
          '＝=:：'.includes(ch)
        ) {
          return k;
        }
      }
      return -1;
    };
    const tldrKeySet = new Set(chunkPool.slice(0, 5).map((line) => normalizeBulletKey(line)));
    const extraChunks = chunkPool.slice(5);
    let rows = [];
    if (extraChunks.length >= 2) {
      rows = extraChunks.slice(0, 4).map((line, i) => {
        const sepIdx = findTopLevelSep(line);
        if (sepIdx > 0 && sepIdx < line.length - 1) {
          return [
            [{ text: line.slice(0, sepIdx).trim() }],
            buildClozeSegments(line.slice(sepIdx + 1).trim()),
          ];
        }
        return [
          [{ text: `延伸重點 ${i + 1}` }],
          buildClozeSegments(line),
        ];
      });
    } else if (
      visualScene?.visualSpec?.params?.leftTitle &&
      Array.isArray(visualScene.visualSpec.params.leftPoints) &&
      Array.isArray(visualScene.visualSpec.params.rightPoints)
    ) {
      const vp = visualScene.visualSpec.params;
      const leftPts = vp.leftPoints.slice(0, 3);
      const rightPts = vp.rightPoints.slice(0, 3);
      rows = leftPts.map((lp, idx) => [
        [{ text: `${vp.leftTitle.replace(/（.*）/, '')}：${lp}` }],
        buildClozeSegments(`${vp.rightTitle.replace(/（.*）/, '')}：${rightPts[idx] || ''}`),
      ]).filter((r) => !tldrKeySet.has(normalizeBulletKey(r[1].map((s) => s.text).join(''))));
    }
    const workedSteps = scenes.find((s) => s.workedExampleData?.steps?.length)?.workedExampleData?.steps || [];
    if (rows.length === 0 && workedSteps.length > 0) {
      rows = workedSteps.slice(0, 4).map((step, i) => {
        const sepIdx = findTopLevelSep(step);
        if (sepIdx > 0 && sepIdx < step.length - 1) {
          return [
            [{ text: step.slice(0, sepIdx).trim() }],
            buildClozeSegments(step.slice(sepIdx + 1).trim()),
          ];
        }
        return [[{ text: `步驟 ${i + 1}` }], buildClozeSegments(step)];
      });
    }
    if (rows.length === 0) {
      rows = chunkPool.slice(0, 4).map((line, i) => {
        const sepIdx = findTopLevelSep(line);
        if (sepIdx > 0 && sepIdx < line.length - 1) {
          return [
            [{ text: line.slice(0, sepIdx).trim() }],
            buildClozeSegments(line.slice(sepIdx + 1).trim()),
          ];
        }
        return [
          [{ text: `重點 ${i + 1}` }],
          buildClozeSegments(line),
        ];
      });
    }
    if (rows.length > 0) {
      cards.push({
        noteId: nextNoteId(),
        type: meta.subjectId === 'math' ? 'formula_sheet' : 'comparison_table',
        title:
          meta.subjectId === 'math'
            ? topicScene?.topicSignalTitle || '核心公式與解題規則速查'
            : meta.subjectId === 'science'
              ? '自然觀念與觀察重點對照'
              : '重點整理與因果脈絡表',
        tableHeaders:
          meta.subjectId === 'math'
            ? ['概念／條件', '關鍵規則與算式']
            : ['核心面向', '必考重點整理'],
        tableRows: rows,
        linkedQuestionTags: tags,
      });
    }
  } else if (meta.subjectId === 'mandarin') {
    const hanziChars = extractHanziChars(stage, lesson);
    const rows = chunkPool.slice(0, 4).map((line, i) => [
      [{ text: `語文重點 ${i + 1}` }],
      buildClozeSegments(line),
    ]);
    cards.push({
      noteId: nextNoteId(),
      type: 'vocab_table',
      title: '本單元字詞與語文重點',
      tableHeaders: ['項目', '說明與記憶提示'],
      tableRows: rows.length > 0 ? rows : [[[{ text: '閱讀技巧' }], buildClozeSegments(lesson.title)]],
      ...(hanziChars.length > 0 ? { hanziChars } : {}),
      linkedQuestionTags: tags,
    });
  } else if (meta.subjectId === 'english') {
    const englishWords = extractEnglishWords(stage?.questions);
    const rows = chunkPool.slice(0, 4).map((line, i) => [
      [{ text: `重點 ${i + 1}` }],
      buildClozeSegments(line),
    ]);
    cards.push({
      noteId: nextNoteId(),
      type: 'vocab_table',
      title: '核心單字與句型框架',
      tableHeaders: ['項目', '重點提示'],
      tableRows: rows.length > 0 ? rows : [[[{ text: 'Unit Focus' }], [{ text: lesson.title }]]],
      ...(englishWords.length > 0 ? { englishWords } : {}),
      linkedQuestionTags: tags,
    });
  } else if (topicScene) {
    cards.push({
      noteId: nextNoteId(),
      type: 'comparison_table',
      title: topicScene.topicSignalTitle || topicScene.title || '重點提醒',
      segments: buildClozeSegments(topicScene.narrationText),
      linkedQuestionTags: tags,
    });
  }

  // Card 4: Trap vs Fix contrast card from workedExampleData
  const workedScene = scenes.find((s) => s.workedExampleData);
  if (workedScene?.workedExampleData) {
    const we = workedScene.workedExampleData;
    const rawErr = String(we.commonErrorContrast || '').replace(/^常見錯誤[:：]?\s*/, '').trim();
    cards.push({
      noteId: nextNoteId(),
      type: 'trap_contrast',
      title: `易錯陷阱對照：${workedScene.title || '實戰例題'}`,
      trapExample: {
        question: we.problemStatement,
        wrongApproach: rawErr || '未依題目條件分步驟檢查，容易忽略單位或關鍵字。',
        correctSteps: (we.steps || []).slice(0, 5),
        memoryTip: (() => {
          const tldrTexts = tldrBullets.map((b) => b.map((s) => s.text).join('').trim()).filter(Boolean);
          const tldrKeySet = new Set(tldrTexts.map((t) => normalizeBulletKey(t)));
          const isDupOfTldr = (cand) => {
            const key = normalizeBulletKey(cand);
            if (!key || key.length < MIN_BULLET_EXACT_KEY_LEN) return false;
            if (tldrKeySet.has(key)) return true;
            if (key.length < 6) return false;
            return tldrTexts.some((t) => bigramSimilarity(key, normalizeBulletKey(t)) >= 0.72);
          };
          const altChunk = chunkPool.find(
            (c) =>
              c &&
              c.trim().length >= 8 &&
              c.trim().length <= 42 &&
              !isDupOfTldr(c.trim()),
          );
          if (altChunk) return `考前快檢：${altChunk.trim()}`;
          if (rawErr) {
            const firstClause = rawErr.split(/[。！？；]/)[0]?.trim() ?? '';
            const hasBalancedPairs = (str) =>
              [
                ['「', '」'],
                ['『', '』'],
                ['（', '）'],
              ].every(([o, c]) => str.split(o).length === str.split(c).length);
            const hasNestedSame = /「[^」]*「|『[^』]*『/.test(firstClause);
            const plainSafe =
              firstClause.length >= 6 &&
              firstClause.length <= 44 &&
              !/[『』──]/.test(firstClause) &&
              hasBalancedPairs(firstClause) &&
              !hasNestedSame;
            if (plainSafe && !isDupOfTldr(firstClause)) {
              const normalized = firstClause.replace(/[「」]/g, (m) => (m === '「' ? '『' : '』'));
              return `避錯口訣：別落入「${normalized}」的常見誤區。`;
            }
          }
          return meta.subjectId === 'math'
            ? '考前快檢：作答前先圈出題目關鍵條件，再按步驟驗算與排除。'
            : '考前快檢：作答前先圈出題幹關鍵詞與時間範圍，核對條件後再排除不合理選項。';
        })(),
      },
      linkedQuestionTags: tags,
    });
  }

  // Ensure at least 1 card exists
  if (cards.length === 0) {
    cards.push({
      noteId: nextNoteId(),
      type: 'key_takeaways',
      title: lesson.title,
      segments: buildClozeSegments(`本單元重點：${lesson.title}`),
      linkedQuestionTags: tags,
    });
  }

  const totalChars =
    tldrBullets.flat().reduce((sum, s) => sum + s.text.length, 0) +
    cards.reduce(
      (sum, c) =>
        sum +
        (c.segments || []).reduce((a, b) => a + b.text.length, 0) +
        (c.trapExample?.correctSteps.join('').length || 0),
      0,
    );
  const estimatedReadMinutes = Math.max(2, Math.min(8, Math.round(totalChars / 140)));

  return {
    schemaVersion: '2026.2',
    unitId,
    title: lesson.title,
    grade: meta.grade,
    semester: meta.semester,
    subjectId: meta.subjectId,
    ...(meta.publisher ? { publisher: meta.publisher } : {}),
    estimatedReadMinutes,
    examScope: inferExamScope(idx, total),
    tldrBullets,
    cards,
    sourceMode: 'synthesized',
    updatedAt: '2026-12-30',
  };
}

function mergeOverrides(unit, override) {
  if (!override) return unit;
  return {
    ...unit,
    ...(override.title ? { title: override.title } : {}),
    ...(override.estimatedReadMinutes ? { estimatedReadMinutes: override.estimatedReadMinutes } : {}),
    ...(override.examScope ? { examScope: override.examScope } : {}),
    ...(Array.isArray(override.tldrBullets) && override.tldrBullets.length > 0
      ? { tldrBullets: override.tldrBullets }
      : {}),
    ...(Array.isArray(override.cards) && override.cards.length > 0
      ? {
          cards: [
            ...override.cards,
            ...unit.cards.filter(
              (c) => !override.cards.some((oc) => oc.noteId === c.noteId || oc.type === c.type && c.type === 'visual_diagram'),
            ),
          ],
        }
      : {}),
    sourceMode: 'curated',
    updatedAt: override.updatedAt || unit.updatedAt,
  };
}

function main() {
  const publisherMap = loadPublisherMap();
  const lessonFiles = walkJson(LESSONS_DIR);
  let totalPacks = 0;
  let totalUnits = 0;
  let curatedUnits = 0;

  for (const lf of lessonFiles) {
    const relFromLessons = path.relative(LESSONS_DIR, lf); // e.g. 115-s1/g3/math.json
    const lessonPack = JSON.parse(fs.readFileSync(lf, 'utf8'));
    const packFile = path.join(PACKS_DIR, relFromLessons);
    const quizPack = fs.existsSync(packFile)
      ? JSON.parse(fs.readFileSync(packFile, 'utf8'))
      : { stages: [] };

    const stageMap = new Map();
    for (const st of quizPack.stages || []) stageMap.set(st.id, st);

    const overrideFile = path.join(OVERRIDES_DIR, relFromLessons);
    const overrideMap = new Map();
    if (fs.existsSync(overrideFile)) {
      const ovData = JSON.parse(fs.readFileSync(overrideFile, 'utf8'));
      for (const ou of ovData.units || []) {
        if (ou.unitId) overrideMap.set(ou.unitId, ou);
      }
    }

    const packId = lessonPack.packId;
    const publisher = publisherMap.get(packId);
    const lessons = lessonPack.lessons || [];
    const units = lessons.map((lesson, idx) => {
      const stage = stageMap.get(lesson.stageId);
      const base = synthesizeUnit(
        lesson,
        stage,
        {
          grade: lessonPack.grade,
          semester: lessonPack.semester,
          subjectId: lessonPack.subjectId,
          publisher,
        },
        idx,
        lessons.length,
      );
      const merged = mergeOverrides(base, overrideMap.get(lesson.stageId));
      if (merged.sourceMode === 'curated') curatedUnits++;
      return merged;
    });

    const outPack = {
      packId,
      schemaVersion: '2026.2',
      academicYear: lessonPack.academicYear,
      semester: lessonPack.semester,
      grade: lessonPack.grade,
      subjectId: lessonPack.subjectId,
      ...(publisher ? { publisher } : {}),
      units,
    };

    const deidentify = (val) => {
      if (typeof val === 'string') {
        return val
          .replace(/桃園市大忠國小/g, '我們學校')
          .replace(/大忠國小/g, '我們學校')
          .replace(/大忠\s*Gmail/g, '學校 Gmail')
          .replace(/大忠幸福街/g, '幸福街')
          .replace(/大忠/g, '本校');
      }
      if (Array.isArray(val)) return val.map(deidentify);
      if (val && typeof val === 'object') {
        const next = {};
        for (const [k, v] of Object.entries(val)) next[k] = deidentify(v);
        return next;
      }
      return val;
    };

    const sanitizedPack = deidentify(outPack);
    const outPath = path.join(OUT_DIR, relFromLessons);
    fs.mkdirSync(path.dirname(outPath), { recursive: true });
    fs.writeFileSync(outPath, JSON.stringify(sanitizedPack, null, 2) + '\n', 'utf8');
    totalPacks++;
    totalUnits += units.length;
  }

  console.log(
    `[build-study-notes] Generated ${totalPacks} packs (${totalUnits} units, ${curatedUnits} curated overrides).`,
  );
}

main();
