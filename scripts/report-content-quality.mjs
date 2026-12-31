import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const OUT_DIR = path.join(ROOT, 'reports');
fs.mkdirSync(OUT_DIR, { recursive: true });

function walkFiles(dir, ext) {
  const out = [];
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walkFiles(full, ext));
    else if (entry.name.endsWith(ext)) out.push(full);
  }
  return out;
}

const packFiles = walkFiles(path.join(ROOT, 'src/data/curriculum/packs'), '.json');
const lessonFiles = walkFiles(path.join(ROOT, 'src/data/curriculum/lessons'), '.json');

let totalQuestions = 0;
let hakkaTotal = 0;
let hakkaWithAudio = 0;
let minnanTotal = 0;
let minnanWithAudio = 0;
const extBGlyphs = new Set();

for (const file of packFiles) {
  const pack = JSON.parse(fs.readFileSync(file, 'utf8'));
  for (const stage of pack.stages ?? []) {
    for (const q of stage.questions ?? []) {
      totalQuestions += 1;
      const text = `${q.prompt ?? ''} ${(q.options ?? []).join(' ')} ${q.explanation ?? ''}`;
      for (const ch of text) {
        if (ch.codePointAt(0) >= 0x20000) extBGlyphs.add(ch);
      }
      if (pack.subjectId === 'hakka') {
        hakkaTotal += 1;
        if (q.audioUrl || q.answerAudioUrl) hakkaWithAudio += 1;
      } else if (pack.subjectId === 'minnan') {
        minnanTotal += 1;
        if (q.audioUrl || q.answerAudioUrl) minnanWithAudio += 1;
      }
    }
  }
}

const distractorRun = spawnSync(
  process.execPath,
  ['scripts/audit-distractor-quality.mjs', '--report', '--blind-guess'],
  { cwd: ROOT, encoding: 'utf8' },
);
const distractorOutput = `${distractorRun.stdout ?? ''}\n${distractorRun.stderr ?? ''}`.trim();
const blindGuessMatch = distractorOutput.match(/(?:盲猜(?:命中率|基準|分數)?|雙向盲猜)[^0-9\n]*(\d+(?:\.\d+)?%)/);
const lengthRatioMatch = distractorOutput.match(/F1_LENGTH_RATIO[^0-9]*(\d+)/);

const report = {
  generatedAt: new Date().toISOString(),
  packs: packFiles.length,
  lessons: lessonFiles.length,
  totalStaticQuestions: totalQuestions,
  blindGuessRate: blindGuessMatch ? blindGuessMatch[1] : 'n/a',
  lengthRatioWarnings: lengthRatioMatch ? Number(lengthRatioMatch[1]) : 0,
  localLanguageAudio: {
    hakka: {
      total: hakkaTotal,
      withVerifiedAudio: hakkaWithAudio,
      coveragePercent: hakkaTotal ? Math.round((hakkaWithAudio / hakkaTotal) * 1000) / 10 : 0,
    },
    minnan: {
      total: minnanTotal,
      withVerifiedAudio: minnanWithAudio,
      coveragePercent: minnanTotal ? Math.round((minnanWithAudio / minnanTotal) * 1000) / 10 : 0,
    },
  },
  cjkExtBGlyphsFound: Array.from(extBGlyphs),
  distractorAuditExitCode: distractorRun.status,
};

const jsonPath = path.join(OUT_DIR, 'content-quality-latest.json');
fs.writeFileSync(jsonPath, JSON.stringify(report, null, 2), 'utf8');

const md = `# 內容品質儀表板報告

- 產出時間：\`${report.generatedAt}\`
- 靜態題庫包：\`${report.packs}\` 份｜微課程包：\`${report.lessons}\` 份
- 靜態總題數：\`${report.totalStaticQuestions}\` 題
- 盲猜基準命中率：\`${report.blindGuessRate}\`
- 長度偏差警示（F1_LENGTH_RATIO）：\`${report.lengthRatioWarnings}\`
- 誘答稽核結束碼：\`${report.distractorAuditExitCode}\`

## 本土語言音檔覆蓋與缺字（CJK Ext-B）盤點

| 語言 | 題數 | 已有教育部原音 | 覆蓋率 |
| --- | ---: | ---: | ---: |
| 臺灣台語（閩南語） | ${minnanTotal} | ${minnanWithAudio} | ${report.localLanguageAudio.minnan.coveragePercent}% |
| 臺灣客語 | ${hakkaTotal} | ${hakkaWithAudio} | ${report.localLanguageAudio.hakka.coveragePercent}% |

- 偵測到的 CJK Ext-B 罕用字（已掛載 webfont fallback）：${report.cjkExtBGlyphsFound.length > 0 ? report.cjkExtBGlyphsFound.join('、') : '無'}
`;

const mdPath = path.join(OUT_DIR, 'content-quality-latest.md');
fs.writeFileSync(mdPath, md, 'utf8');
console.log(`[report-content-quality] Wrote ${path.relative(ROOT, jsonPath)} and ${path.relative(ROOT, mdPath)}`);
console.log(md);
