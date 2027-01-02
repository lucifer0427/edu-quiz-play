---
name: edu-quiz-content-qa
description: >-
  Use this skill when auditing, repairing, or validating quiz packs,
  distractorNotes, micro-lessons, study notes, or UI async-state/disclosure
  bugs in edu-quiz-play. Enforces deep textual integrity checks (balanced and
  non-nested quotes/brackets, trailing-dash truncations, split/broken glyphs,
  duplicate adjacent clauses, concise distractorNotes) and runtime UI
  consistency rules (no stale timeout snapshots, accessible disclosure icons)
  paired with automated CI guard scripts.
---
# EduQuiz Play — 內容深度檢驗與品質防復發指引

本 skill 補充 `edu-quiz-review` 與 `edu-quiz-unguessable`，專門針對「通過結構與編譯、但容易藏在文字細節或非同步渲染時序」的隱蔽缺陷建立系統化檢驗流程與 CI 自動守門規則；若涉及**外部權威事實查核（部首／破音／史實／科學）或白話補充說明強化**，請搭配 [`edu-quiz-factcheck-enrich`](../edu-quiz-factcheck-enrich/SKILL.md) 執行。

## 1. 內容深度檢驗七大紅線（文字與語意層）

凡批次編修題庫包（`src/data/curriculum/packs/`）、微課程（`lessons/`）或重點整理（`study-notes-overrides/`／自動生成 `study-notes/`）後，必須逐項檢核：

1. **成對標點閉合與零巢狀同級引號**
   - 單引號 `「」`、雙引號 `『』`、全形括號 `（）`、書名號 `《》` 在 `prompt`、`options`、`explanation`、`hint`、`distractorNotes`、`tags` 與微課程全文內開關數必須完全一致。
   - **禁止巢狀同級引號**（如 `「「…」`、`『『…』`）；內層引述一律改用 `『』` 或移除重複外層引號。
2. **零硬截斷與結尾懸空符號**
   - 禁止文字止於 `──`、`─`、`—`、逗號、分號、冒號或半截詞（如 `把握當；`、`（進度`）。
   - 若需摘要截斷，必須僅在 depth-0 句末／子句邊界切分（見 `scripts/build-study-notes.mjs` 的 `clampBulletCleanly`）。
3. **零破字、殘留拆字與常見疊詞病句**
   - 嚴禁出現拼字／OCR 拆字殘留（如 `分刂` 應為 `分辨`、`塩` 應為 `鹽`）。
   - 嚴禁出現疊詞／贅字（如 `只要只看` 應為 `只要看`）與明顯錯別字（如 `言論賽`／`花瓜`／`舉力` 應依語境確認為 `辯論賽`／`花瓣`／`舉辦`）。
4. **零 `replaceAll` 拼貼重複子句**
   - 使用字串替換批次修正長句後，**必須檢視完整 `git diff` 的每一行新增內容**，確認未產生相鄰重複子句（如 `…而「A」只是…，而明亮的「A」自己…`）或雙重標點（`！！`、`。。`、`；。`、`：。`）。
5. **`distractorNotes` 精煉與語意對齊**
   - 每則錯誤選項解析建議控制在 **180 字內**，避免將整段超過 300 字的 `explanation` 原封貼回。
   - 禁止保留來自舊腳本的半截引述前綴（如 `「① 頂樓強曬乾爽區」的說法…`、`「這六杯用導電測試器一定分成酸」…`）或同義反覆套話。
   - 當重寫 `options` 時，必須**同步檢查並更新對應 `distractorNotes`**，不可殘留舊荒謬選項的回應文字。
6. **多項問句完整性與合理誘答**
   - 題幹問「兩項／差別／雙重推力／分別為何」時，正確選項必須完整回答**全部問點**，不可只寫前半項。
   - 新增或重寫干擾項必須為合理的同層次迷思，嚴禁時代錯置或荒謬搞笑（如清代用電腦電子簽章、水蒸氣是紅色、布袋戲在游泳池比賽）。
7. **SSOT 重建原則**
   - 嚴禁直接手改生成檔 `src/data/curriculum/study-notes/*.json`；所有重點整理問題必須追溯修正 `lessons/*.json`、`packs/*.json`、`study-notes-overrides/*.json` 或 `scripts/build-study-notes.mjs`，再重新執行 `node scripts/build-study-notes.mjs`。

## 2. UI 非同步時序與互動檢驗紅線

1. **禁止 `setTimeout` 快照過期分數／狀態**：於延遲切換至結算畫面（如 `setPhase('finished')`）前，必須透過 Ref（`scoreARef`／`scoreBRef`）或 `Math.max(captured, ref.current)` 讀取最新狀態，並同步完成 `localStorage` 寫入後將最新資料作為 prop 傳入結算元件（避免 `useEffect` 在首次 render 後才寫入導致顯示舊紀錄）。
2. **折疊元件 `<summary>` 視覺指標明確**：若在 `<summary>` 上使用 `flex` 佈局（會隱藏瀏覽器原生 `▸` 三角形），必須提供顯性的展開／收合圖示（如 `ChevronDown` 搭配 `group-open:rotate-180`）。
3. **摘要截斷與全文分層清楚**：清單頁若因排版使用 `line-clamp-*`，必須確保內頁完整呈現全文，並提供明確入口／提示避免被誤判為資料截斷。
4. **排序與分組穩定性**：篩選器為「全部」時，跨學期／跨類別清單須做穩定排序（如 `[上]` 集中於 `[下]` 之前），並補齊對應 Vitest 斷言。

## 3. 自動化檢驗指令與 CI 守門對應

執行內容深度檢驗或修復後，依序執行：

1. **重建重點整理**：`node scripts/build-study-notes.mjs`
2. **掃描題庫防猜、括號閉合、巢狀引號與破字／疊詞**：
   `node scripts/audit-distractor-quality.mjs --strict`
   - `F19_UNBALANCED_NOTE_OR_TAG`：攔截 `distractorNotes` 與 `tags` 的未閉合括號／引號及巢狀雙層同級引號（`「「`、`『『`）。
   - `F20_TYPO_OR_BROKEN_GLYPH`：攔截殘留破字（如 `分刂`、`塩`）、冗詞（`只要只看`）與雙重標點（`；。`、`：。`、`─。`）。
3. **掃描微課程與重點整理**：
   `node scripts/validate-lessons.mjs && node scripts/validate-study-notes.mjs`
   - 阻斷結尾破折號（`───—`）、未閉合引號／括號、破字／疊詞及相鄰重複子句（`replaceAll` 拼貼錯誤）。
4. **局部 `git diff` 語意抽驗（批次修改必跑）**：
   每次以腳本批次修改 JSON 後，必須檢視 `git diff` 中所有 `+` 行是否出現長度異常（>220 字 `distractorNotes`）、重複子句或前綴脫節。
5. **完整建置與回歸測試**：
   `npm run build && npm run check:ids && npm run check:deploy:workers && npm run test:e2e`

## 4. 新增規則防誤殺原則

新增任何正則黑名單（如 `ABSURD_RE` 或破字規則）時：
- 必須跑過全庫 `16,778` 靜態題與 `1,001` 微課程確認零誤殺真實科學／史地事實（例如限定「`冰塊`…`零下 100℃`…`融化`」而不誤殺月球表面真實夜溫）。
- 嚴禁為了消除錯誤而放寬或註解既有守門規則，應修正資料源頭或精準收斂正則條件。
