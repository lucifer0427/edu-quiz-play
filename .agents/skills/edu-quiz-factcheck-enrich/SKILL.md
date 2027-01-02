---
name: edu-quiz-factcheck-enrich
description: >-
  Use this skill when fact-checking elementary school quiz content, micro-lessons,
  Papermorph interactive explainers, study-note overrides, or dynamic math generators
  across all 12 subjects in edu-quiz-play, and when enriching pedagogical explanations,
  analogies, glossary entries, and misconception contrasts. Enforces Taiwan official
  source verification, structured factcheck logs, age-appropriate plain-language
  enrichment, speechText sync, and zero guessing.
---

# EduQuiz Play — 事實查核與補充說明強化指引（Fact-Check & Enrich）

本 skill 專門填補 [`curriculum-content-collector`](../curriculum-content-collector/SKILL.md)（課綱目次與選書來源蒐集）與 [`edu-quiz-content-qa`](../edu-quiz-content-qa/SKILL.md)（標點閉合、破字疊詞與 UI 非同步檢驗）之間的核心缺口：**針對既有與新增的教學內容進行「外部權威事實查核」＋「國小適齡補充說明強化」**，並留存可稽核的查核紀錄。

## 1. 適用範圍（全 12 科 × 五大內容層）

- **適用學科**：國語文（`mandarin`）、數學（`math`）、英語（`english`）、生活（`life`）、自然科學（`science`）、社會（`social`）、藝術（`arts`）、健康與體育（`health-pe`）、綜合活動（`integrative`）、資訊／電腦（`computer`）、臺灣台語（`minnan`）、臺灣客語（`hakka`）。
- **納管內容層**：
  1. 靜態題庫包：`src/data/curriculum/packs/`（題幹、選項、`explanation`、`hint`、`distractorNotes`、`speechText`）
  2. 微課程：`src/data/curriculum/lessons/`（`narrationText`、`cognitiveChunks`、`analogyAnchor`、`workedExampleData`、`warmupChecks`、`glossary`）
  3. 互動解說：`public/papermorph/`（SVG 標註與數值、熱點數量與解說文字、檢查點回饋）
  4. 重點整理覆寫檔：`src/data/curriculum/study-notes-overrides/`（嚴禁手改生成檔 `study-notes/*.json`）
  5. 動態數學出題器：`src/utils/generators/`（公式正確性、邊界條件與詳解一致）

## 2. 事實查核核心鐵律（Evidence-First, Zero Guessing）

1. **最低佐證門檻（Source Verification Gate）**：
   - **`tier1`（權威一手官方來源）**：**1 筆**有效 `tier1` 來源即成立（詳見 [authority-sources-tw.md](./references/authority-sources-tw.md)）。
   - **`tier2`（獨立輔助權威來源）**：若無 `tier1`，必須有 **至少 2 筆獨立 `tier2` 來源**交叉印證。
   - **`tier3`（禁止作為事實）**：模型先驗記憶、未標出處部落格、論壇問答、內容農場與 AI 摘要一律禁用。
2. **衝突與缺口透明化**：
   - 遇來源互相衝突、說法分歧（如部首歸屬 vs. 左側偏旁、不同年度政策數值）、或查無可靠來源時，**嚴禁硬猜**，一律在查核紀錄標記 `"status": "disputed"` 或 `"unverified"`，暫停修改原內容並向使用者回報決策。
3. **跨來源一致性與內部一致性雙重核對**：
   - 外部核對：年代、人物、事件因果、科學定義／數值、教育部標準字音／字形／部首／多音字／成語、數學課綱階段與公式、英語拼字與文法、本土語用字與音標。
   - 內部核對：跨拍數值一致（如第 1 拍 `4月:25` vs 第 2 拍 `4月:26`）、標題數量詞與熱點數一致（如「六大器官」不可僅 4 個熱點）、題幹與詳解／選項算式完全相符。
4. **強制留存結構化查核紀錄**：
   - 每次執行查核或高風險修正，必須依 [schema.md](./references/schema.md) 寫入或更新：
     `content/factcheck-logs/<academic_year>-s<semester>/g<grade>/<subject>.json`
   - 並執行 `npm run validate:factcheck` 驗證格式、來源層級門檻、URL、著作權截錄長度與無本機絕對路徑。

## 3. 補充說明強化四大標準

詳見各科寫作範本 [enrichment-templates.md](./references/enrichment-templates.md)：

1. **兩段式白話轉譯 ＋ 小辭典（`glossary`）**：
   - 抽象或課綱專業名詞一律採用：**`生活畫面／動作比喻` → `這叫做「正式名詞」`**。
   - 搭配 `15–25` 字白話 `glossary` 解釋（例：`趨勢：像坐雲霄飛車一樣，看出數據往上升、往下降或平平的。`）。
2. **年級適齡字數上限與單一結論**：
   - 單段解說建議上限：低年級（1–2 年級）**≤ 40 字**、中年級（3–4 年級）**≤ 55 字**、高年級（5–6 年級）**≤ 75 字**。
   - 每拍收斂出單一「一句話記住」結論（**≤ 30 字**），杜絕多條淺藍／淺黃說明重複堆疊。
3. **強制補充常見迷思避錯對比（銜接「幫小智抓錯」）**：
   - 每組重點概念或易混淆知識（如形近字偏旁 vs. 辭典部首、折線圖最高點 vs. 最大差值）須提供明確 `commonErrorContrast` 或迷思提醒，說明「為什麼容易錯」與「下次怎麼一眼分辨」。
4. **同步更新與在地化紅線**：
   - 修改題幹或選項時，**必須同步更新 `speechText`、`distractorNotes`** 與相關微課程文字。
   - 全站一律使用**臺灣正體中文**（0 簡體字）；語音文字須濾除注音符號（`ㄅ-ㄩˊˇˋ˙`）；第 4 拍測驗或題幹中嚴禁提前洩漏答案關鍵字。

## 4. 著作權與第三方授權紅線（銜接 `edu-quiz-copyright`）

- 查核紀錄中的 `verbatim_excerpt` 僅限擷取事實、辭條定義、課綱指標等資訊，**單筆嚴格 ≤ 250 字元**。
- **嚴禁抄錄**受保護之教科書課文段落、出版社習作、參考書口訣、插圖或學校段考原題。
- 教育部《臺灣台語常用詞辭典》、《臺灣客語辭典》、《重編國語辭典修訂本》均採 **CC BY-ND 3.0 TW**：可用於核對事實並以 **100% 原創白話**撰寫說明，但若直接嵌入其原音檔或辭條原文，須遵守姓名標示且嚴禁剪輯變速或改作。
- 有 `source_url` 時 `local_file` 填 `null`；`local_file` 嚴禁包含作業系統絕對路徑。

## 5. 標準作業流程（6 步驟）

1. **鎖定查核目標**：標明 `targetPath`（檔案路徑）、`itemId`（題目 `id`／`lessonId`／`sceneId`／`slug`）與待核對宣稱（`claim`）。
2. **檢索並開啟權威來源**：優先查閱 [authority-sources-tw.md](./references/authority-sources-tw.md) 對應學科之 `tier1` 官方網站，**開啟實際頁面確認內容**，嚴禁僅憑搜尋摘要（snippet）判斷。
3. **判定查核狀態**：
   - `verified`：現有內容與權威來源完全一致。
   - `corrected`：查出錯誤並已完成原創修正（必填 `before`、`after` 與 `evidence`）。
   - `disputed` / `unverified`：來源衝突或佐證不足（不得擅自修改，須列 `recommended_action` 回報使用者）。
4. **執行補充說明強化**：依 [enrichment-templates.md](./references/enrichment-templates.md) 套用兩段式白話轉譯、年級字數控制、迷思對比與 `glossary`。
5. **寫入查核紀錄**：更新 `content/factcheck-logs/<year>-s<sem>/g<grade>/<subject>.json`。
6. **執行自動化驗證 Gate**：
   - `npm run validate:factcheck`（驗證查核紀錄結構、佐證門檻與合規）
   - 若修改了題庫／微課程／重點整理／互動解說，接續執行 `npm run build`（含 `edu-quiz-content-qa`、`edu-quiz-unguessable`、`edu-quiz-copyright`）與 `npm run check:ids`。
