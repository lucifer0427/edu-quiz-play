---
name: edu-quiz-explainer
description: >-
  Use this skill when authoring, modifying, or validating pure-HTML interactive
  explainers under public/papermorph/ in edu-quiz-play (step-by-step SVG/Canvas
  explainers with zero MP3/video dependencies, live Zhuyin sync, CSP safety, and
  LessonPlayer postMessage bridging).
---

# EduQuiz Play — 純 HTML 互動解說製作指引（Explainer Skill）

本 skill 規範如何在 `edu-quiz-play` 以**自研極簡共用引擎（`public/papermorph/lib/`）**新增或編修純 HTML 互動解說頁。所有頁面採**零 MP3、零影片、零外部 CDN**設計，單章建議 15–120 KB（硬上限 300 KB），直接隨雙站台靜態部署並支援 100% 離線與自動降級。

## 1. 標準製作流程（5 步驟）

1. **對齊課綱真相來源**：
   - 先讀取目標 `stageId` 在 `content/curriculum-sources/` 與 `src/data/curriculum/lessons/` 的既有內容，確認專有名詞、數字公式與史實完全正確，不得自行杜撰或簡化錯誤觀念（如除不盡時必須寫 `≈`，不可寫 `=`）。
2. **規劃 4–6 拍精簡腳本（約 2–3 分鐘）**：
   - 嚴格遵守低認知負荷原則：每拍 **1–2 句臺灣正體解說**＋1 個大型動態 SVG 互動舞台＋1 個核心操作控件；禁止無關背景音樂或裝飾動畫。
   - **最後 1 拍必為動手檢查點**（例：辨識分類、公式避錯），通過後呼叫 `ctx.notifyCheckpointPassed()` 解鎖 `+10 XP` 與「完成學習，進入實戰驗證！」。
3. **建立章節目錄與檔案（`public/papermorph/<slug>/`）**：
   - `index.html`：複製既有範本結構（僅使用相對路徑 `../lib/theme-tw.css`、`../lib/bridge.js`、`../lib/primitives.js`、`../lib/explainer-core.js` 與 `./chapter.js`）。
   - `chapter.js`：以 IIFE 包覆並呼叫 `window.EduExplainerCore.mount({ slug, badge, title, steps, checkpoint })`，優先復用 `ctx.primitives` 的 5 大教學積木。
4. **登記靜態索引**：
   - 在 `src/data/curriculum/papermorphManifest.json` 新增對應項目（`stageId`、`slug`、`title`、`format: "lesson" | "explore" | "picture-book"`、`stepCount`、`supportsZhuyin: true`、`academicYear`、`grade`、`semester`、`subjectId`，低年級預設注音可選填 `defaultZhuyin: true`）。前端嚴禁硬編碼探測路徑，並統一使用 `${BASE_URL}papermorph/${slug}/`（`/` 結尾，避免 Workers 307 轉址）。
5. **執行三層 QA 驗證**：
   - 執行 `npm run audit:explainers`（已串接進 `npm run build`）＋ `npm run test:e2e`（驗證桌面／平板直向 `768px`／手機 `390px`、注音 `<rt>` 零裁切、跨年級「僅看互動解說」總覽、切回卡片版與離線 `503` 自動降級）。

## 2. 共用引擎與 5 大教學積木 API 速查（`public/papermorph/lib/`）

| 檔案／積木 | 用途與呼叫方式 |
| --- | --- |
| `theme-tw.css` | 臺灣國小明亮教學主題：所有按鈕 `min-height: 44px`、內文 `>= 14px`、內建 `.zhuyin-ruby-wrap` 防裁切與 `.exp-hotspot-*` 探索樣式 |
| `bridge.js` | `postMessage` 雙向安全橋接（嚴格校驗 `origin` 與 `source`）、Web Audio 輕音效（`sfx.tap/step/correct/wrong`）、錯誤自動回報降級 |
| `primitives.createSliderLab(el, opts)` | 數值滑桿＋`−`/`+` 44px 微調鈕＋`presets` 快捷鈕＋即時數值顯示 |
| `primitives.createExperimentToggle(el, opts)` | `role="radiogroup"` A／B／C 實驗對照切換開關 |
| `primitives.createTapOrDragClassifier(el, opts)` | 同時支援**拖曳**與**點選卡片 → 點選分類籃**，內建嘗試回饋與 `onComplete` 過關回呼（務必傳入 `setZhuyinText: ctx.setZhuyinText`） |
| `primitives.createHotspotScene(stageEl, controlsEl, opts)` | SVG 熱點地圖／繪本找物積木（點擊與鍵盤 `Enter`/`Space` 圓點、`>= 44px` 按鈕列、進度計數、說明卡注音同步與 `onAllVisited` 回呼） |
| `primitives.svgAnim` | `svgEl(tag, attrs, children)`、`clearEl(el)`、`animateValue({ from, to, duration, onUpdate })`（自動尊重 `prefers-reduced-motion`） |
| `explainer-core.js` | `EduExplainerCore.mount(config)`：管理步進狀態、自動播放、鍵盤 `←/→`、外框「朗讀這一步」與「注音：開／關」即時同步（`H1`–`H6` 保留 `aria-label`） |

## 3. 安全與在地化硬紅線（違反將被 `validate-explainers.mjs` 攔截）

- **嚴禁 inline `<script>` 與 `innerHTML`**：維持 `public/_headers` 中 `/papermorph/*` 的嚴格 `script-src 'self'` CSP；動態文字與注音 `<ruby>/<rt>` 一律透過 `document.createElement` / `textContent` / `ctx.setZhuyinText()` 建立。
- **Cloudflare `_headers` 疊加防呆**：`/papermorph/*` 必須使用 `! X-Frame-Options` 與 `! Content-Security-Policy`（`!` 後須加一個空白）先移除上層 `DENY`／`frame-ancestors 'none'`，再宣告 `SAMEORIGIN` 與 `frame-ancestors 'self'`；`validate-explainers.mjs` 已內建模擬解析檢查。
- **嚴禁絕對根路徑**：HTML 內所有 `src=`／`href=` 必須為相對路徑（禁止以 `/` 開頭），以相容 GitHub Pages（`/edu-quiz-play/`）與 Cloudflare Workers（`/`）。
- **嚴禁簡體字與亂碼**：所有標題、解說、SVG 文字與按鈕一律為臺灣正體中文（0 簡體字、0 `U+FFFD`、0 `TODO`／`FIXME`／`NaN`）。
- **體積預算**：單章目錄 `<= 300 KB`，共用 `lib/*.js` 總計 `<= 40 KB`（零 MP3、零影片）。
- **原創視覺與著作權（`edu-quiz-copyright`）**：所有 SVG 與插畫須為 100% 原創幾何繪製，禁止引入受著作權保護之卡通／IP 角色、出版社插圖、課本掃描檔或外部未授權圖庫連結。
- **注音連動**：檢查點與熱點說明卡內新增的文字節點務必透過 `ctx.setZhuyinText(node, key, text)` 註冊，避免開啟外框「注音：開」時漏標注音。
