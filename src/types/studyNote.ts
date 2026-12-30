import type { Grade, Semester, SubjectId } from './quiz.ts';

export type StudyNoteBlockType =
  | 'key_takeaways'     // 一分鐘核心口訣與定義
  | 'formula_sheet'     // 數學公式／單位換算／解題 SOP
  | 'vocab_table'       // 國語生字詞語多音字／英語核心單字句型
  | 'comparison_table'  // 自然實驗變因／社會因果對照／概念比較表
  | 'trap_contrast'     // ❌ 常見錯法 vs ✅ 正確做法（殺手級模組）
  | 'visual_diagram';   // 復用既有 LessonDiagram / Spatial3DScene

export interface ClozeSegment {
  text: string;
  /** 設為 true 時，在「背誦遮罩模式」下隱藏為可點擊翻開的色塊，列印挖空卷轉為 ________ */
  cloze?: boolean;
}

export interface StudyNoteCard {
  noteId: string;                 // 例：note-115-s1-g3-math-u1-c1（供錯題本錨點跳轉）
  type: StudyNoteBlockType;
  title: string;
  segments?: ClozeSegment[];      // 支援背誦遮罩的結構化文字
  tableHeaders?: string[];        // 速查表／比較表標頭
  tableRows?: ClozeSegment[][][]; // tableRows[rowIdx][colIdx] = ClozeSegment[]
  trapExample?: {
    question: string;
    wrongApproach: string;        // ❌ 常見錯誤寫法與原因
    correctSteps: string[];       // ✅ 正確解題步驟
    memoryTip: string;            // 一句話防錯口訣
  };
  visualRef?: {
    sceneId: string;              // 直接參照該單元 lesson 的 visualSpec
  };
  /** 國語重點生字清單（點擊可直接開啟 HanziPractice 筆順練習） */
  hanziChars?: string[];
  /** 英語重點單字（支援美式發音播放） */
  englishWords?: string[];
  linkedQuestionTags?: string[];  // 綁定題庫概念標籤，供錯題本精準回跳
}

export interface UnitStudyGuide {
  schemaVersion: '2026.2';
  unitId: string;                 // 對應 stageId，例：115-s1-g3-math-u1
  title: string;
  grade: Grade;
  semester: Semester;
  subjectId: Exclude<SubjectId, 'custom'>;
  publisher?: string;             // 純文字課綱對照版本標籤（非官方聲明）
  estimatedReadMinutes: number;   // 例：3 分鐘速讀
  examScope?: 'midterm' | 'final';
  tldrBullets: ClozeSegment[][];  // 頂部 3–5 條核心重點
  cards: StudyNoteCard[];
  sourceMode: 'synthesized' | 'curated';
  updatedAt: string;
}

export interface StudyNotePack {
  packId: string;
  schemaVersion: '2026.2';
  academicYear: number;
  semester: Semester;
  grade: Grade;
  subjectId: Exclude<SubjectId, 'custom'>;
  publisher?: string;
  units: UnitStudyGuide[];
}
