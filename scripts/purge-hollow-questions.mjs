import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const PACKS_DIR = path.join(ROOT, 'src', 'data', 'curriculum', 'packs');
const SKIP_SUBJECTS = new Set(['science', 'social', 'life']);

export const HOLLOW_QUESTION_PATTERNS = [
  /小組討論「[^」]+」時，哪一位同學的學習表現最值得稱讚/,
  /進行「[^」]+」課後複習時，哪一個錯誤習慣最應該避免/,
  /想把「[^」]+」學到的觀念實際用在生活中，下列哪一種做法最正確/,
  /考前準備「[^」]+」的小測驗時，老師最建議大家採用哪種方法/,
  /當夥伴在練習「[^」]+」遇到瓶頸時，你會給他哪一個實用建議/,
  /下列關於「[^」]+」學習方式的比較，哪一項是/,
  /學完「[^」]+」後整理重點筆記，哪個方向最能幫助記憶/,
  /回家向家人介紹「[^」]+」所學內容時，哪種表達最能展現理解/,
  /挑戰「[^」]+」的「[^」]+」關卡前，哪一張學習檢核卡寫得正確/,
  /課堂實作「[^」]+」活動時，下列哪種態度最符合.+科精神/,
  /關於「[^」]+」的探究內容，下列哪一個敘述最符合課堂所學/,
  /進行「[^」]+」的課堂探究或活動時，哪一種學習方法最恰當/,
  /將「[^」]+」的「[^」]+」應用在日常生活中，下列哪一項做法最正確/,
  /同學在整理「[^」]+」的學習重點筆記時，哪一張卡片記錄得最準確/,
  /關於「[^」]+」的常見誤解，下列哪一個說法是/,
  /在「[^」]+」的延伸學習中，我們還需要掌握下列哪一項重點/,
  /若要向同伴介紹「[^」]+」這堂課在學什麼，哪一句話最能切中主題/,
  /學習「[^」]+」時，最值得培養的態度與行動表現是哪一項/,
  /完成「[^」]+」之後，檢核自己是否真的過關，應該確認自己能做到什麼/,
  /在(國語|自然|社會|生活)課「[^」]+」中，最核心的學習(重點|目標)是下列哪一項/,
  /深入理解「[^」]+」的內容時，下列哪一項說明最符合本課所學/,
  /整理「[^」]+」的筆記時，下列哪一種觀念/,
  /完成「[^」]+」的學習後，檢核自己是否確實學會本課的指標為何/,
  /班上同學討論「[^」]+」的常見迷思，下列哪個說法其實是錯誤的/,
  /為了在「[^」]+」獲得滿分三星，出發挑戰前應該先做到哪一件事/,
  /在「[^」]+」的單元總整理中，關於「[^」]+」最核心的學習態度是哪一項/,
  /如果要在班上進行「[^」]+」的成果分享，哪一種準備方式最扎實/,
  /複習「[^」]+」時發現自己有一題答錯了，接下來怎麼做最能真正進步/,
  /只背誦課文標題與頁碼/,
  /做實驗時同時改變所有條件/,
];

function isHollowQuestion(q) {
  const text = `${q?.prompt || ''} ${Array.isArray(q?.options) ? q.options.join(' ') : ''}`;
  return HOLLOW_QUESTION_PATTERNS.some((re) => re.test(text));
}

function hasPositionalReference(q) {
  const text = `${q?.explanation || ''} ${q?.hint || ''} ${q?.prompt || ''}`;
  return /第\s*[1-4一二三四]\s*個選項|選項\s*[A-D1-4]|答案是\s*[A-D]\b/.test(text);
}

function rotateQuestionAnswer(q, targetIndex) {
  if (!Array.isArray(q.options) || q.options.length !== 4) return false;
  if (hasPositionalReference(q)) return false;
  if (q.answerIndex === targetIndex) return true;
  const shift = (q.answerIndex - targetIndex + 4) % 4;
  const rotated = q.options.map((_, idx) => q.options[(idx + shift) % 4]);
  q.options = rotated;
  q.answerIndex = targetIndex;
  return true;
}

function collectPackFiles() {
  const files = [];
  for (const sem of ['115-s1', '115-s2']) {
    for (const grade of ['g1', 'g2', 'g3', 'g4', 'g5', 'g6']) {
      const dir = path.join(PACKS_DIR, sem, grade);
      for (const name of fs.readdirSync(dir).sort()) {
        if (!name.endsWith('.json')) continue;
        const subject = name.replace(/\.json$/, '');
        if (!SKIP_SUBJECTS.has(subject)) {
          files.push(path.join(dir, name));
        }
      }
    }
  }
  return files;
}

function packNeedsRebalance(pack) {
  const packCounts = [0, 0, 0, 0];
  let totalStatic = 0;

  for (const stage of pack.stages || []) {
    if (stage.generator) continue;
    const qs = stage.questions || [];
    const stCounts = [0, 0, 0, 0];
    for (const q of qs) {
      if (Number.isInteger(q.answerIndex) && q.answerIndex >= 0 && q.answerIndex <= 3) {
        stCounts[q.answerIndex] += 1;
        packCounts[q.answerIndex] += 1;
        totalStatic += 1;
      }
    }
    if (qs.length >= 4 && Math.max(...stCounts) > Math.ceil(qs.length / 2)) {
      return true;
    }
  }

  if (totalStatic >= 16) {
    if (Math.max(...packCounts) > Math.floor(totalStatic * 0.4)) return true;
    if (packCounts.some((c) => c === 0)) return true;
  }
  return false;
}

function rebalancePack(pack) {
  let cursor = 0;
  for (const stage of pack.stages || []) {
    if (stage.generator) continue;
    for (const q of stage.questions || []) {
      rotateQuestionAnswer(q, cursor % 4);
      cursor += 1;
    }
  }
}

function main() {
  const files = collectPackFiles();
  let totalStages = 0;
  let purgedQuestions = 0;
  let keptQuestions = 0;
  let rebalancedPacks = 0;
  const below8 = [];

  for (const filePath of files) {
    const pack = JSON.parse(fs.readFileSync(filePath, 'utf8'));
    const rel = path.relative(ROOT, filePath).replace(/\\/g, '/');

    for (const stage of pack.stages || []) {
      totalStages += 1;
      const before = stage.questions || [];
      const after = before.filter((q) => {
        if (!stage.generator && isHollowQuestion(q)) {
          purgedQuestions += 1;
          return false;
        }
        return true;
      });
      stage.questions = after;
      keptQuestions += after.length;

      if (!stage.generatorId && !stage.isDynamicMath && after.length < 8) {
        below8.push(`${rel} (${stage.id}): ${after.length}`);
      }
    }

    if (packNeedsRebalance(pack)) {
      rebalancePack(pack);
      rebalancedPacks += 1;
    }

    fs.writeFileSync(filePath, `${JSON.stringify(pack, null, 2)}\n`, 'utf8');
  }

  console.log(
    JSON.stringify(
      {
        filesProcessed: files.length,
        totalStages,
        purgedQuestions,
        keptQuestions,
        rebalancedPacks,
        below8Count: below8.length,
      },
      null,
      2,
    ),
  );

  if (below8.length > 0) {
    console.error('Stages dropped below 8 questions:', below8);
    process.exit(1);
  }
}

if (
  process.argv[1] &&
  import.meta.url ===
    (await import('node:url')).pathToFileURL(
      (await import('node:path')).resolve(process.argv[1]),
    ).href
) {
  main();
}
