---
name: edu-quiz-dev
description: >-
  Use this skill when developing features, fixing bugs, authoring dynamic math
  generators, editing static quiz packs or micro-lessons, adjusting responsive
  UI/UX, or deploying edu-quiz-play (GitHub Pages & Cloudflare Workers).
  Enforces project architecture conventions, ID preservation, math engine red
  lines, Taiwan Traditional Chinese standards, and child-friendly UI guidelines.
---

# EduQuiz Play — 開發指引（Development Skill）

本 skill 規範在 `edu-quiz-play` 專案中進行功能開發、題庫與微課程編修、動態數學引擎實作與雙站台部署的標準流程。所有開發作業皆須遵守根目錄 [AGENTS.md](../../../AGENTS.md)。

## 1. 專案架構速查

| 層級 | 路徑 | 說明 |
| --- | --- | --- |
| 靜態題庫包 | `src/data/curriculum/packs/115-s{1,2}/g{1..6}/*.json` | 116 份題庫包（11,668+ 題，4 選 1） |
| 微課程包 | `src/data/curriculum/lessons/115-s{1,2}/g{1..6}/*.json` | 116 份課程包（1,001 堂、含 `warmupCheck` 與 3D 場景） |
| 課綱來源與目錄 | `content/curriculum-sources/`、`src/data/curriculum/catalog-g*.json` | 由 `scripts/sync-curriculum.mjs` 單向同步 |
| 動態數學引擎 | `src/utils/generators/`（`g1Math`–`g6Math`，含 `g5s1Math`、`g5s2Math`、`registry.ts`） | 114 個註冊出題器（含 111 支動態單元函式） |
| 核心學習演算法 | `src/utils/fsrs.ts`、`dailyStudy.ts`、`examPlanner.ts`、`lessonSynthesizer.ts` | FSRS 間隔重複、交錯練習、每日任務、微課程合成 |
| 前端核心元件 | `src/App.tsx`、`src/components/`（`WorldMap`、`StageCard`、`LessonPlayer`、`BattleArena`、`MockExamArena`、`HanziPractice`、`SiblingDuoArena`、`HeroShop` 等） | React 19 + TypeScript + Tailwind CSS v4 |

## 2. 開發紅線（實作前必查）

### 2.1 資料一致性與最小改動
- **嚴禁改動既有題目 `id`**：題目 `id` 連動學童錯題本與記憶樹（FSRS）學習紀錄。
- **靜態與動態數學同步**：修改數學題型或公式時，須同步核對 `src/data/curriculum/packs/` 與 `src/utils/generators/`。
- **Schema 保護**：僅修改與任務直接相關的檔案，不擅自更改 `catalog-g1..g6.json` 的 `status`（固定為 `verified | partial | unverified`）或無關模組。

### 2.2 動態數學出題器實作準則
- **禁止超綱負數**：1–6 年級題目不得產出負數（明確氣溫零下情境除外）。
- **禁止隱性四捨五入寫等號**：百分率／比率使用 `=` 時須確保精確整除（分母取 `[10, 20, 25, 50]` 或驗證 `s * 100 % n === 0`），嚴禁 `Math.round()` 後寫成等式。
- **餘數與公式一致**：除法餘數須滿足 `0 ≤ 餘數 < 除數` 且 `商 × 除數 + 餘數 = 被除數`；幾何與規律公式的計算值、選項與詳解三者須完全一致。
- **邊界防呆**：固定產出 4 個互異選項、`answerIndex` 落於 `0–3`，且不得出現 `NaN`、`undefined`、`Infinity`、`TODO` 或 `U+FFFD`。

### 2.3 教學內容與語音同步
- **全臺灣正體中文**：題幹、選項、提示、詳解、微課程全文與 `speechText` 嚴禁簡體字；修改題目文字時**必同步更新 `speechText`**。
- **國語與學科規範**：破音字讀音與例詞一致（依教育部《國語辭典簡編本》）、識字例詞必含目標字、題幹例詞內目標字以 `（ ）` 遮蔽防洩題、題幹數量詞與圈碼列舉數一致、依教育部標準用字（大複眼、一味、帳篷、度假）。
- **命題效度**：正確選項字數建議 60–80 字內且與誘答選項長度接近；`answerIndex`（`0–3`）均勻分佈。

### 2.4 學童友善 UI 與跨裝置規範
- **斷點對齊**：父層 `flex-row` 與子層 `w-auto` 必須使用同一斷點（例：同步 `lg:`），避免平板直向（768px–1023px）水平溢出。
- **觸控尺寸**：一般互動按鈕至少 `min-h-[40px]`；核心 CTA（先學觀念、開始挑戰、直接測驗、朗讀控制列）至少 `min-h-[44px]`。
- **字級下限**：UI 內文與徽章至少 `12px`（`text-xs`），避免 `text-[10px]`／`text-[11px]`。
- **非同步與鎖定回饋**：載入期間顯示固定高度骨架屏防止 CLS（禁止閃現「無資料」）；`<Suspense>` 須有可見載入遮罩（禁止 `fallback={null}`）；模擬考作答中鎖定導覽時須顯示 Toast 提示。

## 3. 標準開發與部署流程

1. **前置合規檢核（`edu-quiz-copyright`）**：凡涉及題庫、微課程、重點整理（`study-notes-overrides/`）、閱讀短文、圖解資產、音檔／辭典或新 NPM 依賴，開發前必須確認 100% 原創表達與授權白名單（嚴禁抄錄課文／原題與引入 `GPL`／`AGPL`／`CC-BY-NC`）。
2. **定位與最小修改**：先閱讀目標模組與相關測試，確認不破壞既有 `id`、Schema 與響應式斷點。
3. **修 Bug 必補護欄**：凡修復任何 P1／P2 問題，須同步新增對應回歸測試（Vitest／Playwright）或靜態規則（`scripts/`），並準備說明「為何既有測試未攔截」。
4. **依變更類型執行驗證**：對齊 `edu-quiz-test` 變更觸發矩陣——至少跑通 `npm run build`（含靜態稽核、`audit:copyright`、100 次動態壓測、Vitest、`tsc`、`vite build`）；改動題庫加跑 `npm run check:ids` 與 `npm run audit:distractor`；改動 UI／CSS／互動解說（製作規範見 `edu-quiz-explainer`）加跑 `npm run test:e2e`；改動 PWA／部署設定加跑 `npm run check:deploy:workers`。
5. **自我審查**：依 `edu-quiz-review` 六大維度與防復發審查條款檢視 `git diff`。
6. **雙站台部署（僅於使用者要求部署時）**：
   - **GitHub Pages**：推送至 `main` 後由 `.github/workflows/deploy.yml` 自動帶入 `VITE_BASE_PATH=/edu-quiz-play/` 建置並部署。
   - **Cloudflare Workers**：優先使用 **`npm run deploy:workers`**（會依序執行無子路徑 `npm run build`、`npm run check:deploy:workers` 確認零 `/edu-quiz-play/` 污染後再 `npx wrangler deploy`）。
7. **回報格式**：明確列出「修改的檔案清單」、「異動的題號（若無則標註無）」、「執行的驗證指令與實測通過數據」，若為 Bug 修復須另附防復發說明。
