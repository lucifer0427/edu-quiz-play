import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');

const LESSONS_DIR = path.join(ROOT, 'src', 'data', 'curriculum', 'lessons');
const PACKS_DIR = path.join(ROOT, 'src', 'data', 'curriculum', 'packs');
const SOURCES_DIR = path.join(ROOT, 'content', 'curriculum-sources');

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

function readJsonIfExists(filePath) {
  if (!fs.existsSync(filePath)) return null;
  return JSON.parse(fs.readFileSync(filePath, 'utf8'));
}

function buildStageIndex() {
  const index = new Map();
  for (const filePath of walkJsonFiles(PACKS_DIR)) {
    const pack = JSON.parse(fs.readFileSync(filePath, 'utf8'));
    if (Array.isArray(pack.stages)) {
      for (const stage of pack.stages) {
        if (stage.id) index.set(stage.id, stage);
      }
    }
  }
  return index;
}

function buildSourceUnitMap() {
  const map = new Map();
  for (const filePath of walkJsonFiles(SOURCES_DIR)) {
    const rel = path.relative(SOURCES_DIR, filePath).replace(/\\/g, '/');
    const match = /^(\d+-s[12])\/(g[1-6])\/([a-z0-9-]+)\.json$/.exec(rel);
    if (!match) continue;
    const doc = JSON.parse(fs.readFileSync(filePath, 'utf8'));
    for (const unit of doc.units || []) {
      const key = `${match[1]}/${match[2]}/${match[3]}#u${unit.unit_no}`;
      map.set(key, unit);
    }
  }
  return map;
}

function cleanSentence(text) {
  return String(text || '').replace(/\s+/g, ' ').trim();
}

function extractUnitLearningPoints(unit) {
  if (!unit || !Array.isArray(unit.lessons)) return [];
  const pts = [];
  for (const l of unit.lessons) {
    for (const lp of l.learning_points || []) {
      const cleaned = cleanSentence(lp).replace(/（[^）]*學習目標[^）]*）。?$/g, '').trim();
      if (cleaned && !pts.includes(cleaned)) {
        pts.push(cleaned);
      }
    }
  }
  return pts;
}

function extractUnitVocab(unit) {
  if (!unit || !Array.isArray(unit.lessons)) return [];
  const vocab = [];
  for (const l of unit.lessons) {
    for (const v of l.vocabulary || []) {
      const cleaned = cleanSentence(v);
      if (cleaned && !vocab.includes(cleaned)) {
        vocab.push(cleaned);
      }
    }
  }
  return vocab;
}

const GENERIC_ERROR_PATTERNS = [
  '常見錯誤：沒有看清楚單位或題目最後問「一共」還是「相差」，算完也沒有做反向驗算。',
  '常見錯誤：只看局部字詞就匆忙作答，沒有回頭核對整句語意、字形或題幹條件。',
  '常見錯誤：把題目中的因果條件或比較對象看反，憑直覺作答而未核對關鍵事實。',
];

function main() {
  const stageIndex = buildStageIndex();
  const sourceUnitMap = buildSourceUnitMap();
  const lessonFiles = walkJsonFiles(LESSONS_DIR);

  const stats = {
    filesModified: 0,
    fixedQuestionCount: 0,
    fixedDuplicateTitle: 0,
    fixedTruncated: 0,
    enrichedTopicBox: 0,
    enrichedErrorContrast: 0,
    dedupedChunks: 0,
  };

  for (const filePath of lessonFiles) {
    const pack = JSON.parse(fs.readFileSync(filePath, 'utf8'));
    let fileChanged = false;

    for (const lesson of pack.lessons || []) {
      const stage = stageIndex.get(lesson.stageId);
      const questionCount = Array.isArray(stage?.questions)
        ? stage.questions.length
        : 8;
      const cleanLessonTitle = cleanSentence(lesson.title);

      for (const scene of lesson.scenes || []) {
        const unit = sourceUnitMap.get(scene.factGroundingSourceId);
        const learningPoints = extractUnitLearningPoints(unit);
        const vocabList = extractUnitVocab(unit);

        // 1. Fix hardcoded "20 題關卡" -> actual questionCount
        if (
          typeof scene.narrationText === 'string' &&
          scene.narrationText.includes('20 題關卡')
        ) {
          scene.narrationText = scene.narrationText.replaceAll(
            '20 題關卡',
            `${questionCount} 題關卡`,
          );
          stats.fixedQuestionCount++;
          fileChanged = true;
        }

        // 2. Fix duplicated title phrasing: 「X」的「X」
        if (typeof scene.narrationText === 'string') {
          const dupTitleRe =
            /(?:歡迎來到(?:數學課|國語課|英語課|自然課|社會課|閩南語課|客語課|生活課)?\s*)?「([^」]+)」的「\1」/g;
          if (dupTitleRe.test(scene.narrationText)) {
            scene.narrationText = scene.narrationText.replace(
              dupTitleRe,
              '歡迎來到「$1」',
            );
            stats.fixedDuplicateTitle++;
            fileChanged = true;
          }

          // Remove duplicated 「學習小秘訣：...」 if identical text already appears earlier in narrationText
          const tipMatch = /學習小秘訣：(.+?)。$/.exec(scene.narrationText);
          if (tipMatch) {
            const tipBody = tipMatch[1].trim();
            const prefix = scene.narrationText.slice(0, tipMatch.index);
            if (tipBody.length >= 8 && prefix.includes(tipBody)) {
              scene.narrationText = prefix.trim();
              fileChanged = true;
            }
          }
        }

        // 3. Fix truncated quoted snippets in analogyAnchor & cognitiveChunks
        if (
          typeof scene.analogyAnchor === 'string' &&
          /把「[^」]+」想成一張尋寶圖：先看懂「[^」]+」，後面的關卡就能迎刃而解！/.test(
            scene.analogyAnchor,
          )
        ) {
          const fallbackDesc =
            stage?.description && stage.description.length <= 45
              ? stage.description
              : `「${cleanLessonTitle}」的核心關鍵`;
          scene.analogyAnchor = `把「${cleanLessonTitle}」想成一張尋寶圖：先抓穩${fallbackDesc}，後面的關卡就能迎刃而解！`;
          stats.fixedTruncated++;
          fileChanged = true;
        }

        if (Array.isArray(scene.cognitiveChunks)) {
          const nextChunks = [];
          for (let i = 0; i < scene.cognitiveChunks.length; i++) {
            let chunk = cleanSentence(scene.cognitiveChunks[i]);
            if (/^步驟 2：運用「[^」]+」篩選選項$/.test(chunk)) {
              chunk = '步驟 2：運用本課核心線索與判斷規則篩選選項';
              stats.fixedTruncated++;
              fileChanged = true;
            }
            // Strip redundant "學習方法：" prefix if exact body already exists in nextChunks
            const body = chunk.replace(/^學習方法：/, '').trim();
            const isDup = nextChunks.some(
              (existing) =>
                existing === chunk ||
                existing === body ||
                existing.replace(/^學習方法：/, '').trim() === body,
            );
            if (isDup) {
              stats.dedupedChunks++;
              fileChanged = true;
              continue;
            }
            nextChunks.push(chunk);
          }
          if (nextChunks.length > 0) {
            scene.cognitiveChunks = nextChunks.slice(0, 4);
          }
        }

        // 4. Enrich generic TOPIC_SIGNAL_BOX using curriculum-sources
        if (
          scene.componentType === 'TOPIC_SIGNAL_BOX' &&
          typeof scene.narrationText === 'string' &&
          scene.narrationText.includes('進階整理中，請記住')
        ) {
          const signalTitle = cleanSentence(scene.topicSignalTitle || scene.title);
          const corePoint = learningPoints[0] || cleanSentence(stage?.description || '');
          const extraPoint = learningPoints[1] || '';

          if (corePoint) {
            scene.narrationText = `延伸思考「${signalTitle}」：${corePoint}${extraPoint ? ` 此外，${extraPoint}` : ''}`;
          } else {
            scene.narrationText = `延伸思考「${signalTitle}」：作答時除了記住結論，更要看懂背後的原因與條件變化，才能靈活應對不同題型！`;
          }

          const enrichedChunks = [];
          if (learningPoints.length > 0) {
            for (const lp of learningPoints.slice(0, 3)) {
              enrichedChunks.push(lp);
            }
          }
          if (vocabList.length > 0 && enrichedChunks.length < 3) {
            enrichedChunks.push(`關鍵詞彙：${vocabList.slice(0, 5).join('、')}`);
          }
          if (enrichedChunks.length > 0) {
            enrichedChunks.push(`延伸提問：能用自己的話解釋「${signalTitle}」嗎？`);
            scene.cognitiveChunks = enrichedChunks.slice(0, 4);
          }
          stats.enrichedTopicBox++;
          fileChanged = true;
        }

        // 5. Enrich generic commonErrorContrast in WORKED_EXAMPLE_SPLIT
        if (
          scene.componentType === 'WORKED_EXAMPLE_SPLIT' &&
          scene.workedExampleData &&
          GENERIC_ERROR_PATTERNS.includes(
            cleanSentence(scene.workedExampleData.commonErrorContrast),
          )
        ) {
          const stmt = cleanSentence(scene.workedExampleData.problemStatement);
          const matchedQ = (stage?.questions || []).find(
            (q) => cleanSentence(q.prompt) === stmt,
          ) || stage?.questions?.[0];

          if (matchedQ && Array.isArray(matchedQ.options)) {
            const wrongOpt = matchedQ.options.find(
              (_o, idx) => idx !== matchedQ.answerIndex,
            );
            const exp = cleanSentence(matchedQ.explanation);
            if (wrongOpt && exp) {
              const shortExp = exp.length > 65 ? `${exp.slice(0, 64)}…` : exp;
              scene.workedExampleData.commonErrorContrast = `常見錯誤：容易誤選「${cleanSentence(wrongOpt)}」！正確關鍵：${shortExp}`;
              stats.enrichedErrorContrast++;
              fileChanged = true;
            }
          }
        }
      }
    }

    if (fileChanged) {
      fs.writeFileSync(filePath, `${JSON.stringify(pack, null, 2)}\n`, 'utf8');
      stats.filesModified++;
    }
  }

  console.log('微課程清洗完成統計：', stats);
}

main();
