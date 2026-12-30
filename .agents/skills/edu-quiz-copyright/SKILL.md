---
name: edu-quiz-copyright
description: >-
  Use this skill when authoring, rewriting, importing, or reviewing quiz packs,
  micro-lessons, study guides (study-notes-overrides/), reading passages, SVG or
  Papermorph visuals, static audio/fonts, NPM dependencies, or publisher/brand
  copy in edu-quiz-play. Enforces Taiwan Copyright Act, Trademark Act, CC
  BY-ND 3.0 TW attribution, permissive dependency allowlisting, and the
  automated audit-copyright-compliance CI gate.
---

# EduQuiz Play — 著作權、商標與授權合規把關指引

本 skill 定義 `edu-quiz-play` 邁向商業級產品品質時的**智慧財產權與法規硬門禁**（以台灣《著作權法》、《商標法》、《公平交易法》及第三方開源／創用 CC 授權條款為準）。詳細法條矩陣見 [taiwan-ip-matrix.md](./references/taiwan-ip-matrix.md)，第三方授權台帳 SOP 見 [third-party-license-ledger.md](./references/third-party-license-ledger.md)。

## 1. 適用原則：棘輪模式（Ratchet Policy）

- **未來所有新增與改寫內容（含 `study-notes-overrides/`、新題庫、新微課程、新 SVG、新套件）**：採 **100% 零容忍阻斷**，未通過以下 8 項檢核不得交付。
- **既有存量資產（16,778 題、116 份課綱、132 個本土語音檔）**：先確保所有 P1 授權漏標與免責聲明到位；若有校名或歷史引用殘留，登記於風險清冊（`node scripts/audit-copyright-compliance.mjs --report`）分批清理，嚴禁為了合規而誤刪既有題目 `id`（改寫時保留原 `id`）。

## 2. 標準 4 步驟合規審查工作流

### 步驟 1：資產盤點與分類
標記本次變動涉及的資產類別：
1. **原創文字內容**：題目、選項、`passage`、解析、微課程、重點整理、速查口訣。
2. **課綱中繼資料**：單元編號、課次名稱、出版社對照（純事實）。
3. **視覺與互動素材**：SVG 圖解、3D 場景、`public/papermorph/`、圖示。
4. **音檔與辭典資料**：`public/audio/`、`zhuyinDict.json`、`hanziVocab.ts`。
5. **程式碼與套件**：`package.json` 新增或升級之 NPM 依賴、CDN 字型／字庫。
6. **品牌與法律文案**：出版社名稱、校名、免責聲明、列印頁尾、匯入提醒。

### 步驟 2：台灣法規決策樹判定
依 [taiwan-ip-matrix.md](./references/taiwan-ip-matrix.md) 逐項確認：
- 是否僅取用「**思想／概念／客觀事實**」（§10-1）而非「具體表達」？
- 學校段考卷、習作、出版社參考書與現代課文**皆受著作權保護**；絕對不可因「教育用途」或「公益免費」誤認適用 §46 或 §51（公開網路平台不適用！）。
- 若涉及出版社名稱（康軒／南一／翰林等），是否僅為純文字**指示性合理使用**（《商標法》§36 I(2)），且無 Logo、封面截圖或官方背書暗示？

### 步驟 3：開源與創用 CC 授權相容性核對
- **允許（白名單）**：`MIT`、`Apache-2.0`、`BSD-2-Clause`、`BSD-3-Clause`、`ISC`、`0BSD`、`BlueOak-1.0.0`、`MPL-2.0`（檔案級）、`CC0`、`CC-BY-4.0`、`SIL OFL 1.1`、`Arphic Public License`、`CC BY-ND 3.0 TW`（**僅限原封不動引用且強制姓名標示**）。
- **嚴禁（黑名單，阻斷建置）**：`GPL*`、`AGPL*`、`SSPL*`、`BUSL*`、`CC-BY-NC*`、`Proprietary`、`UNLICENSED` 或任何來源不明之網路圖檔／音檔。
- 若新增外部資料／套件／音檔，依 [third-party-license-ledger.md](./references/third-party-license-ledger.md) 同步更新根目錄 `THIRD_PARTY_NOTICES.md` 與 `LegalAttributionModal.tsx`。

### 步驟 4：執行自動化 CI 門禁
```bash
npm run audit:copyright
```
若有棘輪警告清冊需求，執行：
```bash
node scripts/audit-copyright-compliance.mjs --report
```

## 3. 交付前 8 項強制檢核清單（任一未過即阻斷）

- [ ] **100% 原創表達**：無抄錄教科書課文、習作、參考書口訣、段考原題。
- [ ] **課綱摘錄合規**：`content/curriculum-sources/` 的 `verbatim_excerpt` 皆 ≤ 250 字元且僅含行政課表事實。
- [ ] **現代著作隔離**：現代作家作品僅探討主題／寫作手法，無原句節錄。
- [ ] **商標非官方聲明**：出版社名稱無 Logo／封面使用，公開 UI、授權彈窗與列印頁尾具備「非出版社官方教材」免責聲明。
- [ ] **教育部 CC BY-ND 3.0 TW 合規**：本土語音檔與國語辭典保留姓名標示，且無剪輯／變速／改作或新增網頁爬蟲抓取邏輯（未來更新限用官方釋出包）。
- [ ] **依賴授權白名單**：`package-lock.json` 新增套件無 GPL／AGPL／SSPL／CC-NC／UNLICENSED。
- [ ] **原創視覺與零盜圖**：`src/` 與 `public/` 無未授權外連圖庫 URL、商業 IP 角色或出版社截圖。
- [ ] **自動化稽核通過**：`npm run audit:copyright` 實測 `0` 錯誤，且 `THIRD_PARTY_NOTICES.md` 與 `LegalAttributionModal.tsx` 同步完整。
