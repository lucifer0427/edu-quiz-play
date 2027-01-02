# AGENTS.md — 程式碼開發與內容測試驗證規範

本文件規範 AI 開發代理在修改本專案（`edu-quiz-play`）程式碼、題庫資料與微課程時，必須遵守的開發準則、交付前測試驗證標準與雙站台部署防呆規範。

## 1. 程式碼開發規範

### 1.1 資料一致性與 ID 保護
- **嚴禁改動既有題目 `id`**：題目 `id` 連動學童錯題本與記憶樹學習紀錄，修改題目內容時必須保留原 `id`。
- **靜態與動態同步更新**：修改數學題型或公式時，須同步檢查對應的靜態題庫包（`src/data/curriculum/packs/`）與動態數學引擎（`src/utils/generators/` 下的 `g1Math`–`g6Math`，含 `g5s1Math`、`g5s2Math`），避免修正一側後另一側殘留舊錯題。
- **改動最小化與 Schema 保護**：僅修改與本次任務直接相關的檔案，不順手重構無關模組或變更資料 Schema（例如 `catalog-g1..g6.json` 的 `status` 欄位固定為 `verified | partial | unverified`，代表課綱出處驗證狀態而非題庫完成度）。

### 1.2 動態數學引擎開發紅線
- **禁止國小超綱負數**：1–6 年級加減法、驗算與應用題嚴禁產出負數（除非明確為氣溫零下情境）。
- **禁止隱性四捨五入寫等號**：比率與百分率題若詳解與答案使用 `=`，必須確保算式精確整除（例如總數分母僅取 `[10, 20, 25, 50]`，或確保 `s * 100 % n === 0`），嚴禁以 `Math.round()` 進位後寫成等式（如 `29 ÷ 40 = 73%`）。
- **除法與公式檢核**：有餘數除法必須滿足 `0 ≤ 餘數 < 除數` 且 `商 × 除數 + 餘數 = 被除數`；規律／幾何公式（如共用邊牙籤三角形 `3 + (n - 1) × 2`）須確保計算值、選項與詳解三者完全一致。
- **選項去重與邊界保護**：所有動態生成題必須保證 4 個選項互異、`answerIndex` 落於 `0–3`，且不可產出 `NaN`、`undefined`、`Infinity` 或 `TODO`。

### 1.3 前端 UI、跨裝置與載入體驗規範
- **響應式斷點一致**：彈性並排（`flex-row`）與子區塊寬度解除（`w-auto`）必須使用同一斷點（例：同步使用 `lg:`），避免平板直向（768px–1023px）水平溢出或標題擠壓成直排。
- **學童觸控尺寸**：一般互動按鈕（篩選、年級、學期、分幕頁籤、任務行動鈕）至少 `min-h-[40px]`；核心 CTA（先學觀念、開始挑戰、直接測驗、朗讀控制列）至少 `min-h-[44px]`。
- **可讀字級下限**：UI 內文與徽章字級至少 `12px`（`text-xs`），避免使用 `text-[10px]` 或 `text-[11px]`。
- **非同步載入與操作回饋**：必須區分 `loading` 與空資料狀態（載入期間顯示固定高度骨架屏以防止 CLS，禁止閃現「無資料」）；懶載入視窗的 `<Suspense>` 須提供可見載入遮罩（禁止 `fallback={null}`）；模擬考作答中鎖定導覽時須提供明確 Toast 提示。

## 2. 教學內容編修規範

### 2.1 臺灣正體中文與語音同步
- **嚴禁簡體字殘留**：全站靜態題庫、微課程全文（含導讀、圖解、例題步驟、暖身題）與 `speechText` 一律使用臺灣正體中文，嚴禁夾雜簡體字（如 `双、化学、一点、东西、放进、隐身、混为一談、凑`）。
- **題幹與 `speechText` 同步**：修改題目文字時，必須同步更新該題對應的 `speechText` 欄位，避免語音朗讀與顯示文字不一致。

### 2.2 國語（以教育部《國語辭典簡編本》為準）
- **破音字讀音一致**：題幹與詳解列舉的例詞讀音必須與目標注音相符（例：「挑」ㄊㄧㄠ 配「挑選、挑剔」，不可配「挑戰」ㄊㄧㄠˇ；「縫」ㄈㄥˊ 配「縫補、裁縫」，不可配「裂縫」ㄈㄥˋ）。
- **例詞必含目標國字**：識字與語詞配對題的每一個例詞都必須包含目標字，不可混用同音異字（如「游」配「遊玩」）或不含目標字的語詞（如「努」配「加把勁」）。
- **禁止題幹洩題**：識字對應題幹中，所有例詞內的目標字一律以 `（ ）` 遮蔽，不得直接印出答案字。

### 2.3 自然、社會與其他學科
- **史實與科學事實精確**：臺灣史地年代、人物與自然科學觀念須經查證（如 1604 年沈有容諭退韋麻郎 vs. 1624 年南居益／俞咨皋圍攻澎湖風櫃尾城）。
- **數量詞與列舉一致**：題幹標示的項目數量（如「下面八種」）必須與實際列舉數（①～⑧）相符。
- **用字統一**：遵循臺灣教育部標準用字（如「大複眼」、「一味」、「帳篷」、「度假」），同題前後不得混用異體或錯別字。

### 2.4 命題效度控制
- **避免最長選項偏差**：新增或改寫題目時，正確選項字數建議控制在 60–80 字內，並讓誘答選項長度與語氣接近，避免「選最長即正解」。
- **答案位置均勻**：靜態題庫與微課程 `warmupCheck` 的 `answerIndex`（`0–3`）須均勻分佈，避免集中於特定選項。

## 3. 著作權、商標與授權合規紅線（零容忍）

本專案採用「**MIT 開源程式碼＋第三方授權資料獨立標示**」模式，並對齊台灣《著作權法》與《商標法》商業級合規標準：
- **100% 原創表達（《著作權法》§10-1、§22、§28）**：題目、`passage`、詳解、微課程與重點整理皆須獨立原創編寫；嚴禁抄錄或實質改作教科書課文、習作、出版社參考書口訣、插圖或受保護之學校段考原題（《著作權法》§9 僅豁免國家法令考試）。
- **現代著作與公有領域分界（§30、§33）**：現代作家作品仍在保護期（死亡後 50 年始入公有領域），僅可討論寫作技巧與主題概念或自編平行短文，嚴禁節錄課文本文。
- **商標指示性合理使用（《商標法》§36）**：出版社名稱（康軒／南一／翰林／何嘉仁／真平）僅限純文字標示課綱進度對照，嚴禁使用 Logo、封面截圖或暗示官方合作；公開 UI 顯示通用「115 學年度國小課綱進度（非出版社官方教材）」，避免直出特定校名誤導關聯。
- **第三方授權與依賴隔離**：所有外部音檔、辭典、字庫、字型與套裝資源須登記於 [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)；教育部《臺灣台語常用詞辭典》、《臺灣客語辭典》、《重編國語辭典修訂本》均採 **CC BY-ND 3.0 TW**，必須保留姓名標示且嚴禁剪輯變速或改作；嚴禁引入 `GPL`、`AGPL`、`SSPL`、`CC-BY-NC` 或未明示授權之依賴與圖檔。
- **棘輪清理與通知下架**：既有內容以風險清冊分批清理，**所有新增／改寫內容與重點整理採 100% 零容忍阻斷**；侵權或授權異議通知窗口統一指向 GitHub Issues。詳細流程請載入 **`edu-quiz-copyright`** Skill。

## 4. 交付前強制測試驗證流程（Definition of Done）

完成任何程式碼或題庫修改後，必須執行 `npm run build`（已串接課綱同步、題庫與簡體字稽核、誘答防猜嚴格護欄、微課程雙層護欄、注音字典與生字庫稽核、靜態音檔孤兒稽核、純 HTML 互動解說稽核、**著作權與授權合規稽核**、動態出題器 100 次壓測、核心單元測試、`vitest run`、`tsc --noEmit` 與 `vite build`）並全數通過，同時依 `edu-quiz-test` 變更觸發矩陣加跑對應門禁：

| 驗證項目 | 對應腳本／指令 | 檢查範圍 | 通過標準 |
| --- | --- | --- | --- |
| 1. 建置編譯與單元測試 | `npx vitest run`、`tsc --noEmit`、`vite build` | 全站 TypeScript 型別、UI 流程與回歸測試、打包 | 0 編譯錯誤、0 斷裂匯入、UI 測試全數通過 |
| 2. 靜態題庫與微課程完整性 | `scripts/sync-curriculum.mjs`、`scripts/verify-question-accuracy.mjs`、`scripts/audit-distractor-quality.mjs --strict`、`scripts/validate-lessons.mjs` | 全數靜態題庫、誘答防猜護欄與微課程全文（含 `warmupCheck` 與 `speechText`） | 0 缺欄、0 重複 `id`、0 重複選項、0 無效 `answerIndex`、0 亂碼（`U+FFFD`）、0 殘留標記（`undefined`／`NaN`／`TODO`） |
| 3. 內容、注音、音檔與互動解說稽核 | `scripts/verify-question-accuracy.mjs`、`scripts/audit-zhuyin-hanzi.mjs`、`scripts/audit-orphan-assets.mjs`、`scripts/validate-explainers.mjs` | 數學連等式／負數／餘數／百分率、國語洩題、簡體字、`zhuyinDict.json`、`hanziVocab.ts`、`public/audio/` 與 `public/papermorph/`（零 inline `<script>`、零 `innerHTML`、相對路徑與體積預算） | 全數 0 錯誤、0 孤兒音檔、0 遺失音檔 |
| 4. 著作權與授權合規稽核（新增／改題庫必跑） | `npm run audit:copyright`（`scripts/audit-copyright-compliance.mjs`） | `THIRD_PARTY_NOTICES.md`、`LICENSE` 例外、`package-lock.json` 依賴授權白名單、音檔來源登錄、`verbatim_excerpt` ≤ 250 字、侵權字樣與法律聲明 UI 掛載 | 0 違規錯誤（既有問題依棘輪清冊追蹤） |
| 5. 動態數學壓測 | `scripts/test-generators.mjs` | 全部 114 個註冊出題器（含 111 支動態單元函式）各執行 ≥ 100 次 | 0 執行期例外、0 重複選項、0 負數、0 除法餘數與四捨五入誤差 |
| 6. 既有題目 `id` 鎖定（改題庫必跑） | `npm run check:ids` | 比對 `git diff` 確認未刪除或改名既有靜態題 `id` | 0 既有 `id` 遺失 |
| 7. 真實瀏覽器多視口巡檢（改 UI／互動解說必跑） | `npm run test:e2e`（獨立 Workflow：`.github/workflows/e2e.yml`） | 5 視口（`1440×900`～`360×740`）、0 Console／404 錯誤、0 水平溢出、注音開啟 `<rt>` 零裁切、互動解說與離線 503 自動降級、核心流程與持久化 | 全數 passed |

- **防復發護欄規範**：修復任何 P1／P2 Bug 時，交付審查必須說明「為何既有測試未攔截」並同步補上回歸測試（Vitest／Playwright）或靜態規則，否則不得結案。
- **總驗收指令**：重大改版或發版前請執行 `npm run qa:full`（`npm run build && npm run check:ids && npm run test:e2e`）。

完成後須於回覆中明確列出：**修改的檔案清單**、**異動的題號**、**執行的驗證指令與實測通過數據**（若為 Bug 修復須另附防復發說明）。

## 5. 雙站台部署防呆規範

本專案採雙站台靜態部署，修改上線時須遵守：
- **GitHub Pages（子路徑 `/edu-quiz-play/`）**：推送至 `main` 後由 `.github/workflows/deploy.yml` 自動帶入 `VITE_BASE_PATH=/edu-quiz-play/` 執行完整 `npm run build` 並部署至 `https://lucifer0427.github.io/edu-quiz-play/`。
- **Cloudflare Workers（根路徑 `/`）**：透過 `wrangler.jsonc` 部署 `./dist` 至 `https://edu-quiz-play.terry-lee-0427.workers.dev`。請優先執行 **`npm run deploy:workers`**（自動執行無子路徑 `npm run build`、`npm run check:deploy:workers` 確認 `dist/index.html` 無 `/edu-quiz-play/` 污染並核對 `public/sw.js` `CACHE_NAME` 版本，再執行 `npx wrangler deploy`）。

## 6. 專案專屬 Skills（`.agents/skills/`）

執行本專案相關任務時，AI 代理應依任務類型優先載入並遵循對應的專案 Skill：

| Skill 名稱 | 路徑 | 適用情境 |
| --- | --- | --- |
| **`edu-quiz-copyright`** | `.agents/skills/edu-quiz-copyright/SKILL.md` | **著作權與法規把關**：原創表達核驗、台灣《著作權法》／《商標法》紅線、教育部 CC BY-ND 3.0 TW 與開源授權相容性檢核、`audit:copyright` 稽核 |
| **`edu-quiz-dev`** | `.agents/skills/edu-quiz-dev/SKILL.md` | **開發**：功能實作、Bug 修復（含必補護欄）、動態數學出題器開發、題庫與微課程編修、響應式 UI 調整與雙站台安全部署 |
| **`edu-quiz-explainer`** | `.agents/skills/edu-quiz-explainer/SKILL.md` | **互動解說製作**：以 `public/papermorph/lib/` 開發純 HTML／SVG 步進解說頁（零 MP3／影片、4 大教學積木、即時注音連動與嚴格 CSP） |
| **`edu-quiz-review`** | `.agents/skills/edu-quiz-review/SKILL.md` | **審查**：六大維度程式碼／PR Review（含著作權合規維度 F）、題庫與注音資產稽核、PWA／雙站台安全與防復發審查條款（P1／P2／P3 分級） |
| **`edu-quiz-test`** | `.agents/skills/edu-quiz-test/SKILL.md` | **測試**：完整 `npm run build` 驗證流程、變更觸發矩陣、著作權稽核、題目 `id` 鎖定、注音／音檔／互動解說稽核、Vitest UI 測試與 Playwright 五視口 E2E 巡檢 |
| **`curriculum-content-collector`** | `.agents/skills/curriculum-content-collector/SKILL.md` | **課綱蒐集**：證據優先蒐集並結構化各年級、科目與出版社版本之課綱目次與教材素材 |
| **`edu-quiz-content-qa`** | `.agents/skills/edu-quiz-content-qa/SKILL.md` | **內容深度檢驗**：成對標點／巢狀引號、破字疊詞（`分刂`、`只要只看`）、`replaceAll` 重複子句、`distractorNotes` 精煉度、非同步結算快照競態與 `<summary>` 可視化檢查 |
| **`edu-quiz-factcheck-enrich`** | `.agents/skills/edu-quiz-factcheck-enrich/SKILL.md` | **事實查核與補充強化**：全 12 科臺灣官方權威來源核對（`tier1`/`tier2`）、結構化查核紀錄（`content/factcheck-logs/` ＋ `npm run validate:factcheck`）、兩段式白話轉譯、年級字數控制、迷思避錯對比與 `glossary` 強化 |
| **`edu-quiz-unguessable`** | `.agents/skills/edu-quiz-unguessable/SKILL.md` | **防猜題重塑**：偵測與重寫可猜破綻（字數／語氣／荒謬干擾項／語音與提示洩題）、執行盲猜基準驗證（全站 ≤28%、單科 ≤30%） |
