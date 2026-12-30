# src/data/AGENTS.md — 題庫、微課程、重點整理與字音資產著作權紅線

編輯或新增 `src/data/` 目錄下任何題庫、微課程、重點整理、注音或生字資料時，**必須**同時遵守根目錄 [AGENTS.md](../../AGENTS.md) 與 `edu-quiz-copyright` Skill：

1. **100% 原創表達（零容忍）**：
   - `packs/`、`lessons/`、`study-notes/` 與 `study-notes-overrides/` 內的所有題幹、選項、`passage`、解析、教學導讀與速查口訣，均須由團隊／代理獨立原創編寫。
   - **禁止**從 `content/curriculum-sources/` 的 `verbatim_excerpt` 複製長段文字作為正文；**禁止**出現「版權所有」「翻印必究」「擷取自課本第 X 頁」「© 康軒／南一／翰林」等侵權標記。
2. **現代作家作品分界**：對於仍在保護期內（著作人死亡後未滿 50 年）的現代選文，僅得討論結構、修辭技巧與主題價值，或另行編寫平行原創短文；嚴禁節錄原課文句子。
3. **第三方授權資產隔離**：
   - 修改 `zhuyinDict.json`（教育部《重編國語辭典修訂本》CC BY-ND 3.0 TW）時，嚴禁改作個別詞目音讀定義或進行網頁爬蟲，須使用官方釋出資料包並維持姓名標示。
   - 新增任何外部資料集或資源引用前，必須先更新根目錄 [THIRD_PARTY_NOTICES.md](../../THIRD_PARTY_NOTICES.md) 並確認授權相容性（禁止 `GPL`／`AGPL`／`CC-BY-NC`）。
4. **交付前必跑**：修改本目錄後必須通過 `npm run audit:copyright`、`npm run check:ids` 與 `npm run build`。
