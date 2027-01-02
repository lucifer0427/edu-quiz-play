import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');

const LESSONS_DIR = path.join(ROOT, 'src', 'data', 'curriculum', 'lessons');
const PACKS_DIR = path.join(ROOT, 'src', 'data', 'curriculum', 'packs');
const SOURCES_DIR = path.join(ROOT, 'content', 'curriculum-sources');

const ALLOWED_COMPONENT_TYPES = new Set([
  'ANCHOR_SCENE',
  'WORKED_EXAMPLE_SPLIT',
  'TOPIC_SIGNAL_BOX',
  'WARMUP_CHECK',
  'SPATIAL_3D_SCENE',
]);

const ALLOWED_AGE_BANDS = new Set(['AGE_6_8_LOWER', 'AGE_9_12_UPPER']);
const ALLOWED_SUBJECTS = new Set(['LANGUAGE', 'MATH', 'SCIENCE_SOCIAL']);
const ALLOWED_TEMPLATES = new Set([
  'fraction_bar',
  'rect_geometry',
  'number_line',
  'flow_cause',
  'concept_compare',
  'concept_map',
  'clock_face',
  'place_value',
  'cycle_loop',
  'timeline',
  'line_chart',
  'lever_balance',
  'circuit_switch',
  'word_parts',
  'plant_anatomy',
  'magnet_force',
  'light_optics',
  'water_states',
  'phrase_audio_cards',
]);
const BANNED_SEDUCTIVE_TOKENS = [
  '吉祥物',
  '魔法棒',
  '超炫特效',
  '撒花',
  '華麗動畫',
  '炫酷',
];

const HOLLOW_LESSON_PATTERNS = [
  /掌握「[^」]+」的核心知識與生活應用/,
  /想成一張尋寶圖/,
  /探索指南，先看懂核心線索/,
  /我們要一起掌握本課最重要的學習重點與應用/,
  /過關關鍵：能把「[^」]+」的觀念用在生活情境與題目判斷上/,
  /掌握重點不迷路/,
  /哪一項才是正確的學習重點/,
  /數學學習三步驟/,
  /英語學習三步驟/,
  /學習行動小秘訣/,
  /先圈出題目中的數字、單位與關鍵問句，想清楚要用哪個運算或圖形概念/,
  /第 1 步（圈出條件）：找出題目給的數字與單位/,
];

function checkHollowBoilerplate(text, where, errors) {
  if (typeof text !== 'string' || !text) return;
  for (const re of HOLLOW_LESSON_PATTERNS) {
    if (re.test(text)) {
      errors.push(`${where} 含空洞套話（命中 ${re.source}）`);
      break;
    }
  }
}

function walkJsonFiles(dir) {
  if (!fs.existsSync(dir)) return [];
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...walkJsonFiles(full));
    } else if (entry.isFile() && entry.name.endsWith('.json')) {
      files.push(full);
    }
  }
  return files.sort();
}

export function collectValidStageIds() {
  const stageIds = new Set();
  for (const filePath of walkJsonFiles(PACKS_DIR)) {
    const pack = JSON.parse(fs.readFileSync(filePath, 'utf8'));
    if (Array.isArray(pack.stages)) {
      for (const stage of pack.stages) {
        if (typeof stage.id === 'string' && stage.id.trim() !== '') {
          stageIds.add(stage.id);
        }
      }
    }
  }
  return stageIds;
}

export function collectStageQuestionCounts() {
  const counts = new Map();
  for (const filePath of walkJsonFiles(PACKS_DIR)) {
    const pack = JSON.parse(fs.readFileSync(filePath, 'utf8'));
    if (Array.isArray(pack.stages)) {
      for (const stage of pack.stages) {
        if (typeof stage.id === 'string' && Array.isArray(stage.questions)) {
          counts.set(stage.id, {
            count: stage.questions.length,
            isDynamic: Boolean(stage.isDynamicMath || stage.generatorId),
          });
        }
      }
    }
  }
  return counts;
}

export function collectSourceUnitIndex() {
  const index = new Map();
  for (const filePath of walkJsonFiles(SOURCES_DIR)) {
    const rel = path.relative(SOURCES_DIR, filePath).replace(/\\/g, '/');
    const match = /^(\d+-s[12])\/(g[1-6])\/([a-z0-9-]+)\.json$/.exec(rel);
    if (!match) continue;
    const key = `${match[1]}/${match[2]}/${match[3]}`;
    const doc = JSON.parse(fs.readFileSync(filePath, 'utf8'));
    const unitNos = new Set(
      Array.isArray(doc.units) ? doc.units.map((u) => Number(u.unit_no)) : [],
    );
    index.set(key, unitNos);
  }
  return index;
}

function parseLessonPath(relPath) {
  const match =
    /^src\/data\/curriculum\/lessons\/(\d+)-s([12])\/g([1-6])\/([a-z0-9-]+)\.json$/.exec(
      relPath,
    );
  if (!match) return null;
  return {
    academicYear: Number(match[1]),
    semester: Number(match[2]),
    grade: Number(match[3]),
    subjectId: match[4],
  };
}

function checkSeductiveTokens(text, where, errors) {
  if (typeof text !== 'string') return;
  for (const token of BANNED_SEDUCTIVE_TOKENS) {
    if (text.includes(token)) {
      errors.push(`${where} 含誘惑細節禁用詞「${token}」`);
    }
  }
}

function checkNestedQuotes(text, where, errors) {
  if (typeof text !== 'string' || !text) return;
  if (/「[^」]*「/.test(text)) {
    errors.push(`${where} 含巢狀雙層單引號「...「...」」（內層請改用『』）`);
  }
  if (/『[^』]*『/.test(text)) {
    errors.push(`${where} 含巢狀雙層雙引號『...『...』』`);
  }
  if (text.split('「').length !== text.split('」').length) {
    errors.push(`${where} 含未閉合單引號「」`);
  }
  if (text.split('『').length !== text.split('』').length) {
    errors.push(`${where} 含未閉合雙引號『』`);
  }
}

function checkQuoteAndTruncation(text, where, errors) {
  if (typeof text !== 'string' || !text) return;
  checkNestedQuotes(text, where, errors);
  if (text.split('（').length !== text.split('）').length) {
    errors.push(`${where} 含未閉合全形括號（）`);
  }
  if (text.split('《').length !== text.split('》').length) {
    errors.push(`${where} 含未閉合書名號《》`);
  }
  if (/「元[：:\s]/.test(text)) {
    errors.push(`${where} 含單元標題過度裁切殘字「元…」`);
  }
  if (
    /(?:運用|把握|避開|別落入|別誤踩)「[^」]{6,}(?:(?<!是[空對錯好壞大小長短真假])[的有是與在會將或把被從對、：，→]|誤以為|以為|覺得)」/.test(
      text,
    ) ||
    /「[^」]{8,}──[^」]{0,3}」/.test(text)
  ) {
    errors.push(`${where} 含硬截斷不完整引號片段`);
  }
}

const LESSON_TYPO_RE = /(?:分刂|只要只看|(?<![一-龥])塩(?![一-龥])|塩巴|納稅難救助|lô-la̍t|dong\+|iu\+|『[^』]*『|兩萬顆高麗菜|選任警察出任民主最高大法官|言論與政；)/;
const DUP_CONTRAST_CLAUSE_RE = /而[^「]{0,6}(「[^」]{4,}」)[^，。！；]{0,16}[，；]\s*而[^「]{0,6}\1/;

function checkRawMarkdown(text, where, errors) {
  if (typeof text !== 'string') return;
  if (text.includes('**')) {
    errors.push(`${where} 含未解析 Markdown 粗體標記（**）`);
  }
  const typo = text.match(LESSON_TYPO_RE);
  if (typo) {
    errors.push(`${where} 含破字或疊詞「${typo[0]}」`);
  }
  if (DUP_CONTRAST_CLAUSE_RE.test(text)) {
    errors.push(`${where} 含疑似 replaceAll 拼貼重複子句`);
  }
}

export function validateLessonPack(
  pack,
  relPath,
  validStageIds,
  sourceUnitIndex,
  seenLessonIds = new Set(),
  stageQuestionCounts = new Map(),
) {
  const errors = [];
  if (!pack || typeof pack !== 'object') {
    return [`微課程 JSON 結構無效：${relPath}`];
  }

  if (pack.schemaVersion !== '2026.1') {
    errors.push(`schemaVersion 應為 "2026.1"（目前 ${pack.schemaVersion}）：${relPath}`);
  }

  const pathInfo = parseLessonPath(relPath);
  if (!pathInfo) {
    errors.push(
      `路徑不符合 lessons/<year>-s<sem>/g<grade>/<subject>.json：${relPath}`,
    );
  } else {
    const expectedPackId = `${pathInfo.academicYear}-s${pathInfo.semester}-g${pathInfo.grade}-${pathInfo.subjectId}`;
    if (pack.packId !== expectedPackId) {
      errors.push(
        `packId 應為 "${expectedPackId}"（目前 ${pack.packId}）：${relPath}`,
      );
    }
    for (const field of ['academicYear', 'semester', 'grade', 'subjectId']) {
      if (pack[field] !== pathInfo[field]) {
        errors.push(
          `${field}（${pack[field]}）與路徑（${pathInfo[field]}）不一致：${relPath}`,
        );
      }
    }
  }

  if (!Array.isArray(pack.lessons) || pack.lessons.length === 0) {
    errors.push(`lessons 不可為空：${relPath}`);
    return errors;
  }

  for (const lesson of pack.lessons) {
    const lessonWhere = `${relPath} (${lesson?.lessonId || 'unknown'})`;
    if (lesson.schemaVersion !== '2026.1' && lesson.schemaVersion !== '2.0') {
      errors.push(`${lessonWhere} schemaVersion 應為 "2026.1" 或 "2.0"`);
    }
    if (typeof lesson.lessonId !== 'string' || lesson.lessonId.trim() === '') {
      errors.push(`${lessonWhere} 缺少 lessonId`);
    } else if (seenLessonIds.has(lesson.lessonId)) {
      errors.push(`${lessonWhere} lessonId 重複：${lesson.lessonId}`);
    } else {
      seenLessonIds.add(lesson.lessonId);
    }

    if (typeof lesson.stageId !== 'string' || !validStageIds.has(lesson.stageId)) {
      errors.push(`${lessonWhere} stageId 不存在於題庫包：${lesson.stageId}`);
    }
    if (!ALLOWED_AGE_BANDS.has(lesson.ageBand)) {
      errors.push(`${lessonWhere} ageBand 無效：${lesson.ageBand}`);
    }
    if (!ALLOWED_SUBJECTS.has(lesson.subject)) {
      errors.push(`${lessonWhere} subject 無效：${lesson.subject}`);
    }
    if (typeof lesson.title !== 'string' || lesson.title.trim() === '') {
      errors.push(`${lessonWhere} 缺少 title`);
    }
    checkSeductiveTokens(lesson.title, lessonWhere, errors);

    if (
      !Array.isArray(lesson.scenes) ||
      lesson.scenes.length < 1 ||
      lesson.scenes.length > 6
    ) {
      errors.push(`${lessonWhere} scenes 數量必須為 1–6 幕`);
      continue;
    }

    if (lesson.scenes[0]?.componentType === 'TOPIC_SIGNAL_BOX') {
      errors.push(
        `${lessonWhere} 違反護欄：scenes[0] 禁止使用 TOPIC_SIGNAL_BOX`,
      );
    }

    const sceneIds = new Set();
    const seenLessonChunks = new Set();
    for (const scene of lesson.scenes) {
      const sceneWhere = `${lessonWhere} -> ${scene?.sceneId || 'scene'}`;
      if (typeof scene.sceneId !== 'string' || scene.sceneId.trim() === '') {
        errors.push(`${sceneWhere} 缺少 sceneId`);
      } else if (sceneIds.has(scene.sceneId)) {
        errors.push(`${sceneWhere} sceneId 重複：${scene.sceneId}`);
      } else {
        sceneIds.add(scene.sceneId);
      }

      if (!ALLOWED_COMPONENT_TYPES.has(scene.componentType)) {
        errors.push(`${sceneWhere} componentType 無效：${scene.componentType}`);
      }
      if (typeof scene.title !== 'string' || scene.title.trim() === '') {
        errors.push(`${sceneWhere} 缺少 title`);
      }
      if (
        typeof scene.narrationText !== 'string' ||
        scene.narrationText.trim() === ''
      ) {
        errors.push(`${sceneWhere} 缺少 narrationText`);
      }

      if (
        !Array.isArray(scene.cognitiveChunks) ||
        scene.cognitiveChunks.length < 1 ||
        scene.cognitiveChunks.length > 4
      ) {
        errors.push(`${sceneWhere} cognitiveChunks 數量必須嚴格為 1–4 項`);
      } else {
        scene.cognitiveChunks.forEach((chunk, idx) => {
          if (typeof chunk !== 'string' || chunk.trim() === '') {
            errors.push(`${sceneWhere} cognitiveChunks[${idx}] 不可為空`);
          } else {
            const normChunk = chunk.trim();
            const dedupeKey = normChunk
              .replace(
                /^(?:核心抓重點|核心觀念與應用|核心觀念|重點整理|避錯提醒|記住口訣|關鍵規則|解題關鍵|本課重點|關鍵詞)：\s*/,
                '',
              )
              .replace(/\s+/g, '')
              .replace(/[。！；，,.!;:]+$/, '');
            if (seenLessonChunks.has(normChunk) || (dedupeKey.length >= 6 && seenLessonChunks.has(dedupeKey))) {
              errors.push(
                `${sceneWhere} cognitiveChunks[${idx}] 與同微課程其他幕次重複（請保留首次出現或改寫專屬提醒）`,
              );
            } else {
              seenLessonChunks.add(normChunk);
              if (dedupeKey.length >= 6) seenLessonChunks.add(dedupeKey);
            }
            if (/[→、：；…]$/.test(normChunk) || /\.\.\.$/.test(normChunk)) {
              errors.push(
                `${sceneWhere} cognitiveChunks[${idx}] 以未完標點或省略號結尾：「${normChunk}」`,
              );
            }
          }
          checkSeductiveTokens(chunk, `${sceneWhere} chunk`, errors);
        });
      }

      if (
        typeof scene.factGroundingSourceId !== 'string' ||
        scene.factGroundingSourceId.trim() === ''
      ) {
        errors.push(`${sceneWhere} 缺少 factGroundingSourceId`);
      } else {
        const srcMatch =
          /^(\d+-s[12]\/g[1-6]\/[a-z0-9-]+)#u(\d+)$/.exec(
            scene.factGroundingSourceId,
          );
        if (srcMatch) {
          const units = sourceUnitIndex.get(srcMatch[1]);
          if (!units || !units.has(Number(srcMatch[2]))) {
            errors.push(
              `${sceneWhere} factGroundingSourceId 未對應課綱來源單元：${scene.factGroundingSourceId}`,
            );
          }
        }
      }

      checkSeductiveTokens(scene.title, sceneWhere, errors);
      checkSeductiveTokens(scene.narrationText, sceneWhere, errors);
      checkSeductiveTokens(scene.analogyAnchor, sceneWhere, errors);
      checkSeductiveTokens(scene.topicSignalTitle, sceneWhere, errors);
      const isNonMathLesson = lesson.subject !== 'MATH';
      const MATH_TEMPLATE_LEAK_RE = /已知數字|最終要問的單位|算出的結果|確認單位與選項/;
      const VISUAL_REF_RE = /搭配圖解|上方圖解|先點上方圖解|如下圖|看圖解/;
      const hasSceneVisual = Boolean(scene.visualSpec);
      const checkCrossSubjectAndVisual = (txt, where) => {
        if (typeof txt !== 'string' || !txt) return;
        if (isNonMathLesson && MATH_TEMPLATE_LEAK_RE.test(txt)) {
          errors.push(`${where} 非數學科微課程不可混用數學模板用語（「${txt.match(MATH_TEMPLATE_LEAK_RE)?.[0]}」）`);
        }
        if (!hasSceneVisual && VISUAL_REF_RE.test(txt)) {
          errors.push(`${where} 提及圖解但該幕缺少 visualSpec / interactiveExplainer`);
        }
      };

      checkRawMarkdown(lesson.title, lessonWhere, errors);
      checkRawMarkdown(scene.title, `${sceneWhere} title`, errors);
      checkRawMarkdown(scene.narrationText, `${sceneWhere} narrationText`, errors);
      checkRawMarkdown(scene.analogyAnchor, `${sceneWhere} analogyAnchor`, errors);
      checkRawMarkdown(scene.topicSignalTitle, `${sceneWhere} topicSignalTitle`, errors);
      checkHollowBoilerplate(scene.title, `${sceneWhere} title`, errors);
      checkHollowBoilerplate(scene.narrationText, `${sceneWhere} narrationText`, errors);
      checkQuoteAndTruncation(scene.narrationText, `${sceneWhere} narrationText`, errors);
      checkHollowBoilerplate(scene.analogyAnchor, `${sceneWhere} analogyAnchor`, errors);
      checkCrossSubjectAndVisual(scene.narrationText, `${sceneWhere} narrationText`);
      checkCrossSubjectAndVisual(scene.analogyAnchor, `${sceneWhere} analogyAnchor`);
      if (Array.isArray(scene.cognitiveChunks)) {
        scene.cognitiveChunks.forEach((c, idx) => {
          checkRawMarkdown(c, `${sceneWhere} cognitiveChunks[${idx}]`, errors);
          checkHollowBoilerplate(c, `${sceneWhere} cognitiveChunks[${idx}]`, errors);
          checkQuoteAndTruncation(c, `${sceneWhere} cognitiveChunks[${idx}]`, errors);
          checkCrossSubjectAndVisual(c, `${sceneWhere} cognitiveChunks[${idx}]`);
        });
      }
      if (scene.workedExampleData) {
        checkRawMarkdown(
          scene.workedExampleData.problemStatement,
          `${sceneWhere} workedExampleData.problemStatement`,
          errors,
        );
        checkNestedQuotes(
          scene.workedExampleData.problemStatement,
          `${sceneWhere} workedExampleData.problemStatement`,
          errors,
        );
        checkRawMarkdown(
          scene.workedExampleData.commonErrorContrast,
          `${sceneWhere} workedExampleData.commonErrorContrast`,
          errors,
        );
        checkNestedQuotes(
          scene.workedExampleData.commonErrorContrast,
          `${sceneWhere} workedExampleData.commonErrorContrast`,
          errors,
        );
        checkCrossSubjectAndVisual(
          scene.workedExampleData.commonErrorContrast,
          `${sceneWhere} workedExampleData.commonErrorContrast`,
        );
        (scene.workedExampleData.steps || []).forEach((st, idx) => {
          checkRawMarkdown(st, `${sceneWhere} steps[${idx}]`, errors);
          checkHollowBoilerplate(st, `${sceneWhere} steps[${idx}]`, errors);
          checkNestedQuotes(st, `${sceneWhere} steps[${idx}]`, errors);
          checkCrossSubjectAndVisual(st, `${sceneWhere} steps[${idx}]`);
        });
      }
      if (scene.warmupCheck) {
        checkRawMarkdown(
          scene.warmupCheck.prompt,
          `${sceneWhere} warmupCheck.prompt`,
          errors,
        );
        checkNestedQuotes(
          scene.warmupCheck.prompt,
          `${sceneWhere} warmupCheck.prompt`,
          errors,
        );
        checkRawMarkdown(
          scene.warmupCheck.feedbackCorrect,
          `${sceneWhere} warmupCheck.feedbackCorrect`,
          errors,
        );
        checkNestedQuotes(
          scene.warmupCheck.feedbackCorrect,
          `${sceneWhere} warmupCheck.feedbackCorrect`,
          errors,
        );
        checkRawMarkdown(
          scene.warmupCheck.feedbackRetry,
          `${sceneWhere} warmupCheck.feedbackRetry`,
          errors,
        );
        checkNestedQuotes(
          scene.warmupCheck.feedbackRetry,
          `${sceneWhere} warmupCheck.feedbackRetry`,
          errors,
        );
        (scene.warmupCheck.options || []).forEach((opt, idx) => {
          checkRawMarkdown(opt, `${sceneWhere} warmupCheck.options[${idx}]`, errors);
          checkNestedQuotes(opt, `${sceneWhere} warmupCheck.options[${idx}]`, errors);
        });
        checkHollowBoilerplate(
          scene.warmupCheck.prompt,
          `${sceneWhere} warmupCheck.prompt`,
          errors,
        );
      }

      if (typeof scene.narrationText === 'string') {
        if (/「([^」]+)」的「\1」/.test(scene.narrationText)) {
          errors.push(`${sceneWhere} narrationText 含重複標題語句「X」的「X」`);
        }
        const qCountMatch = /(\d+)\s*題關卡/.exec(scene.narrationText);
        if (qCountMatch && stageQuestionCounts.has(lesson.stageId)) {
          const info = stageQuestionCounts.get(lesson.stageId);
          const actualCount = typeof info === 'number' ? info : info.count;
          const isDynamic = typeof info === 'object' && info !== null && info.isDynamic;
          const mentioned = Number(qCountMatch[1]);
          if (mentioned !== actualCount && !(isDynamic && mentioned === 6)) {
            errors.push(
              `${sceneWhere} narrationText 題數描述（${qCountMatch[1]} 題）與題庫實際題數（${actualCount} 題）不符`,
            );
          }
        }
      }
      if (
        typeof scene.analogyAnchor === 'string' &&
        /「[^」]*(?:的核|哪個運)」/.test(scene.analogyAnchor)
      ) {
        errors.push(`${sceneWhere} analogyAnchor 含截斷引號片段`);
      }
      if (Array.isArray(scene.cognitiveChunks)) {
        scene.cognitiveChunks.forEach((chunk, idx) => {
          if (
            typeof chunk === 'string' &&
            /「[^」]*(?:的核|哪個運)」/.test(chunk)
          ) {
            errors.push(`${sceneWhere} cognitiveChunks[${idx}] 含截斷引號片段`);
          }
        });
      }

      if (scene.visualSpec) {
        if (!ALLOWED_TEMPLATES.has(scene.visualSpec.templateId)) {
          errors.push(
            `${sceneWhere} visualSpec.templateId 無效：${scene.visualSpec.templateId}`,
          );
        }
        checkSeductiveTokens(scene.visualSpec.templateId, sceneWhere, errors);
        if (!Array.isArray(scene.visualSpec.spatialLabels)) {
          errors.push(`${sceneWhere} visualSpec 缺少 spatialLabels 陣列`);
        } else {
          if (scene.visualSpec.spatialLabels.length > 4) {
            errors.push(`${sceneWhere} spatialLabels 最多只能有 4 項`);
          }
          for (const lbl of scene.visualSpec.spatialLabels) {
            const text = typeof lbl?.text === 'string' ? lbl.text.trim() : '';
            const charLen = [...text].length;
            if (charLen < 1 || charLen > 12) {
              errors.push(
                `${sceneWhere} spatialLabel「${text}」長度須為 1–12 字（目前 ${charLen} 字）`,
              );
            }
            checkSeductiveTokens(text, sceneWhere, errors);
          }
        }

        const params = scene.visualSpec.params ?? {};
        const TRUNCATED_END_RE = /(?:[的、，「（或把從是]|，將)$/;
        const checkDiagramPhrase = (phrase, fieldName) => {
          const text = typeof phrase === 'string' ? phrase.trim() : '';
          if (!text) {
            errors.push(`${sceneWhere} ${fieldName} 不可為空`);
            return;
          }
          if (TRUNCATED_END_RE.test(text)) {
            errors.push(
              `${sceneWhere} ${fieldName}「${text}」疑似被截斷（結尾字元不完整）`,
            );
          }
          const openQuotes = (text.match(/「/g) ?? []).length;
          const closeQuotes = (text.match(/」/g) ?? []).length;
          if (openQuotes !== closeQuotes) {
            errors.push(
              `${sceneWhere} ${fieldName}「${text}」引號未閉合`,
            );
          }
          checkSeductiveTokens(text, `${sceneWhere} ${fieldName}`, errors);
          checkHollowBoilerplate(text, `${sceneWhere} ${fieldName}`, errors);
        };

        if (scene.visualSpec.templateId === 'clock_face') {
          if ('hours' in params || 'minutes' in params) {
            errors.push(
              `${sceneWhere} clock_face 不可使用舊版 params.hours / params.minutes，請正規化為 hour / minute`,
            );
          }
        }

        if (scene.visualSpec.templateId === 'rect_geometry') {
          if ('width' in params || 'unitLabel' in params) {
            errors.push(
              `${sceneWhere} rect_geometry 不可使用舊版 params.width / params.unitLabel，請正規化為 base / unit`,
            );
          }
        }

        if (scene.visualSpec.templateId === 'flow_cause') {
          if (['step1', 'step2', 'step3', 'step4'].some((k) => k in params)) {
            errors.push(
              `${sceneWhere} flow_cause 不可使用舊版 params.step1..step4，請正規化為 params.nodes`,
            );
          }
          if (!Array.isArray(params.nodes) || params.nodes.length === 0) {
            if (Array.isArray(params.steps)) {
              errors.push(
                `${sceneWhere} flow_cause 不可僅使用 params.steps，請正規化為 params.nodes`,
              );
            }
          } else {
            params.nodes.forEach((node, idx) => {
              checkDiagramPhrase(node, `flow_cause.nodes[${idx}]`);
              if (
                typeof node === 'string' &&
                /^第\s*[0-9一二三四]+\s*步/.test(node.trim()) &&
                [...node.trim()].length > 16
              ) {
                errors.push(
                  `${sceneWhere} flow_cause.nodes[${idx}] 不可放「第X步…」長段文字（${node.slice(0, 14)}…）`,
                );
              }
            });
          }
        }

        if (scene.visualSpec.templateId === 'concept_map') {
          checkDiagramPhrase(params.center, 'concept_map.center');
          if (!Array.isArray(params.branches) || params.branches.length < 2) {
            errors.push(
              `${sceneWhere} concept_map.branches 至少需要 2 個分支重點`,
            );
          } else {
            params.branches.forEach((branch, idx) =>
              checkDiagramPhrase(branch, `concept_map.branches[${idx}]`),
            );
          }
        }

        if (scene.visualSpec.templateId === 'concept_compare') {
          checkHollowBoilerplate(
            params.leftTitle,
            `${sceneWhere} concept_compare.leftTitle`,
            errors,
          );
          checkHollowBoilerplate(
            params.rightTitle,
            `${sceneWhere} concept_compare.rightTitle`,
            errors,
          );
          if (Array.isArray(params.leftPoints)) {
            params.leftPoints.forEach((pt, idx) =>
              checkDiagramPhrase(pt, `concept_compare.leftPoints[${idx}]`),
            );
          }
          if (Array.isArray(params.rightPoints)) {
            params.rightPoints.forEach((pt, idx) =>
              checkDiagramPhrase(pt, `concept_compare.rightPoints[${idx}]`),
            );
          }
        }
      }

      const maxNarrationLen = lesson.ageBand === 'AGE_6_8_LOWER' ? 80 : 150;
      const narrationLen = [...String(scene.narrationText ?? '').trim()].length;
      if (narrationLen > maxNarrationLen) {
        errors.push(
          `${sceneWhere} narrationText 過長（${narrationLen} 字 > 上限 ${maxNarrationLen} 字，需拆幕或精簡）`,
        );
      }

      if (scene.componentType === 'WORKED_EXAMPLE_SPLIT') {
        const we = scene.workedExampleData;
        if (!we || typeof we !== 'object') {
          errors.push(`${sceneWhere} WORKED_EXAMPLE_SPLIT 缺少 workedExampleData`);
        } else {
          if (
            !Array.isArray(we.steps) ||
            we.steps.length < 1 ||
            we.steps.length > 4
          ) {
            errors.push(`${sceneWhere} workedExampleData.steps 必須為 1–4 步`);
          }
          if (
            typeof we.commonErrorContrast !== 'string' ||
            we.commonErrorContrast.trim() === ''
          ) {
            errors.push(`${sceneWhere} workedExampleData 缺少 commonErrorContrast`);
          }
          if (
            typeof we.selfExplanationPrompt !== 'string' ||
            we.selfExplanationPrompt.trim() === ''
          ) {
            errors.push(`${sceneWhere} workedExampleData 缺少 selfExplanationPrompt`);
          }
          if (lesson.ageBand === 'AGE_6_8_LOWER' && we.keepStepCardVisible !== true) {
            errors.push(
              `${sceneWhere} 違反低年級護欄：AGE_6_8_LOWER 必須為 keepStepCardVisible: true`,
            );
          }
          if (we.interactiveLastStep !== undefined) {
            const ils = we.interactiveLastStep;
            const ilsWhere = `${sceneWhere} workedExampleData.interactiveLastStep`;
            if (!ils || typeof ils !== 'object') {
              errors.push(`${ilsWhere} 必須為物件`);
            } else {
              if (typeof ils.prompt !== 'string' || ils.prompt.trim() === '') {
                errors.push(`${ilsWhere}.prompt 不可為空`);
              } else {
                checkQuoteAndTruncation(ils.prompt, `${ilsWhere}.prompt`, errors);
                checkRawMarkdown(ils.prompt, `${ilsWhere}.prompt`, errors);
              }
              if (typeof ils.feedback !== 'string' || ils.feedback.trim() === '') {
                errors.push(`${ilsWhere}.feedback 不可為空`);
              } else {
                checkQuoteAndTruncation(ils.feedback, `${ilsWhere}.feedback`, errors);
                checkRawMarkdown(ils.feedback, `${ilsWhere}.feedback`, errors);
              }
              if (!Array.isArray(ils.options) || ils.options.length !== 3) {
                errors.push(`${ilsWhere}.options 必須為 3 個選項`);
              } else {
                const seenOpts = new Set();
                ils.options.forEach((opt, optIdx) => {
                  if (typeof opt !== 'string' || opt.trim() === '') {
                    errors.push(`${ilsWhere}.options[${optIdx}] 不可為空`);
                    return;
                  }
                  const trimmed = opt.trim();
                  if (seenOpts.has(trimmed)) {
                    errors.push(`${ilsWhere}.options[${optIdx}] 與其他選項重複`);
                  }
                  seenOpts.add(trimmed);
                  checkQuoteAndTruncation(trimmed, `${ilsWhere}.options[${optIdx}]`, errors);
                  checkRawMarkdown(trimmed, `${ilsWhere}.options[${optIdx}]`, errors);
                  if (
                    trimmed.includes('不核對條件，直接') ||
                    trimmed.includes('跳過單位與關鍵字檢查直接作答')
                  ) {
                    errors.push(`${ilsWhere}.options[${optIdx}] 含舊版模板干擾項`);
                  }
                  if (
                    (lesson.ageBand === 'AGE_6_8_LOWER' || pack.grade <= 2) &&
                    /(?:已知條件|算式關係|數值|核對題目|題目所問|驗算步驟|中間步驟|最終答案)/.test(trimmed)
                  ) {
                    errors.push(`${ilsWhere}.options[${optIdx}] 違反低年級護欄：含抽象成人術語`);
                  }
                });
              }
              if (
                !Number.isInteger(ils.answerIndex) ||
                ils.answerIndex < 0 ||
                !Array.isArray(ils.options) ||
                ils.answerIndex >= ils.options.length
              ) {
                errors.push(`${ilsWhere}.answerIndex 必須落於選項索引範圍內`);
              }
            }
          }
        }
      }

      if (scene.componentType === 'TOPIC_SIGNAL_BOX') {
        if (
          typeof scene.topicSignalTitle !== 'string' ||
          scene.topicSignalTitle.trim() === ''
        ) {
          errors.push(`${sceneWhere} TOPIC_SIGNAL_BOX 缺少 topicSignalTitle`);
        }
      }

      if (scene.componentType === 'WARMUP_CHECK') {
        if (
          scene.sceneId === 's3-warmup' &&
          typeof scene.narrationText === 'string' &&
          /運用「[^」]{25,60}」判斷這題/.test(scene.narrationText)
        ) {
          errors.push(`${sceneWhere} s3-warmup narrationText 含過長或疑似截斷引號片段`);
        }
        const wc = scene.warmupCheck;
        if (!wc || typeof wc !== 'object') {
          errors.push(`${sceneWhere} WARMUP_CHECK 缺少 warmupCheck`);
        } else {
          const allWarmups = Array.isArray(scene.warmupChecks) && scene.warmupChecks.length > 0
            ? scene.warmupChecks
            : [wc];
          for (const [wIdx, item] of allWarmups.entries()) {
            if (!item || typeof item !== 'object') continue;
            const normP = String(item.prompt ?? '')
              .trim()
              .toLowerCase()
              .replace(/[\s，。？！、；：「」『』（）()《》〈〉,.?!;:'"~～—─…]/g, '');
            if (wIdx === 0 && normP && getStagePromptIndex().get(lesson.stageId)?.has(normP)) {
              errors.push(`${sceneWhere} warmupCheck 題目與所屬關卡靜態題重複`);
            }
            if (
              !Array.isArray(item.options) ||
              item.options.length < 3 ||
              item.options.length > 4
            ) {
              errors.push(`${sceneWhere} warmup[${wIdx}].options 必須為 3–4 個選項`);
            } else {
              const norm = item.options.map((o) => String(o).trim());
              if (norm.some((o) => !o) || new Set(norm).size !== norm.length) {
                errors.push(`${sceneWhere} warmup[${wIdx}].options 不可為空或重複`);
              }
              if (
                typeof item.answerIndex !== 'number' ||
                !Number.isInteger(item.answerIndex) ||
                item.answerIndex < 0 ||
                item.answerIndex >= item.options.length
              ) {
                errors.push(`${sceneWhere} warmup[${wIdx}].answerIndex 無效`);
              } else if (pack.subjectId !== 'math') {
                const ansLen = norm[item.answerIndex].length;
                const others = norm.filter((_, i) => i !== item.answerIndex);
                const avgOther =
                  others.reduce((sum, s) => sum + s.length, 0) / others.length;
                if (ansLen >= avgOther * 1.45 && ansLen - avgOther >= 8) {
                  errors.push(
                    `${sceneWhere} warmup[${wIdx}] 選項長度偏差過大（正解 ${ansLen} 字 vs 其他平均 ${avgOther.toFixed(1)} 字）`,
                  );
                }
              }
            }
          }
        }
      }

      if (scene.componentType === 'SPATIAL_3D_SCENE') {
        if (lesson.subject === 'LANGUAGE') {
          errors.push(`${sceneWhere} 違反護欄：語文科嚴禁使用 SPATIAL_3D_SCENE`);
        }
        if (
          !scene.spatial3dSpec ||
          !Array.isArray(scene.spatial3dSpec.allowedControls) ||
          scene.spatial3dSpec.allowedControls.length === 0
        ) {
          errors.push(
            `${sceneWhere} SPATIAL_3D_SCENE 必須宣告 spatial3dSpec.allowedControls`,
          );
        }
      }
    }
  }

  return errors;
}

function runGuardrailSelfTests(validStageIds, sourceUnitIndex) {
  const sampleStageId = validStageIds.values().next().value || '115-s1-g5-math-u1';
  const baseValid = {
    packId: '115-s1-g5-math',
    schemaVersion: '2026.1',
    academicYear: 115,
    semester: 1,
    grade: 5,
    subjectId: 'math',
    lessons: [
      {
        schemaVersion: '2026.1',
        lessonId: 'self-test-lesson',
        stageId: sampleStageId,
        title: '測試課',
        ageBand: 'AGE_6_8_LOWER',
        subject: 'LANGUAGE',
        scenes: [
          {
            sceneId: 's1',
            componentType: 'TOPIC_SIGNAL_BOX',
            topicSignalTitle: '延伸',
            title: '這有吉祥物',
            narrationText: '測試',
            cognitiveChunks: ['1', '2', '3', '4', '5'],
            visualSpec: {
              templateId: 'fraction_bar',
              spatialLabels: [
                {
                  id: 'lbl1',
                  text: '這是一段超過十二個字的超長圖表標籤',
                  anchorPointId: 'top',
                },
              ],
            },
            factGroundingSourceId: '115-s1/g5/math#u1',
          },
          {
            sceneId: 's2',
            componentType: 'WORKED_EXAMPLE_SPLIT',
            title: '低年級步驟檢查',
            narrationText: '測試',
            cognitiveChunks: ['重點1'],
            workedExampleData: {
              problemStatement: '題',
              steps: ['步1'],
              commonErrorContrast: '錯',
              keepStepCardVisible: false,
            },
            factGroundingSourceId: '115-s1/g5/math#u1',
          },
          {
            sceneId: 's3',
            componentType: 'SPATIAL_3D_SCENE',
            title: '語文禁止3D',
            narrationText: '把測試單元想成一張尋寶圖就能過關',
            cognitiveChunks: ['重點1'],
            visualSpec: {
              templateId: 'flow_cause',
              params: {
                nodes: ['第 1 步（圈出條件）：這是一段太長而且開頭是第1步的圖解文字'],
              },
              spatialLabels: [{ id: 'l1', text: '流程圖', anchorPointId: 'bottom' }],
            },
            factGroundingSourceId: '115-s1/g5/math#u1',
          },
        ],
      },
    ],
  };

  const errs = validateLessonPack(
    baseValid,
    'src/data/curriculum/lessons/115-s1/g5/math.json',
    validStageIds,
    sourceUnitIndex,
  );

  assert.ok(errs.some((e) => e.includes('TOPIC_SIGNAL_BOX')));
  assert.ok(errs.some((e) => e.includes('吉祥物')));
  assert.ok(errs.some((e) => e.includes('cognitiveChunks')));
  assert.ok(errs.some((e) => e.includes('1–12 字')));
  assert.ok(errs.some((e) => e.includes('keepStepCardVisible')));
  assert.ok(errs.some((e) => e.includes('語文科嚴禁使用 SPATIAL_3D_SCENE')));
  assert.ok(errs.some((e) => e.includes('含空洞套話')));
  assert.ok(errs.some((e) => e.includes('不可放「第X步…」長段文字')));
  assert.ok(errs.some((e) => e.includes('與同微課程其他幕次重複')));

  const [dupTestStageId, dupTestPromptNorms] = [...getStagePromptIndex().entries()].find(
    ([, set]) => set.size > 0,
  ) || [];
  let dupTestRawPrompt = '3 + 5 等於多少？';
  if (dupTestStageId) {
    const dupTestParts = dupTestStageId.split('-');
    const dupTestCandidate = path.resolve(
      path.dirname(new URL(import.meta.url).pathname),
      `../src/data/curriculum/packs/${dupTestParts[0]}-${dupTestParts[1]}/${dupTestParts[2]}/${dupTestParts.slice(3, -1).join('-')}.json`,
    );
    if (fs.existsSync(dupTestCandidate)) {
      const pJson = JSON.parse(fs.readFileSync(dupTestCandidate, 'utf8'));
      const stObj = (pJson.stages || []).find((s) => s.id === dupTestStageId);
      if (stObj?.questions?.[0]?.prompt) dupTestRawPrompt = stObj.questions[0].prompt;
    }
  }
  const extraPack = {
    lessons: [
      {
        lessonId: 'self-test-guardrail-2',
        stageId: dupTestStageId || validStageIds.values().next().value,
        subject: 'MATH',
        ageBand: 'AGE_6_8_LOWER',
        title: '自測新護欄',
        scenes: [
          {
            sceneId: 's1',
            componentType: 'ANCHOR_SCENE',
            title: '超長測試',
            narrationText: '一'.repeat(85),
            cognitiveChunks: ['測試重音超字數'],
            factGroundingSourceId: '115-s1/g1/math#u1',
          },
          {
            sceneId: 's2',
            componentType: 'WORKED_EXAMPLE_SPLIT',
            title: '缺自我解釋提示',
            narrationText: '看清楚步驟！',
            cognitiveChunks: ['步驟拆解'],
            workedExampleData: {
              problemStatement: '1 + 1 = ?',
              steps: ['第 1 步：合起來數一數'],
              commonErrorContrast: '常見錯誤：漏算一個',
              keepStepCardVisible: true,
            },
            factGroundingSourceId: '115-s1/g1/math#u1',
          },
          {
            sceneId: 's3',
            componentType: 'WARMUP_CHECK',
            title: '重複暖身題',
            narrationText: '試著做做看這題！',
            cognitiveChunks: ['檢驗想法'],
            warmupCheck: {
              prompt: dupTestRawPrompt,
              options: ['甲', '乙', '丙'],
              answerIndex: 0,
              feedbackCorrect: '答對了！',
              feedbackRetry: '再試一次！',
            },
            factGroundingSourceId: '115-s1/g1/math#u1',
          },
        ],
      },
    ],
  };
  const extraErrs = validateLessonPack(
    extraPack,
    'src/data/curriculum/lessons/115-s1/g1/math.json',
    validStageIds,
    sourceUnitIndex,
  );
  assert.ok(extraErrs.some((e) => e.includes('narrationText 過長')));
  assert.ok(extraErrs.some((e) => e.includes('缺少 selfExplanationPrompt')));
  if (dupTestPromptNorms?.size) {
    assert.ok(extraErrs.some((e) => e.includes('warmupCheck 題目與所屬關卡靜態題重複')));
  }

  const quoteTestPack = {
    schemaVersion: '2026.1',
    packId: '115-s1-g1-math',
    academicYear: 115,
    semester: 1,
    grade: 1,
    subjectId: 'math',
    lessons: [
      {
        schemaVersion: '2026.1',
        lessonId: 'self-test-quote-trunc',
        stageId: dupTestStageId || validStageIds.values().next().value,
        subject: 'MATH',
        ageBand: 'AGE_6_8_LOWER',
        title: '自測引號與截斷護欄',
        scenes: [
          {
            sceneId: 's1',
            componentType: 'ANCHOR_SCENE',
            title: '巢狀引號測試',
            narrationText: '注意「外層「內層」」不要寫成雙層單引號！',
            cognitiveChunks: ['確認「元：標題殘字」修正'],
            factGroundingSourceId: '115-s1/g1/math#u1',
          },
          {
            sceneId: 's2',
            componentType: 'WORKED_EXAMPLE_SPLIT',
            title: '截斷引號測試',
            narrationText: '別誤踩「把全部東西都混在一起的」陷阱！',
            cognitiveChunks: ['檢核完整子句'],
            workedExampleData: {
              problemStatement: '檢查「這裡「也有」巢狀」引號',
              steps: ['第 1 步：確認標點符號'],
              commonErrorContrast: '常見錯誤：引號未成對',
              selfExplanationPrompt: '為什麼要改成雙引號『』？',
              keepStepCardVisible: true,
            },
            factGroundingSourceId: '115-s1/g1/math#u1',
          },
          {
            sceneId: 's3',
            componentType: 'ANCHOR_SCENE',
            title: '成對與雙層雙引號測試',
            narrationText: '別誤踩「把『未閉合雙引號」陷阱！',
            cognitiveChunks: ['確認「外層『內層『重疊』』」細節'],
            factGroundingSourceId: '115-s1/g1/math#u1',
          },
        ],
      },
    ],
  };
  const quoteErrs = validateLessonPack(
    quoteTestPack,
    'src/data/curriculum/lessons/115-s1/g1/math.json',
    validStageIds,
    sourceUnitIndex,
  );
  assert.ok(quoteErrs.some((e) => e.includes('s1 narrationText') && e.includes('巢狀雙層單引號')));
  assert.ok(quoteErrs.some((e) => e.includes('s1 cognitiveChunks[0]') && e.includes('過度裁切殘字')));
  assert.ok(quoteErrs.some((e) => e.includes('s2 narrationText') && e.includes('硬截斷不完整引號片段')));
  assert.ok(quoteErrs.some((e) => e.includes('workedExampleData.problemStatement') && e.includes('巢狀雙層單引號')));
  assert.ok(quoteErrs.some((e) => e.includes('s3 narrationText') && e.includes('未閉合雙引號')));
  assert.ok(quoteErrs.some((e) => e.includes('s3 cognitiveChunks[0]') && e.includes('巢狀雙層雙引號')));
}

let _stagePromptIndex = null;
function getStagePromptIndex() {
  if (_stagePromptIndex) return _stagePromptIndex;
  _stagePromptIndex = new Map();
  const packsRoot = path.resolve(
    path.dirname(new URL(import.meta.url).pathname),
    '../src/data/curriculum/packs',
  );
  const stack = [packsRoot];
  while (stack.length > 0) {
    const dir = stack.pop();
    for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, ent.name);
      if (ent.isDirectory()) stack.push(full);
      else if (ent.name.endsWith('.json')) {
        const data = JSON.parse(fs.readFileSync(full, 'utf8'));
        for (const st of data.stages || []) {
          const set = new Set();
          for (const q of st.questions || []) {
            const np = String(q.prompt ?? '')
              .trim()
              .toLowerCase()
              .replace(/[\s，。？！、；：「」『』（）()《》〈〉,.?!;:'"~～—─…]/g, '');
            if (np) set.add(np);
          }
          _stagePromptIndex.set(st.id, set);
        }
      }
    }
  }
  return _stagePromptIndex;
}

function main() {
  const validStageIds = collectValidStageIds();
  const sourceUnitIndex = collectSourceUnitIndex();
  const stageQuestionCounts = collectStageQuestionCounts();
  runGuardrailSelfTests(validStageIds, sourceUnitIndex);

  const files = walkJsonFiles(LESSONS_DIR);
  const allErrors = [];
  const seenLessonIds = new Set();
  let totalLessons = 0;
  let totalScenes = 0;
  const warmupDist = [0, 0, 0, 0];
  let warmup4OptTotal = 0;

  for (const filePath of files) {
    const relPath = path.relative(ROOT, filePath).replace(/\\/g, '/');
    let pack;
    try {
      pack = JSON.parse(fs.readFileSync(filePath, 'utf8'));
    } catch (err) {
      allErrors.push(`微課程 JSON 解析失敗：${relPath} (${err.message})`);
      continue;
    }

    const errors = validateLessonPack(
      pack,
      relPath,
      validStageIds,
      sourceUnitIndex,
      seenLessonIds,
      stageQuestionCounts,
    );
    allErrors.push(...errors);

    if (Array.isArray(pack.lessons)) {
      totalLessons += pack.lessons.length;
      for (const l of pack.lessons) {
        if (Array.isArray(l.scenes)) {
          totalScenes += l.scenes.length;
          for (const sc of l.scenes) {
            if (
              sc.componentType === 'WARMUP_CHECK' &&
              sc.warmupCheck &&
              Array.isArray(sc.warmupCheck.options) &&
              sc.warmupCheck.options.length === 4 &&
              sc.warmupCheck.answerIndex >= 0 &&
              sc.warmupCheck.answerIndex <= 3
            ) {
              warmupDist[sc.warmupCheck.answerIndex] += 1;
              warmup4OptTotal += 1;
            }
          }
        }
      }
    }
  }

  if (warmup4OptTotal >= 100) {
    warmupDist.forEach((cnt, idx) => {
      const ratio = cnt / warmup4OptTotal;
      if (ratio < 0.22 || ratio > 0.28) {
        allErrors.push(
          `暖身題 4 選 1 答案分布失衡：選項 ${['A', 'B', 'C', 'D'][idx]} 占比 ${(ratio * 100).toFixed(1)}% (${cnt}/${warmup4OptTotal})，超出 22%–28% 範圍`,
        );
      }
    });
  }

  const DUP_CHUNK_RATCHET_MAX = 41;
  let dupChunkCount = 0;
  let emptyVisualSpecCount = 0;
  for (const filePath of files) {
    const pJson = JSON.parse(fs.readFileSync(filePath, 'utf8'));
    for (const l of pJson.lessons || []) {
      for (const sc of l.scenes || []) {
        const chunks = Array.isArray(sc.cognitiveChunks) ? sc.cognitiveChunks : [];
        for (let i = 0; i < chunks.length; i += 1) {
          for (let j = i + 1; j < chunks.length; j += 1) {
            const setA = new Set(String(chunks[i]));
            const setB = new Set(String(chunks[j]));
            let inter = 0;
            for (const ch of setA) {
              if (setB.has(ch)) inter += 1;
            }
            const union = new Set([...setA, ...setB]).size;
            if (union > 0 && inter / union > 0.65) {
              dupChunkCount += 1;
            }
          }
        }
        if (sc.visualSpec && sc.visualSpec.params && typeof sc.visualSpec.params === 'object') {
          for (const [k, v] of Object.entries(sc.visualSpec.params)) {
            if (Array.isArray(v) && v.length === 0) {
              emptyVisualSpecCount += 1;
              allErrors.push(`QA-02 視覺參數陣列不可為空：${l.lessonId}#${sc.sceneId}.${k}`);
            }
          }
        }
      }
    }
  }
  if (dupChunkCount > DUP_CHUNK_RATCHET_MAX) {
    allErrors.push(
      `QA-03 同幕 cognitiveChunks 高重疊（>65%）數量惡化：${dupChunkCount} > 棘輪上限 ${DUP_CHUNK_RATCHET_MAX}`,
    );
  }

  if (allErrors.length > 0) {
    console.error(`微課程雙層認知護欄驗證失敗（共 ${allErrors.length} 項）：`);
    for (const err of allErrors) {
      console.error(`  - ${err}`);
    }
    process.exit(1);
  }

  console.log(
    `微課程雙層護欄驗證通過：${files.length} 份課程包、${totalLessons} 個單元微課程、${totalScenes} 幕（0 錯誤，QA-03 重疊棘輪 ${dupChunkCount}/${DUP_CHUNK_RATCHET_MAX}，QA-02 空參數 ${emptyVisualSpecCount}，含護欄自測）`,
  );
}

if (process.argv[1] && path.resolve(process.argv[1]) === __filename) {
  main();
}
