# 事實查核紀錄輸出格式規範（Fact-Check Log Schema）

所有透過 `edu-quiz-factcheck-enrich` 產出的查核紀錄，預設存放於：
`content/factcheck-logs/<academic_year>-s<semester>/g<grade>/<subject_slug>.json`
（對齊 `content/curriculum-sources/` 的 `<academic_year>-s<semester>/g<grade>/<subject_slug>.json` 慣例），並由 `npm run validate:factcheck`（`scripts/validate-factcheck-logs.mjs`）自動驗證。

## 頂層欄位定義

| 欄位 | 型別 | 必填 | 說明 |
| :--- | :--- | :--- | :--- |
| `schema_version` | `string` | 是 | 固定為 `"1.0.0"` |
| `academic_year` | `number` | 是 | 學年度（如 `115`） |
| `semester` | `1 \| 2` | 是 | 學期 |
| `grade` | `number` | 是 | 年級（`1`–`6`） |
| `subject` | `string` | 是 | 12 科標準 slug（`mandarin` / `math` / `english` / `life` / `science` / `social` / `arts` / `health-pe` / `integrative` / `computer` / `minnan` / `hakka`） |
| `checked_at` | `string` | 是 | ISO 8601 時間戳記（含時區，如 `"2027-01-01T15:55:00+08:00"`） |
| `status` | `string` | 是 | `"verified"`（全數無衝突且皆達佐證門檻）\| `"partial"`（含 `pending_fix` / `unverified`）\| `"disputed"`（含衝突待使用者確認項目） |
| `sources` | `FactSource[]` | 是 | 引用來源清單 |
| `checks` | `FactCheckItem[]` | 是 | 查核項目清單（不可為空） |

## 子物件定義

### `FactSource`
```json
{
  "id": "src-1",
  "source_tier": "tier1",
  "source_title": "教育部《重編國語辭典修訂本》—〈輝〉",
  "source_url": "https://dict.revised.moe.edu.tw/dictView.jsp?ID=5106&la=0&powerMode=0",
  "local_file": null,
  "license_note": "CC BY-ND 3.0 TW（僅核對部首與釋義事實，不抄錄原文作為教材）",
  "retrieved_at": "2027-01-01T15:55:00+08:00"
}
```
> 規則：
> - `source_tier` 僅允許 `"tier1"` | `"tier2"`（嚴禁 `"tier3"`）。
> - `source_url` 與 `local_file` 至少須有一項非 `null`；有 `source_url` 時 `local_file` 建議填 `null`。
> - `source_url` 必須為 `https://` 或 `http://` 完整網址。
> - `local_file` 僅可填檔名或專案內相對路徑，嚴禁包含作業系統絕對路徑（如 `/Users/...`、`C:\...`、`/home/...`）。

### `FactCheckItem`
```json
{
  "id": "fc-g3-mandarin-u1-01",
  "target_path": "src/data/curriculum/lessons/115-s1/g3/mandarin.json",
  "item_id": "lesson-115-s1-g3-mandarin-u1-l1#s1-anchor",
  "category": "radical_stroke",
  "claim": "「輝」字的部首標記為「光部」",
  "verdict": "incorrect",
  "fix_status": "pending_fix",
  "source_refs": ["src-1"],
  "verbatim_excerpt": "輝 [車部-8畫-共15畫] 注音 ㄏㄨㄟ 釋義 名光彩、光芒。如：「光輝」。",
  "before": "輝|光部 ㄏㄨㄟ|光輝、輝煌（放光芒）",
  "after": "輝|車部（左邊含「光」偏旁）ㄏㄨㄟ|光輝、輝煌（放光芒）",
  "enrichment_note": "記憶小提醒：查字典要找「車部」，但認字意思可以看左邊的「光」，跟亮光有關喔！",
  "recommended_action": null
}
```

#### 允許枚舉值
- `category`：`fact_date` | `historical_person` | `science_concept` | `math_formula` | `data_consistency` | `pronunciation` | `polyphone` | `radical_stroke` | `idiom_meaning` | `english_usage` | `local_lang` | `health_safety` | `law_civics` | `curriculum_alignment` | `quantity_match`
- `verdict`：`verified` | `incorrect` | `misleading` | `inconsistent` | `disputed` | `unverified`
- `fix_status`：`none` | `pending_fix` | `fixed` | `needs_user_review`

#### 關鍵驗證規則（由 `scripts/validate-factcheck-logs.mjs` 強制執行）
1. **佐證門檻**：凡 `verdict` 為 `verified` | `incorrect` | `misleading` 的條目，`source_refs` 必至少引用 **1 筆 `tier1`**，或 **至少 2 筆不同 id 的 `tier2`**（例外：`data_consistency` / `quantity_match` 等純內部一致性核對可標註 `source_refs` 引用本地專案檔 `local_file` 作為 `tier1` 一手實測依據）。
2. **雙向引用**：每個 `source_refs[]` 皆須存在於頂層 `sources[]`。
3. **著作權紅線**：`verbatim_excerpt` 單筆長度 **≤ 250 字元**。
4. **防硬填**：`verdict` 為 `disputed` 或 `unverified` 時，`fix_status` 必須為 `needs_user_review` 且 `recommended_action` 不可為空；不可冒充已修正。
5. **修正完整性**：`verdict` 為 `incorrect` | `misleading` | `inconsistent` 時，`before` 與 `after`（或 `recommended_action`）不可同時為空。
6. **正體中文**：不可殘留 `TODO`、`FIXME`、`NaN`、`undefined` 或簡體字。
