# EduQuiz Play × 純 HTML 互動解說輕量版架構藍圖

> 定位：吸收 [DozenTwelve/Papermorph](https://github.com/DozenTwelve/Papermorph)（MIT 授權）的「節拍動畫＋互動操作」教學方法論，改以自研極簡共用引擎（**零 MP3、零影片、零外部託管**）打造可 100% 離線運作的純 HTML 互動解說頁，強化臺灣國小 108 課綱微課程理解力，同時兼顧雙站台純靜態部署與既有認知負荷防禦原則。
> 關聯文件：[課程教學模組實作計畫](./lesson-module-plan.md)、[教育品質與評量精準度精進計畫](./pedagogical-refinement-plan.md)、[AGENTS.md](../AGENTS.md)
> 更新日期：2026-12-30
> 狀態：雙層混合架構（**通用純 HTML 引擎涵蓋 1,001 課綱＋8 綜合冒險＝1,009 關 100% 覆蓋＋30 個客製旗艦互動單元**、19 種視覺模板、15 科學子模式與 5 大共用積木）與跨年級「精選旗艦互動」總覽已全數上線並完成靜態＋VM 冒煙護欄強化（`CACHE_NAME=edu-quiz-play-v38`）

---

## 一、為何選擇「純 HTML 互動解說輕量版」

| 面向 | 含預錄語音與影片版 | 純 HTML 互動解說輕量版（現行定案） |
| --- | --- | --- |
| **單章體積** | 約 2–5 MB（95% 為 MP3） | **約 15–120 KB**（純 HTML / CSS / SVG / 外部 JS） |
| **100 章總體積** | 約 200–500 MB（須外接託管） | **約 3–10 MB**（直接放主專案 `public/papermorph/`） |
| **外部服務依賴** | 需 R2／獨立媒體站／YouTube | **零外部服務**（GitHub Pages 與 Cloudflare Workers 雙站台直上，100% 離線可用） |
| **語音與音效** | Python `uv` + Edge TTS + `ffmpeg` | **橋接既有免費 Web Speech（[`src/utils/speech.ts`](../src/utils/speech.ts)）＋輕量 Web Audio 合成音效**（0 KB 音檔） |
| **學習節奏** | 偏被動跟隨音軌播放 | **主動步進互動舞台（4–6 拍）**：孩子自行點「下一步」或自動播放，隨時拉滑桿、切開關、動手分類 |
| **防猜與 QA** | 需額外校準中文 TTS 時間戳 | 直接納入專案**三層 QA 防線**（`validate-explainers.mjs`＋Vitest＋Playwright 五視口與離線降級 E2E） |

---

## 二、整體架構與資料流（雙層混合架構）

```text
edu-quiz-play（React 19 + Vite SPA，雙站台：GitHub Pages /edu-quiz-play/ & Cloudflare Workers /）
│
├── [地圖探索] WorldMap.tsx + CurriculumFilterBar.tsx
│     ├── StageCard.tsx 區分「✨ 旗艦互動解說」（紫底，Tier 2）與「附互動解說／附互動解說·3D」（藍底，Tier 1）
│     └── 「精選旗艦互動 (30)」切換跨年級／跨學期／跨科總覽（InteractiveExplainerList.tsx）
│
├── [入口] AppViewRouter.tsx ──► LessonPlayer.tsx（resolveInteractiveExplainer 雙層分流）
│     │
│     ├─► 【Tier 2：客製旗艦互動解說】（30 單元，登記於 papermorphManifest.json）
│     │     └── <iframe src="${BASE_URL}papermorph/${slug}/">（專屬動畫實驗室＋分類檢查點）
│     │
│     ├─► 【Tier 1：通用純 HTML 互動解說引擎】（全站其餘課綱關卡，1,001／1,001 堂課 100% 覆蓋）
│     │     ├── <iframe src="${BASE_URL}papermorph/universal/">（68.8 KB，支援全部 19 種 visualSpec.templateId）
│     │     ├── stage-math.js（6 模板）、stage-science.js（7 模板）、stage-concept.js（6 模板）
│     │     ├── 3D 關卡（27 堂）提供「開啟 3D 立體模型」一鍵交接回 React Three.js 立體觀察
│     │     └── 本土語辭典連結經父層白名單（sutian.moe.edu.tw / hakka.dict.edu.tw）安全開啟
│     │
│     ├─► 共用引擎：public/papermorph/lib/（libJs 36.8 KB <= 40 KB，零 inline <script>、零 innerHTML）
│     │     └── postMessage 協定新增：INIT_LESSON_PAYLOAD | REQUEST_OPEN_3D | OPEN_EXTERNAL_LINK
│     │
│     └─► 【React 原生簡潔卡片模式】（手動切換／離線 503／逾時自動降級備援）
│
└── [製作規範與三層 QA 防線]
      ├── .agents/skills/edu-quiz-explainer/SKILL.md   （單元腳本規劃、5 大積木、注音註冊、CSP 與 QA 規範）
      ├── scripts/validate-explainers.mjs              （第 15 道靜態防呆、_headers 疊加模擬、100% 模板／子模式／形狀覆蓋＋Node VM 冒煙）
      ├── src/components/__tests__/PapermorphLessonFrame.test.tsx  （Vitest 雙層分流／3D／白名單／降級測試）
      └── e2e/qa-guardrails.spec.ts                    （Playwright 8 支測試涵蓋五視口、旗艦、通用＋3D 交接、503 降級與回歸驗證）
```

---

## 三、核心規格定案

### 3.1 教學節奏與認知負荷控制
- **結構**：**4–6 拍（約 2–3 分鐘）**，每拍 1–2 句精簡臺灣正體解說＋大型動態 SVG 舞台＋必要操作控件（不加無關裝飾動畫與背景音樂）。
- **結尾動手檢查點**：必備 **1 題動手操作檢查點**（例：辨識分類、公式避錯），通過後解鎖 `+10 XP` 與「**完成學習，進入實戰驗證！**」；同時保留「**跳過檢查點，直接挑戰測驗**」（不給 XP），與既有 [LessonPlayer.tsx](../src/components/LessonPlayer.tsx) 規則完全一致。

### 3.2 五大可複用教學積木（`public/papermorph/lib/primitives.js`）
1. **`createSliderLab`**：數值滑桿＋`−`/`+` 44px 微調鈕＋預設值快捷鈕＋即時算式／數值顯示。
2. **`createExperimentToggle`**：`role="radiogroup"` 分段式 A／B／C 實驗對照開關。
3. **`createTapOrDragClassifier`**：同時支援**指標拖曳**與**點選項目 → 點選分類籃**（含鍵盤 `Enter`/`Space` 操作），即時回饋與全對過關回呼。
4. **`createHotspotScene`**：SVG 地圖／繪本熱點探索積木（點擊／鍵盤 `Enter`/`Space` 圓點、`>= 44px` 切換鈕、進度計數、說明卡注音同步與 `onAllVisited` 回呼）。
5. **`svgAnim`**：`svgEl` 宣告式建立 SVG、`animateValue` 平滑補間（遵循 `prefers-reduced-motion`）、`clearEl` 安全清空。

### 3.3 注音即時同步（`REQUEST_ZHUYIN` → `ZHUYIN_DATA`）
- 頂部外框「注音：開／關」直接控制 `iframe` 內部文字；一年級與標記 `defaultZhuyin: true` 的低年級單元會於進入時自動開啟注音，並保留獨立 `sessionZhuyin` 狀態避免覆寫高年級全域偏好。
- `iframe` 不重複載入 `zhuyinDict.json`（省體積）：透過 `REQUEST_ZHUYIN` 送交父層轉換後回傳 `RubySegment[]`，以 `document.createElement` 安全建立 `<ruby>/<rt>`（**零 `innerHTML`**），標題同步維護 `aria-label`。

### 3.4 三大生產防呆（必守紅線）
1. **[`public/_headers`](../public/_headers)**：`/*` 加入 `frame-src 'self'`；`/papermorph/*` 使用 `! X-Frame-Options` 與 `! Content-Security-Policy` detach 語法，確保單一 `SAMEORIGIN` 與 `frame-ancestors 'self'`；全程零 inline `<script>`。
2. **[`public/sw.js`](../public/sw.js)**：獨立攔截 `/papermorph/`（network-first＋快取），離線未快取回傳 **`503`**（禁止回退 `./index.html`）；目前 `CACHE_NAME` 為 `edu-quiz-play-v38`。
3. **雙站台子路徑安全**：前端一律查表並以 `${import.meta.env.BASE_URL}papermorph/${slug}/`（`/` 結尾，避免 Workers 307 轉址）載入；解說頁內所有資源一律採相對路徑。

### 3.5 自動化靜態護欄（`scripts/validate-explainers.mjs`）
已掛入 `npm run build`（`npm run audit:explainers`）：
- 驗證 `papermorphManifest.json` Schema、實體檔案存在性、無重複 `stageId`/`slug`。
- 掃描 `public/papermorph/` 所有檔案：**零簡體字**、**零 inline `<script>`**、**零 `/` 開頭絕對路徑**、**零 `U+FFFD`／`TODO`／`FIXME`／`NaN`**。
- 模擬 Cloudflare Workers `_headers` 疊加順序與 `! ` detach 解析（驗證 `/`、旗艦與 `/papermorph/universal/`）。
- 驗證通用引擎檔案完整性、體積預算（`universal <= 120 KB`、`lib/*.js <= 40 KB`、單章 `<= 300 KB`）與 **100%（19/19）`visualSpec.templateId` 渲染器覆蓋**。

---

## 四、已實作客製旗艦互動解說（共 30 單元，涵蓋 1–6 年級、6 科目）

| 批次 | 涵蓋年級與科目 | 已上線 `slug`（對應 `stageId`） |
| --- | --- | --- |
| **先導＋前兩波（6 單元）** | 六上數學、六上自然、五下數學、五下社會、一上國語 | `g6-math-circle-area`、`g6-science-heat-transfer`、`g5-math-ratio-percent`、`g6-science-electromagnet`、`g5-social-treaty-ports`、`g1-mandarin-find-words` |
| **Wave A（6 單元）** | 六上數學×2、六下自然、五上自然、五上社會、二上國語 | `g6-math-fraction-div`、`g6-math-speed`、`g6-science-lever`、`g5-science-acid-base`、`g5-social-age-of-discovery`、`g2-mandarin-dictionary` |
| **Wave B（6 單元）** | 四上數學×2、四下數學、四上自然×2、四上社會 | `g4-math-angles`、`g4-math-two-step`、`g4-math-volume`、`g4-science-circuit`、`g4-science-sound`、`g4-social-read-map` |
| **Wave C（6 單元）** | 三上數學、三下數學、三上自然×3、三上英語 | `g3-math-fractions`、`g3-math-two-step`、`g3-science-magnet`、`g3-science-dissolve`、`g3-science-plant`、`g3-english-birthday` |
| **Wave D（6 單元）** | 一上數學、二上數學、二下數學、一上國語、二上生活、一上生活 | `g1-math-clock`、`g2-math-within-200`、`g2-math-within-1000`、`g1-mandarin-hand-in-hand`、`g2-life-protect-trees`、`g1-life-school-day` |

> 其餘 **971 堂課**全部自動由 `public/papermorph/universal/` 通用純 HTML 引擎驅動，達成全站 **1,001／1,001 堂課（100%）** 均支援離線互動解說！


---

## 五、後續選配擴充

- **依需求擴充更多單元**：可直接使用 [edu-quiz-explainer/SKILL.md](../.agents/skills/edu-quiz-explainer/SKILL.md) 與既有 5 大共用積木新增中高年級數理、社會地圖或低年級繪本單元。
- **選配外部多媒體（暫緩）**：若未來需要為少數旗艦單元加掛預錄配音或匯出 1080p MP4 上架 YouTube（`youtube-nocookie.com`），可在既有 `papermorphManifest.json` 擴充選配欄位即可，核心純 HTML 引擎架構無須推翻重寫。
