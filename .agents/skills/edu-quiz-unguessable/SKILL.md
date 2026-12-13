---
name: edu-quiz-unguessable
description: >-
  Use this skill when auditing, rewriting, or authoring elementary school quiz
  questions in edu-quiz-play to eliminate guessable patterns (length bias,
  moral-binary villain distractors, absurd jokes, unique formatting/brackets,
  pre-answer TTS speech leaks, prompt/hint spoilers, or fixed option order).
  Enforces a closed-loop workflow from automated detection and subject-specific
  misconception rewriting to blind-guess KPI and build verification.
---

# EduQuiz Play — 防猜題命題與干擾項重塑指引（Anti-Guessing Skill）

本 skill 定義 `edu-quiz-play` 的**「防猜題（Unguessable）」完整閉環工作流**，確保學生必須真正理解題意與單元觀念才能答對，無法靠「挑最長、挑最乖、聽語音、看提示、背位置」猜中答案。

所有修改均須同時遵守根目錄 [AGENTS.md](../../../AGENTS.md) 之紅線規範。

---

## 1. 量化驗收標準（Definition of Done / KPI）

| 指標 | 目標門檻 | 驗證方式 |
| --- | ---: | --- |
| **全題庫不看題幹盲猜正確率** | **≤ 28.0%**（貼近 25% 隨機基準） | `node scripts/audit-distractor-quality.mjs --report --blind-guess` |
| **單一科目最高盲猜正確率** | **全 12 科皆 ≤ 30.0%** | 同上分科統計表 |
| **P0 語音朗讀洩題（`F6`）** | **0 題** | `node scripts/audit-distractor-quality.mjs --strict-p0` |
| **P0 提示／題幹直接劇透（`F7`/`F8`）** | **0 題** | 同上 |
| **P0 題幹截斷標題（`F9`：` · 」`）** | **0 題** | 同上 |
| **三大作答模式初次載入洗牌** | **3 / 3 模式 100% 啟用** | `BattleArena`、`MockExamArena`、`duoQuestionLoader` 單元測試 |
| **既有題目 `id` 保護** | **0 筆異動** | `git diff src/data/curriculum/packs/ \| rg '^[+-]\s*"id":' \| wc -l` |
| **反補字與全站建置驗證** | **0 錯誤** | `npm run build`（未帶 `VITE_BASE_PATH`） |

---

## 2. 防猜題 10 大鐵律（Anti-Guessing Rules）

凡新增或重寫靜態題庫（`src/data/curriculum/packs/`）與微課程暖身題（`src/data/curriculum/lessons/`），**嚴格遵守**：

1. **字數對齊（`F1_LENGTH_RATIO`）**：非數學題四個選項字數差控制在 **±30%** 內，正解字數不得 ≥ 錯選項平均 1.4 倍且差 ≥ 6 字。
2. **嚴禁機械式干擾項補字**：**絕對禁止**在錯選項尾端附加通用灌水詞（會觸發 `scripts/verify-question-accuracy.mjs` 反補字 CI 攔截）；平衡長度必須靠**精簡正解（將補充移入 `explanation`）**或**改寫具真實情境的迷思干擾項**。
3. **語氣對等（`F2_TONE_ASYMMETRY`）**：四個選項皆採中性、合理口吻；禁止「一個正向好行為＋三個明顯壞行為／負面極端詞（永遠不、完全沒、故意、嘲笑、打同學、亂丟）」。
4. **結構一致（`F3_STRUCTURAL_UNIQUE`）**：括號補充 `（…）`、破折號定義 `──`、雙頓號列舉不得只出現於正解；詳解歸詳解、選項歸選項。
5. **零荒謬搞笑項（`F4_ABSURD_DISTRACTOR`）**：嚴禁卡通式或反常識選項（如「飛去月球、外星人、南極買冰塊、問路邊野貓、360 度翻滾」）。
6. **格式對齊（`F5_FORMAT_MISMATCH`）**：四選項的字元組合（純中文／英數混排／書名號／單位／標點）須一致，不可僅正解帶英文對照或拼音。
7. **語音防洩題（`F6_SPEECH_LEAK`）**：
   - 非聽力題（中翻英、詞彙填空、數學概念）**禁止**將正解原字放入作答前播放的 `speechText`；示範發音改放 `answerSpeechText`（僅於作答後解析區播放），`speechText` 同步題幹 `prompt`。
   - 僅真正聽力辨音題才標記 `isListeningQuestion: true` 並於作答前播放 `speechText`。
8. **提示防劇透（`F7_HINT_LEAK`）**：`hint` 不得出現正解原字或「A 還是 B？」二選一直指答案；前端 `workedExample.ts` 之 `level1` 與 `level3` 皆須套用 `maskAnswerInText()` 雙重防護。
9. **題幹防劇透與完整標題（`F8_PROMPT_LEAK` / `F9_TRUNCATED_TITLE`）**：題幹不得直接印出正解詞彙（成語題改用白話釋義），且不得殘留截斷單元標題（如 ` · 」`）。
10. **語意完整、ID 不變、正體中文（`F10_TRUNCATED_ANSWER`）**：精簡正解時不得截斷題幹要求的雙條件／關鍵步驟；嚴禁更動既有 `id`；一律使用臺灣正體中文。

---

## 3. 完整閉環執行流程（SOP）

### Step 1：偵測定位（Detect）
```bash
node scripts/audit-distractor-quality.mjs --report --blind-guess
```
依輸出報表確認：
- 目前全站與各科盲猜正確率。
- `P0_CRITICAL` 清單（`F6`/`F7`/`F8`/`F9`/`F10` 與多重漏洞題）。
- `P1_HIGH` 清單（高風險科目之語氣不對稱、結構獨佔、字數偏長題）。

### Step 2：依優先序與分波策略重寫（Rewrite）
載入並參考 [`references/subject-distractor-patterns.md`](references/subject-distractor-patterns.md) 中的 **12 科干擾項迷思模式、好壞範例與標準改寫 Prompt**，依以下順序推進：

1. **P0 優先清空**：
   - 標題截斷（`F9`）與題幹／提示字面劇透（`F8`/`F7`）。
   - 語音欄位遷移（`F6`：`speechText` → `answerSpeechText`，純聽力題標記 `isListeningQuestion: true`）。
   - 截斷正解修復（`F10`）與多重漏洞題（命中 ≥ 2 項）重寫。
2. **P1 分三波推進**：
   - **Wave 1（極高風險）**：社會、客語、閩南語。
   - **Wave 2（道德二元重災區）**：健體、生活、綜合活動、藝文。
   - **Wave 3（知識迷思深化）**：自然、資訊、國語、英語。

### Step 3：欄位與紅線保護檢查（Protect）
每批修改完畢後，立即確認：
- 每個重寫題的 `id` 與原檔完全一致。
- `answerIndex` 對應正確選項且在各關卡中分佈均勻（0–3）。
- `prompt` 異動時同步更新 `speechText`；示範發音置於 `answerSpeechText`。
- 補移的說明文字已妥善整合進 `explanation`（無殘留重複括號）。

### Step 4：盲猜 KPI 與全套建置驗證（Verify）
```bash
# 1. 確認零題目 ID 異動
git diff src/data/curriculum/packs/ | rg '^[+-]\s*"id":' | wc -l

# 2. 複測防猜規則與盲猜正確率
node scripts/audit-distractor-quality.mjs --report --blind-guess

# 3. 執行全套 12+ 階段建置驗證（含反補字、簡體字、114 出題器壓測、Vitest、tsc、vite build）
npm run build
```

---

## 4. 配套資源

- **12 科干擾項迷思策略、好壞對照範例與批次改寫 Prompt**：[`references/subject-distractor-patterns.md`](references/subject-distractor-patterns.md)
- **自動化防猜守門腳本**：`scripts/audit-distractor-quality.mjs`（若專案尚未建立，請先依 Sprint 2 規格建置）
- **引擎端洗牌與遮罩元件**：`src/components/BattleArena.tsx`、`src/components/MockExamArena.tsx`、`src/components/duo/duoQuestionLoader.ts`、`src/utils/workedExample.ts`
