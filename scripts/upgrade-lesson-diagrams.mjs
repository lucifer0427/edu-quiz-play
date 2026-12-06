import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');

const LESSONS_DIR = path.join(ROOT, 'src', 'data', 'curriculum', 'lessons');
const PACKS_DIR = path.join(ROOT, 'src', 'data', 'curriculum', 'packs');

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

function buildStageIndex() {
  const index = new Map();
  for (const filePath of walkJsonFiles(PACKS_DIR)) {
    const pack = JSON.parse(fs.readFileSync(filePath, 'utf8'));
    for (const stage of pack.stages || []) {
      if (stage.id) index.set(stage.id, stage);
    }
  }
  return index;
}

function extractNumberFromText(text) {
  const match = /\b([1-9]\d{1,3})\b/.exec(text || '');
  if (!match) return null;
  const val = Number(match[1]);
  return val >= 10 && val <= 9999 ? val : null;
}

function main() {
  const stageIndex = buildStageIndex();
  const lessonFiles = walkJsonFiles(LESSONS_DIR);

  const stats = {
    filesModified: 0,
    anchorUpgradedToPlaceValue: 0,
    anchorUpgradedToCycleLoop: 0,
    anchorUpgradedToTimeline: 0,
    exampleUpgradedToConcrete: 0,
    exampleFlowStepsSynced: 0,
  };

  for (const filePath of lessonFiles) {
    const pack = JSON.parse(fs.readFileSync(filePath, 'utf8'));
    let fileChanged = false;

    for (const lesson of pack.lessons || []) {
      const stage = stageIndex.get(lesson.stageId);
      const contextText = `${lesson.title || ''} ${stage?.description || ''}`;

      for (const scene of lesson.scenes || []) {
        // 1. Upgrade ANCHOR_SCENE generic diagrams to domain-specific templates
        if (scene.componentType === 'ANCHOR_SCENE' && scene.visualSpec) {
          const tid = scene.visualSpec.templateId;
          if (
            lesson.subject === 'MATH' &&
            (tid === 'flow_cause' || tid === 'concept_compare' || tid === 'number_line') &&
            /位值|萬以內|千以內|百以內|十位|百位|千位|進位|退位|錢幣|湊十/.test(contextText)
          ) {
            const sampleVal =
              extractNumberFromText(scene.narrationText) ??
              (/10000|萬/.test(contextText) ? 6045 : /1000|千/.test(contextText) ? 308 : 46);
            scene.visualSpec = {
              templateId: 'place_value',
              params: { value: sampleVal },
              spatialLabels: [
                { id: 'l1', text: '點欄位看積木數量', anchorPointId: 'bottom' },
              ],
            };
            stats.anchorUpgradedToPlaceValue++;
            fileChanged = true;
          } else if (
            lesson.subject === 'SCIENCE_SOCIAL' &&
            (tid === 'flow_cause' || tid === 'concept_compare' || tid === 'concept_map')
          ) {
            if (/循環|蒸發|凝結|降水|四季|晝夜|月相|生命週期|昆蟲|變態|食物鏈|水資源/.test(contextText)) {
              const existingNodes = Array.isArray(scene.visualSpec.params?.nodes)
                ? scene.visualSpec.params.nodes
                : Array.isArray(scene.visualSpec.params?.branches)
                  ? scene.visualSpec.params.branches
                  : scene.cognitiveChunks;
              const cycleNodes = (existingNodes || []).slice(0, 4);
              if (cycleNodes.length >= 3) {
                scene.visualSpec = {
                  templateId: 'cycle_loop',
                  params: { nodes: cycleNodes },
                  spatialLabels: [
                    { id: 'l1', text: '自然循環順序圖', anchorPointId: 'bottom' },
                  ],
                };
                stats.anchorUpgradedToCycleLoop++;
                fileChanged = true;
              }
            } else if (/歷史|朝代|年代|先後|時代|演變|台灣史|臺灣史|日治|清領|荷西|史前|家鄉的變遷/.test(contextText)) {
              const existingNodes = Array.isArray(scene.visualSpec.params?.nodes)
                ? scene.visualSpec.params.nodes
                : Array.isArray(scene.visualSpec.params?.branches)
                  ? scene.visualSpec.params.branches
                  : scene.cognitiveChunks;
              const timeNodes = (existingNodes || []).slice(0, 4);
              if (timeNodes.length >= 2) {
                scene.visualSpec = {
                  templateId: 'timeline',
                  params: { nodes: timeNodes },
                  spatialLabels: [
                    { id: 'l1', text: '歷史演進時間軸', anchorPointId: 'bottom' },
                  ],
                };
                stats.anchorUpgradedToTimeline++;
                fileChanged = true;
              }
            }
          }
        }

        // 2. Upgrade WORKED_EXAMPLE_SPLIT generic flow_cause diagrams
        if (
          scene.componentType === 'WORKED_EXAMPLE_SPLIT' &&
          scene.workedExampleData &&
          scene.visualSpec?.templateId === 'flow_cause'
        ) {
          const stmt = scene.workedExampleData.problemStatement || '';
          const steps = scene.workedExampleData.steps || [];
          const combinedText = `${stmt} ${steps.join(' ')}`;

          const pvVal = extractNumberFromText(combinedText);
          const fracMatch = /(\d+)\s*\/\s*(\d+)/.exec(stmt);
          const timeMatch = /(\d{1,2})\s*[時點:]\s*(\d{1,2})/.exec(stmt);
          const baseHeightMatch = /底\s*(\d+)[^\d]+高\s*(\d+)/.exec(stmt);

          if (
            lesson.subject === 'MATH' &&
            pvVal !== null &&
            /位值|千位|百位|十位|個位|寫成阿拉伯數字|幾張一千元|幾個百/.test(combinedText)
          ) {
            scene.visualSpec = {
              templateId: 'place_value',
              params: { value: pvVal },
              spatialLabels: [
                { id: 'l1', text: `數值 ${pvVal} 位值圖`, anchorPointId: 'bottom' },
              ],
            };
            stats.exampleUpgradedToConcrete++;
            fileChanged = true;
          } else if (lesson.subject === 'MATH' && fracMatch) {
            const num = Math.max(1, Math.min(12, Number(fracMatch[1])));
            const den = Math.max(num, Math.min(12, Number(fracMatch[2])));
            scene.visualSpec = {
              templateId: 'fraction_bar',
              params: { numerator: num, denominator: den, scaleFactor: 1 },
              spatialLabels: [
                { id: 'l1', text: `題目分數 ${num}/${den}`, anchorPointId: 'top' },
              ],
            };
            stats.exampleUpgradedToConcrete++;
            fileChanged = true;
          } else if (lesson.subject === 'MATH' && timeMatch) {
            const hour = Math.max(1, Math.min(12, Number(timeMatch[1]) % 12 || 12));
            const minute = Math.max(0, Math.min(59, Number(timeMatch[2])));
            scene.visualSpec = {
              templateId: 'clock_face',
              params: { hour, minute },
              spatialLabels: [
                { id: 'l1', text: `${hour}時${minute}分`, anchorPointId: 'bottom' },
              ],
            };
            stats.exampleUpgradedToConcrete++;
            fileChanged = true;
          } else if (lesson.subject === 'MATH' && baseHeightMatch) {
            const base = Math.max(2, Math.min(12, Number(baseHeightMatch[1])));
            const height = Math.max(2, Math.min(10, Number(baseHeightMatch[2])));
            const shape = /三角形/.test(stmt)
              ? 'triangle'
              : /平行四邊形/.test(stmt)
                ? 'parallelogram'
                : 'rect';
            scene.visualSpec = {
              templateId: 'rect_geometry',
              params: { shape, base, height, unit: 'cm' },
              spatialLabels: [
                { id: 'l1', text: `底 ${base} cm`, anchorPointId: 'bottom' },
                { id: 'l2', text: `高 ${height} cm`, anchorPointId: 'height' },
              ],
            };
            stats.exampleUpgradedToConcrete++;
            fileChanged = true;
          } else if (steps.length >= 2) {
            // Sync flow_cause nodes directly to the actual worked example steps
            const sanitizeStepNode = (s) => {
              const str = String(s || '').trim();
              const openCount = (str.match(/「/g) || []).length;
              const closeCount = (str.match(/」/g) || []).length;
              return openCount === closeCount ? str : str.replace(/[「」]/g, '');
            };
            const currentNodes = Array.isArray(scene.visualSpec.params?.nodes)
              ? scene.visualSpec.params.nodes
              : [];
            const hasUnbalanced = currentNodes.some(
              (n) => (String(n).match(/「/g) || []).length !== (String(n).match(/」/g) || []).length,
            );
            const isGeneric =
              currentNodes.length === 0 ||
              currentNodes[0] === '圈出題目關鍵字' ||
              currentNodes[0] === '讀懂題意條件';
            if (isGeneric || hasUnbalanced) {
              scene.visualSpec = {
                ...scene.visualSpec,
                params: {
                  ...scene.visualSpec.params,
                  nodes: steps.slice(0, 4).map(sanitizeStepNode),
                },
              };
              stats.exampleFlowStepsSynced++;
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

  console.log('圖解升級統計：', stats);
}

main();
