#!/usr/bin/env node
/**
 * Build a compact, MOE-authoritative Zhuyin (Bopomofo) dictionary JSON
 * strictly covering CJK characters and heteronym phrases used in EduQuiz Play.
 *
 * Usage:
 *   node scripts/build-zhuyin-dict.mjs /tmp/moedict-build/node_modules/@leonsilicon/moedict-data/dict-revised.json
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const PACKS_DIR = path.join(ROOT, 'src/data/curriculum/packs');
const LESSONS_DIR = path.join(ROOT, 'src/data/curriculum/lessons');
const OUT_FILE = path.join(ROOT, 'src/data/zhuyinDict.json');

const dictPath = process.argv[2];
if (!dictPath || !fs.existsSync(dictPath)) {
  console.error('Usage: node scripts/build-zhuyin-dict.mjs <path-to-dict-revised.json>');
  process.exit(1);
}

const CJK_RE = /[\u4e00-\u9fff]/;
const CJK_RUN_RE = /[\u4e00-\u9fff]+/g;

// Taiwan elementary everyday single-char defaults (MOE 國語辭典簡編本 / common spoken usage)
const COMMON_SINGLE_CHAR_OVERRIDES = {
  一: 'ㄧ',
  不: 'ㄅㄨˋ',
  的: '˙ㄉㄜ',
  了: '˙ㄌㄜ',
  著: '˙ㄓㄜ',
  們: '˙ㄇㄣ',
  麼: '˙ㄇㄜ',
  嗎: '˙ㄇㄚ',
  呢: '˙ㄋㄜ',
  吧: '˙ㄅㄚ',
  個: '˙ㄍㄜ',
  和: 'ㄏㄢˋ',
  為: 'ㄨㄟˋ',
  都: 'ㄉㄡ',
  好: 'ㄏㄠˇ',
  長: 'ㄔㄤˊ',
  樂: 'ㄌㄜˋ',
  數: 'ㄕㄨˋ',
  量: 'ㄌㄧㄤˊ',
  行: 'ㄒㄧㄥˊ',
  重: 'ㄓㄨㄥˋ',
  覺: 'ㄐㄩㄝˊ',
  教: 'ㄐㄧㄠ',
  種: 'ㄓㄨㄥˇ',
  還: 'ㄏㄞˊ',
  給: 'ㄍㄟˇ',
  沒: 'ㄇㄟˊ',
  看: 'ㄎㄢˋ',
  只: 'ㄓˇ',
  地: 'ㄉㄧˋ',
  得: 'ㄉㄜˊ',
  中: 'ㄓㄨㄥ',
  角: 'ㄐㄧㄠˇ',
  分: 'ㄈㄣ',
  當: 'ㄉㄤ',
  應: 'ㄧㄥ',
  倒: 'ㄉㄠˇ',
  轉: 'ㄓㄨㄢˇ',
  結: 'ㄐㄧㄝˊ',
  乾: 'ㄍㄢ',
  省: 'ㄕㄥˇ',
  差: 'ㄔㄚ',
  參: 'ㄘㄢ',
  難: 'ㄋㄢˊ',
  假: 'ㄐㄧㄚˇ',
  彈: 'ㄊㄢˊ',
  校: 'ㄒㄧㄠˋ',
  將: 'ㄐㄧㄤ',
  相: 'ㄒㄧㄤ',
  傳: 'ㄔㄨㄢˊ',
  更: 'ㄍㄥˋ',
  調: 'ㄊㄧㄠˊ',
  發: 'ㄈㄚ',
  挑: 'ㄊㄧㄠ',
  縫: 'ㄈㄥˊ',
  背: 'ㄅㄟˋ',
  空: 'ㄎㄨㄥ',
  間: 'ㄐㄧㄢ',
  便: 'ㄅㄧㄢˋ',
  什: 'ㄕㄣˊ',
  哪: 'ㄋㄚˇ',
  那: 'ㄋㄚˋ',
  這: 'ㄓㄜˋ',
  子: 'ㄗˇ',
  血: 'ㄒㄧㄝˇ',
  熟: 'ㄕㄡˊ',
  率: 'ㄌㄩˋ',
  模: 'ㄇㄛˊ',
  盛: 'ㄕㄥˋ',
  散: 'ㄙㄢˋ',
  興: 'ㄒㄧㄥ',
  降: 'ㄐㄧㄤˋ',
  漂: 'ㄆㄧㄠˋ',
  泡: 'ㄆㄠˋ',
  喝: 'ㄏㄜ',
  塞: 'ㄙㄞ',
  夾: 'ㄐㄧㄚˊ',
  殼: 'ㄎㄜˊ',
  骨: 'ㄍㄨˇ',
  奔: 'ㄅㄣ',
  朝: 'ㄔㄠˊ',
  累: 'ㄌㄟˋ',
  曾: 'ㄘㄥˊ',
  似: 'ㄙˋ',
  供: 'ㄍㄨㄥ',
  正: 'ㄓㄥˋ',
  奇: 'ㄑㄧˊ',
  落: 'ㄌㄨㄛˋ',
  薄: 'ㄅㄠˊ',
  強: 'ㄑㄧㄤˊ',
  劃: 'ㄏㄨㄚˋ',
  度: 'ㄉㄨˋ',
  曲: 'ㄑㄩˇ',
  處: 'ㄔㄨˋ',
  稱: 'ㄔㄥ',
  露: 'ㄌㄨˋ',
  藏: 'ㄘㄤˊ',
  鮮: 'ㄒㄧㄢ',
  載: 'ㄗㄞˋ',
  鋪: 'ㄆㄨ',
  掃: 'ㄙㄠˇ',
  說: 'ㄕㄨㄛ',
  要: 'ㄧㄠˋ',
  會: 'ㄏㄨㄟˋ',
  過: 'ㄍㄨㄛˋ',
  把: 'ㄅㄚˇ',
  被: 'ㄅㄟˋ',
  用: 'ㄩㄥˋ',
  能: 'ㄋㄥˊ',
  可: 'ㄎㄜˇ',
  才: 'ㄘㄞˊ',
  很: 'ㄏㄣˇ',
  最: 'ㄗㄨㄟˋ',
  也: 'ㄧㄝˇ',
  就: 'ㄐㄧㄡˋ',
  而: 'ㄦˊ',
  但: 'ㄉㄢˋ',
  或: 'ㄏㄨㄛˋ',
  與: 'ㄩˇ',
  跟: 'ㄍㄣ',
  比: 'ㄅㄧˇ',
  從: 'ㄘㄨㄥˊ',
  向: 'ㄒㄧㄤˋ',
  往: 'ㄨㄤˇ',
  到: 'ㄉㄠˋ',
  在: 'ㄗㄞˋ',
  有: 'ㄧㄡˇ',
  是: 'ㄕˋ',
  來: 'ㄌㄞˊ',
  去: 'ㄑㄩˋ',
  上: 'ㄕㄤˋ',
  下: 'ㄒㄧㄚˋ',
  大: 'ㄉㄚˋ',
  小: 'ㄒㄧㄠˇ',
  多: 'ㄉㄨㄛ',
  少: 'ㄕㄠˇ',
  曬: 'ㄕㄞˋ',
  污: 'ㄨ',
  内: 'ㄋㄟˋ',
  着: '˙ㄓㄜ',
  庄: 'ㄓㄨㄤ',
  裏: 'ㄌㄧˇ',
  幾: 'ㄐㄧˇ',
  怎: 'ㄗㄣˇ',
  句: 'ㄐㄩˋ',
  答: 'ㄉㄚˊ',
  場: 'ㄔㄤˇ',
  鉛: 'ㄑㄧㄢ',
  阿: 'ㄚ',
  鳥: 'ㄋㄧㄠˇ',
  台: 'ㄊㄞˊ',
  六: 'ㄌㄧㄡˋ',
  濕: 'ㄕ',
  圾: 'ㄙㄜˋ',
  肚: 'ㄉㄨˋ',
  椅: 'ㄧˇ',
  騎: 'ㄑㄧˊ',
  創: 'ㄔㄨㄤˋ',
  否: 'ㄈㄡˇ',
  夫: 'ㄈㄨ',
  秘: 'ㄇㄧˋ',
  唇: 'ㄔㄨㄣˊ',
  撕: 'ㄙ',
  縣: 'ㄒㄧㄢˋ',
  佔: 'ㄓㄢˋ',
  凸: 'ㄊㄨˊ',
  嚇: 'ㄒㄧㄚˋ',
  溪: 'ㄒㄧ',
  父: 'ㄈㄨˋ',
  妻: 'ㄑㄧ',
  棋: 'ㄑㄧˊ',
  摘: 'ㄓㄞ',
  榜: 'ㄅㄤˇ',
  鵲: 'ㄑㄩㄝˋ',
  燕: 'ㄧㄢˋ',
  礦: 'ㄎㄨㄤˋ',
  粥: 'ㄓㄡ',
  瀑: 'ㄆㄨˋ',
  蘋: 'ㄆㄧㄥˊ',
  裳: '˙ㄕㄤ',
  怯: 'ㄑㄧㄝˋ',
  炮: 'ㄆㄠˋ',
  蝦: 'ㄒㄧㄚ',
  茄: 'ㄑㄧㄝˊ',
  荷: 'ㄏㄜˊ',
  嚼: 'ㄐㄧㄠˊ',
  漸: 'ㄐㄧㄢˋ',
  撇: 'ㄆㄧㄝˇ',
  液: 'ㄧㄝˋ',
  胖: 'ㄆㄤˋ',
  咳: 'ㄎㄜˊ',
  澄: 'ㄔㄥˊ',
  蝸: 'ㄨㄛ',
  診: 'ㄓㄣˇ',
  齦: 'ㄧㄣˊ',
  蟀: 'ㄕㄨㄞˋ',
  餚: 'ㄧㄠˊ',
  揖: 'ㄧ',
  呱: 'ㄍㄨㄚ',
  几: 'ㄐㄧˇ',
  喇: 'ㄌㄚˇ',
  翹: 'ㄑㄧㄠˋ',
  傍: 'ㄅㄤˋ',
  鸚: 'ㄧㄥ',
  鵡: 'ㄨˇ',
  樑: 'ㄌㄧㄤˊ',
  袁: 'ㄩㄢˊ',
  哞: 'ㄇㄡ',
  咔: 'ㄎㄚ',
  咯: 'ㄍㄜ',
  戈: 'ㄍㄜ',
  艷: 'ㄧㄢˋ',
  御: 'ㄩˋ',
  媚: 'ㄇㄟˋ',
  磕: 'ㄎㄜ',
  褶: 'ㄓㄜˇ',
  嘔: 'ㄡˇ',
  釦: 'ㄎㄡˋ',
  嵌: 'ㄑㄧㄢ',
  揀: 'ㄐㄧㄢˇ',
  滄: 'ㄘㄤ',
  鳩: 'ㄐㄧㄡ',
  滌: 'ㄉㄧˊ',
  惦: 'ㄉㄧㄢˋ',
  茁: 'ㄓㄨㄛˊ',
  懾: 'ㄕㄜˋ',
  睹: 'ㄉㄨˇ',
};

// High-frequency Taiwan elementary heteronym phrases (exact syllable count === char count)
const COMMON_PHRASE_OVERRIDES = {
  音樂: 'ㄧㄣ ㄩㄝˋ',
  樂器: 'ㄩㄝˋ ㄑㄧˋ',
  樂團: 'ㄩㄝˋ ㄊㄨㄢˊ',
  快樂: 'ㄎㄨㄞˋ ㄌㄜˋ',
  歡樂: 'ㄏㄨㄢ ㄌㄜˋ',
  長大: 'ㄓㄤˇ ㄉㄚˋ',
  成長: 'ㄔㄥˊ ㄓㄤˇ',
  生長: 'ㄕㄥ ㄓㄤˇ',
  班長: 'ㄅㄢ ㄓㄤˇ',
  校長: 'ㄒㄧㄠˋ ㄓㄤˇ',
  家長: 'ㄐㄧㄚ ㄓㄤˇ',
  師長: 'ㄕ ㄓㄤˇ',
  組長: 'ㄗㄨˇ ㄓㄤˇ',
  長度: 'ㄔㄤˊ ㄉㄨˋ',
  長短: 'ㄔㄤˊ ㄉㄨㄢˇ',
  睡覺: 'ㄕㄨㄟˋ ㄐㄧㄠˋ',
  覺得: 'ㄐㄩㄝˊ ˙ㄉㄜ',
  感覺: 'ㄍㄢˇ ㄐㄩㄝˊ',
  銀行: 'ㄧㄣˊ ㄏㄤˊ',
  行業: 'ㄏㄤˊ ㄧㄝˋ',
  數數: 'ㄕㄨˇ ㄕㄨˋ',
  數字: 'ㄕㄨˋ ㄗˋ',
  數量: 'ㄕㄨˋ ㄌㄧㄤˋ',
  數一數: 'ㄕㄨˇ ㄧ ㄕㄨˇ',
  重量: 'ㄓㄨㄥˋ ㄌㄧㄤˋ',
  測量: 'ㄘㄜˋ ㄌㄧㄤˊ',
  重新: 'ㄔㄨㄥˊ ㄒㄧㄣ',
  重複: 'ㄔㄨㄥˊ ㄈㄨˋ',
  重要: 'ㄓㄨㄥˋ ㄧㄠˋ',
  頭髮: 'ㄊㄡˊ ㄈㄚˇ',
  發現: 'ㄈㄚ ㄒㄧㄢˋ',
  角色: 'ㄐㄩㄝˊ ㄙㄜˋ',
  主角: 'ㄓㄨˇ ㄐㄩㄝˊ',
  因為: 'ㄧㄣ ㄨㄟˋ',
  成為: 'ㄔㄥˊ ㄨㄟˊ',
  行為: 'ㄒㄧㄥˊ ㄨㄟˊ',
  為什麼: 'ㄨㄟˋ ㄕㄣˊ ˙ㄇㄜ',
  什麼: 'ㄕㄣˊ ˙ㄇㄜ',
  和平: 'ㄏㄜˊ ㄆㄧㄥˊ',
  暖和: 'ㄋㄨㄢˇ ˙ㄏㄨㄛ',
  溫和: 'ㄨㄣ ㄏㄜˊ',
  便宜: 'ㄆㄧㄢˊ ㄧˊ',
  方便: 'ㄈㄤ ㄅㄧㄢˋ',
  種植: 'ㄓㄨㄥˋ ㄓˊ',
  播種: 'ㄅㄛˋ ㄓㄨㄥˇ',
  種子: 'ㄓㄨㄥˇ ˙ㄗ',
  孩子: 'ㄏㄞˊ ˙ㄗ',
  桌子: 'ㄓㄨㄛ ˙ㄗ',
  椅子: 'ㄧˇ ˙ㄗ',
  樣子: 'ㄧㄤˋ ˙ㄗ',
  日子: 'ㄖˋ ˙ㄗ',
  房子: 'ㄈㄤˊ ˙ㄗ',
  葉子: 'ㄧㄝˋ ˙ㄗ',
  果子: 'ㄍㄨㄛˇ ˙ㄗ',
  杯子: 'ㄅㄟ ˙ㄗ',
  盒子: 'ㄏㄜˊ ˙ㄗ',
  籃子: 'ㄌㄢˊ ˙ㄗ',
  句子: 'ㄐㄩˋ ˙ㄗ',
  時候: 'ㄕˊ ˙ㄏㄡ',
  朋友: 'ㄆㄥˊ ˙ㄧㄡ',
  東西: 'ㄉㄨㄥ ˙ㄒㄧ',
  衣服: 'ㄧ ˙ㄈㄨ',
  知識: 'ㄓ ㄕˋ',
  認識: 'ㄖㄣˋ ㄕˋ',
  老師: 'ㄌㄠˇ ㄕ',
  教室: 'ㄐㄧㄠˋ ㄕˋ',
  教導: 'ㄐㄧㄠˋ ㄉㄠˇ',
  教學: 'ㄐㄧㄠˋ ㄒㄩㄝˊ',
  教育: 'ㄐㄧㄠˋ ㄩˋ',
  教書: 'ㄐㄧㄠ ㄕㄨ',
  好看: 'ㄏㄠˇ ㄎㄢˋ',
  好奇: 'ㄏㄠˋ ㄑㄧˊ',
  愛好: 'ㄞˋ ㄏㄠˋ',
  運動: 'ㄩㄣˋ ㄉㄨㄥˋ',
  挑選: 'ㄊㄧㄠ ㄒㄩㄢˇ',
  挑戰: 'ㄊㄧㄠˇ ㄓㄢˋ',
  縫補: 'ㄈㄥˊ ㄅㄨˇ',
  裂縫: 'ㄌㄧㄝˋ ㄈㄥˋ',
  校對: 'ㄐㄧㄠˋ ㄉㄨㄟˋ',
  學校: 'ㄒㄩㄝˊ ㄒㄧㄠˋ',
  乾乾淨淨: 'ㄍㄢ ㄍㄢ ㄐㄧㄥˋ ㄐㄧㄥˋ',
  乾淨: 'ㄍㄢ ㄐㄧㄥˋ',
  乾燥: 'ㄍㄢ ㄗㄠˋ',
  星期: 'ㄒㄧㄥ ㄑㄧˊ',
  危險: 'ㄨㄟˊ ㄒㄧㄢˇ',
  垃圾: 'ㄌㄜˋ ㄙㄜˋ',
  牛仔褲: 'ㄋㄧㄡˊ ㄗㄞˇ ㄎㄨˋ',
  星期天: 'ㄒㄧㄥ ㄑㄧˊ ㄊㄧㄢ',
  星期日: 'ㄒㄧㄥ ㄑㄧˊ ㄖˋ',
  數學: 'ㄕㄨˋ ㄒㄩㄝˊ',
  分數: 'ㄈㄣ ㄕㄨˋ',
  幾分: 'ㄐㄧˇ ㄈㄣ',
  部分: 'ㄅㄨˋ ㄈㄣˋ',
  水分: 'ㄕㄨㄟˇ ㄈㄣˋ',
  養分: 'ㄧㄤˇ ㄈㄣˋ',
  成分: 'ㄔㄥˊ ㄈㄣˋ',
  歸還: 'ㄍㄨㄟ ㄏㄨㄢˊ',
  還是: 'ㄏㄞˊ ㄕˋ',
  還有: 'ㄏㄞˊ ㄧㄡˇ',
  供給: 'ㄍㄨㄥ ㄐㄧˇ',
  補給: 'ㄅㄨˇ ㄐㄧˇ',
  漂浮: 'ㄆㄧㄠ ㄈㄨˊ',
  漂亮: 'ㄆㄧㄠˋ ㄌㄧㄤˋ',
  轉動: 'ㄓㄨㄢˇ ㄉㄨㄥˋ',
  旋轉: 'ㄒㄩㄢˊ ㄓㄨㄢˇ',
  公轉: 'ㄍㄨㄥ ㄓㄨㄢˋ',
  自轉: 'ㄗˋ ㄓㄨㄢˋ',
  倒水: 'ㄉㄠˋ ㄕㄨㄟˇ',
  倒立: 'ㄉㄠˋ ㄌㄧˋ',
  跌倒: 'ㄉㄧㄝˊ ㄉㄠˇ',
  摔倒: 'ㄕㄨㄞ ㄉㄠˇ',
  空地: 'ㄎㄨㄥˋ ㄉㄧˋ',
  空氣: 'ㄎㄨㄥ ㄑㄧˋ',
  空間: 'ㄎㄨㄥ ㄐㄧㄢ',
  太空: 'ㄊㄞˋ ㄎㄨㄥ',
  時間: 'ㄕˊ ㄐㄧㄢ',
  中間: 'ㄓㄨㄥ ㄐㄧㄢ',
  應該: 'ㄧㄥ ㄍㄞ',
  反應: 'ㄈㄢˇ ㄧㄥˋ',
  回應: 'ㄏㄨㄟˊ ㄧㄥˋ',
  呼應: 'ㄏㄨ ㄧㄥˋ',
  適合: 'ㄕˋ ㄏㄜˊ',
  差不多: 'ㄔㄚ ㄅㄨˋ ㄉㄨㄛ',
  差別: 'ㄔㄚ ㄅㄧㄝˊ',
  差異: 'ㄔㄚ ㄧˋ',
  參加: 'ㄘㄢ ㄐㄧㄚ',
  參考: 'ㄘㄢ ㄎㄠˇ',
  困難: 'ㄎㄨㄣˋ ㄋㄢˊ',
  災難: 'ㄗㄞ ㄋㄢˋ',
  逃難: 'ㄊㄠˊ ㄋㄢˋ',
  放假: 'ㄈㄤˋ ㄐㄧㄚˋ',
  假日: 'ㄐㄧㄚˋ ㄖˋ',
  暑假: 'ㄕㄨˇ ㄐㄧㄚˋ',
  寒假: 'ㄏㄢˊ ㄐㄧㄚˋ',
  假如: 'ㄐㄧㄚˇ ㄖㄨˊ',
  彈鋼琴: 'ㄊㄢˊ ㄍㄤ ㄑㄧㄣˊ',
  彈簧: 'ㄊㄢˊ ㄏㄨㄤˊ',
  子彈: 'ㄗˇ ㄉㄢˋ',
  相處: 'ㄒㄧㄤ ㄔㄨˇ',
  處理: 'ㄔㄨˇ ㄌㄧˇ',
  到處: 'ㄉㄠˋ ㄔㄨˋ',
  好處: 'ㄏㄠˇ ㄔㄨˋ',
  處罰: 'ㄔㄨˇ ㄈㄚˊ',
  盡量: 'ㄐㄧㄣˋ ㄌㄧㄤˋ',
  打量: 'ㄉㄚˇ ㄌㄧㄤˊ',
  力量: 'ㄌㄧˋ ㄌㄧㄤˋ',
  熱量: 'ㄖㄜˋ ㄌㄧㄤˋ',
  電量: 'ㄉㄧㄢˋ ㄌㄧㄤˋ',
  水量: 'ㄕㄨㄟˇ ㄌㄧㄤˋ',
  高興: 'ㄍㄠ ㄒㄧㄥˋ',
  興趣: 'ㄒㄧㄥˋ ㄑㄩˋ',
  興奮: 'ㄒㄧㄥ ㄈㄣˋ',
  調配: 'ㄊㄧㄠˊ ㄆㄟˋ',
  調整: 'ㄊㄧㄠˊ ㄓㄥˇ',
  調查: 'ㄉㄧㄠˋ ㄔㄚˊ',
  語調: 'ㄩˇ ㄉㄧㄠˋ',
  聲調: 'ㄕㄥ ㄉㄧㄠˋ',
  溫度: 'ㄨㄣ ㄉㄨˋ',
  角度: 'ㄐㄧㄠˇ ㄉㄨˋ',
  速度: 'ㄙㄨˋ ㄉㄨˋ',
  寬度: 'ㄎㄨㄢ ㄉㄨˋ',
  高度: 'ㄍㄠ ㄉㄨˋ',
  歌曲: 'ㄍㄜ ㄑㄩˇ',
  彎曲: 'ㄨㄢ ㄑㄩ',
  曲線: 'ㄑㄩ ㄒㄧㄢˋ',
  血液: 'ㄒㄧㄝˇ ㄧㄝˋ',
  流血: 'ㄌㄧㄡˊ ㄒㄧㄝˇ',
  成熟: 'ㄔㄥˊ ㄕㄡˊ',
  熟悉: 'ㄕㄡˊ ㄒㄧ',
  煮熟: 'ㄓㄨˇ ㄕㄡˊ',
  背誦: 'ㄅㄟˋ ㄙㄨㄥˋ',
  背景: 'ㄅㄟˋ ㄐㄧㄥˇ',
  背後: 'ㄅㄟˋ ㄏㄡˋ',
  背書包: 'ㄅㄟ ㄕㄨ ㄅㄠ',
  背包: 'ㄅㄟ ㄅㄠ',
  得獎: 'ㄉㄜˊ ㄐㄧㄤˇ',
  記得: 'ㄐㄧˋ ˙ㄉㄜ',
  懂得: 'ㄉㄨㄥˇ ˙ㄉㄜ',
  值得: 'ㄓˊ ㄉㄜˊ',
  獲得: 'ㄏㄨㄛˋ ㄉㄜˊ',
  慢慢地: 'ㄇㄢˋ ㄇㄢˋ ˙ㄉㄜ',
  輕輕地: 'ㄑㄧㄥ ㄑㄧㄥ ˙ㄉㄜ',
  靜靜地: 'ㄐㄧㄥˋ ㄐㄧㄥˋ ˙ㄉㄜ',
  仔細地: 'ㄗˇ ㄒㄧˋ ˙ㄉㄜ',
  安全地: 'ㄢ ㄑㄩㄢˊ ˙ㄉㄜ',
  開心地: 'ㄎㄞ ㄒㄧㄣ ˙ㄉㄜ',
  努力地: 'ㄋㄨˇ ㄌㄧˋ ˙ㄉㄜ',
  大聲地: 'ㄉㄚˋ ㄕㄥ ˙ㄉㄜ',
  用力地: 'ㄩㄥˋ ㄌㄧˋ ˙ㄉㄜ',
  快樂地: 'ㄎㄨㄞˋ ㄌㄜˋ ˙ㄉㄜ',
  地球: 'ㄉㄧˋ ㄑㄧㄡˊ',
  地方: 'ㄉㄧˋ ㄈㄤ',
  地面: 'ㄉㄧˋ ㄇㄧㄢˋ',
  地圖: 'ㄉㄧˋ ㄊㄨˊ',
  土地: 'ㄊㄨˇ ㄉㄧˋ',
  原地: 'ㄩㄢˊ ㄉㄧˋ',
  草地: 'ㄘㄠˇ ㄉㄧˋ',
  山地: 'ㄕㄢ ㄉㄧˋ',
  田地: 'ㄊㄧㄢˊ ㄉㄧˋ',
  農地: 'ㄋㄨㄥˊ ㄉㄧˋ',
  各地: 'ㄍㄜˋ ㄉㄧˋ',
  當地: 'ㄉㄤ ㄉㄧˋ',
  在地: 'ㄗㄞˋ ㄉㄧˋ',
  外地: 'ㄨㄞˋ ㄉㄧˋ',
  一個: 'ㄧ ˙ㄍㄜ',
  這個: 'ㄓㄜˋ ˙ㄍㄜ',
  那個: 'ㄋㄚˋ ˙ㄍㄜ',
  哪個: 'ㄋㄚˇ ˙ㄍㄜ',
  每個: 'ㄇㄟˇ ˙ㄍㄜ',
  幾個: 'ㄐㄧˇ ˙ㄍㄜ',
  沒有: 'ㄇㄟˊ ㄧㄡˇ',
  知道: 'ㄓ ㄉㄠˋ',
  看見: 'ㄎㄢˋ ㄐㄧㄢˋ',
  喜歡: 'ㄒㄧˇ ㄏㄨㄢ',
  起來: 'ㄑㄧˇ ˙ㄌㄞ',
  出來: 'ㄔㄨ ˙ㄌㄞ',
  進來: 'ㄐㄧㄣˋ ˙ㄌㄞ',
  下來: 'ㄒㄧㄚˋ ˙ㄌㄞ',
  上來: 'ㄕㄤˋ ˙ㄌㄞ',
  回來: 'ㄏㄨㄟˊ ˙ㄌㄞ',
  過去: 'ㄍㄨㄛˋ ㄑㄩˋ',
  一樣: 'ㄧ ㄧㄤˋ',
  一起: 'ㄧ ㄑㄧˇ',
  一下: 'ㄧ ㄒㄧㄚˋ',
  數一數: 'ㄕㄨˇ ㄧ ㄕㄨˇ',
  數數看: 'ㄕㄨˇ ㄕㄨˇ ㄎㄢˋ',
  點著數: 'ㄉㄧㄢˇ ˙ㄓㄜ ㄕㄨˇ',
  接著數: 'ㄐㄧㄝ ˙ㄓㄜ ㄕㄨˇ',
  倒著數: 'ㄉㄠˋ ˙ㄓㄜ ㄕㄨˇ',
  順著數: 'ㄕㄨㄣˋ ˙ㄓㄜ ㄕㄨˇ',
  指著數: 'ㄓˇ ˙ㄓㄜ ㄕㄨˇ',
  排著數: 'ㄆㄞˊ ˙ㄓㄜ ㄕㄨˇ',
  點著火: 'ㄉㄧㄢˇ ㄓㄠˊ ㄏㄨㄛˇ',
  點著地: 'ㄉㄧㄢˇ ˙ㄓㄜ ㄉㄧˋ',
  著地: 'ㄓㄨㄛˊ ㄉㄧˋ',
  姊姊: 'ㄐㄧㄝˇ ˙ㄐㄧㄝ',
  鋸子: 'ㄐㄩˋ ˙ㄗ',
  教練: 'ㄐㄧㄠˋ ㄌㄧㄢˋ',
  拉長: 'ㄌㄚ ㄔㄤˊ',
  一不小心: 'ㄧ ㄅㄨˋ ㄒㄧㄠˇ ㄒㄧㄣ',
  長得: 'ㄓㄤˇ ˙ㄉㄜ',
  種在: 'ㄓㄨㄥˋ ㄗㄞˋ',
  針線: 'ㄓㄣ ㄒㄧㄢˋ',
  不給: 'ㄅㄨˋ ㄍㄟˇ',
  不熟: 'ㄅㄨˋ ㄕㄡˊ',
  一聽: 'ㄧ ㄊㄧㄥ',
  不悶: 'ㄅㄨˋ ㄇㄣ',
  上分: 'ㄕㄤˋ ㄈㄣ',
  中的: 'ㄓㄨㄥ ˙ㄉㄜ',
};

const FORCE_KEEP_PHRASES = new Set(['點著地', '拉長']);

const BLOCKED_AUTO_PHRASES = new Set([
  '上知',
  '上都',
  '下都',
  '一和',
  '了清',
  '不和',
  '乾和',
  '中和',
  '一朝',
  '上聲',
  '下乘',
  '不著',
  '高個',
  '大都',
  '好的',
  '是的',
  '來的',
  '去的',
  '點著',
  '著數',
  '摸著',
  '刮著',
  '地著',
  '著人',
  '著水',
  '著衣',
  '著風',
  '著花',
  '著身',
  '著題',
  '著腳',
  '著雨',
  '著緊',
  '著用',
  '泡泡',
  '它們',
  '的是',
  '義分',
  '個數',
  '天都',
  '和同',
  '看起來',
  '穿著',
  '都會',
  '元和',
  '暖暖',
  '和一',
  '公車',
  '著眼',
  '比比',
  '大汗',
  '乾乾',
  '姊妹',
  '落下',
  '著書',
  '沒人',
  '重重',
  '間有',
  '多重',
  '玩法',
  '和好',
  '把玩',
  '處室',
  '當天',
  '音和',
  '和風',
  '著手',
  '在教',
  '回教',
  '出教',
  '理教',
  '外教',
  '幫教',
  '正教',
  '便教',
  '新教',
  '直教',
  '說教',
  '助教',
  '見教',
  '入教',
  '好口',
  '口號',
  '上當',
  '玩世',
  '沒水',
  '那樣',
  '那些',
  '那裡',
  '等分',
  '倒流',
  '和數',
  '水都',
  '定都',
  '黏著',
  '手作',
  '口吃',
  '彩調',
  '間或',
  '話把',
  '相比',
  '首都',
  '小相',
  '和聲',
  '中用',
  '要買',
  '便便',
  '要時',
  '沒收',
  '臭味',
  '玩好',
  '的決',
  '端的',
  '著筆',
  '樂歌',
  '樂和',
  '看門',
  '都保',
  '和厚',
  '相禮',
  '四行',
  '落了',
  '看更',
  '和番',
  '明了',
  '個頭',
  '和頭',
  '有奇',
  '更張',
  '與會',
  '為害',
  '個樣',
  '著作',
  '種生',
  '和合',
  '前和',
  '家什',
  '為學',
  '處長',
  '甸甸',
  '見在',
  '平和',
  '要結',
  '陽和',
  '外行',
  '牙行',
  '淺淺',
  '色調',
  '校書',
  '養和',
  '慢調',
  '傳車',
  '和韻',
  '標的',
  '安和',
  '相和',
  '噴香',
  '和親',
  '著想',
  '了無',
  '中聽',
  '私處',
  '怎麼著',
  '好動',
  '比肩',
  '了事',
  '和音',
  '著實',
  '面分',
  '都大',
  '和買',
  '車騎',
  '言和',
  '和衣',
  '沒地',
  '部從',
  '的當',
  '同行',
  '呱呱',
  '說客',
  '看中',
  '步調',
  '角立',
  '和易',
  '角角',
  '拔都',
  '破的',
  '個體',
  '槍把',
  '種因',
  '火箭彈',
  '花都',
  '縮手',
  '有分',
  '倒坐',
  '著落',
  '安分',
  '張說',
  '和氣',
  '易傳',
  '將帶',
  '天樂',
  '更深',
  '更端',
  '卻少',
  '在行',
  '道長',
  '定相',
  '筆調',
  '格調',
  '著重',
  '和文',
  '為生',
  '準的',
  '個展',
  '車行',
  '正經',
  '地道',
  '位分',
  '情分',
  '利落',
  '沒得',
  '大家長',
  '五百',
  '家傳',
  '色長',
  '的實',
  '看風',
  '慢散',
  '中看',
  '天和',
  '個把',
  '個事',
  '教會',
  '力把',
  '學說',
  '起開',
  '家當',
  '會得',
  '官客',
  '氣量',
  '看上',
  '過天',
  '來往',
  '道分',
  '把把',
  '節下',
  '天道',
  '怕是',
  '出跳',
  '孩子頭',
  '段頭',
  '保保',
  '生意',
  '急煞',
  '下頭',
  '上邊',
  '火燒',
  '合同',
  '小月',
  '替換',
  '因果關係',
  '見證',
  '花費',
  '接手',
  '管教',
  '炒菜',
  '鋪排',
  '言語',
  '撲克',
  '玉米',
  '去年',
  '找尋',
  '趕到',
  '告示',
  '花掉',
  '保住',
  '體諒',
  '心願',
  '管家',
]);

function walkJson(dir, out = []) {
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, ent.name);
    if (ent.isDirectory()) walkJson(full, out);
    else if (ent.name.endsWith('.json')) out.push(full);
  }
  return out;
}

// 1. Collect corpus chars and 2-4 char n-grams strictly from G1-G6 packs & lessons
const corpusChars = new Set();
const g12Chars = new Set();
const corpusPhrases = new Set();

function indexText(text, isG12) {
  if (typeof text !== 'string' || !text) return;
  for (const ch of text) {
    if (CJK_RE.test(ch)) {
      corpusChars.add(ch);
      if (isG12) g12Chars.add(ch);
    }
  }
  const runs = text.match(CJK_RUN_RE);
  if (!runs) return;
  for (const run of runs) {
    if (!isG12) continue; // Keep phrase table ultra-focused on G1-G2 elementary texts
    const maxLen = Math.min(4, run.length);
    for (let len = 2; len <= maxLen; len++) {
      for (let i = 0; i <= run.length - len; i++) {
        corpusPhrases.add(run.slice(i, i + len));
      }
    }
  }
}

for (const file of walkJson(PACKS_DIR)) {
  const isG12 = /\/g[12]\//.test(file);
  const data = JSON.parse(fs.readFileSync(file, 'utf8'));
  for (const st of data.stages || []) {
    if (isG12) indexText(st.title, true);
    for (const q of st.questions || []) {
      indexText(q.prompt, isG12);
      indexText(q.passage, isG12);
      for (const opt of q.options || []) indexText(opt, isG12);
    }
  }
}

for (const file of walkJson(LESSONS_DIR)) {
  const isG12 = /\/g[12]\//.test(file);
  const data = JSON.parse(fs.readFileSync(file, 'utf8'));
  for (const lesson of data.lessons || []) {
    for (const sc of lesson.scenes || []) {
      indexText(sc.title, isG12);
      indexText(sc.narrationText, isG12);
      indexText(sc.analogyAnchor, isG12);
      for (const ch of sc.cognitiveChunks || []) indexText(ch, isG12);
      const warmups = Array.isArray(sc.warmupChecks)
        ? sc.warmupChecks
        : sc.warmupCheck
          ? [sc.warmupCheck]
          : [];
      for (const w of warmups) {
        indexText(w.prompt, isG12);
        for (const opt of w.options || []) indexText(opt, isG12);
      }
    }
  }
}

// 2. Clean MOE bopomofo string
function normalizeSyllable(raw) {
  let s = raw.trim();
  if (!s) return null;
  // Move trailing neutral tone to leading ˙
  if (s.endsWith('˙') && !s.startsWith('˙')) {
    s = `˙${s.slice(0, -1)}`;
  }
  if (!/^(?:˙[\u3105-\u3129]+|[\u3105-\u3129]+[ˊˇˋ]?)$/.test(s)) {
    return null;
  }
  return s;
}

function cleanBopomofo(raw) {
  if (typeof raw !== 'string') return null;
  let s = raw.trim();
  // Strip MOE labels like (語音), (讀音), (又音), （一）, etc.
  s = s.replace(/[（(][^）)]*[）)]/g, ' ');
  s = s.replace(/[　\s]+/g, ' ').trim();
  // Reject erhua suffix merging issues or empty
  if (!s) return null;
  const parts = s.split(' ').map(normalizeSyllable);
  if (parts.some((p) => !p)) return null;
  return parts.join(' ');
}

function pickBestHeteronym(heteronyms) {
  if (!Array.isArray(heteronyms) || heteronyms.length === 0) return null;
  const candidates = [];
  for (const h of heteronyms) {
    if (!h || typeof h.bopomofo !== 'string') continue;
    const raw = h.bopomofo;
    const cleaned = cleanBopomofo(raw);
    if (!cleaned) continue;
    const isVariant = /又音|舊讀|讀音/.test(raw) && !/語音/.test(raw);
    const isSpoken = /語音/.test(raw);
    const hasDefs = Array.isArray(h.definitions) ? h.definitions.length : 0;
    candidates.push({ cleaned, isSpoken, isVariant, hasDefs });
  }
  if (!candidates.length) return null;
  // Prefer spoken (語音), avoid variant (又音/讀音), then most definitions
  candidates.sort((a, b) => {
    if (a.isSpoken !== b.isSpoken) return a.isSpoken ? -1 : 1;
    if (a.isVariant !== b.isVariant) return a.isVariant ? 1 : -1;
    return b.hasDefs - a.hasDefs;
  });
  return candidates[0].cleaned;
}

// 3. Load and index dict-revised.json
console.log(`Loading MOE dictionary from ${dictPath}...`);
const rawDict = JSON.parse(fs.readFileSync(dictPath, 'utf8'));
console.log(`Loaded ${rawDict.length} MOE entries.`);

const charMap = new Map();
const phraseRawMap = new Map();

for (const entry of rawDict) {
  const title = typeof entry.title === 'string' ? entry.title.trim() : '';
  if (!title) continue;
  if (title.length === 1 && corpusChars.has(title)) {
    const bp = pickBestHeteronym(entry.heteronyms);
    if (bp && !bp.includes(' ')) {
      charMap.set(title, bp);
    }
  } else if (title.length >= 2 && title.length <= 4 && corpusPhrases.has(title)) {
    const bp = pickBestHeteronym(entry.heteronyms);
    if (!bp) continue;
    const syllables = bp.split(' ');
    if (syllables.length !== title.length) continue;
    phraseRawMap.set(title, bp);
  }
}

// Overlay curated single-character elementary defaults
const chars = {};
for (const ch of [...corpusChars].sort()) {
  if (COMMON_SINGLE_CHAR_OVERRIDES[ch]) {
    chars[ch] = COMMON_SINGLE_CHAR_OVERRIDES[ch];
  } else if (charMap.has(ch)) {
    chars[ch] = charMap.get(ch);
  }
}

// Keep ONLY heteronym phrases where at least one syllable differs from default chars[c]
const phrases = {};
for (const [word, bp] of phraseRawMap.entries()) {
  if (BLOCKED_AUTO_PHRASES.has(word)) continue;
  const syllables = bp.split(' ');
  const differs = [...word].some((c, i) => chars[c] !== syllables[i]);
  if (differs) {
    phrases[word] = bp;
  }
}

// Overlay curated Taiwan elementary heteronym phrases (always included if syllables match)
for (const [word, bp] of Object.entries(COMMON_PHRASE_OVERRIDES)) {
  const syllables = bp.split(' ');
  if (syllables.length !== [...word].length) {
    throw new Error(`Invalid override length for ${word}: ${bp}`);
  }
  const differs = [...word].some((c, i) => chars[c] !== syllables[i]);
  if (differs || FORCE_KEEP_PHRASES.has(word)) {
    phrases[word] = bp;
  } else if (phrases[word]) {
    // Ensure MOE variant doesn't override our explicit default agreement
    delete phrases[word];
  }
}

// Sort phrase keys for stable git diff
const sortedPhrases = {};
for (const k of Object.keys(phrases).sort()) {
  sortedPhrases[k] = phrases[k];
}

const out = { chars, phrases: sortedPhrases };
fs.writeFileSync(OUT_FILE, JSON.stringify(out), 'utf8');

const sizeBytes = fs.statSync(OUT_FILE).size;
const g12Covered = [...g12Chars].filter((c) => Boolean(chars[c])).length;
const allCovered = [...corpusChars].filter((c) => Boolean(chars[c])).length;
console.log(
  `Wrote ${OUT_FILE}: ${(sizeBytes / 1024).toFixed(1)} KB | ` +
    `chars=${Object.keys(chars).length}/${corpusChars.size} (${((allCovered / corpusChars.size) * 100).toFixed(2)}%) | ` +
    `G1-G2 chars=${g12Covered}/${g12Chars.size} (${((g12Covered / g12Chars.size) * 100).toFixed(2)}%) | ` +
    `heteronym phrases=${Object.keys(sortedPhrases).length}`,
);

const g12Missing = [...g12Chars].filter((c) => !chars[c]);
if (g12Missing.length > 0) {
  console.log('G1-G2 missing chars:', g12Missing.join(''));
}
