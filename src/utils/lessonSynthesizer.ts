import type {
  AgeBand,
  LessonPack,
  LessonScene,
  LessonScript,
  LessonSubject,
  LessonVisualSpec,
  WarmupCheckData,
} from '../types/lesson.ts';
import type {
  CurriculumUnitSummary,
  Grade,
  Question,
  Stage,
  SubjectId,
  WorkedExampleData,
} from '../types/quiz.ts';
import {
  buildWorkedExampleFromQuestion,
  pickEliminatedOptionIndices,
} from './workedExample.ts';

const BANNED_SEDUCTIVE_TOKENS = [
  '吉祥物',
  '魔法棒',
  '超炫特效',
  '撒花',
  '華麗動畫',
  '炫酷',
];

const LANGUAGE_SUBJECTS = new Set<SubjectId>([
  'mandarin',
  'english',
  'minnan',
  'hakka',
]);

export function normalizeNestedQuotes(text: string): string {
  if (!text.includes('「') && !text.includes('『')) return text;
  let singleDepth = 0;
  let doubleDepth = 0;
  let out = '';
  for (const ch of text) {
    if (ch === '「') {
      if (singleDepth === 0) {
        out += '「';
      } else if (doubleDepth === 0) {
        out += '『';
        doubleDepth++;
      }
      singleDepth++;
    } else if (ch === '」') {
      if (singleDepth > 0) {
        singleDepth--;
        if (singleDepth === 0) {
          out += '」';
        } else if (doubleDepth > 0) {
          doubleDepth--;
          out += '』';
        }
      } else {
        out += '」';
      }
    } else if (ch === '『') {
      if (doubleDepth === 0) out += '『';
      doubleDepth++;
    } else if (ch === '』') {
      if (doubleDepth > 0) {
        doubleDepth--;
        if (doubleDepth === 0) out += '』';
      } else {
        out += '』';
      }
    } else {
      out += ch;
    }
  }
  return out;
}

export function sanitizeLessonText(text: string): string {
  let cleaned = text;
  for (const token of BANNED_SEDUCTIVE_TOKENS) {
    cleaned = cleaned.split(token).join('');
  }
  return normalizeNestedQuotes(cleaned.replace(/\s+/g, ' ').trim());
}

export function clampSpatialLabel(text: string, fallback: string): string {
  const cleaned = sanitizeLessonText(text);
  const chars = [...cleaned];
  if (chars.length === 0) return fallback;
  if (chars.length <= 12) return cleaned;
  let prefix = chars.slice(0, 11).join('');
  const bracketPairs: Array<[string, string]> = [
    ['「', '」'],
    ['『', '』'],
    ['（', '）'],
    ['(', ')'],
    ['【', '】'],
  ];
  for (const [open, close] of bracketPairs) {
    while (prefix.split(open).length > prefix.split(close).length) {
      const idx = prefix.lastIndexOf(open);
      if (idx <= 0) {
        prefix = prefix.replace(open, '');
      } else {
        prefix = prefix.slice(0, idx);
      }
    }
  }
  prefix = prefix.replace(/[「『（([【、，：:\s]+$/u, '');
  if ([...prefix].length === 0) return fallback;
  return `${prefix}…`;
}

export function clampNarrationText(text: string, maxChars: number): string {
  const cleaned = sanitizeLessonText(text);
  const chars = [...cleaned];
  if (chars.length <= maxChars) return cleaned;

  let prefix = chars.slice(0, Math.max(1, maxChars - 1)).join('');
  const minCutIdx = Math.floor(maxChars * 0.55);
  let bestBoundary = -1;
  for (const sep of ['。', '！', '？', '；', '，']) {
    const idx = prefix.lastIndexOf(sep);
    if (idx > bestBoundary) bestBoundary = idx;
  }
  if (bestBoundary >= minCutIdx) {
    prefix = prefix.slice(0, bestBoundary + 1);
  }

  const bracketPairs: Array<[string, string]> = [
    ['「', '」'],
    ['『', '』'],
    ['（', '）'],
    ['(', ')'],
    ['【', '】'],
  ];
  for (const [open, close] of bracketPairs) {
    while (prefix.split(open).length > prefix.split(close).length) {
      const idx = prefix.lastIndexOf(open);
      if (idx <= 0) {
        prefix = prefix.replace(open, '');
      } else {
        prefix = prefix.slice(0, idx);
      }
    }
  }

  prefix = prefix.replace(/[，、；：:\s「『（([【]+$/u, '').trim();
  if (!prefix) {
    prefix = chars
      .slice(0, Math.max(1, maxChars - 1))
      .join('')
      .replace(/[「『（([【]/gu, '');
  }
  if (/[。！？?!.]$/.test(prefix)) {
    return prefix;
  }
  return `${prefix}。`;
}

export function mapLessonSubject(subjectId: SubjectId): LessonSubject {
  if (LANGUAGE_SUBJECTS.has(subjectId)) return 'LANGUAGE';
  if (subjectId === 'math') return 'MATH';
  return 'SCIENCE_SOCIAL';
}

export function mapAgeBand(grade?: Grade): AgeBand {
  if (grade !== undefined && grade <= 2) return 'AGE_6_8_LOWER';
  return 'AGE_9_12_UPPER';
}

export function buildFactGroundingSourceId(stage: Stage): string {
  const curr = stage.curriculum;
  if (
    curr &&
    typeof curr.academicYear === 'number' &&
    (curr.semester === 1 || curr.semester === 2) &&
    curr.grade >= 1 &&
    curr.grade <= 6 &&
    typeof curr.unitNo === 'number' &&
    stage.subjectId !== 'custom'
  ) {
    return `${curr.academicYear}-s${curr.semester}/g${curr.grade}/${stage.subjectId}#u${curr.unitNo}`;
  }
  return stage.id;
}

function buildCognitiveChunks(
  stage: Stage,
  unitSummary?: CurriculumUnitSummary,
): string[] {
  const chunks: string[] = [];

  if (Array.isArray(stage.questions)) {
    for (const q of stage.questions) {
      const exp = sanitizeLessonText(q.explanation || '');
      if (
        exp &&
        exp.length >= 10 &&
        !/核心目標為|核心概念與現象|才是真正學以致用|能幫助我們真正理解/.test(exp)
      ) {
        const firstSentence = (() => {
          let dSingle = 0;
          let dDouble = 0;
          let dParen = 0;
          for (let i = 0; i < exp.length; i++) {
            const ch = exp[i];
            if (ch === '「') dSingle++;
            else if (ch === '」') dSingle = Math.max(0, dSingle - 1);
            else if (ch === '『') dDouble++;
            else if (ch === '』') dDouble = Math.max(0, dDouble - 1);
            else if (ch === '（') dParen++;
            else if (ch === '）') dParen = Math.max(0, dParen - 1);
            else if (dSingle === 0 && dDouble === 0 && dParen === 0 && (ch === '。' || ch === '！')) {
              return exp.slice(0, i + 1).trim();
            }
          }
          return exp;
        })();
        let shortExp = firstSentence;
        if (firstSentence.length > 72) {
          let dSingle = 0;
          let dDouble = 0;
          let dParen = 0;
          let dBook = 0;
          let bestClause = -1;
          for (let i = 0; i < 70; i++) {
            const ch = firstSentence[i];
            if (ch === '「') dSingle++;
            else if (ch === '」') dSingle = Math.max(0, dSingle - 1);
            else if (ch === '『') dDouble++;
            else if (ch === '』') dDouble = Math.max(0, dDouble - 1);
            else if (ch === '（') dParen++;
            else if (ch === '）') dParen = Math.max(0, dParen - 1);
            else if (ch === '《') dBook++;
            else if (ch === '》') dBook = Math.max(0, dBook - 1);
            if (dSingle === 0 && dDouble === 0 && dParen === 0 && dBook === 0 && i >= 18 && '；，'.includes(ch)) {
              bestClause = i;
            }
          }
          let prefix = bestClause !== -1 ? firstSentence.slice(0, bestClause) : firstSentence.slice(0, 70);
          for (const [open, close] of [
            ['「', '」'],
            ['『', '』'],
            ['（', '）'],
            ['《', '》'],
          ] as const) {
            while (prefix.split(open).length > prefix.split(close).length) {
              const idx = prefix.lastIndexOf(open);
              prefix = idx > 0 ? prefix.slice(0, idx) : prefix.replace(open, '');
            }
          }
          prefix = prefix
            .replace(/[，、。；：──]+$/, '')
            .replace(/(?:的|地|得|把|將|被|與|和|或|及|且|並|而|但|卻|讓|使|對|向|能|就|在|於|是|有)+$/, '')
            .trim();
          shortExp = prefix ? `${prefix}。` : '';
        }
        if (shortExp && !chunks.includes(shortExp)) {
          chunks.push(shortExp);
        }
      }
      if (chunks.length >= 3) break;
    }
  }

  if (unitSummary?.lessonTitles && unitSummary.lessonTitles.length > 0 && chunks.length < 3) {
    for (const rawTitle of unitSummary.lessonTitles) {
      const cleaned = sanitizeLessonText(rawTitle);
      if (cleaned && !chunks.includes(cleaned)) {
        chunks.push(cleaned);
      }
      if (chunks.length >= 3) break;
    }
  }

  const desc = sanitizeLessonText(stage.description);
  if (desc && !chunks.includes(desc) && chunks.length < 3) {
    chunks.push(desc);
  }

  if (chunks.length === 0) {
    const title = sanitizeLessonText(stage.title) || '本單元核心概念';
    chunks.push(`看懂「${title}」的原理定義與關鍵條件`);
    chunks.push('對照生活實例並分辨容易混淆的選項');
  }

  return chunks.slice(0, 3);
}

function buildAnchorVisualSpec(
  stage: Stage,
  lessonSubject: LessonSubject,
  unitSummary?: CurriculumUnitSummary,
): LessonVisualSpec {
  const contextText = `${stage.title} ${stage.description}`;

  if (lessonSubject === 'MATH') {
    if (/折線圖/.test(contextText)) {
      return {
        templateId: 'line_chart',
        params: {
          points: ['1月:16', '2月:18', '3月:21', '4月:26'],
          unit: '℃',
        },
        spatialLabels: [
          { id: 'l1', text: '點線段看相鄰變化', anchorPointId: 'bottom' },
        ],
      };
    }

    if (/分數|約分|通分|擴分|帶分數|假分數/.test(contextText)) {
      return {
        templateId: 'fraction_bar',
        params: {
          denominator: 4,
          numerator: 3,
          scaleFactor: 2,
        },
        spatialLabels: [
          {
            id: 'l1',
            text: clampSpatialLabel('原分數切分', '原分數切分'),
            anchorPointId: 'top',
          },
          {
            id: 'l2',
            text: clampSpatialLabel('等值擴分對照', '等值擴分對照'),
            anchorPointId: 'bottom',
          },
        ],
      };
    }

    if (
      /面積|周長|三角形|梯形|平行四邊形|長方形|正方形|圖形/.test(contextText)
    ) {
      let shape: 'rect' | 'triangle' | 'trapezoid' | 'parallelogram' = 'rect';
      if (/三角形/.test(contextText)) shape = 'triangle';
      else if (/梯形/.test(contextText)) shape = 'trapezoid';
      else if (/平行四邊形/.test(contextText)) shape = 'parallelogram';

      return {
        templateId: 'rect_geometry',
        params: {
          shape,
          base: 6,
          topBase: 4,
          height: 4,
          unit: 'cm',
        },
        spatialLabels: [
          { id: 'l1', text: '底 6 cm', anchorPointId: 'bottom' },
          { id: 'l2', text: '高 4 cm', anchorPointId: 'height' },
        ],
      };
    }

    if (/時間|時鐘|鐘面|幾點|角度|扇形|圓心角/.test(contextText)) {
      const isAngle = /角度|角|扇形|圓心角/.test(contextText);
      return {
        templateId: 'clock_face',
        params: isAngle ? { angle: 90 } : { hour: 3, minute: 15 },
        spatialLabels: isAngle
          ? [
              { id: 'l1', text: '圓心', anchorPointId: 'center' },
              { id: 'l2', text: '直角 90°', anchorPointId: 'bottom' },
            ]
          : [
              { id: 'l1', text: '時針短・分針長', anchorPointId: 'top' },
              { id: 'l2', text: '一大格 5 分鐘', anchorPointId: 'bottom' },
            ],
      };
    }

    if (/位值|萬以內|千以內|百以內|十位|百位|千位|進位|退位|錢幣|湊十/.test(contextText)) {
      const sampleVal = /10000|萬/.test(contextText)
        ? 2045
        : /1000|千/.test(contextText)
          ? 308
          : 46;
      return {
        templateId: 'place_value',
        params: { value: sampleVal },
        spatialLabels: [
          { id: 'l1', text: '點欄位看積木數量', anchorPointId: 'bottom' },
        ],
      };
    }

    if (/因數|倍數|數線|小數|負數|整數|規律/.test(contextText)) {
      return {
        templateId: 'number_line',
        params: {
          min: 0,
          max: 12,
          step: 1,
          stepA: 2,
          stepB: 3,
        },
        spatialLabels: [
          { id: 'l1', text: '從 0 起跳看規律', anchorPointId: 'top' },
          { id: 'l2', text: '圓點為重合位置', anchorPointId: 'bottom' },
        ],
      };
    }

    return {
      templateId: 'flow_cause',
      params: {
        nodes: ['讀題找條件', '列式細心算', '核對答與單位'],
      },
      spatialLabels: [
        { id: 'l1', text: '三步驟解題法', anchorPointId: 'bottom' },
      ],
    };
  }

  if (lessonSubject === 'LANGUAGE') {
    const rawTitles =
      unitSummary?.lessonTitles
        ?.map((t) => sanitizeLessonText(t))
        .filter(Boolean) ?? [];
    const leftPoints =
      rawTitles.length >= 2
        ? rawTitles.slice(0, 2)
        : [
            rawTitles[0] ?? (sanitizeLessonText(stage.title) || '本課核心主題'),
            '掌握關鍵詞句與語意',
          ];

    return {
      templateId: 'concept_compare',
      params: {
        leftTitle: '核心學習重點',
        rightTitle: '答題觀察技巧',
        leftPoints,
        rightPoints: ['先看清題幹問什麼', '回頭核對上下文與字形讀音'],
      },
      spatialLabels: [
        { id: 'l1', text: '核心重點', anchorPointId: 'left' },
        { id: 'l2', text: '觀察技巧', anchorPointId: 'right' },
      ],
    };
  }

  const lessonNodes =
    unitSummary?.lessonTitles
      ?.map((t) => clampSpatialLabel(t, '單元重點'))
      .filter(Boolean)
      .slice(0, 4) ?? [];

  if (/槓桿|支點|施力臂|抗力臂|省力|費力/.test(contextText)) {
    return {
      templateId: 'lever_balance',
      params: { loadArm: 2, effortArm: 4 },
      spatialLabels: [
        { id: 'l1', text: '調長施力臂看變化', anchorPointId: 'bottom' },
      ],
    };
  }

  if (/電路|燈泡|通路|斷路|開關|電池/.test(contextText)) {
    return {
      templateId: 'circuit_switch',
      params: { closed: 1 },
      spatialLabels: [
        { id: 'l1', text: '切換開關看通斷路', anchorPointId: 'bottom' },
      ],
    };
  }

  if (/循環|蒸發|凝結|降水|四季|晝夜|月相|生命週期|昆蟲|變態|食物鏈/.test(contextText)) {
    const cycleNodes =
      lessonNodes.length >= 3
        ? lessonNodes
        : ['初始階段', '受熱或變化', '形成結果', '回到起點循環'];
    return {
      templateId: 'cycle_loop',
      params: { nodes: cycleNodes },
      spatialLabels: [
        { id: 'l1', text: '自然循環順序圖', anchorPointId: 'bottom' },
      ],
    };
  }

  if (/歷史|朝代|年代|先後|時代|演變|台灣史|臺灣史|日治|清領|荷西|史前/.test(contextText)) {
    const timeNodes =
      lessonNodes.length >= 2
        ? lessonNodes
        : ['早期背景', '關鍵轉折', '發展與影響'];
    return {
      templateId: 'timeline',
      params: { nodes: timeNodes },
      spatialLabels: [
        { id: 'l1', text: '歷史演進時間軸', anchorPointId: 'bottom' },
      ],
    };
  }

  if (lessonNodes.length >= 2) {
    return {
      templateId: 'flow_cause',
      params: {
        nodes: lessonNodes,
      },
      spatialLabels: [
        { id: 'l1', text: '單元知識脈絡', anchorPointId: 'bottom' },
      ],
    };
  }

  return {
    templateId: 'concept_compare',
    params: {
      leftTitle: '單元核心概念',
      rightTitle: '生活觀察應用',
      leftPoints: [
        sanitizeLessonText(stage.title) || '本單元學習主題',
        sanitizeLessonText(stage.description) || '理解因果與分類關聯',
      ],
      rightPoints: ['觀察實際生活現象', '比對條件並排除易混淆項'],
    },
    spatialLabels: [
      { id: 'l1', text: '核心概念', anchorPointId: 'left' },
      { id: 'l2', text: '生活觀察', anchorPointId: 'right' },
    ],
  };
}

function buildWorkedExampleSceneData(
  stage: Stage,
  lessonSubject: LessonSubject,
  ageBand: AgeBand,
  exampleQuestion?: Question,
): WorkedExampleData {
  const isLowerGrade = ageBand === 'AGE_6_8_LOWER';

  if (exampleQuestion) {
    const built = buildWorkedExampleFromQuestion(
      exampleQuestion.subjectId
        ? exampleQuestion
        : { ...exampleQuestion, subjectId: stage.subjectId },
      stage.curriculum?.grade,
    );
    const cleanedSteps = built.steps
      .map((step) => sanitizeLessonText(step))
      .filter(Boolean)
      .slice(0, 4);

    let commonErrorContrast = sanitizeLessonText(built.commonErrorContrast);
    if (lessonSubject === 'LANGUAGE') {
      commonErrorContrast =
        '常見錯誤：只看局部字詞就匆忙作答，沒有回頭核對整句語意、字形或題幹條件。';
    } else if (lessonSubject === 'SCIENCE_SOCIAL') {
      commonErrorContrast =
        '常見錯誤：把題目中的因果條件或比較對象看反，憑直覺作答而未核對關鍵事實。';
    }

    return {
      problemStatement:
        sanitizeLessonText(built.problemStatement) || stage.title,
      steps:
        cleanedSteps.length > 0
          ? cleanedSteps
          : ['第 1 步：先讀懂題幹要問的核心概念，並比對正確定義。'],
      commonErrorContrast:
        commonErrorContrast ||
        '常見錯誤：未看清題幹關鍵條件就憑直覺選擇。',
      selfExplanationPrompt:
        sanitizeLessonText(built.selfExplanationPrompt ?? '') ||
        (isLowerGrade
          ? '想一想：剛剛這一題，你是從哪個小線索找出答案的？'
          : '想一想：這題最重要的判斷線索是什麼？'),
      keepStepCardVisible: isLowerGrade ? true : built.keepStepCardVisible,
    };
  }

  return {
    problemStatement: `如何掌握「${sanitizeLessonText(stage.title) || '本單元'}」的重點？`,
    steps: [
      '第 1 步：先讀清題幹中的關鍵字詞與已知條件。',
      '第 2 步：回憶單元核心概念或公式規則，寫出判斷依據。',
      '第 3 步：逐一排除不合理的選項，並再次核對題意。',
    ],
    commonErrorContrast:
      '常見錯誤：未看清題意與條件限制就急著下決定。',
    selfExplanationPrompt: isLowerGrade
      ? '想一想：剛剛學的重點中，哪一個提示最能幫你選對？'
      : '想一想：哪一個條件是這類題型的關鍵判斷依據？',
    keepStepCardVisible: isLowerGrade,
  };
}

function isValidWarmupQuestion(q: Question): boolean {
  if (!q || typeof q.prompt !== 'string' || !Array.isArray(q.options)) {
    return false;
  }
  if (q.options.length < 3 || q.options.length > 4) return false;
  if (
    typeof q.answerIndex !== 'number' ||
    !Number.isInteger(q.answerIndex) ||
    q.answerIndex < 0 ||
    q.answerIndex >= q.options.length
  ) {
    return false;
  }
  const normalized = q.options.map((opt) => sanitizeLessonText(String(opt)));
  if (normalized.some((opt) => !opt)) return false;
  return new Set(normalized).size === normalized.length;
}

function buildWarmupCheckData(
  stage: Stage,
  ageBand: AgeBand,
  questions: Question[],
): WarmupCheckData {
  const validCandidates = questions.filter(isValidWarmupQuestion);
  const pickedQuestion = validCandidates[1] ?? validCandidates[0];

  if (!pickedQuestion) {
    const cleanTitle = sanitizeLessonText(stage.title) || '本單元';
    return {
      prompt: `在進入「${cleanTitle}」挑戰前，哪一個做法最能幫你答對題目？`,
      options: [
        '先看清題幹的關鍵字與條件，再核對觀念',
        '不看題目直接猜第一個選項',
        '忽略單位或上下文線索直接作答',
      ],
      answerIndex: 0,
      feedbackCorrect: '答對了！看清關鍵線索再核對觀念，答題準確率會大幅提升！',
      feedbackRetry: '再想想看，讀懂題幹與條件是不是比直接猜測更穩妥呢？',
    };
  }

  const rawOptions = pickedQuestion.options.map((opt) =>
    sanitizeLessonText(String(opt)),
  );
  let options = rawOptions;
  let answerIndex = pickedQuestion.answerIndex;

  if (ageBand === 'AGE_6_8_LOWER' && rawOptions.length === 4) {
    const eliminated = new Set(pickEliminatedOptionIndices(pickedQuestion, 1));
    const filtered: string[] = [];
    let mappedAnswerIndex = -1;
    rawOptions.forEach((opt, idx) => {
      if (eliminated.has(idx)) return;
      if (idx === pickedQuestion.answerIndex) {
        mappedAnswerIndex = filtered.length;
      }
      filtered.push(opt);
    });
    if (
      filtered.length === 3 &&
      mappedAnswerIndex >= 0 &&
      new Set(filtered).size === 3
    ) {
      options = filtered;
      answerIndex = mappedAnswerIndex;
    }
  }

  const feedbackCorrect =
    sanitizeLessonText(pickedQuestion.explanation) ||
    '太棒了！你已經掌握這個觀念的核心重點。';
  const feedbackRetry =
    sanitizeLessonText(pickedQuestion.hint ?? '') ||
    '再看一次題幹的關鍵條件，想一想剛剛示範的步驟喔！';

  const basePrompt = sanitizeLessonText(pickedQuestion.prompt) || stage.title;
  const prompt = !/[\u4e00-\u9fff]/.test(basePrompt)
    ? basePrompt.startsWith('Warm-up: ')
      ? basePrompt
      : `Warm-up: ${basePrompt}`
    : basePrompt.startsWith('暖身小試：')
      ? basePrompt
      : `暖身小試：${basePrompt}`;

  return {
    prompt,
    options,
    answerIndex,
    feedbackCorrect,
    feedbackRetry,
  };
}

function buildWorkedExampleVisualSpec(
  subject: LessonSubject,
  workedExampleData: WorkedExampleData,
): LessonVisualSpec {
  const stmt = workedExampleData.problemStatement ?? '';

  if (subject === 'MATH') {
    const pvNumMatch = /\b([1-9]\d{1,3})\b/.exec(stmt);
    if (
      /位值|千位|百位|十位|個位|寫成阿拉伯數字|幾張一千元|幾個百/.test(stmt) &&
      pvNumMatch
    ) {
      const val = Math.max(10, Math.min(9999, Number(pvNumMatch[1])));
      return {
        templateId: 'place_value',
        params: { value: val },
        spatialLabels: [
          { id: 'l1', text: `數值 ${val} 位值圖`, anchorPointId: 'bottom' },
        ],
      };
    }

    const fracMatch = /(\d+)\s*\/\s*(\d+)/.exec(stmt);
    if (fracMatch) {
      const num = Math.max(1, Math.min(12, Number(fracMatch[1])));
      const den = Math.max(2, Math.min(12, Number(fracMatch[2])));
      if (num <= den) {
        return {
          templateId: 'fraction_bar',
          params: { denominator: den, numerator: num, scaleFactor: 1 },
          spatialLabels: [
            { id: 'l1', text: `例題分數 ${num}/${den}`, anchorPointId: 'top' },
          ],
        };
      }
    }

    const baseHeightMatch =
      /底[^\d]*(\d+(?:\.\d+)?)[^\d]+高[^\d]*(\d+(?:\.\d+)?)/.exec(stmt);
    if (baseHeightMatch) {
      const base = Math.max(2, Math.min(20, Number(baseHeightMatch[1])));
      const height = Math.max(2, Math.min(16, Number(baseHeightMatch[2])));
      const shape = /三角形/.test(stmt)
        ? 'triangle'
        : /平行四邊形/.test(stmt)
          ? 'parallelogram'
          : 'rect';
      return {
        templateId: 'rect_geometry',
        params: { shape, base, height, unit: 'cm' },
        spatialLabels: [
          { id: 'l1', text: `底 ${base} cm`, anchorPointId: 'bottom' },
          { id: 'l2', text: `高 ${height} cm`, anchorPointId: 'height' },
        ],
      };
    }

    return {
      templateId: 'flow_cause',
      params: {
        nodes: ['讀懂題意條件', '依序分步計算', '核對答數單位'],
      },
      spatialLabels: [
        { id: 'l1', text: '例題拆解流程', anchorPointId: 'bottom' },
      ],
    };
  }

  if (subject === 'LANGUAGE') {
    return {
      templateId: 'flow_cause',
      params: {
        nodes: ['抓出題目重點', '比對字詞線索', '回讀確認通順'],
      },
      spatialLabels: [
        { id: 'l1', text: '語文例題拆解', anchorPointId: 'bottom' },
      ],
    };
  }

  return {
    templateId: 'flow_cause',
    params: {
      nodes: ['看清情境條件', '對照課本原理', '排除錯誤選項'],
    },
    spatialLabels: [
      { id: 'l1', text: '探究例題拆解', anchorPointId: 'bottom' },
    ],
  };
}

function buildWorkedExampleActionNodes(
  steps: string[],
  fallbackNodes: unknown,
): string[] {
  const safeFallback = Array.isArray(fallbackNodes)
    ? fallbackNodes.map((item) => String(item).trim()).filter(Boolean)
    : ['找出關鍵條件', '對照規則判斷', '核對合理答案'];

  const extractedTags = steps
    .map((s) => {
      const match = sanitizeLessonText(s).match(
        /^第\s*[0-9一二三四]+\s*步[（(]([^）()]{2,12})[）)]/u,
      );
      return match?.[1]?.trim() ?? '';
    })
    .filter(
      (tag) =>
        tag.length >= 2 &&
        tag.length <= 12 &&
        !/[「」『』"'（）()]/.test(tag) &&
        !/[的了和與或是在把被讓]$/.test(tag),
    )
    .slice(0, 3);

  return extractedTags.length >= 2 ? extractedTags : safeFallback;
}

/**
 * 依據關卡、題庫與課綱單元摘要，確定性合成 3 幕符合雙層認知護欄的圖解式互動微課程。
 */
export function synthesizeLessonForStage(
  stage: Stage,
  unitSummary?: CurriculumUnitSummary,
): LessonScript {
  const ageBand = mapAgeBand(stage.curriculum?.grade);
  const subject = mapLessonSubject(stage.subjectId);
  const factGroundingSourceId = buildFactGroundingSourceId(stage);
  const cleanTitle = sanitizeLessonText(stage.title) || '觀念導航';
  const chunks = buildCognitiveChunks(stage, unitSummary);
  const anchorVisualSpec = buildAnchorVisualSpec(stage, subject, unitSummary);

  const questions = Array.isArray(stage.questions) ? stage.questions : [];
  const exampleQuestion = questions[0];
  const workedExampleData = buildWorkedExampleSceneData(
    stage,
    subject,
    ageBand,
    exampleQuestion,
  );
  const rawExampleVisualSpec = buildWorkedExampleVisualSpec(
    subject,
    workedExampleData,
  );
  const exampleVisualSpec: LessonVisualSpec =
    rawExampleVisualSpec.templateId === 'flow_cause'
      ? {
          templateId: 'flow_cause',
          params: {
            nodes: buildWorkedExampleActionNodes(
              workedExampleData.steps,
              rawExampleVisualSpec.params?.nodes,
            ),
          },
          spatialLabels: rawExampleVisualSpec.spatialLabels,
        }
      : rawExampleVisualSpec;

  const warmupCheck = buildWarmupCheckData(stage, ageBand, questions);

  const maxNarrationLen = ageBand === 'AGE_6_8_LOWER' ? 80 : 150;
  const rawDesc = sanitizeLessonText(stage.description);
  const anchorNarration = clampNarrationText(
    rawDesc && rawDesc.length >= 12
      ? rawDesc
      : anchorVisualSpec
        ? `透過上方圖解看懂「${cleanTitle}」的核心規則：${chunks[0]}`
        : `先抓住「${cleanTitle}」的核心規則：${chunks[0]}`,
    maxNarrationLen,
  );

  const exampleNarration = clampNarrationText(
    subject === 'MATH'
      ? exampleVisualSpec
        ? '實際帶算一題看看！先點上方圖解或「正確思考步驟」對照運算，再留意「易錯陷阱對比」最常錯的地方。'
        : '實際帶算一題看看！先對照「正確思考步驟」拆解運算，再留意「易錯陷阱對比」最常錯的地方。'
      : '用真實例題練習判斷！先對照「正確思考步驟」找出線索，再檢查「易錯陷阱對比」容易混淆的陷阱。',
    maxNarrationLen,
  );

  const warmupNarration = clampNarrationText(
    questions.length > 0
      ? `進入 ${questions.length} 題實戰關卡前，先答對這題暖身小試解鎖 +10 XP！`
      : '進入實戰前先答對這題零扣血暖身小試！',
    maxNarrationLen,
  );

  const scenes: LessonScene[] = [
    {
      sceneId: 's1-anchor',
      componentType: 'ANCHOR_SCENE',
      title: `${cleanTitle}：看懂核心原理`,
      narrationText: anchorNarration,
      cognitiveChunks: chunks,
      analogyAnchor:
        chunks.length > 1
          ? anchorVisualSpec
            ? `記住關鍵對照：${chunks[0]}（搭配圖解更好記）`
            : `記住關鍵對照：${chunks[0]}`
          : undefined,
      visualSpec: anchorVisualSpec,
      factGroundingSourceId,
    },
    {
      sceneId: 's2-example',
      componentType: 'WORKED_EXAMPLE_SPLIT',
      title: '跟著做一題與易錯對比',
      narrationText: exampleNarration,
      cognitiveChunks: [
        subject === 'MATH'
          ? '先圈出已知條件與單位再動手列式'
          : '先圈出題目關鍵詞與上下文語境',
        workedExampleData?.commonErrorContrast
          ? `常見陷阱提醒：${workedExampleData.commonErrorContrast.replace(/^常見錯誤[：:]\s*/, '')}`
          : '常見陷阱提醒：對照「易錯陷阱對比」避開容易混淆的選項',
      ],
      visualSpec: exampleVisualSpec,
      workedExampleData,
      factGroundingSourceId,
    },
    {
      sceneId: 's3-warmup',
      componentType: 'WARMUP_CHECK',
      title: '零懲罰暖身小試',
      narrationText: warmupNarration,
      cognitiveChunks: [
        '套用剛剛學會的規則完成暖身確認',
      ],
      warmupCheck,
      factGroundingSourceId,
    },
  ];

  return {
    schemaVersion: '2026.1',
    lessonId: `auto-lesson-${stage.id}`,
    stageId: stage.id,
    title: `${cleanTitle}：核心觀念微課程`,
    ageBand,
    subject,
    scenes,
  };
}

/**
 * 優先取用手寫精雕微課程；若該關尚未製作手寫課程，自動合成互動微課程補位。
 */
export function resolveLessonForStage(
  curatedPack: LessonPack | null,
  stage: Stage,
  unitSummary?: CurriculumUnitSummary,
): { lesson: LessonScript; isCurated: boolean } {
  const curated =
    curatedPack && Array.isArray(curatedPack.lessons)
      ? (curatedPack.lessons.find((lesson) => lesson.stageId === stage.id) ??
        null)
      : null;

  if (curated) {
    return { lesson: curated, isCurated: true };
  }

  return {
    lesson: synthesizeLessonForStage(stage, unitSummary),
    isCurated: false,
  };
}
