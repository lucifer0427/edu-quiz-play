---
name: edu-quiz-test
description: >-
  Use this skill when running verification suites, stress-testing dynamic math
  generators, auditing static quiz packs and micro-lessons, running Vitest UI
  tests, or validating cross-device layouts in edu-quiz-play before delivery or
  deployment.
---

# EduQuiz Play — 測試與驗證指引（Testing Skill）

本 skill 定義 `edu-quiz-play` 的交付前自動化驗證指令、通過標準、跨裝置測試矩陣與實測回報規範，對應 [AGENTS.md](../../../AGENTS.md) 第 3 節 Definition of Done。

## 1. 一鍵完整驗證（交付前必跑）

```bash
npm run build
```

`npm run build` 已依序串接以下所有驗證階段，**任何一項失敗即中止建置**：

| 順序 | 腳本／指令 | 驗證內容 | 通過標準 |
| --- | --- | --- | --- |
| 1 | `node scripts/sync-curriculum.mjs` | 同步 116 份課綱來源至 6 個年級目錄檔並核對題庫覆蓋率 | 116/116（100% 覆蓋）、0 Schema 錯誤 |
| 2 | `node scripts/verify-question-accuracy.mjs` | 全站靜態題庫（11,668+ 題）與微課程全文／暖身題（1,001 堂）完整性、重複 `id`／重複選項、數學連等式／負數／餘數／百分率四捨五入、國語洩題、數量詞、教育部錯別字與**簡體字掃描** | 0 錯誤 |
| 3 | `node scripts/validate-lessons.mjs` | 微課程雙層護欄（結構、模板、反空洞套話、3D 場景與關卡對應） | 0 錯誤（含護欄自測） |
| 4 | `node scripts/test-generators.mjs` | 全部 **114 個註冊出題器（含 111 支動態單元函式）× 100 題**（另加 6 題重複檢核）壓測：選項去重、邊界值、負數、除法餘數、百分率四捨五入 | 0 例外、0 錯誤 |
| 5 | `node scripts/test-fsrs.mjs` | FSRS 間隔重複排程、遷移與熟練階段 | 全數通過 |
| 6 | `node scripts/test-interleaving.mjs` | 交錯練習分科護欄、4 新 + 2 舊比例與跨學期回溯 | 全數通過 |
| 7 | `node scripts/test-phase3-4.mjs` | 選項排除、分齡語速、JSON 匯入還原與 v2 遷移 | 全數通過 |
| 8 | `node scripts/test-lesson-synthesizer.mjs` | 自動微課程合成與手寫優先覆蓋護欄 | 0 錯誤 |
| 9 | `node scripts/test-daily-study.mjs` | 每日學習任務、連續打卡與斷簽重置 | 全數通過 |
| 10 | `npx vitest run` | React 元件與核心學習流程 UI 測試（`src/components/__tests__/`） | 全部測試檔全數 passed（45/45+） |
| 11 | `tsc --noEmit` | 全專案 TypeScript 嚴格型別檢查 | 0 錯誤 |
| 12 | `vite build` | 正式環境打包（請確認未誤帶 `VITE_BASE_PATH` 給 Workers） | 0 編譯錯誤、0 斷裂匯入 |

## 2. 常用單項快速驗證指令

開發過程中可先跑單項加速回饋，交付前仍須執行完整 `npm run build`：

- 題庫正確性與簡體字快檢：`npm run test:accuracy`
- 課綱同步檢查與微課程護欄：`npm run validate:content`
- 動態數學 100 次壓測：`npm run test:generators`
- UI 元件測試：`npm run test:ui`（或 `npx vitest run <test-file>`）
- 僅型別檢查：`npx tsc --noEmit`

## 3. 跨裝置與實機互動複測矩陣（重大 UI／版面改動時）

修改響應式版面、導覽列、卡片或互動視窗後，建議以五種標準視口驗證：

| 裝置類別 | 視口尺寸 | 重點檢查項目 |
| --- | --- | --- |
| 電腦桌機 | `1440 × 900` | 版面對齊、字級 ≥ 12px、無 console SEVERE 錯誤 |
| 平板橫向 | `1024 × 768` | 首頁英雄卡並排、課綱地圖與雙人對戰寬度充裕 |
| 平板直向 | `768 × 1024` | 首頁英雄卡垂直堆疊 `0px` 溢出、雙人對戰 180° 旋轉正常 |
| 標準手機 | `390 × 844` | 漢堡選單收合、按鈕高度 ≥ 40px（CTA ≥ 44px）、無水平捲動 |
| 小螢幕手機 | `360 × 740` | 無水平捲動、標頭不擠壓、按鈕可點擊不重疊 |

### 11 大核心模組煙霧測試清單
1. 首頁與 115 課綱地圖（切換年級／學期／科目無閃現空資料）
2. 微課程播放（`LessonPlayer`：SVG 圖解、步驟展開、暖身題、朗讀）
3. 闖關對戰（`BattleArena`：連擊、錯題修復、結算寫入）
4. 計算草稿板與數學教具（`MathScratchpad`、`MathToolsModal`）
5. 模擬考場（`MockExamArena`：計時、標記、導覽鎖定 Toast）
6. 錯題本（`WrongBook`：FSRS 排程與篩選連動）
7. 國字筆順（`HanziPractice`：動畫、描紅手寫、1–6 年級切換）
8. 兄妹雙人對戰（`SiblingDuoArena`：載入遮罩、上下分割與 180° 旋轉）
9. 英雄商店（`HeroShop`：兌換、換頭像、字級 ≥ 12px）
10. 學童檔案切換（`ProfileSelectorModal`：多檔案獨立同步）
11. 護眼專注模式與自動提醒（`EyeCareModal`）

## 4. 驗證結果回報規範

交付回覆中必須明確附上：
- **修改的檔案清單**
- **異動的題號／微課程 ID**（無則標明「無」）
- **執行的驗證指令與實測通過數據**（靜態題數、微課程堂數、動態出題器數 × 100 題、Vitest 通過數、`tsc`／`vite build` 狀態）
