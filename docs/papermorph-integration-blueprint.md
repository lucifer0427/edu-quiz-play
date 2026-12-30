# EduQuiz Play × 純 HTML 互動解說輕量版架構藍圖

> 定位：吸收 [DozenTwelve/Papermorph](https://github.com/DozenTwelve/Papermorph)（MIT 授權）的「節拍動畫＋互動操作」教學方法論，改以自研極簡共用引擎（**零 MP3、零影片、零外部託管**）打造可 100% 離線運作的純 HTML 互動解說頁，強化臺灣國小 108 課綱微課程理解力，同時兼顧雙站台純靜態部署與既有認知負荷防禦原則。
> 關聯文件：[課程教學模組實作計畫](./lesson-module-plan.md)、[教育品質與評量精準度精進計畫](./pedagogical-refinement-plan.md)、[AGENTS.md](../AGENTS.md)
> 更新日期：2026-12-30
> 狀態：兩波純 HTML 互動解說（共 6 單元、4 科目、5 大共用積木）與地圖總覽篩選已全數完成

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

## 二、整體架構與資料流

```text
edu-quiz-play（React 19 + Vite SPA，雙站台：GitHub Pages /edu-quiz-play/ & Cloudflare Workers /）
│
├── [地圖探索] WorldMap.tsx + CurriculumFilterBar.tsx
│     ├── StageCard.tsx 顯示「✨ 附互動解說」／「✓ 已學互動解說」徽章
│     └── 「僅看互動解說 (N)」切換跨年級／跨學期／跨科總覽（InteractiveExplainerList.tsx）
│
├── [入口] AppViewRouter.tsx ──► LessonPlayer.tsx（支援單課 defaultZhuyin 獨立預設開啟）
│     │
│     ├─► 查詢靜態索引 src/data/curriculum/papermorphManifest.json（依 stageId 精準對應，含年級／學期／科目）
│     │
│     ├─► 【互動解說模式】（命中 manifest 且未手動切回卡片版）
│     │     ├── 外層 React 外框：保留返回地圖、注音開關、慢速／自動朗讀偏好、「切回簡潔卡片版」切換鈕
│     │     ├── 內層隔離 <iframe src="${BASE_URL}papermorph/${slug}/">
│     │     │     ├── 自研極簡共用引擎：public/papermorph/lib/
│     │     │     │     ├── theme-tw.css         （明亮護眼主題、44px 觸控、>=14px 內文、注音防裁切樣式）
│     │     │     │     ├── bridge.js            （嚴格 origin 校驗 postMessage、Web Audio 輕音效、錯誤回報）
│     │     │     │     ├── primitives.js        （5 大教學積木：滑桿、開關、分類、熱點探索、SVG 補間）
│     │     │     │     └── explainer-core.js    （4–6 拍步進狀態機、自動播放、鍵盤快捷鍵、安全 DOM 注音渲染）
│     │     │     └── 單元章節：public/papermorph/<slug>/index.html + chapter.js（嚴禁 inline <script>）
│     │     └── postMessage 雙向協定（嚴格校驗 event.origin === window.location.origin & event.source）
│     │           ├── Parent → Child: INIT_PREFS | PREFS_UPDATE | ZHUYIN_DATA
│     │           └── Child → Parent: READY | RESIZE | PROGRESS | SPEAK_TEXT | STOP_SPEECH |
│     │                               REQUEST_ZHUYIN | CHECKPOINT_RESULT | COMPLETED |
│     │                               REQUEST_START_QUIZ | REQUEST_EXIT_COMPLETED |
│     │                               REQUEST_SKIP_TO_QUIZ | RUNTIME_ERROR
│     │
│     └─► 【React 原生簡潔卡片模式】（其餘單元＋手動切換／離線 503／逾時自動降級備援）
│
└── [製作規範與三層 QA 防線]
      ├── .agents/skills/edu-quiz-explainer/SKILL.md   （單元腳本規劃、5 大積木、注音註冊、CSP 與 QA 規範）
      ├── scripts/validate-explainers.mjs              （掛入 npm run build：第 15 道靜態防呆與 _headers 疊加模擬）
      ├── src/components/__tests__/PapermorphLessonFrame.test.tsx  （Vitest 橋接／徽章／defaultZhuyin／降級測試）
      └── e2e/qa-guardrails.spec.ts                    （Playwright 五視口、總覽篩選、6 單元互動、注音防裁切、503 降級）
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
- 頂部外框「注音：開／關」直接控制 `iframe` 內部文字；標記 `defaultZhuyin: true` 的低年級單元會於進入時自動開啟注音，但保留獨立 `sessionZhuyin` 狀態避免覆寫高年級全域偏好。
- `iframe` 不重複載入 `zhuyinDict.json`（省體積）：需要顯示注音時透過 `REQUEST_ZHUYIN` 將各段落純文字送交父層，父層以既有 [`zhuyinRuby.ts`](../src/utils/zhuyinRuby.ts) 轉換後回傳 `RubySegment[]`，`explainer-core.js` 以 `document.createElement` 安全建立 `<ruby>/<rt>`（**零 `innerHTML`**，徹底防範 XSS 與簡體注音落差），並於標題（`H1`–`H6`）同步維護 `aria-label` 保持無障礙名稱完整。

### 3.4 三大生產防呆（必守紅線）
1. **[`public/_headers`](../public/_headers)**：`/*` 加入 `frame-src 'self'`；`/papermorph/*` **必須使用 Cloudflare `! X-Frame-Options` 與 `! Content-Security-Policy` detach 語法**（`!` 後須加一個空白），移除上層 `DENY`／`frame-ancestors 'none'` 後再設定 `SAMEORIGIN` 與 `frame-ancestors 'self'`，避免標頭疊加導致瀏覽器擋掉 iframe；全程零 inline `<script>`，維持 `script-src 'self'`。
2. **[`public/sw.js`](../public/sw.js)**：獨立攔截 `/papermorph/`（採 network-first＋寫入快取），離線且未快取時回傳 **`503`**（**禁止**回退 `./index.html` 避免「站中站」巢狀），觸發 `PapermorphLessonFrame` 自動降級回 React 卡片版；目前 `CACHE_NAME` 同步遞增為 `edu-quiz-play-v30`。
3. **雙站台子路徑安全**：前端一律查表 `papermorphManifest.json` 並以 `${import.meta.env.BASE_URL}papermorph/${slug}/`（`/` 結尾，避免 Cloudflare Workers 307 轉址）載入；解說頁內所有資源一律採**相對路徑**（`../lib/...`、`./chapter.js`），相容 GitHub Pages（`/edu-quiz-play/`）與 Cloudflare Workers（`/`）。

### 3.5 自動化靜態護欄（`scripts/validate-explainers.mjs`）
已掛入 `npm run build`（`npm run audit:explainers`）：
- 驗證 `papermorphManifest.json` Schema（含 `academicYear`、`grade`、`semester`、`subjectId`、`defaultZhuyin`）、無重複 `stageId`/`slug`、所有 `stageId` 存在於 `src/data/curriculum/lessons/`。
- 驗證 `public/papermorph/lib/` 與每個章節的 `index.html`、`chapter.js` 實體存在。
- 掃描 `public/papermorph/` 所有檔案：**零簡體字**、**零 inline `<script>`**、**零 `/` 開頭硬編碼資源路徑**、**零 `U+FFFD`／`TODO`／`FIXME`／`NaN`**。
- **模擬 Cloudflare Workers `_headers` 疊加順序與 `! ` detach 解析**：驗證 `/` 僅有單一 `DENY`、`/papermorph/*` 僅有單一 `SAMEORIGIN` 與 `frame-ancestors 'self'` 且無重複安全標頭。
- 體積預算護欄：單章目錄 `<= 300 KB`、共用 `lib/` 總 JS `<= 40 KB`。

---

## 四、已實作互動解說單元（共 6 單元，涵蓋 4 科目與 3 種格式）

| 科目 | 格式 | `stageId` | 目錄 `slug` | 互動拍數設計 |
| --- | --- | --- | --- | --- |
| **數學（六上）** | `lesson` | `115-s1-g6-math-u7` | `g6-math-circle-area` | 5 拍：半徑直覺 → 切拼長方形滑桿 → 公式推導 → 扇形滑桿 → 4 卡分類檢查點 |
| **自然（六上）** | `lesson` | `115-s1-g6-science-u2-l2` | `g6-science-heat-transfer` | 5 拍：導熱賽跑 → 試管對流逆轉 → 營火與真空輻射 → 三機制總表 → 6 卡分類檢查點 |
| **數學（五下）** | `lesson` | `115-s2-g5-math-u8` | `g5-math-ratio-percent` | 5 拍：百格比率板 → 打折 vs. off 雙滑桿 → 加二成五避錯 → 整除擴分換算 → 4 卡分類檢查點 |
| **自然（六上）** | `lesson` | `115-s1-g6-science-u4-l2` | `g6-science-electromagnet` | 5 拍：磨漆通斷電 → 磁極反轉 → 圈數與軟鐵棒強弱 → 電磁鐵比較 → 6 卡分類檢查點 |
| **社會（五下）** | `explore` | `115-s2-g5-social-u2-l2` | `g5-social-treaty-ports` | 5 拍：四大通商口岸熱點地圖 → 北茶南糖樟腦地圖 → 馬偕／馬雅各／巴克禮 → 影響總表 → 6 卡史實檢查點 |
| **國語（一上）** | `picture-book` | `115-s1-g1-mandarin-u1-l4` | `g1-mandarin-find-words` | 4 拍（`defaultZhuyin: true`）：公園找一找象形字 → 部首變身家族 → 日與目比一比 → 6 詞歸類檢查點 |

---

## 五、後續選配擴充

- **依需求擴充更多單元**：可直接使用 [edu-quiz-explainer/SKILL.md](../.agents/skills/edu-quiz-explainer/SKILL.md) 與既有 5 大共用積木新增中高年級數理、社會地圖或低年級繪本單元。
- **選配外部多媒體（暫緩）**：若未來需要為少數旗艦單元加掛預錄配音或匯出 1080p MP4 上架 YouTube（`youtube-nocookie.com`），可在既有 `papermorphManifest.json` 擴充選配欄位即可，核心純 HTML 引擎架構無須推翻重寫。
