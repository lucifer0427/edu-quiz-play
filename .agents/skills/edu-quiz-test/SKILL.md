---
name: edu-quiz-test
description: >-
  Use this skill when running verification suites, stress-testing dynamic math
  generators, auditing static quiz packs, micro-lessons, zhuyin/hanzi data, or
  audio assets, checking question ID immutability, validating deploy safety,
  running Vitest UI tests, or executing Playwright multi-viewport E2E checks in
  edu-quiz-play before delivery or deployment.
---

# EduQuiz Play — 測試與驗證指引（Testing Skill）

本 skill 定義 `edu-quiz-play` 的三層自動化防線（靜態守門、Vitest 元件測試、Playwright 真實瀏覽器巡檢）、**變更類型強制觸發矩陣**、交付前通過標準與實測回報規範，對應 [AGENTS.md](../../../AGENTS.md) 第 3–4 節。

## 1. 一鍵完整驗證（交付前必跑）

```bash
npm run build
```

`npm run build` 已依序串接以下 **15 道** 驗證階段（與 `package.json` 100% 同步），**任何一項失敗即中止建置**：

| 順序 | 腳本／指令 | 驗證內容 | 通過標準 |
| --- | --- | --- | --- |
| 1 | `node scripts/sync-curriculum.mjs` | 同步 116 份課綱來源至 6 個年級目錄檔並核對題庫覆蓋率 | 116/116（100% 覆蓋）、0 Schema 錯誤 |
| 2 | `node scripts/verify-question-accuracy.mjs` | 全站靜態題庫與微課程全文／暖身題完整性、重複 `id`／選項、數學連等式／負數／餘數／百分率、國語洩題、數量詞、教育部錯別字與**簡體字掃描** | 0 錯誤 |
| 3 | `node scripts/audit-distractor-quality.mjs --strict` | 誘答選項品質、長度偏差與防猜破綻嚴格護欄（搭配 `npm run audit:distractor` 產出盲猜率報告） | 0 錯誤（嚴格模式） |
| 4 | `node scripts/validate-lessons.mjs` | 微課程雙層護欄（結構、模板、反空洞套話、3D 場景與關卡對應） | 0 錯誤（含護欄自測） |
| 5 | `node scripts/audit-zhuyin-hanzi.mjs` | 稽核 `zhuyinDict.json`（3,985 字＋782 詞）與 `hanziVocab.ts`（592 字）：零簡體字、注音格式合法、音節數對齊、必填欄位完整、同級同學期無重複字 | 0 錯誤 |
| 6 | `node scripts/audit-orphan-assets.mjs` | 雙向比對 `public/audio/`、全站題庫／微課程與 `local-lang-audio-manifest.json`：無孤兒 MP3、無遺失檔案、檔案 `> 1024 bytes` | 0 孤兒、0 遺失、0 損壞 |
| 7 | `node scripts/validate-explainers.mjs` | 稽核 `papermorphManifest.json` 與 `public/papermorph/`：零簡體字、零 inline `<script>`、零 `innerHTML`、零 `/` 絕對路徑、體積預算與 `_headers` 設定 | 0 錯誤 |
| 8 | `node scripts/audit-copyright-compliance.mjs` | 稽核 `THIRD_PARTY_NOTICES.md`、`LICENSE` 例外、依賴授權白名單、音檔來源、`verbatim_excerpt` ≤ 250 字與法律聲明 UI 掛載 | 0 違規錯誤 |
| 9 | `node scripts/test-generators.mjs` | 全部 **114 個註冊出題器（含 111 支動態單元函式）× 100 題**壓測：選項去重、邊界值、負數、除法餘數、百分率四捨五入 | 0 例外、0 錯誤 |
| 10 | `node scripts/test-fsrs.mjs` | FSRS 間隔重複排程、遷移與熟練階段 | 全數通過 |
| 11 | `node scripts/test-interleaving.mjs` | 交錯練習分科護欄、4 新 + 2 舊比例與跨學期回溯 | 全數通過 |
| 12 | `node scripts/test-phase3-4.mjs` | 選項排除、分齡語速、JSON 匯入還原與 v2 遷移 | 全數通過 |
| 13 | `node scripts/test-lesson-synthesizer.mjs` | 自動微課程合成與手寫優先覆蓋護欄 | 0 錯誤 |
| 14 | `node scripts/test-daily-study.mjs` | 每日學習任務、連續打卡與斷簽重置 | 全數通過 |
| 15 | `npx vitest run` | React 元件與核心學習流程／回歸 UI 測試（`src/components/__tests__/`） | 全部測試檔 passed |
| 16 | `tsc --noEmit && vite build` | TypeScript 嚴格型別檢查與正式環境打包（Workers 發布前不得帶 `VITE_BASE_PATH`） | 0 錯誤、0 斷裂匯入 |

## 2. 變更類型 → 強制驗證矩陣（Change-Triggered Verification Matrix）

為避免遺漏關鍵檢查，**交付前必須依本次實際改動範圍跑滿對應指令，並於回覆中附上實測結果**：

| 變更範圍 | 強制必跑指令 | 必附驗證證據 |
| --- | --- | --- |
| **UI／CSS／版面／元件**<br>（`src/components/**`、`src/index.css`、`src/App.tsx`） | `npm run build` ＋ **`npm run test:e2e`** | 五視口 `0` 水平溢出、`0` Console／404 錯誤、注音開啟 `<rt>` 零裁切、核心 CTA 高度達標 |
| **純 HTML 互動解說頁／共用引擎**<br>（`public/papermorph/**`、`papermorphManifest.*`） | `npm run build`（含 `audit:explainers`）＋ **`npm run test:e2e`** | `libJs` 與單章體積數據、零 inline `<script>`、iframe 三視口防溢出、注音 `<rt>` 同步、分類解鎖與離線 503 降級 |
| **題庫／微課程／重點整理／注音／生字／音檔**<br>（`src/data/**`、`public/audio/**`、`content/**`） | `npm run build` ＋ **`npm run audit:copyright`** ＋ **`npm run check:ids`** ＋ **`npm run audit:distractor`** | 異動題號清單、既有 `id` `0` 遺失、盲猜率報告（全站 ≤28%、單科 ≤30%）、孤兒音檔 `0`、著作權合規 `0` 錯誤 |
| **動態出題器／Hooks／核心演算法**<br>（`src/utils/**`、`src/hooks/**`） | `npm run build` ＋ 對應 Vitest／Node 測試 ＋（若連動 UI）**`npm run test:e2e`** | 動態出題器 100 次壓測數據、回歸測試檔名稱與 passed 數 |
| **PWA／建置／部署設定**<br>（`public/sw.js`、`public/_headers`、`vite.config.ts`、`wrangler.jsonc`） | `npm run build` ＋ **`npm run check:deploy:workers`**（若驗 GitHub Pages 則加測 `VITE_BASE_PATH=/edu-quiz-play/` 建置＋`--target=pages`，最後再恢復根路徑建置） | `dist/index.html` 子路徑檢查結果、`CACHE_NAME` 一致性與是否已升版說明 |
| **修復任何 P1／P2 Bug** | 上述對應指令 ＋ **新增對應回歸測試或靜態護欄規則** | 回覆與審查須寫明「為何既有測試未攔截」與「已補上的護欄檔名／規則」 |
| **重大改版／發版前總驗收** | **`npm run qa:full`**（`npm run build && npm run check:ids && npm run test:e2e`）＋ `npm run check:deploy:workers` | 三層防線全數實測結果 |

## 3. 補充單項指令速查

- 著作權與授權合規快檢：`npm run audit:copyright`（附加 `--report` 輸出棘輪風險清冊）
- 注音字典與生字庫快檢：`npm run audit:zhuyin`
- 靜態音檔孤兒與有效性快檢：`npm run audit:assets`
- 純 HTML 互動解說靜態快檢：`npm run audit:explainers`
- 既有靜態題目 `id` 鎖定檢查：`npm run check:ids`（PR 分支比對可用 `node scripts/check-question-ids.mjs --base origin/main`；腳本自測 `--self-test`）
- 題庫正確性與簡體字快檢：`npm run test:accuracy`
- 課綱同步與微課程護欄：`npm run validate:content`
- 誘答與盲猜基準報告：`npm run audit:distractor`
- 動態數學 100 次壓測：`npm run test:generators`
- UI 元件測試：`npm run test:ui`（或 `npx vitest run <test-file>`）
- 真實瀏覽器 E2E 巡檢：`npm run test:e2e`（`playwright.config.ts` 會自動啟動 `vite preview`；獨立 PR Workflow 為 `.github/workflows/e2e.yml`）
- Workers 安全部署（先建置並檢查無 `/edu-quiz-play/` 污染再部署）：`npm run deploy:workers`

## 4. Playwright 實機巡檢涵蓋範圍（`e2e/qa-guardrails.spec.ts`）

1. **五視口版面紅線與健康度矩陣**：
   - `1440 × 900`（桌機）、`1024 × 768`（平板橫向）、`768 × 1024`（平板直向）、`390 × 844`（標準手機）、`360 × 740`（小螢幕手機）。
   - 嚴格攔截：`pageerror`、同源 `console.error`、同源 HTTP `>= 400`、水平溢出、核心 CTA（`先學觀念`、`直接測驗`、`開始挑戰`、`朗讀本幕`、`注音：開／關`）高度過小。
2. **核心學習閉環與模組煙霧測試**：
   - 首頁切換年級（無閃現空資料）→ 進入微課程（`LessonPlayer`）實測開啟／關閉注音並檢查 `<ruby>/<rt>` 在桌機與 `768px` 平板皆無垂直／水平裁切 → 切換下一幕 → 闖關答題（`BattleArena`）與撤退 → 依序巡檢 `錯題本`、`考前複習`、`手寫國字`、`英雄商店`、`老師出題`（含家長鎖保護入口確認）、`對戰模式`（`SiblingDuoArena`）→ `page.reload()` 驗證 `localStorage` 進度持久化。
3. **純 HTML 互動解說三視口與互動閉環**：
   - 六上數學「圓面積與扇形面積」（32 等分切拼、iframe 注音動態渲染防裁切、三視口零溢出、切回簡潔卡片版／互動解說版切換）＋ 六上自然「熱的傳播方式」（試管頂部加熱冰塊不融、6 情境分類全對解鎖並一鍵進入 `BattleArena`）。
4. **離線 503 自動降級**：
   - 模擬 `/papermorph/.../index.html` 回傳 HTTP 503，確認自動顯示提示並切回 React 簡潔卡片版，且無 SPA 站中站巢狀或未捕獲例外。

### 延伸人工／深度複測清單（非自動化補強）
- 實際音效／TTS 朗讀語調與本土語 MP3 聽感（無頭瀏覽器不驗證實際音量品質）。
- 雙人對戰 180° 旋轉操作手感與平板觸控筆手寫國字筆順動畫流暢度。
- 離線斷網情境下 PWA `sw.js` 更新提示與舊快取清除。

## 5. 驗證結果回報規範

交付回覆中必須明確附上：
- **修改的檔案清單**
- **異動的題號／微課程 ID**（無則標明「無」）
- **執行的驗證指令與實測通過數據**（不可推估或沿用舊數字；須列出實際跑出的靜態題數、微課程堂數、注音與音檔統計、動態出題器數 × 100 題、Vitest 通過數、`tsc`／`vite build`、`check:ids`、`check:deploy:workers` 與 `test:e2e` 結果）
- **若為 Bug 修復，須附防復發說明**（原測試漏接原因＋新增的回歸測試或靜態護欄）
