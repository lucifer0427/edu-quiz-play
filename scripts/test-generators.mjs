import {
  KNOWN_GENERATOR_IDS,
  loadAllGenerators,
} from '../src/utils/generators/registry.ts';

const SAMPLE_SIZE = 100;
const FORBIDDEN_TOKENS = ['NaN', 'Infinity', 'undefined', 'null', 'TODO', '\uFFFD'];
const PLACEHOLDER_OPTION_RE = /（選項\s*\d+）/;
const TEMP_CONTEXT_RE = /(?:零下|氣溫|溫度|攝氏|℃|°C)/;
const NEGATIVE_OPTION_RE = /^\s*-\d+(?:\.\d+)?/;
const NEGATIVE_RESULT_RE = /(?:=|＝)\s*-\d+(?:\.\d+)?/;
const DIV_REMAINDER_RE =
  /(\d+)\s*÷\s*(\d+)\s*(?:=|＝)\s*(\d+)\s*(?:⋯|\.{3}|…|餘)\s*(\d+)/g;
const PERCENT_EQ_RE =
  /(\d+(?:\.\d+)?)\s*÷\s*(\d+(?:\.\d+)?)(?:\s*[×*]\s*100%?)?\s*(?:=|＝)\s*(\d+(?:\.\d+)?)%/g;

function checkText(field, value, where, errors) {
  if (typeof value !== 'string' || value.trim() === '') {
    errors.push(`${where} 缺少或為空：${field}`);
    return;
  }
  for (const token of FORBIDDEN_TOKENS) {
    if (value.includes(token)) {
      errors.push(`${where} 的 ${field} 含非法字串「${token}」：${value}`);
    }
  }
}

function checkMathRedLines(question, where, errors) {
  const prompt = String(question.prompt || '');
  const explanation = String(question.explanation || '');
  const combined = `${prompt}\n${explanation}\n${(question.options || []).join('\n')}`;
  const isTemp = TEMP_CONTEXT_RE.test(combined);

  // 1. 禁止國小超綱負數（零下氣溫情境除外）
  if (!isTemp) {
    for (const opt of question.options || []) {
      if (NEGATIVE_OPTION_RE.test(String(opt))) {
        errors.push(`${where} 選項出現國小超綱負數：「${opt}」`);
      }
    }
    if (NEGATIVE_RESULT_RE.test(prompt) || NEGATIVE_RESULT_RE.test(explanation)) {
      errors.push(`${where} 題幹或詳解出現負數等式：${prompt}`);
    }
  }

  // 2. 有餘數除法必須滿足 0 ≤ 餘數 < 除數，且 商 × 除數 + 餘數 = 被除數
  for (const text of [prompt, explanation]) {
    DIV_REMAINDER_RE.lastIndex = 0;
    let m;
    while ((m = DIV_REMAINDER_RE.exec(text)) !== null) {
      const dividend = Number(m[1]);
      const divisor = Number(m[2]);
      const quotient = Number(m[3]);
      const remainder = Number(m[4]);
      if (
        divisor <= 0 ||
        remainder < 0 ||
        remainder >= divisor ||
        quotient * divisor + remainder !== dividend
      ) {
        errors.push(`${where} 除法餘數算式錯誤：「${m[0]}」`);
      }
    }
  }

  // 3. 比率與百分率等式禁止隱性四捨五入寫成 '='
  for (const text of [prompt, explanation]) {
    PERCENT_EQ_RE.lastIndex = 0;
    let m;
    while ((m = PERCENT_EQ_RE.exec(text)) !== null) {
      const numerator = Number(m[1]);
      const denominator = Number(m[2]);
      const shownPct = Number(m[3]);
      if (denominator > 0) {
        const exactPct = (numerator / denominator) * 100;
        if (Math.abs(exactPct - shownPct) > 1e-4) {
          errors.push(
            `${where} 百分率等式含隱性四捨五入誤差：「${m[0]}」（精確值應為 ${exactPct}%）`,
          );
        }
      }
    }
  }
}

function validateQuestion(question, where, ids, errors) {
  if (!question || typeof question !== 'object') {
    errors.push(`${where} 不是物件`);
    return;
  }

  if (typeof question.id !== 'string' || question.id.trim() === '') {
    errors.push(`${where} 缺少 id`);
  } else if (ids.has(question.id)) {
    errors.push(`${where} 的 id 重複：${question.id}`);
  } else {
    ids.add(question.id);
  }

  checkText('prompt', question.prompt, where, errors);
  checkText('explanation', question.explanation, where, errors);
  checkText('hint', question.hint, where, errors);
  checkText('speechText', question.speechText, where, errors);

  if (typeof question.speechLang !== 'string' || question.speechLang.trim() === '') {
    errors.push(`${where} 缺少 speechLang`);
  }

  if (!Array.isArray(question.options) || question.options.length !== 4) {
    errors.push(`${where} 選項必須恰為 4 個`);
    return;
  }

  const normalized = [];
  for (const option of question.options) {
    if (typeof option !== 'string' || option.trim() === '') {
      errors.push(`${where} 有空白或非字串選項`);
      return;
    }
    for (const token of FORBIDDEN_TOKENS) {
      if (option.includes(token)) {
        errors.push(`${where} 的選項含非法字串「${token}」：${option}`);
      }
    }
    if (PLACEHOLDER_OPTION_RE.test(option)) {
      errors.push(`${where} 出現撞車補償選項「${option}」`);
    }
    normalized.push(option.trim());
  }
  if (new Set(normalized).size !== 4) {
    errors.push(`${where} 選項重複：${JSON.stringify(normalized)}`);
  }

  if (
    typeof question.answerIndex !== 'number' ||
    !Number.isInteger(question.answerIndex) ||
    question.answerIndex < 0 ||
    question.answerIndex > 3
  ) {
    errors.push(`${where} 的 answerIndex 必須為 0..3（目前 ${question.answerIndex}）`);
  }

  checkMathRedLines(question, where, errors);
}

const errors = [];
const generators = await loadAllGenerators();
const generatorIds = Object.keys(generators);

if (generatorIds.length === 0) {
  errors.push('loadAllGenerators() 未載入任何出題器');
}
if (generatorIds.length !== KNOWN_GENERATOR_IDS.size) {
  errors.push(
    `KNOWN_GENERATOR_IDS（${KNOWN_GENERATOR_IDS.size}）與實際載入出題器數（${generatorIds.length}）不一致`,
  );
}
for (const knownId of KNOWN_GENERATOR_IDS) {
  if (!(knownId in generators)) {
    errors.push(`KNOWN_GENERATOR_IDS 中的 ${knownId} 未在模組載入結果內`);
  }
}

for (const generatorId of generatorIds) {
  const generate = generators[generatorId];
  if (typeof generate !== 'function') {
    errors.push(`出題器 ${generatorId} 不是函式`);
    continue;
  }

  let questionsA;
  let questionsB;
  try {
    questionsA = generate(SAMPLE_SIZE);
    questionsB = generate(6);
  } catch (err) {
    errors.push(`出題器 ${generatorId} 執行失敗：${err.message}`);
    continue;
  }

  if (!Array.isArray(questionsA) || !Array.isArray(questionsB)) {
    errors.push(`出題器 ${generatorId} 未回傳陣列`);
    continue;
  }
  if (questionsA.length !== SAMPLE_SIZE) {
    errors.push(
      `出題器 ${generatorId} 要求 ${SAMPLE_SIZE} 題，實際回傳 ${questionsA.length} 題`,
    );
  }

  const ids = new Set();
  questionsA.forEach((question, index) => {
    validateQuestion(question, `${generatorId}[${index}]`, ids, errors);
  });
  questionsB.forEach((question, index) => {
    validateQuestion(question, `${generatorId}#repeat[${index}]`, ids, errors);
  });
}

// Verify same-round deduplication via resolveStageQuestionsAsync across all generators
const { resolveStageQuestionsAsync } = await import(
  '../src/utils/generators/registry.ts'
);
const normalizePKey = (s) =>
  String(s ?? '')
    .replace(/\s+/g, '')
    .replace(/[，。！？、；：「」『』（）()]+/g, '')
    .trim();

for (const generatorId of generatorIds) {
  const round = await resolveStageQuestionsAsync(
    {
      id: `dedup-check-${generatorId}`,
      subjectId: 'math',
      title: generatorId,
      description: '',
      difficulty: 'medium',
      monsterId: 'slime',
      monsterName: '怪獸',
      monsterHp: 100,
      isDynamicMath: true,
      generatorId,
      questions: [],
    },
    6,
  );
  const seen = new Set();
  for (const q of round) {
    const k = normalizePKey(q.prompt);
    if (seen.has(k)) {
      errors.push(`同回出現重複題幹（${generatorId}）：${q.prompt}`);
    } else {
      seen.add(k);
    }
  }
}

// 連呼 5 次同一出題器（壓測同毫秒 monotonic seed 防撞號）
for (const generatorId of generatorIds) {
  const generate = generators[generatorId];
  const seenIds = new Set();
  for (let burst = 0; burst < 5; burst++) {
    const batch = generate(6);
    for (const q of batch) {
      if (seenIds.has(q.id)) {
        errors.push(`同毫秒連呼撞號（${generatorId}#burst${burst}）：${q.id}`);
      } else {
        seenIds.add(q.id);
      }
    }
  }
}

if (errors.length > 0) {
  console.error(`動態出題器抽測失敗（共 ${errors.length} 項，涵蓋 ${generatorIds.length} 個出題器）：`);
  for (const error of errors.slice(0, 40)) {
    console.error(`  - ${error}`);
  }
  process.exit(1);
}

console.log(
  `動態出題器抽測通過：${generatorIds.length} 個出題器 × ${SAMPLE_SIZE} 題 + 同回 6 題去重（0 錯誤，無撞車選項與重複 ID）`,
);
