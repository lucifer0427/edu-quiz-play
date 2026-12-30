---
name: edu-quiz-review
description: >-
  Use this skill when performing code reviews, pull request reviews, curriculum
  content audits, PWA/deploy safety checks, or cross-device UI/accessibility
  reviews for edu-quiz-play. Enforces structured P1/P2/P3 severity grading and
  a mandatory anti-regression clause across five review dimensions.
---

# EduQuiz Play — 審查指引（Review Skill）

本 skill 定義 `edu-quiz-play` 的程式碼、題庫內容、注音資產、跨裝置實機 UI 與 PWA／雙站台部署審查清單，用於交付前自我審查、PR Review 或定期品質稽核。

## 1. 防復發審查條款（Anti-Regression Clause — 硬門禁）

凡屬 **修復 P1／P2 Bug** 之變更，審查時**必須逐項確認以下兩點**；缺少任一項，審查總評一律判定 **`需退回修復`**：

1. **根因與漏接分析**：明確回答「**為何既有測試／靜態腳本沒有攔截到這個問題？**」（例如：僅跑 jsdom 沒測真實 CSS 裁切、`verify-question-accuracy.mjs` 未覆蓋 `zhuyinDict.json`、跨頁狀態未驗證 reload 持久化等）。
2. **已沉澱護欄證據**：明確列出「**已新增哪一筆回歸測試（Vitest／Playwright）或靜態規則（`scripts/`）**」，確保同類錯誤未來會被自動攔截。

## 2. 五維度審查清單

### 維度 A：程式碼架構、資料安全與跨模組狀態同步
- [ ] **題目 `id` 未更動**：已執行 `npm run check:ids`（或 `--base origin/main`），確認零刪除／改名既有靜態題 `id`。
- [ ] **靜態與動態數學同步**：數學題型或公式修正已同時檢查 `packs/` 與 `src/utils/generators/`。
- [ ] **改動最小化與 Schema 保護**：無無關重構；未改動 `catalog-g1..g6.json` 的 `status` Schema（`verified | partial | unverified`）。
- [ ] **跨模組狀態一致與持久化**：涉及 `localStorage`／`PlayerProgress`／`completedLessonIds`／家長鎖（`ParentGateModal`）／FSRS 紀錄之改動，已確認切頁、重整（reload）與舊版備份匯入皆不遺失或被舊快取狀態覆蓋。
- [ ] **保護操作與回饋**：刪除自訂關卡、匯入還原進度、核銷家庭獎勵等敏感操作仍受 `ParentGateModal` 保護；非同步載入有固定高度骨架屏；`<Suspense>` 無 `fallback={null}`；模擬考鎖定導覽有可見 Toast。

### 維度 B：動態數學引擎與算式正確性
- [ ] **零超綱負數**：1–6 年級算式、選項與詳解無負數（零下氣溫情境除外）。
- [ ] **百分率與比率等式精確**：使用 `=` 之百分率題嚴格整除，無隱性 `Math.round()` 誤差。
- [ ] **除法與公式一致**：有餘數除法符合 `0 ≤ 餘數 < 除數` 且 `商 × 除數 + 餘數 = 被除數`；連等式與幾何公式計算值、選項、詳解完全吻合。
- [ ] **選項去重與邊界**：4 個選項互異、`answerIndex` 落於 `0–3`、無 `NaN`／`undefined`／`Infinity`／`TODO`／`U+FFFD`。

### 維度 C：臺灣正體中文、注音字典與靜態資產衛生
- [ ] **零簡體字殘留**：靜態題庫、微課程全文、`speechText`、`zhuyinDict.json` 與 `hanziVocab.ts` 全數通過零簡體字與非臺灣慣用語檢核。
- [ ] **注音與生字正確性**：`npm run audit:zhuyin` 0 錯誤；破音字讀音與例詞符合教育部《國語辭典簡編本》；識字例詞必含目標字、題幹以 `（ ）` 遮蔽目標字無洩題。
- [ ] **`speechText` 與數量詞同步**：異動題幹皆已同步更新 `speechText`；題幹數量詞與圈碼列舉數（①～⑩）一致；符合教育部標準用字（大複眼、一味、帳篷、度假）。
- [ ] **命題效度與防猜護欄**：通過 `audit-distractor-quality.mjs --strict`；正解無明顯最長選項偏差、`answerIndex` 分佈均衡。
- [ ] **零孤兒或無效音檔**：`npm run audit:assets` 通過（`public/audio/` 無未被引用之 MP3、無 `< 1024 bytes` 或遺失音檔）。
- [ ] **純 HTML 互動解說規範**：`npm run audit:explainers` 通過（零簡體字、零 inline `<script>`、零 `innerHTML`、純相對路徑、體積預算內且注音節點皆有註冊）。

### 維度 D：跨裝置響應式、學童無障礙與實機證據
- [ ] **無水平溢出**：`flex-row` 與 `w-auto` 斷點一致（特別檢查 `768px–1023px` 平板直向與 `360px` 小螢幕手機）。
- [ ] **真實瀏覽器實測證據**：凡涉及 UI／CSS／元件變更，已執行 `npm run test:e2e`，確認五視口 `0` Console／404 錯誤、`0` 水平溢出、注音開啟時 `<ruby>/<rt>` 無裁切或重疊。
- [ ] **觸控尺寸與字級達標**：一般互動按鈕 `min-h-[40px]`、核心 CTA 與朗讀控制列 `min-h-[44px]`；內文與徽章字級 `>= 12px`（`text-xs`），不新增 `text-[10px]`／`text-[11px]`。

### 維度 E：PWA 快取與雙站台部署安全
- [ ] **雙站台路徑安全**：未寫死 `/edu-quiz-play/` 導致 Cloudflare Workers 根路徑 `/` 資源 404，亦未破壞 `import.meta.env.BASE_URL`。
- [ ] **同源 iframe 與離線降級安全**：`public/_headers` 僅對 `/papermorph/*` 開放 `SAMEORIGIN` 且維持 `script-src 'self'`；`public/sw.js` 對 `/papermorph/` 離線未快取回傳 `503`（禁止回退 `./index.html`）。
- [ ] **發布前防呆檢核**：部署 Workers 前已確認 `npm run check:deploy:workers` 通過（`dist/index.html` 無 `/edu-quiz-play/` 污染）。
- [ ] **`sw.js` 快取升版確認**：若 `src/` 或 `public/` 有異動，已評估並確認 `public/sw.js` 的 `CACHE_NAME` 是否同步遞增，避免學童裝置殘留舊快取卡死。

### 維度 F：著作權、商標與第三方授權合規（對應 `edu-quiz-copyright`）
- [ ] **原創表達與課綱摘錄**：新增／改寫之題目、微課程、重點整理無抄錄課文／習作／段考原題；`content/curriculum-sources/` 之 `verbatim_excerpt` 皆 ≤ 250 字元。
- [ ] **第三方歸屬與依賴白名單**：`npm run audit:copyright` 實測 `0` 錯誤；教育部 CC BY-ND 3.0 TW 音檔／辭典無改作且保留姓名標示；無 `GPL`／`AGPL`／`SSPL`／`CC-BY-NC` 依賴或未授權外連圖檔。
- [ ] **商標與法律聲明**：出版社名稱無 Logo／封面使用，公開 UI、授權彈窗與列印頁尾維持「非出版社官方教材」免責聲明。

## 3. 問題嚴重度分級

| 等級 | 定義 | 處置原則 |
| --- | --- | --- |
| **P1（阻斷／必修）** | 計算／答案錯誤、題幹洩題、既有 `id` 被改動、簡體字殘留（含注音字典）、嚴重破版／注音裁切／水平溢出、執行期例外、家長鎖被繞過、建置失敗、Workers 誤打包子路徑、**著作權抄錄／漏標 CC BY-ND 3.0 TW／引入黑名單授權依賴** | **必須修復＋補回歸護欄並重測通過**才可合併或部署 |
| **P2（重要／建議修復）** | 觸控按鈕過小（< 40px）、非同步載入閃現空狀態或 CLS、鎖定操作缺少回饋、懶載入無 Loading 狀態、孤兒靜態音檔、`sw.js` 漏升版 | 應於本次迭代完成修復＋補護欄（若延期須明確紀錄） |
| **P3（優化／非阻斷）** | 次要字級偏小（10–11px）、文案潤飾、非關鍵樣式微調 | 可記錄於待辦清單，視排程順手優化 |

## 4. 標準審查報告格式

輸出審查結論時，應包含：
1. **審查總評**：`通過` / `有條件通過` / `需退回修復`。
2. **問題清單（依 P1 → P2 → P3 排序）**：逐筆列出檔案路徑（含行號）、題目 `id`（若適用）、問題根因與具體修改建議。
3. **防復發護欄核對（修 Bug 必填）**：原測試漏接原因 ＋ 新增之回歸測試／靜態規則清單。
4. **驗證證據**：已執行的自動化檢核指令與實測通過數據（對齊 `edu-quiz-test` 變更觸發矩陣）。
