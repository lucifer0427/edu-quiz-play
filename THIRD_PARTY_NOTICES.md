# 第三方授權與著作權聲明（Third-Party Notices）

本專案（**知識大冒險 EduQuiz Play**）之原創程式碼、UI 設計與自編學習內容採用 [MIT License](LICENSE) 授權；但下列第三方資料、音檔、字庫與字型**排除於 MIT 授權範圍之外**，各自適用其原始授權條款。

---

## 1. 獨立非官方聲明與商標指示性使用（Trademark Disclaimer）

- 本平台為獨立開發之學習輔助工具，**非出版社官方教材**（非康軒、南一、翰林、何嘉仁、真平或其他任何教科書出版社、政府機關或學校之官方產品），亦未與其建立授權、背書或合作關係。
- 畫面中提及之出版社名稱與冊別僅作為台灣《商標法》第 36 條第 1 項第 2 款所稱之**指示性合理使用（純文字課綱進度對照）**；各相關商標之權利均歸屬原權利人所有。
- 本平台不收錄任何教科書課文全文、出版社插圖、封面截圖或學校段考原題；所有練習題、微課程與重點整理均為獨立原創編寫。

---

## 2. 教育部辭典與本土語音檔（CC BY-ND 3.0 TW）

下列資源採 **創用 CC「姓名標示-禁止改作」3.0 臺灣授權條款（CC BY-ND 3.0 TW）** 釋出（https://creativecommons.org/licenses/by-nd/3.0/tw/ ）。本平台僅原封不動呈現／播放，未對個別詞條或原音進行剪輯、變速或改作；未來更新將以教育部官方釋出之資源下載包為準：

| 資產 | 用途 | 權利人與來源 | 授權條款 |
| --- | --- | --- | --- |
| 本土語（臺灣台語）示範原音 MP3（`public/audio/minnan/`） | 閩南語單元示範發音播放 | 中華民國教育部《臺灣台語常用詞辭典》（https://sutian.moe.edu.tw/ ） | CC BY-ND 3.0 TW |
| 本土語（臺灣客語）示範原音 MP3（`public/audio/hakka/`） | 客語單元示範發音播放 | 中華民國教育部《臺灣客語辭典》（https://hakkadict.moe.edu.tw/ ） | CC BY-ND 3.0 TW |
| 國語注音對照資料（`src/data/zhuyinDict.json`） | 低年級閱讀注音輔助標註 | 中華民國教育部《重編國語辭典修訂本》（https://dict.revised.moe.edu.tw/ ，建置來源參照官方公眾授權資料與 `moedict-data` 轉換結構） | CC BY-ND 3.0 TW |

---

## 3. 漢字筆順字庫與字型

| 資產 | 用途 | 來源與權利人 | 授權條款 |
| --- | --- | --- | --- |
| `hanzi-writer` | 互動式筆順動畫與描紅元件 | https://github.com/chanind/hanzi-writer | MIT License |
| `hanzi-writer-data`（經 CDN 按需載入並由 SW 快取） | 國字筆順向量外框資料 | Make Me a Hanzi（https://github.com/skishore/makemeahanzi ）／源自文鼎科技（Arphic Technology）釋出字型 | Arphic Public License（圖形筆順）／GNU LGPL v3（字典資料） |
| Noto Sans TC、Fredoka | 網頁繁體中文與英數字體 | Google Fonts（https://fonts.google.com/ ） | SIL Open Font License 1.1（OFL 1.1） |

---

## 4. 軟體依賴套件授權

本專案透過 `npm` 引入之開源依賴（涵蓋 `react`、`tailwindcss`、`lucide-react`、`three`、`ts-fsrs`、`canvas-confetti`、`lz-string`、`qrcode`、`vite`、`vitest`、`@playwright/test` 等）均已由 `scripts/audit-copyright-compliance.mjs` 自動驗證屬於寬鬆相容白名單（`MIT`、`Apache-2.0`、`BSD-2-Clause`、`BSD-3-Clause`、`ISC`、`0BSD`、`BlueOak-1.0.0`、`MPL-2.0`、`CC-BY-4.0`），不含 `GPL`、`AGPL`、`SSPL` 或 `CC-BY-NC` 套件。

---

## 5. 侵權通知與下架窗口（Notice & Takedown）

如您為任何著作權人或權利代理人，認為本平台內任何文字、音檔、連結或使用者匯入分享內容有侵害權益或歸屬標示不全之虞，請透過本專案 GitHub Issues 回報，我們將於收到通知後儘速查核並修正或下架：

- **回報窗口**：https://github.com/lucifer0427/edu-quiz-play/issues
