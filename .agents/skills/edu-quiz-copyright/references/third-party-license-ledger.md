# 第三方資料與授權台帳登記 SOP

每當專案引入新的**外部資料集、靜態音檔、字型、CDN 資源或開源套件**時，依下列步驟完成登記：

1. **查證一手授權頁**：取得官方網站的版權聲明／LICENSE URL 與釋出日期，禁止憑部落格或轉載文章判定授權。
2. **確認相容性**：比對 [taiwan-ip-matrix.md](./taiwan-ip-matrix.md)，確認無 `GPL`／`AGPL`／`CC-BY-NC` 限制；若為 `CC BY-ND 3.0 TW`，確認使用方式為「原樣嵌入播放／查閱，不剪輯、不變速重編碼、不更動詞條音義」。
3. **同步更新三處紀錄**：
   - 根目錄 `THIRD_PARTY_NOTICES.md`（寫明名稱、用途、授權類型、來源連結、版本／下載日期）。
   - `src/components/LegalAttributionModal.tsx`（面向終端使用者／家長之清晰歸屬條目）。
   - 若為本土語音檔，同步登記於 `scripts/local-lang-audio-manifest.json`（含 `sourceUrl` 與對應檔名）。
4. **執行自動化驗證**：跑 `npm run audit:copyright` 與 `npm run audit:assets`，確認 `0` 孤兒、`$0` 未登記資產、`0` 黑名單依賴。

## 既有核心第三方資產清單摘要

- **教育部《臺灣台語常用詞辭典》音檔**：CC BY-ND 3.0 TW（`https://sutian.moe.edu.tw/`）
- **教育部《臺灣客語辭典》音檔**：CC BY-ND 3.0 TW（`https://hakkadict.moe.edu.tw/`）
- **教育部《重編國語辭典修訂本》**：CC BY-ND 3.0 TW（`https://dict.revised.moe.edu.tw/`，經 `moedict-data` 轉換索引）
- **Make Me a Hanzi / `hanzi-writer-data`**：Arphic Public License（圖形筆順）／ GNU LGPL v3（字典資料，僅透過 CDN 按需載入）
- **Google Fonts（Noto Sans TC / Fredoka）**：SIL Open Font License 1.1
