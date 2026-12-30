# 知識大冒險 EduQuiz Play

[![Deploy to GitHub Pages](https://github.com/lucifer0427/edu-quiz-play/actions/workflows/deploy.yml/badge.svg)](https://github.com/lucifer0427/edu-quiz-play/actions/workflows/deploy.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-amber.svg)](LICENSE)

專為台灣國小（1–6 年級）學童設計的遊戲化線上學習與測驗平台。採用純前端靜態架構、嚴格安全標頭與 PWA 離線快取，可同時部署於 Cloudflare Workers 與 GitHub Pages，適合親子家庭與班級教學使用。

**線上體驗**：
- Cloudflare Workers：https://edu-quiz-play.terry-lee-0427.workers.dev
- GitHub Pages：https://lucifer0427.github.io/edu-quiz-play/

---

## 核心特色

- **115 學年度 1–6 年級全科一課一關課綱**
  - 覆蓋上、下學期共 **116 份課綱題庫包**、**1,001 個單元關卡**（**16,778 題靜態題** + **1,001 題微課程暖身題** + **114 個數學動態出題器**）。
  - 備註：`catalog-g1..g6.json` 中的 `status`（`verified | partial | unverified`）代表**課綱出處驗證狀態**，而非題庫完成度；全站 116 份題庫包與 1,001 個單元皆已完整備齊測驗題、微課程與重點整理。
  - 低年級涵蓋國語、數學、英語、生活、藝術、健體、綜合；中高年級涵蓋國語、數學、英語、自然、社會、藝術、健體、綜合、電腦與本土語（閩南語／客語）。
- **「看圖就懂」互動圖解 + 小智家教微課程（Micro-Lessons）+ 重點整理**
  - 全站 **1,001 個單元微課程（共 4,120 幕）** 與 **1,001 份重點整理卡片（4,020 張卡片、9,956 個挖空複習詞）**，以先學再測引導「重點閱讀 → 核心概念講解 → 知識架構心智圖 → 實戰例題拆解 → 進場前暖身確認」。
  - 內建互動 SVG 圖解模板（分數／假分數／百分比長條圖、矩形幾何與對稱軸、整數與小數數線、時鐘與圓心角、位值積木、折線圖、槓桿平衡、簡易電路、字詞部件、流程因果、循環、時間軸、概念對照、心智圖）與 `Three.js` 3D 空間積木教具，支援節點點擊朗讀與步進操作。
  - 支援「這段我聽懂了／老師這段有點不懂」即時白話重講與分齡慢速語音朗讀。
- **114 個數學動態無限出題器 + 交錯複習**
  - 全學年數學單元動態出題（每回 6 題即時生成），搭配跨單元「4 新 + 2 舊」交錯複習、三層漸進提示與直填挑戰模式；每日學習目標則跨模式累計當日已作答題數。
- **雙人同機對戰模式（大寶小寶同樂）**
  - 支援 **合作打魔王**、**公平競速賽**（跨年級各自解題）與 **同題即時搶答**（12 秒倒數、答錯鎖定讓對方補答、連擊加分）。
  - 支援平板桌面 **面對面 180° 旋轉**、觸控搶答與桌機鍵盤快捷鍵（玩家 A `1–4`／玩家 B `7–0`），覆蓋數學、國語、英語、生活／自然、社會與全科綜合。
- **FSRS 間隔重複錯題本與考前總複習**
  - 整合 `ts-fsrs` 記憶排程演算法追蹤到期複習題，支援一鍵組卷「考前模擬考」、單元弱點診斷、A4 紙本錯題卷列印，以及答錯即時回看對應微課程。
- **平板手寫國字筆順練習**
  - 整合 `hanzi-writer` 與 1–6 年級國字注音詞彙庫，提供筆順動畫示範、描紅書寫與即時筆畫評分，並可透過 Service Worker 快取離線練習。
- **無障礙、親子防護與零後端老師出題工具**
  - 全站彈窗支援 `role="dialog"`、`aria-modal="true"`、自動聚焦與 `Escape` 關閉；動畫遵循 `prefers-reduced-motion`；內建 `ErrorBoundary` 錯誤復原與模擬考未交卷防呆。
  - 支援多學童本機檔案切換、每日學習任務與連續打卡保護、20 分鐘護眼休息提醒、專注模式、數學教具（九九乘法閃電戰與互動時鐘）與英語拼字練習。
  - 支援 CSV / JSON 上傳、Google Sheets 公開 CSV 連結匯入、`#quiz=` URL Hash 一鍵分享，以及學習進度 JSON 匯出還原與同步碼。

---

## 技術架構

- **前端框架**：React 19 + TypeScript 5.7（`strict: true`）+ Tailwind CSS v4 + Vite 6
- **互動與學習引擎**：`ts-fsrs`（間隔重複）、`hanzi-writer`（漢字筆順）、`three`（3D 空間幾何）、Web Audio API（無外部音檔音效合成）、Web Speech API（分齡語速唸題與英語發音）
- **離線與安全**：`public/sw.js`（Vite hashed assets 與筆順資料 Cache-First，HTML Network-First）、`public/_headers`（嚴格 CSP、`X-Frame-Options: DENY`、`X-Content-Type-Options: nosniff`）
- **測試與驗證**：Vitest + Testing Library（152 項 UI／互動測試，20 份測試檔）搭配 16 支領域自動化檢查腳本與 9 項 Playwright E2E（7 視口）

---

## 本地開發與驗證指令

安裝依賴並啟動開發伺服器：

```bash
npm install
npm run dev
```

常用檢查與測試指令：

```bash
npm run validate:content       # 檢查課綱來源同步與微課程雙層護欄
npm run test:accuracy          # 檢查靜態題庫與微課程暖身題正確性
npm run test:generators        # 抽測全部 114 個數學動態出題器（各 100 題）
npm run test:fsrs              # 驗證 FSRS 記憶排程引擎與原型汙染防護
npm run test:interleaving      # 驗證交錯練習與三層提示遮蔽
npm run test:phase3-4          # 驗證選項排除、語速、JSON 匯入與分享連結
npm run test:lesson-synthesizer # 驗證 1,001 關微課程合成與分齡護欄
npm run test:daily-study       # 驗證每日學習目標與連續打卡寬限
npm run test:ui                # 執行 Vitest UI 與元件互動測試（152 項）
```

執行完整 19 道驗證與正式建置（輸出至 `dist/`）：

```bash
npm run build
```

部署至 Cloudflare Workers（Static Assets，設定於 `wrangler.jsonc`）：

```bash
npm run build && npx wrangler deploy
```

> 若要建置給 GitHub Pages 子路徑（`/edu-quiz-play/`），請設定 `VITE_BASE_PATH=/edu-quiz-play/`（已於 `.github/workflows/deploy.yml` 自動帶入）。注意若接著要執行 `wrangler deploy`，務必最後再跑一次未帶 `VITE_BASE_PATH` 的 `npm run build` 讓 `dist/` 回到 `/` 根路徑。

---

## 專案結構概覽

```text
edu-quiz-play/
├── content/curriculum-sources/   # 115 學年度 116 份課綱證據來源 JSON
├── public/                       # PWA manifest、icon、_headers 與 Service Worker (sw.js)
├── scripts/                      # 課綱同步、題庫與微課程護欄、各引擎自動化測試腳本
├── src/
│   ├── components/               # 關卡地圖、測驗戰鬥、微課程、雙人對戰、模擬考、手寫國字等介面
│   │   ├── duo/                  # 雙人對戰模式模組（設定、分屏／搶答面板、題庫載入）
│   │   ├── lesson-diagrams/      # 看圖就懂 SVG 模板、互動控制器與 Three.js 3D 元件
│   │   └── __tests__/            # Vitest 元件與 hook 自動化測試
│   ├── data/curriculum/          # 同步後的年級目錄、116 份題庫包與微課程腳本
│   ├── hooks/                    # 自訂 React Hooks（useEyeCareTimer、useProfileStorage）
│   └── utils/                    # FSRS、114 個數學出題器、語音、音效、診斷、本機儲存與匯入匯出
├── wrangler.jsonc                # Cloudflare Workers Static Assets 部署設定
└── .github/workflows/deploy.yml  # GitHub Pages 自動驗證與部署流程
```

---

## 老師匯入 CSV / Google Sheets 格式說明

CSV 欄位順序（第一列標題可省略）：

`題目,選項A,選項B,選項C,選項D,正確答案(1-4或A-D),解析,提示(選填)`

若使用 Google 試算表：
1. 建立符合上述欄位的試算表。
2. 點選 **檔案 → 共用 → 發布到網路**，格式選擇 **逗號分隔值 (.csv)**。
3. 複製產生的連結，到網站內的「老師出題」分頁貼上即可即時匯入。

---

## GitHub Pages 自動部署

本專案已內建 [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml)：

1. 推送程式碼至 `main` 分支（或手動觸發 `workflow_dispatch`）。
2. 於 GitHub Repository 的 **Settings → Pages** 將 **Source** 設為 **GitHub Actions**。
3. Workflow 會自動執行 `npm ci` 與完整 `npm run build` 驗證，通過後部署至 GitHub Pages。

---

## 授權條款與著作權聲明

- 本專案之原創程式碼與自編內容採用 [MIT License](LICENSE) 授權。
- 第三方辭典／本土語音檔（教育部 **CC BY-ND 3.0 TW**，原樣使用禁止改作）、漢字筆順字庫（Make Me a Hanzi / Arphic Public License）與字型（SIL OFL 1.1）詳見 [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)。
- 本平台為獨立開發之學習輔助工具，**非康軒、南一、翰林、何嘉仁或真平官方教材**；若有任何授權或著作權疑慮，請至 [GitHub Issues](https://github.com/lucifer0427/edu-quiz-play/issues) 回報。
