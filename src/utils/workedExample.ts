import type { Grade, Question, WorkedExampleData } from '../types/quiz.ts';

function splitOutsideQuotes(text: string, sepRe: RegExp): string[] {
  const parts: string[] = [];
  let buf = '';
  let dSingle = 0;
  let dDouble = 0;
  let dParen = 0;
  for (const ch of text) {
    if (ch === '「') dSingle++;
    else if (ch === '」') dSingle = Math.max(0, dSingle - 1);
    else if (ch === '『') dDouble++;
    else if (ch === '』') dDouble = Math.max(0, dDouble - 1);
    else if (ch === '（') dParen++;
    else if (ch === '）') dParen = Math.max(0, dParen - 1);

    if (dSingle === 0 && dDouble === 0 && dParen === 0 && sepRe.test(ch)) {
      const trimmed = buf.trim();
      if (trimmed) parts.push(trimmed);
      buf = '';
    } else {
      buf += ch;
    }
  }
  const tail = buf.trim();
  if (tail) parts.push(tail);
  return parts;
}

function splitExplanationClauses(explanation: string): string[] {
  const cleaned = explanation.trim();
  if (!cleaned) return [];

  const primary = splitOutsideQuotes(cleaned, /[。；！\n]/);

  if (primary.length >= 2) {
    return primary.slice(0, 4);
  }

  const secondary = splitOutsideQuotes(cleaned, /[，,、]/);

  if (secondary.length >= 2) {
    return secondary.slice(0, 4);
  }

  return [cleaned];
}

function detectCommonErrorContrast(question: Question): string {
  const sid = question.subjectId;
  const isMath = sid === 'math';
  const text = `${question.prompt} ${question.explanation}`;

  if (isMath) {
    if (/約分|通分|分母|分子|帶分數|假分數|分數/.test(text)) {
      return '常見錯誤：分數加減時忘記先通分就把分母直接相加減，或計算後忘記化為最簡分數。';
    }
    if (/小數點|三位小數|二位小數|一位小數|小數/.test(text)) {
      return '常見錯誤：小數加減沒有對齊小數點，或小數乘法算完忘記點上正確位數的小數點。';
    }
    if (/最大公因數|最小公倍數|因數|倍數|質因數/.test(text)) {
      return '常見錯誤：把「因數（能整除的較小數）」和「倍數（乘出來的較大數）」搞混，或漏算 1 與數字本身。';
    }
    if (/表面積|體積|周長|面積|立方|平方/.test(text)) {
      return '常見錯誤：把「周長（外圍邊長總和）」和「面積（內部大小）」搞混，或漏乘正方形／三角形／長方體的成對面數。';
    }
    if (/括號|先乘除|後加減|四則|併式/.test(text)) {
      return '常見錯誤：沒有遵守「括號優先、先乘除後加減」，直接由左往右硬算導致結果錯誤。';
    }
    if (/公升|毫升|公斤|公克|公里|公尺|公分|毫米|公噸|公頃|公畝/.test(text)) {
      return '常見錯誤：單位換算倍率記錯（如 10、100、1000 倍）或大單位換小單位時方向乘反。';
    }
    if (/小時|分鐘|秒|點|上午|下午|星期|天/.test(text)) {
      return '常見錯誤：把時間計算當成十進位來進位／借位（正確應為 1 小時 = 60 分、1 分 = 60 秒）。';
    }
    if (/百分率|比率|折|加成|速率|距離|時間/.test(text)) {
      return '常見錯誤：打折時把「打八折（× 0.8）」和「省下兩成（× 0.2）」搞反，或速率公式沒有對齊相同時間單位。';
    }
    if (/進位|退位|借位|乘|除|餘數/.test(text)) {
      return '常見錯誤：直式計算時忘記加進位或減去借位，或除法餘數沒有小於除數。';
    }
    return '常見錯誤：沒有先圈出題目要問的目標與單位，急著把出現的數字直接相加或相乘。';
  }

  if (sid === 'mandarin' || sid === 'minnan' || sid === 'hakka' || sid === 'english') {
    return '常見錯誤：只憑字形表面或熟悉讀音作答，沒有放進句子語境、部首或詞義對照檢查。';
  }
  if (sid === 'science') {
    return '常見錯誤：沒有先區分「觀察到的現象」與「操作／控制變因」，憑直覺猜測結果。';
  }
  if (sid === 'social') {
    return '常見錯誤：把不同時期、地區或制度的特色混淆，未核對題幹中的時間與因果線索。';
  }
  return '常見錯誤：沒有先圈出題目關鍵條件與問法，就直接挑選看起來順眼的選項。';
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function maskAnswerInText(text: string, correctOption: string): string {
  const trimmedOpt = correctOption.trim();
  if (!trimmedOpt) return text;

  const replaceNumericTarget = (source: string, token: string): string => {
    const escaped = escapeRegExp(token);
    const matches = [
      ...source.matchAll(
        new RegExp(`(?<![\\d.])${escaped}(?![\\d.])`, 'g'),
      ),
    ];
    if (matches.length === 0) return source;
    const target = matches[matches.length - 1];
    const idx = target.index ?? 0;
    return `${source.slice(0, idx)}（？）${source.slice(idx + token.length)}`;
  };

  let masked = text;
  const fullEscaped = escapeRegExp(trimmedOpt);
  if (/^\d+(?:\.\d+)?$/.test(trimmedOpt)) {
    masked = replaceNumericTarget(masked, trimmedOpt);
  } else {
    masked = masked.replace(new RegExp(fullEscaped, 'g'), '（？）');
  }

  const numericMatch = /^(\d+(?:\.\d+)?)\s*[^\d\s]+$/.exec(trimmedOpt);
  if (masked === text && numericMatch) {
    masked = replaceNumericTarget(masked, numericMatch[1]);
  }

  return masked;
}

function extractKeyTerms(prompt: string, subjectId?: Question['subjectId']): string[] {
  const terms: string[] = [];
  if (subjectId === 'math' || subjectId === 'science') {
    const matches = prompt.match(
      /\d+(?:\.\d+)?(?:\/\d+)?(?:\s*[元顆條朵張個隻公分公尺公里毫米公升毫升公斤公克平方立方小時分鐘秒歲折%]+)?/g,
    );
    if (matches) {
      for (const m of matches) {
        const clean = m.trim();
        if (clean && !terms.includes(clean)) {
          terms.push(clean);
        }
      }
    }
  } else {
    const quoted = prompt.match(/[「『]([^「」『』]{2,12})[」』]/g);
    if (quoted) {
      for (const q of quoted) {
        const inner = q.slice(1, -1).trim();
        if (inner && !/^\d+(?:\.\d+)?$/.test(inner) && !terms.includes(inner)) {
          terms.push(inner);
        }
      }
    }
  }
  const keywords = prompt.match(
    /(共|剩下|相差|平均|倍數|因數|最大|最小|周長|面積|體積|表面積|打\S+折|原來|至少|最多|原因|特色|影響|功能|原則|方法)/g,
  );
  if (keywords) {
    for (const k of keywords) {
      if (!terms.includes(k)) {
        terms.push(k);
      }
    }
  }
  return terms.slice(0, 5);
}

function hasHighAnswerOverlap(hintText: string, correctOption: string): boolean {
  const stopRe = /(?:臺灣|台灣|我們|他們|大家|可以|應該|必須|需要|因為|所以|加上|而且|以及|沒有|不會|不是|這個|那個|這些|那些|一種|一個|主要|最主要|其中|同時|但是|不過|如果|當時|現代|非常|特別|明顯|影響|原因|特色|功能|原則|方法|的|了|是|在|有|和|與|及|或|讓|使|會|能|可|要|不|很|也|都|就|而|於|之|被|把|將)/g;
  const cleanA = hintText
    .replace(/[\s，。！？、；：「」『』（）()]+/g, '')
    .replace(stopRe, '');
  const cleanB = correctOption
    .replace(/[\s，。！？、；：「」『』（）()]+/g, '')
    .replace(stopRe, '');
  if (cleanA.length < 4 || cleanB.length < 4) return false;
  if (cleanA.includes(cleanB) || cleanB.includes(cleanA)) return true;
  const bigramsB = new Set<string>();
  for (let i = 0; i < cleanB.length - 1; i++) bigramsB.add(cleanB.slice(i, i + 2));
  const hitSet = new Set<string>();
  for (let i = 0; i < cleanA.length - 1; i++) {
    const bg = cleanA.slice(i, i + 2);
    if (bigramsB.has(bg)) hitSet.add(bg);
  }
  const denom = Math.max(1, Math.min(cleanA.length - 1, bigramsB.size));
  return hitSet.size / denom >= 0.18;
}

/**
 * 從題目與解析建構正反對比示範卡（Worked Example），用於數學連錯降階鷹架或課程教學模組。
 */
export function buildWorkedExampleFromQuestion(
  question: Question,
  grade?: Grade,
): WorkedExampleData {
  const clauses = splitExplanationClauses(question.explanation);
  const isMath = question.subjectId === 'math';
  const isLanguage =
    question.subjectId === 'mandarin' ||
    question.subjectId === 'minnan' ||
    question.subjectId === 'hakka' ||
    question.subjectId === 'english';

  const steps =
    clauses.length >= 2
      ? clauses.map((c, idx) => `第 ${idx + 1} 步：${c}`)
      : isMath
        ? [
            '第 1 步：先圈出題目中的已知數字、條件與最終要問的單位。',
            `第 2 步：建立解題關係 → ${clauses[0] ?? question.explanation}`,
            '第 3 步：核對算出的結果是否合理，並確認單位與選項完全一致。',
          ]
        : isLanguage
          ? [
              '第 1 步：先圈出題目中的關鍵字詞、讀音線索與上下文語境。',
              `第 2 步：對照詞義、部首或句型用法 → ${clauses[0] ?? question.explanation}`,
              '第 3 步：將選好的答案放回原句默念一次，確認語意與用字通順。',
            ]
          : [
              '第 1 步：先圈出題目中的關鍵條件、時間或觀察現象。',
              `第 2 步：連結單元核心概念 → ${clauses[0] ?? question.explanation}`,
              '第 3 步：逐一比對四個選項，排除與事實或因果不符的敘述。',
            ];

  const isLowerGrade = grade !== undefined && grade <= 2;

  return {
    problemStatement: question.prompt,
    steps,
    commonErrorContrast: detectCommonErrorContrast(question),
    selfExplanationPrompt: isLowerGrade
      ? undefined
      : question.subjectId === 'math'
        ? '想一想：這題在第一步是怎麼把題意轉換成算式或比較關係的？'
        : '想一想：這題是從哪個關鍵詞或線索判斷出正確答案的？',
    keepStepCardVisible: isLowerGrade,
  };
}

/**
 * 產生三層漸進提示：Level 1（高亮關鍵條件）→ Level 2（引導思考）→ Level 3（第一步示範，遮蔽正解）。
 */
export function buildHintLevels(question: Question): [string, string, string] {
  const isMathQuestion = question.subjectId === 'math';
  const keyTerms = extractKeyTerms(question.prompt, question.subjectId);
  const correctOption = question.options[question.answerIndex] ?? '';
  const specificHintRaw = (
    question.hints?.conceptCue?.trim() || question.hint?.trim()
  );
  const specificHint = specificHintRaw
    ? maskAnswerInText(specificHintRaw, correctOption).trim()
    : '';
  const tagCue = (question.tags || []).filter((t) => t && !/^第\d+課|核心素養|Unit\s*\d+/i.test(t)).slice(0, 2);
  const keyTermHint =
    keyTerms.length > 0
      ? `🔍 關鍵線索：留意題目裡的 ${keyTerms.map((t) => `「${t}」`).join('、')}，確認題目最後要問的目標。`
      : tagCue.length > 0
        ? `🔍 關鍵線索：本題聚焦「${tagCue.join('、')}」，先圈出題幹的條件再比較選項差異。`
        : '🔍 關鍵線索：再核對一次題目中的已知條件，確認問題主體與時間範圍。';

  const specificHintSafe =
    specificHint && !hasHighAnswerOverlap(specificHint, correctOption)
      ? specificHint
      : '';

  const level1 = specificHintSafe
    ? `💡 思考方向：${specificHintSafe}`
    : keyTermHint;

  const level2 = specificHint
    ? keyTermHint
    : isMathQuestion
      ? '💡 思考方向：想想看題目條件之間是「合起來、拿走、平分成幾份，還是倍數／幾何關係」？'
      : tagCue.length > 0
        ? `💡 思考方向：試著把「${tagCue.join('、')}」對應的因果或定義套回題幹，排除矛盾敘述。`
        : '💡 思考方向：對照題幹問的是「原因、結果、時間還是人物」，先排除答非所問的選項。';

  const clauses = splitExplanationClauses(
    question.explanation.replace(/（(?:完整重點|原補充)[：:][^）]*）/g, '').trim(),
  );
  const safeMaskedClause = isMathQuestion
    ? (() => {
        const firstStepRaw = clauses[0] ?? question.explanation;
        const m = maskAnswerInText(firstStepRaw, correctOption).trim();
        return m && m !== '（？）' ? m : '';
      })()
    : clauses
        .map((c) => maskAnswerInText(c, correctOption).trim())
        .find(
          (m) =>
            m.length >= 8 &&
            m !== '（？）' &&
            !hasHighAnswerOverlap(m, correctOption),
        ) ?? '';
  const level3 = safeMaskedClause
    ? `🪜 第一步示範：先從「${safeMaskedClause}」出發，推敲出正確答案！`
    : isMathQuestion
      ? '🪜 第一步示範：先把題目的已知數字與條件寫成算式，再比對四個選項中哪一個符合計算結果！'
      : tagCue.length > 0
        ? `🪜 第一步示範：檢視四個選項中哪一項真正符合「${tagCue[0]}」的定義或史實條件！`
        : '🪜 第一步示範：逐一檢查四個選項，排除年代、因果或生活常識明顯不符的敘述，留下最完整符合題意的答案！';

  return [level1, level2, level3];
}

/**
 * 確定性挑選欲排除的錯誤選項索引（絕不包含正解），用於低年級 3 選 1 與中高年級 50/50 減壓。
 */
export function pickEliminatedOptionIndices(
  question: Question,
  removeCount: 1 | 2,
): number[] {
  const wrongIndices: number[] = [];
  for (let i = 0; i < question.options.length; i++) {
    if (i !== question.answerIndex) {
      wrongIndices.push(i);
    }
  }
  if (wrongIndices.length === 0) return [];

  let hash = 0;
  for (let i = 0; i < question.id.length; i++) {
    hash = (hash * 31 + question.id.charCodeAt(i)) >>> 0;
  }

  const targetCount = Math.min(removeCount, wrongIndices.length);
  const start = hash % wrongIndices.length;
  const picked: number[] = [];
  for (let offset = 0; offset < targetCount; offset++) {
    picked.push(wrongIndices[(start + offset) % wrongIndices.length]);
  }
  return picked.sort((a, b) => a - b);
}

/**
 * 優先使用題目擴充欄位 `hints.eliminateOptionIdx` 挑選干擾選項（過濾無效與正解索引），
 * 未填寫時自動降級至確定性挑選 `pickEliminatedOptionIndices`。
 */
export function resolveHintEliminatedIndices(
  question: Question,
  removeCount: 1 | 2,
): number[] {
  const configured = question.hints?.eliminateOptionIdx;
  if (Array.isArray(configured) && configured.length > 0) {
    const uniqueValid = Array.from(
      new Set(
        configured.filter(
          (idx) =>
            Number.isInteger(idx) &&
            idx >= 0 &&
            idx < question.options.length &&
            idx !== question.answerIndex,
        ),
      ),
    )
      .slice(0, removeCount)
      .sort((a, b) => a - b);
    if (uniqueValid.length > 0) return uniqueValid;
  }
  return pickEliminatedOptionIndices(question, removeCount);
}
