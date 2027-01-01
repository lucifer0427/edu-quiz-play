#!/usr/bin/env node
/**
 * EduQuiz Play 防猜題品質稽核與盲猜基準測試腳本
 *
 * 用法：
 *   node scripts/audit-distractor-quality.mjs --report --blind-guess
 *   node scripts/audit-distractor-quality.mjs --strict-p0
 *   node scripts/audit-distractor-quality.mjs --strict
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PACKS_DIR = path.resolve(__dirname, '../src/data/curriculum/packs');

const args = new Set(process.argv.slice(2));
const FLAG_REPORT = args.has('--report') || args.size === 0;
const FLAG_BLIND = args.has('--blind-guess') || args.size === 0;
const FLAG_STRICT_P0 = args.has('--strict-p0');
const FLAG_STRICT = args.has('--strict');

// 負面／極端詞彙（用於 F2 語氣不對稱與盲猜評分）
const NEGATIVE_EXTREME_RE =
  /(永遠不|完全不|絕對不|從來不|從此不再|故意|嘲笑|打同學|揍|摔門|大吼大叫|亂丟|砸爛|撕破|偷看|作弊|報復|不管|不理會|不刷牙|不睡覺|不寫作業|逃避現實|放棄所有|一無是處|隨便亂|全部丟|趕走|欺負|罵人|撒謊|說謊|搶走|破壞|弄髒|踢倒|推倒|不洗澡|都不洗|全都不|永遠只|只剩一種|毫無作用|完全沒有用|根本不需要|直接丟水溝|丟進垃圾桶)/;

// 荒謬搞笑黑名單（用於 F4 與盲猜評分）
const ABSURD_RE =
  /(飛向月球|去月球|外星人|南極買冰塊|鋪設冰塊|360\s*度(?:轉身|翻滾|旋轉跳)|路邊野貓|跟貓咪|一萬年|一百萬年|一億年|恐龍一起|無人深海底|傾倒大型建築廢土|把國界海岸全部築起高牆|倒立寫|跳起來翻跟斗|變成超人|魔法棒|咒語變出|吃掉課本|把書燒掉|把電腦砸|把手機丟海裡|太陽從西邊出來|地球是方的|把老師鎖在門外|太空船|太空隕石|飛碟|燒成灰|剪成碎片|全部倒進馬桶|長出兩條腿|森林兔子|一萬倍|一百倍|一億倍|變出十座城堡|變成百萬富翁|把.{0,12}踢到(?:馬路|草叢|屋頂|樓梯|走廊|床底|沙發|觀眾席)|電擊一秒|再活一百年|丟進熱水中煮軟|揉爛丟進水溝|倒進水溝比賽|全部倒進水溝|膠帶封死.*不准.*吸氣|北極熊冬眠|放在倉庫發霉|拆光光|像豆腐乾一樣方正|銀行帳戶.*十萬元|跳舞派對|高分貝煙火派對|移居月球|外太空超人|拔起泥土飛上天|石牆.*飛上天|氣球.*飛上天|填平(?:大海|海洋|海岸線|所有河川|所有河道|自然溪流|河川行水區|河川原本的行水區)|改騎高鐵|淡甜泉水|一年上一次課|回家睡大覺|罵另一方是壞蛋|改建為大型垃圾場|每隔[一二兩三四五六七八九十\d]+天|每逢星期[一二三四五六日天]|自我有性生殖|北冰洋與南極|唱歌體操|十級大颱風|變成空氣蒸發|倒流淹沒|更換高度與形狀|消失休假|假裝休假|發射雷射|發出雷射光|變成黃金|天然牛奶|水銀磚牆|鋼鐵外殼|香甜蜂蜜水|強酸腐蝕融化車頂|飛向阿根廷|訂購餅乾補給軍隊|變成外太空站|飄在外太空|飛上外太空|飛進外太空|飛到外太空|外太空的行星軌道|改到外太空|抽光成外太空|外太空的宇宙風|百萬條.*白鼠|超級大颱風的電風扇|燒沸整個大海|磨碎.*變成食鹽|零下兩百度|天狗.*啃掉|麵粉纖維血管|國際名星|塑料垃圾瞬間|魚.*長出翅膀|且長出翅膀|自己長出五百元|白色羊毛與塑膠棉絮|聲音速度比外太空更快|徹底取消休假日和公園|自動變成彩色果汁|自動變成一顆有五個角|自動變成了一整盤美味煎蛋|自動變成冰棒|自動變成一條好香的白麵包|全體放寒假|自動變成注音符號|自己煮飯、開車去上班|自動變成彩色照片|自動變成滿分|變成草莓果汁色|飛到太空去|電風扇要洗澡|去便所裡面看電視|用炸藥炸毀|送大批新鮮冰棒|打高爾夫球|稻米根本不喝水|多買十臺電風扇|拿起掃把過去教訓|寒暑假去工廠打工|阻擋救護車|改建為統一的停車場|長出翅膀飛起來|全部改說日語並穿和服|完全禁止全世界使用|關燈的被窩裡一直玩|可怕魔法毒藥|所有鳥類會改吃石頭|全部送去火星|垂直飛行的超能力|不用吃飯也不用睡覺的超能力|游回荷蘭去|全城剛好所有人的喉嚨|全國最大規模的活火山岩漿|像小鳥一樣飛起來|自動飛向同一位置|飛上天空|飛上天停不下來|自動飛起來|所有米飯都從月球進口|光束能照到月球表面|太陽重量與月球直徑|不用喝水|不用呼吸|不用睡覺|不用吃飯|變成魚群最營養的天然食物|魔法藥水|魔法酵素|神奇魔法粉|放火燒毀|放火燒光|放火燒掉|放火燒對方|超能時光機|網路火星文|颱風風神|黃金粉末|黃金果子|黃金元寶|無限白銀跟黃金|免費領黃金|黃金椅子|像熱油鍋一樣|高溫油鍋煮五分鐘|油鍋狂吹猛搧|油鍋來炸|折成紙飛機|摺成紙飛機|當紙飛機丟掉|玩紙飛機的草地公園|電腦電子簽章|50℃\s*高溫沸騰水|零下\s*100℃.*(?:變成液態水|融化)|(?:純冰|冰塊).*零下\s*100℃|背出一百道異國食譜|板塊劇烈移動.*與臺灣相連|水蒸氣全是紅色的|無法開口唱歌的靜音默劇|自由式游泳比賽|黃色溪水把水龍頭出口改塗上藍色油漆|手機\s*5G\s*網路即時觀賞|全天都在百貨公司裡面跳舞喝咖啡)/;

// P0 模板化空洞 distractorNotes 守門（F16）
const GENERIC_DISTRACTOR_NOTE_RE =
  /(?:容易把不同時期或地區的特色混淆|的史地事實或社會規範不符，請再確認時間背景與因果關係|容易發生抄錯數字或漏步驟|與題目條件不符，列式前先圈出|重新點數或寫出簡單的加減算式|未先理解題意就直接選|與課本核心概念不符|建議回顧課文重點再確認正確敘述)/;

// 反機械替換語病黑名單（用於 F10 守門）
const BROKEN_GRAMMAR_RE =
  /(?:不必能|不必可|不必會|暫不考慮|根本較少|且較少認識|從此以後暫時不能|較少可能|較少一樣|較少能|較少會|較少需要|暫時不能|暫時不會|較少(?:必|用|管|要|可|洗|吸|吃|看|理|出|發|聽|喝|把|讓|給|拿|帶|做|寫|讀|問|說|想|查|開|關|玩|去|來|丟|倒|穿|戴|碰|不)|^較少(?:攪|該|觀|配|標|放|需|移|檢|須|抬|安|怕|核|告|受|演|照|測|使|與|改|先))/;

// P0 阻斷新規則正則：注音題幹洩題、解析硬編碼選項位置、臺灣在地化用詞黑名單
const ZHUYIN_ONLY_RE = /^[\u3105-\u3129ˊˇˋ˙]+$/;
const HARDCODED_POSITION_RE = /(選項\s*[A-D1-4]|第\s*[1-4一二三四]\s*個選項)/;
const TAIWAN_LOCALIZATION_RE =
  /(平版電腦|抛|却|冰激凌|酸奶|軟件|視頻|鼠標|屏幕|(?<!影)音頻(?!道))/;

// P0 distractorNotes 品質守門正則：禁止同義反覆與非加減／非小數／非時間／非公因數公倍數題誤套模板
const DISTRACTOR_TAUTOLOGY_RE =
  /(?:(?:正解|正確(?:敘述|結果|搭配)?)(?:應)?(?:為|是)|(?:應為|應選|是否為|出現))正確答案|正確答案應是正確敘述/;
const VERT_COL_NOTE_RE = /個位對個位|十位對十位/;
const ADD_SUB_PROMPT_RE =
  /[+＋\-－]|加|減|合起來|相差|共花|共付|總共|一共|剩下|還剩|多幾|少幾|多多少|少多少|直式/;
const DEC_ALIGN_NOTE_RE = /小數點對齊/;
const HAS_DECIMAL_RE = /\d+\.\d+|小數/;
const TIME_60_NOTE_RE = /時分秒為\s*60\s*進位/;
const TIME_CONTEXT_RE = /(時|分|秒|鐘|點|時間|速率|時速|分速|秒速)/;
const GCD_LCM_NOTE_RE = /混淆最大公因數與最小公倍數/;
const GCD_LCM_CONTEXT_RE = /(最大公因數|最小公倍數)/;
const DIFF_UNIT_NOTE_RE = /不同單位不能直接加減/;
const ADD_SUB_UNIT_RE =
  /([+＋\-－]|合起來|總共|一共|共重|共長|共花|相差|剩下|還剩|多幾|少幾|多多少|少多少|加減|加起來|減去)/;
const AREA_PERIM_NOTE_RE = /混淆(?:了)?周長與面積/;
const AREA_PERIM_CONTEXT_RE = /(周長|面積|平方公分|平方公尺|表面積|公畝|公頃)/;
const UNIT_TOKENS = [
  '平方公里', '公頃', '公畝', '平方公尺', '平方公分',
  '立方公尺', '立方公分', '公里', '公尺', '公分', '毫米',
  '公噸', '公斤', '公克', '公升', '毫升',
  '小時', '分鐘', '秒鐘', '星期', '日', '時', '分', '秒', '年', '月',
];

function countDistinctUnits(text) {
  const found = new Set();
  for (const u of UNIT_TOKENS) {
    if (!text.includes(u)) continue;
    if (u === '時' && found.has('小時')) continue;
    if (u === '分' && (found.has('分鐘') || found.has('公分') || found.has('平方公分') || found.has('立方公分'))) continue;
    if (u === '秒' && found.has('秒鐘')) continue;
    if (u === '公尺' && (found.has('平方公尺') || found.has('立方公尺'))) continue;
    if (u === '公分' && (found.has('平方公分') || found.has('立方公分'))) continue;
    found.add(u);
  }
  return found.size;
}

function hasBrokenGrammar(opt) {
  const s = String(opt ?? '').trim();
  if (BROKEN_GRAMMAR_RE.test(s)) return true;
  // 排除電腦搜尋關鍵字題（如「日本 錢幣 圖片 風景」）後檢查中文字間異常空白
  if (!/^「[^」]+」$/.test(s) && /[\u4e00-\u9fff] [\u4e00-\u9fff]/.test(s)) {
    return true;
  }
  return false;
}

const FULL_NOTE_RE = /（完整重點：([^）]+)）/;
const TRUNCATED_END_FUNC_RE =
  /(?:的|(?<!草|落|陸|聖|土|場|原|空|高|田|山|平|盆|濕|實|特|當|各|外|內|本|棲|園|菜|綠|基|著)地|得|(?<!端|修|真|公|方|立|糾|改|轉|回|中|午|純|嚴|剛|平)正|必須|正在|包括|例如|像是|包含|與|和|或|及|且|並|而|但|卻|讓|使|把|將|被|對|向)$/;
const DANGLING_SUBORD_RE = /^(?:不管|無論|只要|凡是|哪怕|雖然|儘管|即使|如果|若是|假如)/;

function hasTruncatedAnswer(q, ans, others) {
  const exp = String(q.explanation ?? '');
  const trimmedAns = String(ans ?? '').trim();
  const otherAvg = others.length ? others.reduce((s, o) => s + String(o ?? '').trim().length, 0) / others.length : 0;
  const allOpts = [trimmedAns, ...others.map((o) => String(o ?? '').trim())];

  // 0a. 純【標籤】截斷正解（其他選項均為長敘述）
  if (/^【[^】]{2,24}】$/.test(trimmedAns) && otherAvg >= 18) {
    return true;
  }
  // 0b. 未附（完整重點：）標籤的半截正解（解析直接以正解──／：／；接續說明）
  if (
    trimmedAns &&
    trimmedAns.length <= otherAvg * 0.5 &&
    otherAvg >= 18 &&
    (exp.startsWith(`${trimmedAns}──`) || exp.startsWith(`${trimmedAns}：`) || exp.startsWith(`${trimmedAns}；`))
  ) {
    return true;
  }
  // 0c. 多項「＝」配對分號項目數不一致（如三項漏一項）
  const eqCounts = allOpts.map((o) => (o.includes('＝') || o.includes('=') ? (o.match(/；/g) || []).length + 1 : 0));
  if (eqCounts.every((c) => c >= 2) && new Set(eqCounts).size > 1) {
    return true;
  }

  const m = exp.match(FULL_NOTE_RE);
  if (!m) return false;
  const full = m[1].trim();
  if (!trimmedAns || !full) return false;

  // 1. 斷尾截斷於明顯未完結的虛詞／連詞／副詞
  if (full.startsWith(trimmedAns) && full.length > trimmedAns.length && TRUNCATED_END_FUNC_RE.test(trimmedAns)) {
    return true;
  }
  // 2. 頓號後截斷在單字（如「、參」）
  if (full.startsWith(trimmedAns) && /、[一-龥]$/.test(trimmedAns) && /^[^，。；、！？：）」』]/.test(full.slice(trimmedAns.length))) {
    return true;
  }
  // 3. 懸空無主句從句（含條件／讓步開頭，正解無逗號且原完整重點有逗號）
  if (DANGLING_SUBORD_RE.test(trimmedAns) && !/[，,]/.test(trimmedAns) && /[，,]/.test(full)) {
    return true;
  }
  // 4. 多項配對分號截斷失衡
  const fullSemi = (full.match(/；/g) || []).length;
  const ansSemi = (trimmedAns.match(/；/g) || []).length;
  const otherSemiMax = Math.max(...others.map((o) => (String(o ?? '').match(/；/g) || []).length));
  if (
    fullSemi > ansSemi &&
    (otherSemiMax > ansSemi || /分別|各是|兩個都|兩組|三組/.test(`${q.prompt ?? ''}${q.hint ?? ''}`))
  ) {
    return true;
  }
  return false;
}

// 合理字面出現題型白名單（如大小寫字母轉換、注音／部首指稱原字）
const PROMPT_LEAK_ALLOW_RE =
  /(把大寫字母|把小寫字母|換成小寫|換成大寫|國字「|字母「|部首|筆畫|共有幾畫|發什麼音|讀音是|注音是|拼讀|算式|等於多少|共有幾|剩下幾|現在有幾)/;

function norm(str) {
  return String(str ?? '').trim().toLowerCase();
}

function getOptionFormat(opt) {
  const s = opt.trim();
  if (/^[A-Za-z0-9\s.,!?'"/-]+$/.test(s)) return 'latin';
  if (/《[^》]+》/.test(s)) return 'book_title';
  if (/[A-Za-z]{2,}/.test(s) && /[\u4e00-\u9fff]/.test(s)) return 'mixed_en_zh';
  return 'zh';
}

function hasUniqueStructure(opt, others) {
  const checks = [
    (s) => /（[^（）]{3,}）/.test(s),
    (s) => /──|——/.test(s),
    (s) => (s.match(/、/g) || []).length >= 2,
  ];
  for (const fn of checks) {
    if (fn(opt) && !others.some(fn)) return true;
  }
  return false;
}

function containsWholeToken(haystack, needle) {
  const h = norm(haystack);
  const n = norm(needle);
  if (!h || !n || n.length < 2) return false;
  if (/^[a-z0-9\s'.,!?-]+$/i.test(n)) {
    const escaped = n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return new RegExp(`(^|[^a-z0-9])${escaped}($|[^a-z0-9])`, 'i').test(h);
  }
  return h.includes(n);
}

/**
 * 評估單題是否命中 F1–F10 防猜規則
 */
function auditQuestion(q, subjectId) {
  const flags = [];
  const options = Array.isArray(q.options) ? q.options.map((o) => String(o ?? '').trim()) : [];
  if (options.length !== 4 || q.answerIndex < 0 || q.answerIndex > 3) return flags;

  const ans = options[q.answerIndex];
  const others = options.filter((_, i) => i !== q.answerIndex);
  const otherAvg = others.reduce((s, o) => s + o.length, 0) / 3;

  // F1: 字數倍率（非數學題）
  if (subjectId !== 'math' && ans.length >= otherAvg * 1.4 && ans.length - otherAvg >= 6) {
    flags.push('F1_LENGTH_RATIO');
  }

  // F2: 語氣不對稱（正解無負面極端詞，但 >= 2 錯選項含負面極端詞）
  const ansNeg = NEGATIVE_EXTREME_RE.test(ans);
  const otherNegCount = others.filter((o) => NEGATIVE_EXTREME_RE.test(o)).length;
  if (!ansNeg && otherNegCount >= 2) {
    flags.push('F2_TONE_ASYMMETRY');
  }

  // F3: 正解獨有括號／破折號／雙頓號結構
  if (hasUniqueStructure(ans, others)) {
    flags.push('F3_STRUCTURAL_UNIQUE');
  }

  // F4: 錯選項命中荒謬搞笑黑名單
  if (others.some((o) => ABSURD_RE.test(o))) {
    flags.push('F4_ABSURD_DISTRACTOR');
  }

  // F5: 格式獨佔（純中文／英數混排／書名號）
  const ansFmt = getOptionFormat(ans);
  const otherFmts = others.map(getOptionFormat);
  if (otherFmts.every((f) => f === otherFmts[0]) && ansFmt !== otherFmts[0]) {
    flags.push('F5_FORMAT_MISMATCH');
  }

  // F6: 非聽力題之 speechText 等於正解，或獨佔包含正解原字且不等於 prompt
  const sp = String(q.speechText ?? '').trim();
  if (
    !q.isListeningQuestion &&
    sp &&
    (norm(sp) === norm(ans) ||
      (norm(sp) !== norm(q.prompt) &&
        containsWholeToken(sp, ans) &&
        !others.some((o) => containsWholeToken(sp, o))))
  ) {
    flags.push('F6_SPEECH_LEAK');
  }

  // F7: hint 獨佔包含正解原字
  const hint = String(q.hint ?? '').trim();
  if (
    hint &&
    containsWholeToken(hint, ans) &&
    !others.some((o) => containsWholeToken(hint, o))
  ) {
    flags.push('F7_HINT_LEAK');
  }

  // F8: prompt 獨佔包含正解原字（排除數學已知數值、①～④ 實驗列舉與合理字形白名單）
  const prompt = String(q.prompt ?? '').trim();
  if (
    subjectId !== 'math' &&
    prompt &&
    !PROMPT_LEAK_ALLOW_RE.test(prompt) &&
    !(prompt.includes('①') && prompt.includes('②') && prompt.includes('③')) &&
    ans.length >= 2 &&
    containsWholeToken(prompt, ans) &&
    !others.some((o) => containsWholeToken(prompt, o))
  ) {
    flags.push('F8_PROMPT_LEAK');
  }

  // F9: 題幹截斷標題（ · 」）
  if (prompt.includes(' · 」')) {
    flags.push('F9_TRUNCATED_TITLE');
  }

  // F10: 機械替換語病、異常中文空白，或疑似截斷殘句／多項配對缺漏
  const hasTruncation = hasTruncatedAnswer(q, ans, others);
  if (options.some((o) => hasBrokenGrammar(o)) || hasTruncation) {
    flags.push('F10_BROKEN_GRAMMAR');
  }

  // F11: 注音題幹洩題（正解為純注音且出現在題幹中）
  if (ZHUYIN_ONLY_RE.test(ans) && prompt.includes(ans)) {
    flags.push('F11_ZHUYIN_STEM_LEAK');
  }

  // F12: 解析硬編碼選項順序
  const explanation = String(q.explanation ?? '');
  if (HARDCODED_POSITION_RE.test(explanation)) {
    flags.push('F12_HARDCODED_POSITION');
  }

  // F13: 錯別字／大陸用語黑名單
  const fullText = [prompt, ...options, explanation, hint, sp].join(' ');
  if (TAIWAN_LOCALIZATION_RE.test(fullText)) {
    flags.push('F13_TAIWAN_LOCALIZATION');
  }

  // F14 & F15: distractorNotes 禁止同義反覆與非加減／非小數題誤套直式模板
  const distractorNotes = q.distractorNotes && typeof q.distractorNotes === 'object' ? Object.values(q.distractorNotes) : [];
  if (distractorNotes.some((n) => typeof n === 'string' && DISTRACTOR_TAUTOLOGY_RE.test(n))) {
    flags.push('F14_DISTRACTOR_TAUTOLOGY');
  }
  const hasVertMismatch =
    !ADD_SUB_PROMPT_RE.test(prompt) &&
    distractorNotes.some((n) => typeof n === 'string' && VERT_COL_NOTE_RE.test(n));
  const hasDecMismatch =
    !HAS_DECIMAL_RE.test(`${prompt} ${options.join(' ')}`) &&
    distractorNotes.some((n) => typeof n === 'string' && DEC_ALIGN_NOTE_RE.test(n));
  const hasTimeMismatch =
    !TIME_CONTEXT_RE.test(`${prompt} ${options.join(' ')}`) &&
    distractorNotes.some((n) => typeof n === 'string' && TIME_60_NOTE_RE.test(n));
  const hasGcdLcmMismatch =
    !GCD_LCM_CONTEXT_RE.test(`${prompt} ${explanation}`) &&
    distractorNotes.some((n) => typeof n === 'string' && GCD_LCM_NOTE_RE.test(n));
  const hasDiffUnitMismatch =
    !(countDistinctUnits(prompt) >= 2 && ADD_SUB_UNIT_RE.test(prompt)) &&
    distractorNotes.some((n) => typeof n === 'string' && DIFF_UNIT_NOTE_RE.test(n));
  const hasAreaPerimMismatch =
    !AREA_PERIM_CONTEXT_RE.test(prompt) &&
    distractorNotes.some((n) => typeof n === 'string' && AREA_PERIM_NOTE_RE.test(n));
  if (
    hasVertMismatch ||
    hasDecMismatch ||
    hasTimeMismatch ||
    hasGcdLcmMismatch ||
    hasDiffUnitMismatch ||
    hasAreaPerimMismatch
  ) {
    flags.push('F15_MATH_TEMPLATE_MISMATCH');
  }
  if (distractorNotes.some((n) => typeof n === 'string' && GENERIC_DISTRACTOR_NOTE_RE.test(n))) {
    flags.push('F16_GENERIC_DISTRACTOR_NOTE');
  }
  const hasUnbalancedOrNestedBracket = (str) => {
    if (typeof str !== 'string') return false;
    for (const [o, c] of [['「', '」'], ['『', '』'], ['（', '）'], ['《', '》']]) {
      if (str.split(o).length !== str.split(c).length) return true;
    }
    return /「[^」]*「|『[^』]*『/.test(str);
  };
  const tags = Array.isArray(q.tags) ? q.tags : [];
  if (distractorNotes.some(hasUnbalancedOrNestedBracket) || tags.some(hasUnbalancedOrNestedBracket)) {
    flags.push('F19_UNBALANCED_NOTE_OR_TAG');
  }
  const TYPO_OR_BROKEN_RE = /(?:分刂|只要只看|[；：─]。|。。|！！)/;
  const allTextFields = [prompt, ...options, explanation, q.hint, ...distractorNotes];
  if (allTextFields.some((s) => typeof s === 'string' && TYPO_OR_BROKEN_RE.test(s))) {
    flags.push('F20_TYPO_OR_BROKEN_GLYPH');
  }

  // F17: 多項問句（哪兩項／哪兩個／哪三項／哪三個／分別）正解疑似截斷漏項
  const multiMatch = String(prompt ?? '').match(/(哪兩項|哪兩個|哪三項|哪三個)/);
  if (
    multiMatch &&
    !(subjectId === 'math' && /[數顆個公尺公分元倍分秒度面積周長]/.test(prompt)) &&
    !/(數字|注音|字母|國字|筆畫|顏色|專名號|月份)/.test(prompt)
  ) {
    const sepRe = /[、／\/；;，,和與及跟並＋+→]|加上|除以|and/gi;
    const ansSepCount = (ans.match(sepRe) || []).length;
    const otherMaxSep = Math.max(
      0,
      ...others.map((o) => (String(o ?? '').match(sepRe) || []).length),
    );
    const fullNoteMatch = explanation.match(FULL_NOTE_RE);
    const fullNoteSepCount = fullNoteMatch ? (fullNoteMatch[1].match(sepRe) || []).length : 0;
    if (
      (ansSepCount === 0 && (otherMaxSep >= 1 || fullNoteSepCount >= 1)) ||
      (/三/.test(multiMatch[1]) && ansSepCount < 2 && (otherMaxSep >= 2 || fullNoteSepCount >= 2))
    ) {
      flags.push('F17_INCOMPLETE_MULTI_ITEM');
    }
  } else if (
    /分別/.test(prompt) &&
    !ans.includes('；') &&
    !ans.includes('、') &&
    others.filter((o) => String(o ?? '').includes('；')).length >= 2
  ) {
    flags.push('F17_INCOMPLETE_MULTI_ITEM');
  }

  // F18: 懸空從屬子句（因為／雖然／如果／只要開頭無逗號主句，且詳解以正解＋逗號接續）
  if (
    /^(?:因為|雖然|如果|只要|無論|不管|哪怕|即使|儘管)/.test(ans) &&
    !/[，,；;。]/.test(ans) &&
    explanation.startsWith(`${ans}，`)
  ) {
    flags.push('F18_DANGLING_SUBORD');
  }

  return flags;
}

/**
 * 不看題幹盲猜評分器（正向模型）：僅憑四個選項的表面特徵給分，挑選最高分選項
 */
function blindGuessIndex(options, subjectId) {
  const lens = options.map((o) => o.trim().length);
  const avgLen = lens.reduce((a, b) => a + b, 0) / lens.length;
  const fmts = options.map(getOptionFormat);

  const scores = options.map((opt, idx) => {
    let score = 0;
    const s = opt.trim();
    const others = options.filter((_, i) => i !== idx);

    // 1. 負面／極端詞懲罰
    if (NEGATIVE_EXTREME_RE.test(s)) score -= 4.0;

    // 2. 荒謬詞懲罰
    if (ABSURD_RE.test(s)) score -= 6.0;

    // 3. 顯著偏長加分（非數學）
    if (subjectId !== 'math') {
      if (s.length >= avgLen * 1.25 && s.length - avgLen >= 3) score += 2.2;
      else if (s.length > avgLen) score += 0.6;
    }

    // 4. 獨有括號／破折號／列舉結構加分
    if (hasUniqueStructure(s, others)) score += 2.5;

    // 5. 獨有格式加分（如唯一英數混排）
    const otherFmts = fmts.filter((_, i) => i !== idx);
    if (otherFmts.every((f) => f === otherFmts[0]) && fmts[idx] !== otherFmts[0]) {
      score += 1.5;
    }

    return score;
  });

  const maxScore = Math.max(...scores);
  const topIndices = scores
    .map((sc, i) => (sc === maxScore ? i : -1))
    .filter((i) => i >= 0);

  return {
    predicted: topIndices[0],
    tieCount: topIndices.length,
    topIndices,
  };
}

/**
 * 反向猜最短盲猜模型：挑選字數最短的選項（平手均分期望），防範鐘擺過衝
 */
function blindGuessShortestIndex(options) {
  const lens = options.map((o) => o.trim().length);
  const minLen = Math.min(...lens);
  const topIndices = lens
    .map((l, i) => (l === minLen ? i : -1))
    .filter((i) => i >= 0);
  return {
    predicted: topIndices[0],
    tieCount: topIndices.length,
    topIndices,
  };
}

function walkPacks(dir, list = []) {
  for (const ent of fs.readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
    const full = path.join(dir, ent.name);
    if (ent.isDirectory()) walkPacks(full, list);
    else if (ent.name.endsWith('.json')) list.push(full);
  }
  return list;
}

const files = walkPacks(PACKS_DIR);
let totalQuestions = 0;
let blindHitsForward = 0;
let blindHitsShortest = 0;
const ruleCounts = {};
const bySubject = {};
const p0List = [];

for (const file of files) {
  const subjectId = path.basename(file, '.json');
  if (!bySubject[subjectId]) {
    bySubject[subjectId] = {
      total: 0,
      blindHitsFwd: 0,
      blindHitsShort: 0,
      longestIsAns: 0,
      shortestIsAns: 0,
      p0: 0,
      p1: 0,
      flagged: 0,
    };
  }
  const data = JSON.parse(fs.readFileSync(file, 'utf8'));
  for (const stage of data.stages || []) {
    for (const q of stage.questions || []) {
      totalQuestions++;
      bySubject[subjectId].total++;

      const opts = Array.isArray(q.options) ? q.options : [];
      if (opts.length === 4 && q.answerIndex >= 0 && q.answerIndex <= 3) {
        const lens = opts.map((o) => String(o ?? '').trim().length);
        const ansLen = lens[q.answerIndex];
        const maxL = Math.max(...lens);
        const minL = Math.min(...lens);
        if (ansLen === maxL && lens.filter((l) => l === maxL).length === 1) {
          bySubject[subjectId].longestIsAns++;
        }
        if (ansLen === minL && lens.filter((l) => l === minL).length === 1) {
          bySubject[subjectId].shortestIsAns++;
        }
      }

      const flags = auditQuestion(q, subjectId);
      for (const f of flags) {
        ruleCounts[f] = (ruleCounts[f] || 0) + 1;
      }

      const isP0 =
        flags.includes('F4_ABSURD_DISTRACTOR') ||
        flags.includes('F6_SPEECH_LEAK') ||
        flags.includes('F7_HINT_LEAK') ||
        flags.includes('F8_PROMPT_LEAK') ||
        flags.includes('F9_TRUNCATED_TITLE') ||
        flags.includes('F10_BROKEN_GRAMMAR') ||
        flags.includes('F11_ZHUYIN_STEM_LEAK') ||
        flags.includes('F12_HARDCODED_POSITION') ||
        flags.includes('F13_TAIWAN_LOCALIZATION') ||
        flags.includes('F14_DISTRACTOR_TAUTOLOGY') ||
        flags.includes('F15_MATH_TEMPLATE_MISMATCH') ||
        flags.includes('F16_GENERIC_DISTRACTOR_NOTE') ||
        flags.includes('F19_UNBALANCED_NOTE_OR_TAG') ||
        flags.includes('F20_TYPO_OR_BROKEN_GLYPH') ||
        flags.length >= 2;

      if (flags.length > 0) {
        bySubject[subjectId].flagged++;
        if (isP0) {
          bySubject[subjectId].p0++;
          p0List.push({ file: path.relative(PACKS_DIR, file), id: q.id, flags });
        } else {
          bySubject[subjectId].p1++;
        }
      }

      const bgFwd = blindGuessIndex(opts, subjectId);
      const hitFwd = bgFwd.topIndices.includes(q.answerIndex) ? 1 / bgFwd.tieCount : 0;
      blindHitsForward += hitFwd;
      bySubject[subjectId].blindHitsFwd += hitFwd;

      const bgShort = blindGuessShortestIndex(opts);
      const hitShort = bgShort.topIndices.includes(q.answerIndex) ? 1 / bgShort.tieCount : 0;
      blindHitsShortest += hitShort;
      bySubject[subjectId].blindHitsShort += hitShort;
    }
  }
}

const overallFwdRate = (blindHitsForward / Math.max(1, totalQuestions)) * 100;
const overallShortRate = (blindHitsShortest / Math.max(1, totalQuestions)) * 100;
const overallBlindRate = Math.max(overallFwdRate, overallShortRate);
const p0SystemCount =
  (ruleCounts.F4_ABSURD_DISTRACTOR || 0) +
  (ruleCounts.F6_SPEECH_LEAK || 0) +
  (ruleCounts.F7_HINT_LEAK || 0) +
  (ruleCounts.F8_PROMPT_LEAK || 0) +
  (ruleCounts.F9_TRUNCATED_TITLE || 0) +
  (ruleCounts.F10_BROKEN_GRAMMAR || 0) +
  (ruleCounts.F11_ZHUYIN_STEM_LEAK || 0) +
  (ruleCounts.F12_HARDCODED_POSITION || 0) +
  (ruleCounts.F13_TAIWAN_LOCALIZATION || 0) +
  (ruleCounts.F14_DISTRACTOR_TAUTOLOGY || 0) +
  (ruleCounts.F15_MATH_TEMPLATE_MISMATCH || 0) +
  (ruleCounts.F16_GENERIC_DISTRACTOR_NOTE || 0) +
  (ruleCounts.F17_INCOMPLETE_MULTI_ITEM || 0) +
  (ruleCounts.F18_DANGLING_SUBORD || 0) +
  (ruleCounts.F19_UNBALANCED_NOTE_OR_TAG || 0) +
  (ruleCounts.F20_TYPO_OR_BROKEN_GLYPH || 0);

const LENGTH_ASYMMETRY_LIMIT = 35.0;

if (FLAG_REPORT || FLAG_BLIND) {
  console.log(`\n=== EduQuiz Play 防猜題品質稽核報表（共 ${files.length} 份題庫包 / ${totalQuestions} 題） ===`);
  console.log(
    `全題庫雙向盲猜期望正確率：${overallBlindRate.toFixed(1)}%（正向 ${overallFwdRate.toFixed(1)}% / 猜最短 ${overallShortRate.toFixed(1)}%，目標 ≤ 28.0%，隨機基準 25.0%）`,
  );
  console.log('\n--- 規則違規統計 ---');
  for (const key of [
    'F6_SPEECH_LEAK',
    'F7_HINT_LEAK',
    'F8_PROMPT_LEAK',
    'F9_TRUNCATED_TITLE',
    'F10_BROKEN_GRAMMAR',
    'F11_ZHUYIN_STEM_LEAK',
    'F12_HARDCODED_POSITION',
    'F13_TAIWAN_LOCALIZATION',
    'F14_DISTRACTOR_TAUTOLOGY',
    'F15_MATH_TEMPLATE_MISMATCH',
    'F16_GENERIC_DISTRACTOR_NOTE',
    'F17_INCOMPLETE_MULTI_ITEM',
    'F18_DANGLING_SUBORD',
    'F19_UNBALANCED_NOTE_OR_TAG',
    'F20_TYPO_OR_BROKEN_GLYPH',
    'F1_LENGTH_RATIO',
    'F2_TONE_ASYMMETRY',
    'F3_STRUCTURAL_UNIQUE',
    'F4_ABSURD_DISTRACTOR',
    'F5_FORMAT_MISMATCH',
  ]) {
    console.log(`  ${key.padEnd(24)}: ${ruleCounts[key] || 0}`);
  }
  console.log('\n--- 12 科分科雙向盲猜、長度對稱與違規摘要 ---');
  const sortedSubjs = Object.entries(bySubject).sort((a, b) => {
    const ra = Math.max(a[1].blindHitsFwd, a[1].blindHitsShort) / a[1].total;
    const rb = Math.max(b[1].blindHitsFwd, b[1].blindHitsShort) / b[1].total;
    return rb - ra;
  });
  for (const [subj, st] of sortedSubjs) {
    const fwd = (st.blindHitsFwd / Math.max(1, st.total)) * 100;
    const rev = (st.blindHitsShort / Math.max(1, st.total)) * 100;
    const rate = Math.max(fwd, rev);
    const longRate = (st.longestIsAns / Math.max(1, st.total)) * 100;
    const shortRate = (st.shortestIsAns / Math.max(1, st.total)) * 100;
    const pass =
      rate <= 30.0 && longRate <= LENGTH_ASYMMETRY_LIMIT && shortRate <= LENGTH_ASYMMETRY_LIMIT;
    const mark = pass ? '✓' : '✗';
    console.log(
      `  ${mark} ${subj.padEnd(12)} | 盲猜 ${rate.toFixed(1).padStart(5)}% (正${fwd.toFixed(1).padStart(4)}/短${rev.toFixed(1).padStart(4)}) | 最長 ${longRate.toFixed(1).padStart(4)}% | 最短 ${shortRate.toFixed(1).padStart(4)}% | 題數 ${String(st.total).padStart(4)} | P0 ${String(st.p0).padStart(3)}`,
    );
  }
}

if (FLAG_STRICT_P0 && p0SystemCount > 0) {
  console.error(
    `\n❌ 防猜守門（--strict-p0）未通過：尚有 ${p0SystemCount} 筆 P0 系統洩題／截斷標題／語病違規！`,
  );
  process.exit(1);
}

if (FLAG_STRICT) {
  const overBlindSubjs = Object.entries(bySubject).filter(([, st]) => {
    const fwd = (st.blindHitsFwd / Math.max(1, st.total)) * 100;
    const rev = (st.blindHitsShort / Math.max(1, st.total)) * 100;
    return Math.max(fwd, rev) > 30.0;
  });
  const overLenSubjs = Object.entries(bySubject).filter(([, st]) => {
    const longRate = (st.longestIsAns / Math.max(1, st.total)) * 100;
    const shortRate = (st.shortestIsAns / Math.max(1, st.total)) * 100;
    return longRate > LENGTH_ASYMMETRY_LIMIT || shortRate > LENGTH_ASYMMETRY_LIMIT;
  });

  if (
    p0SystemCount > 0 ||
    overallBlindRate > 28.0 ||
    overBlindSubjs.length > 0 ||
    overLenSubjs.length > 0
  ) {
    console.error(
      `\n❌ 防猜守門（--strict）未通過：P0=${p0SystemCount}，全站雙向盲猜=${overallBlindRate.toFixed(1)}%（門檻 ≤28%），盲猜超標=${overBlindSubjs.map(([s]) => s).join(', ') || '無'}，長度不對稱超標(>35%)=${overLenSubjs.map(([s]) => s).join(', ') || '無'}`,
    );
    process.exit(1);
  }
  console.log('\n✅ 防猜守門（--strict）全數通過！');
}
