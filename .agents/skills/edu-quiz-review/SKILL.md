---
name: edu-quiz-review
description: >-
  Use this skill when performing code reviews, pull request reviews, curriculum
  content audits, or cross-device UI/accessibility reviews for edu-quiz-play.
  Enforces structured P1/P2/P3 severity grading across architecture, math
  accuracy, Taiwan Traditional Chinese quality, and child-friendly UX.
---

# EduQuiz Play — 審查指引（Review Skill）

本 skill 定義 `edu-quiz-play` 的程式碼、題庫內容與跨裝置 UI 審查清單，用於交付前自我審查、PR Review 或定期品質稽核。

## 1. 四維度審查清單

### 維度 A：程式碼架構與資料安全
- [ ] **題目 `id` 未更動**：`git diff` 中無修改或刪除既有靜態題 `id`（保護錯題本與 FSRS 紀錄）。
- [ ] **靜態與動態數學同步**：數學題型或公式修正已同時檢查 `packs/` 與 `src/utils/generators/`。
- [ ] **改動最小化與 Schema 保護**：無無關重構；未改動 `catalog-g1..g6.json` 的 `status` Schema（`verified | partial | unverified`）。
- [ ] **無靜默錯誤與空 Fallback**：非同步載入有明確 `loading` 狀態與固定高度骨架屏；`<Suspense>` 未使用 `fallback={null}`；模擬考鎖定導覽有可見 Toast 回饋。
- [ ] **雙站台路徑安全**：未寫死 `/edu-quiz-play/` 導致 Cloudflare Workers 根路徑 `/` 靜態資源 404，亦未破壞 `import.meta.env.BASE_URL`。

### 維度 B：動態數學引擎與算式正確性
- [ ] **零超綱負數**：1–6 年級算式、選項與詳解無負數（零下氣溫情境除外）。
- [ ] **百分率與比率等式精確**：使用 `=` 之百分率題嚴格整除，無隱性 `Math.round()` 誤差。
- [ ] **除法與公式一致**：有餘數除法符合 `0 ≤ 餘數 < 除數` 且 `商 × 除數 + 餘數 = 被除數`；連等式與幾何公式計算值、選項、詳解完全吻合。
- [ ] **選項去重與邊界**：4 個選項互異、`answerIndex` 落於 `0–3`、無 `NaN`／`undefined`／`Infinity`／`TODO`／`U+FFFD`。

### 維度 C：臺灣正體中文與教學內容品質
- [ ] **零簡體字殘留**：靜態題庫、微課程全文與 `speechText` 全數為臺灣正體中文（無 `双、化学、一点、东西、放进、隐身、混为一談、凑` 等簡體字）。
- [ ] **`speechText` 同步**：所有異動題幹皆已同步更新 `speechText`。
- [ ] **國語規範**：破音字讀音與例詞一致（教育部《國語辭典簡編本》）、識字例詞必含目標字、題幹以 `（ ）` 遮蔽目標字無洩題。
- [ ] **跨學科與用字標準**：史實／科學事實精確、題幹數量詞與圈碼列舉數（①～⑩）一致、符合教育部標準用字（大複眼、一味、帳篷、度假）。
- [ ] **命題效度**：正解無明顯「最長選項偏差」，且 `answerIndex`（`0–3`）分佈均衡。

### 維度 D：跨裝置響應式與學童無障礙
- [ ] **無水平溢出**：`flex-row` 與 `w-auto` 斷點一致（特別檢查 768px–1023px 平板直向與 360px 小螢幕手機）。
- [ ] **觸控尺寸達標**：一般互動按鈕 `min-h-[40px]`、核心 CTA 與朗讀控制列 `min-h-[44px]`，且相鄰按鈕保留足夠間距（`gap-2`）。
- [ ] **可讀字級達標**：內文與徽章字級 ≥ `12px`（`text-xs`），不新增 `text-[10px]`／`text-[11px]`。

## 2. 問題嚴重度分級

| 等級 | 定義 | 處置原則 |
| --- | --- | --- |
| **P1（阻斷／必修）** | 計算／答案錯誤、題幹洩題、既有 `id` 被改動、簡體字殘留、嚴重破版或水平溢出、執行期例外、建置失敗 | **必須修復並重測通過**才可合併或部署 |
| **P2（重要／建議修復）** | 觸控按鈕過小（< 40px）、非同步載入閃現空狀態或 CLS、鎖定操作缺少回饋、懶載入無 Loading 狀態 | 應於本次迭代或上線前完成修復 |
| **P3（優化／非阻斷）** | 次要字級偏小（10–11px）、文案潤飾、非關鍵樣式微調 | 可記錄於待辦清單，視排程順手優化 |

## 3. 標準審查報告格式

輸出審查結論時，應包含：
1. **審查總評**：`通過` / `有條件通過` / `需退回修復`。
2. **問題清單（依 P1 → P2 → P3 排序）**：逐筆列出檔案路徑（含行號）、題目 `id`（若適用）、問題根因與具體修改建議。
3. **驗證證據**：確認已執行的自動化檢核指令與結果（對應 `edu-quiz-test`）。
