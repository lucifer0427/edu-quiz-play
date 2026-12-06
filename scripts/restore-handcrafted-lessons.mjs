import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import {
  collectSourceUnitIndex,
  collectStageQuestionCounts,
  collectValidStageIds,
  validateLessonPack,
} from './validate-lessons.mjs';

const ROOT = process.cwd();
const LESSONS_DIR = path.join(ROOT, 'src', 'data', 'curriculum', 'lessons');
const TARGET_SUBJECTS = new Set([
  'math',
  'english',
  'health-pe',
  'computer',
  'arts',
  'hakka',
  'minnan',
  'integrative',
]);

const GENERIC_WORKED_NODES = new Set([
  JSON.stringify(['圈出已知條件', '列式分步推導', '驗算答數單位']),
  JSON.stringify(['看清題目情境', '對照核心原理', '排除矛盾選項']),
  JSON.stringify(['讀懂題幹問題', '核對字詞文意', '回讀確認通順']),
]);

function inferMathWorkedVisualSpec(problemStatement) {
  const stmt = String(problemStatement || '');

  // Fraction: e.g. 3/4 or 2/5
  const fracMatch = stmt.match(/(\d+)\s*\/\s*(\d+)/);
  if (fracMatch) {
    const den = Number(fracMatch[2]);
    const num = Number(fracMatch[1]);
    if (den >= 2 && den <= 16 && num >= 1 && num <= den) {
      return {
        templateId: 'fraction_bar',
        params: {
          numerator: num,
          denominator: den,
          label: `${num}/${den}`,
        },
        spatialLabels: [
          { id: 'l1', text: `分母${den}等份`, anchorPointId: 'bottom' },
          { id: 'l2', text: `分子佔${num}份`, anchorPointId: 'top' },
        ],
      };
    }
  }

  // Clock time: H點M分 or HH:MM
  const clockMatch =
    stmt.match(/(\d{1,2})\s*時\s*(\d{1,2})\s*分/) ||
    stmt.match(/(\d{1,2})\s*點\s*(\d{1,2})\s*分/) ||
    stmt.match(/\b(\d{1,2}):(\d{2})\b/);
  if (clockMatch) {
    const hour = Number(clockMatch[1]);
    const minute = Number(clockMatch[2]);
    if (hour >= 1 && hour <= 12 && minute >= 0 && minute < 60) {
      const mm = String(minute).padStart(2, '0');
      return {
        templateId: 'clock_face',
        params: {
          hour,
          minute,
          label: `${hour}:${mm}`,
        },
        spatialLabels: [
          { id: 'l1', text: `${hour}時${mm}分`, anchorPointId: 'bottom' },
        ],
      };
    }
  }

  // Angle on clock face: e.g. 時針分針夾角 90度
  const angleMatch = /(?:時針|分針|鐘面)/.test(stmt) && stmt.match(/(\d{2,3})\s*(?:度|°)/);
  if (angleMatch) {
    const degrees = Number(angleMatch[1]);
    if (degrees >= 10 && degrees <= 180) {
      return {
        templateId: 'clock_face',
        params: {
          angle: degrees,
          showAngleSector: true,
        },
        spatialLabels: [
          { id: 'l1', text: `${degrees}°旋轉角`, anchorPointId: 'bottom' },
        ],
      };
    }
  }

  // Rect/Triangle geometry with explicit numbers
  const rectMatch = stmt.match(
    /(?:長|底)[^\d]{0,6}(\d{1,3})[^\d]+(?:寬|高)[^\d]{0,6}(\d{1,3})/,
  );
  if (rectMatch) {
    const base = Number(rectMatch[1]);
    const height = Number(rectMatch[2]);
    if (base >= 1 && base <= 100 && height >= 1 && height <= 100) {
      const shape = /三角形/.test(stmt)
        ? 'triangle'
        : /平行四邊形/.test(stmt)
          ? 'parallelogram'
          : 'rect';
      return {
        templateId: 'rect_geometry',
        params: {
          shape,
          base,
          height,
          unit: 'cm',
        },
        spatialLabels: [
          { id: 'l1', text: `底 ${base} cm`, anchorPointId: 'bottom' },
          { id: 'l2', text: `高 ${height} cm`, anchorPointId: 'height' },
        ],
      };
    }
  }

  return null;
}

function collectTargetFiles() {
  const files = [];
  for (const sem of ['115-s1', '115-s2']) {
    for (const grade of ['g1', 'g2', 'g3', 'g4', 'g5', 'g6']) {
      const dir = path.join(LESSONS_DIR, sem, grade);
      for (const name of fs.readdirSync(dir).sort()) {
        const subject = name.replace(/\.json$/, '');
        if (TARGET_SUBJECTS.has(subject) || (grade === 'g2' && subject === 'mandarin')) {
          files.push(path.join('src', 'data', 'curriculum', 'lessons', sem, grade, name));
        }
      }
    }
  }
  return files;
}

function main() {
  const files = collectTargetFiles();
  const validStageIds = collectValidStageIds();
  const stageQuestionCounts = collectStageQuestionCounts();
  const sourceUnitIndex = collectSourceUnitIndex();
  const seenLessonIds = new Set();

  let restoredLessons = 0;
  let removedS1b = 0;
  let normalizedSteps = 0;
  let upgradedWorked = 0;
  let strippedGenericWorked = 0;
  const allErrors = [];

  for (const rel of files) {
    const raw = execSync(`git show 239ef0c:${rel}`, { encoding: 'utf8' });
    const pack = JSON.parse(raw);

    for (const lesson of pack.lessons || []) {
      restoredLessons += 1;
      const filteredScenes = [];

      for (const scene of lesson.scenes || []) {
        const isGenericS1b =
          scene.sceneId === 's1b-map' ||
          String(scene.sceneId || '').endsWith('-s1b-map') ||
          /把心智圖想成知識地圖/.test(scene.analogyAnchor || '');
        if (isGenericS1b) {
          removedS1b += 1;
          continue;
        }

        // Normalize legacy flow_cause.params.steps -> params.nodes
        if (
          scene.visualSpec?.templateId === 'flow_cause' &&
          Array.isArray(scene.visualSpec.params?.steps) &&
          !scene.visualSpec.params.nodes
        ) {
          scene.visualSpec.params.nodes = scene.visualSpec.params.steps;
          delete scene.visualSpec.params.steps;
          normalizedSteps += 1;
        }

        // Upgrade or clean WORKED_EXAMPLE_SPLIT filler diagrams
        if (scene.componentType === 'WORKED_EXAMPLE_SPLIT') {
          if (
            lesson.lessonId === 'lesson-115-s1-g5-math-u1' &&
            scene.sceneId === 'u1-s2'
          ) {
            scene.visualSpec = {
              templateId: 'line_chart',
              params: {
                points: ['1月:16', '2月:18', '3月:21', '4月:26'],
                unit: '℃',
                highlightSegment: 2,
              },
              spatialLabels: [
                { id: 'l1', text: '3→4月最陡(+5℃)', anchorPointId: 'peak' },
              ],
            };
            upgradedWorked += 1;
          } else if (scene.visualSpec?.templateId === 'flow_cause') {
            const nodesKey = JSON.stringify(scene.visualSpec.params?.nodes || []);
            if (GENERIC_WORKED_NODES.has(nodesKey)) {
              const inferred =
                lesson.subject === 'MATH'
                  ? inferMathWorkedVisualSpec(scene.workedExampleData?.problemStatement)
                  : null;
              if (inferred) {
                scene.visualSpec = inferred;
                upgradedWorked += 1;
              } else {
                delete scene.visualSpec;
                strippedGenericWorked += 1;
              }
            }
          }
        }

        filteredScenes.push(scene);
      }

      lesson.scenes = filteredScenes;
    }

    const errors = validateLessonPack(
      pack,
      rel,
      validStageIds,
      sourceUnitIndex,
      seenLessonIds,
      stageQuestionCounts,
    );
    allErrors.push(...errors);

    const absPath = path.join(ROOT, rel);
    fs.writeFileSync(absPath, `${JSON.stringify(pack, null, 2)}\n`, 'utf8');
  }

  console.log(
    JSON.stringify(
      {
        filesProcessed: files.length,
        restoredLessons,
        removedS1b,
        normalizedSteps,
        upgradedWorked,
        strippedGenericWorked,
        validationErrors: allErrors.length,
      },
      null,
      2,
    ),
  );

  if (allErrors.length > 0) {
    console.error('Validation errors:');
    for (const err of allErrors.slice(0, 30)) {
      console.error(`  - ${err}`);
    }
    process.exit(1);
  }
}

main();
