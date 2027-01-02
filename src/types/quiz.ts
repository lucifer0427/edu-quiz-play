export type SubjectId =
  | 'mandarin'
  | 'math'
  | 'english'
  | 'life'
  | 'science'
  | 'social'
  | 'arts'
  | 'health-pe'
  | 'integrative'
  | 'computer'
  | 'minnan'
  | 'hakka'
  | 'custom';

export type Grade = 1 | 2 | 3 | 4 | 5 | 6;

export type Semester = 1 | 2;

export type MapViewMode = 'curriculum' | 'classic';

export type Difficulty = 'easy' | 'medium' | 'hard';

export type MonsterId =
  | 'slime'
  | 'mathCube'
  | 'bookSpirit'
  | 'parrotKing'
  | 'treeGuardian'
  | 'flameDragon';

export interface CurriculumRef {
  academicYear: number;
  semester: Semester;
  grade: Grade;
  publisher?: string;
  bookSeries?: string | null;
  unitNo?: number;
  lessonNo?: number;
}

export interface CurriculumUnitSummary {
  unitNo: number;
  title: string;
  lessonCount: number;
  lessonTitles: string[];
}

export interface CurriculumSubjectEntry {
  academicYear: number;
  semester: Semester;
  grade: Grade;
  subjectId: Exclude<SubjectId, 'custom'>;
  subjectLabel: string;
  publisher: string;
  bookSeries: string | null;
  status: 'verified' | 'partial' | 'unverified';
  unitCount: number;
  lessonCount: number;
  units: CurriculumUnitSummary[];
}

export interface CurriculumCatalogMeta {
  generatedAt: string;
  academicYear: number;
  school: string;
  grades: Grade[];
}

export interface CurriculumGradeCatalog {
  grade: Grade;
  entries: CurriculumSubjectEntry[];
}

export type InterleavingOriginTag = 'CURRENT_UNIT' | 'PREVIOUS_UNIT_REVIEW';

export interface InteractiveLastStepData {
  prompt: string;
  options: string[];
  answerIndex: number;
  feedback: string;
}

export interface WorkedExampleData {
  problemStatement: string;
  steps: string[];
  commonErrorContrast: string;
  selfExplanationPrompt?: string;
  keepStepCardVisible: boolean;
  /** 漸進撤除例題：步驟 3 互動留白讓學生親自點擊填入 */
  interactiveLastStep?: InteractiveLastStepData;
}

export type VisualDiagramType =
  | 'fraction_bar'
  | 'rect_geometry'
  | 'clock_face'
  | 'number_line'
  | 'angle_protractor'
  | 'bar_line_chart'
  | 'circuit_lever_mini';

export interface VisualDiagramSpec {
  type: VisualDiagramType;
  params: Record<string, number | string>;
}

export interface QuestionHintExtension {
  conceptCue?: string;
  eliminateOptionIdx?: number[];
  papermorphSlug?: string;
}

export interface Question {
  id: string;
  prompt: string;
  options: [string, string, string, string];
  answerIndex: number;
  explanation: string;
  hint?: string;
  hints?: QuestionHintExtension;
  /** 題組共用短文、實驗紀錄表或背景情境 */
  passage?: string;
  /** 針對特定干擾選項（key 為 option index 0-3）的精準迷思診斷 */
  distractorNotes?: Partial<Record<0 | 1 | 2 | 3, string>>;
  speechText?: string;
  /** 作答完成後於解析區播放的示範發音（避免作答前朗讀直接洩漏正解） */
  answerSpeechText?: string;
  /** 明確標記為聽力題時，作答前才允許朗讀 speechText */
  isListeningQuestion?: boolean;
  speechLang?: string;
  imageUrl?: string;
  audioUrl?: string;
  /** 作答完成後於解析區播放之教育部本土語真人示範原音（作答前不播放以免洩題） */
  answerAudioUrl?: string;
  visualDiagram?: VisualDiagramSpec;
  tags?: string[];
  subjectId?: SubjectId;
  stageTitle?: string;
  sourceGrade?: Grade;
  sourceSemester?: Semester;
  sourceStageId?: string;
  interleavingOriginTag?: InterleavingOriginTag;
  interleavingSourceUnit?: string;
}

export interface Stage {
  id: string;
  subjectId: SubjectId;
  title: string;
  description: string;
  difficulty: Difficulty;
  monsterId: MonsterId;
  monsterName: string;
  monsterHp: number;
  questions: Question[];
  isDynamicMath?: boolean;
  generatorId?: string;
  curriculum?: CurriculumRef;
}

export interface QuizPack {
  packId: string;
  academicYear: number;
  semester: Semester;
  grade: Grade;
  subjectId: Exclude<SubjectId, 'custom'>;
  stages: Stage[];
}

export interface HeroAvatar {
  id: string;
  name: string;
  title: string;
  description: string;
  price: number;
  accentHex: string;
  bgClass: string;
  ringClass: string;
}

export type FsrsCardStatus = 'new' | 'learning' | 'review' | 'relearning';

export interface FsrsCardState {
  questionId: string;
  stability: number;
  difficulty: number;
  elapsedDays: number;
  scheduledDays: number;
  learningSteps?: number;
  dueAt: string;
  lastReviewedAt?: string;
  reps: number;
  lapses: number;
  state: FsrsCardStatus;
}

export interface QuestionAttemptOutcome {
  question: Question;
  wasCorrect: boolean;
  usedHint: boolean;
  responseTimeMs: number;
  repairedInRound?: boolean;
}

export interface DailyStudyActivity {
  date: string; // YYYY-MM-DD (local date)
  answeredCount: number;
  lessonsCompleted: number;
  reviewsCompleted: number;
  /** 本日於記憶樹錯題複習中累計作答題數 */
  reviewedQuestionsCount?: number;
}

export interface HanziPracticeRecord {
  count: number;
  masteredAt?: string;
}

export interface FamilyRewardItem {
  id: string;
  title: string;
  costCoins: number;
  emoji: string;
  weeklyLimit?: number;
  enabled?: boolean;
}

export type RewardVoucherStatus = 'PENDING_PARENT' | 'FULFILLED' | 'REFUNDED';

export interface RedeemedRewardRecord {
  id: string;
  rewardId: string;
  title: string;
  emoji: string;
  costCoins: number;
  redeemedAt: string;
  used: boolean;
  status?: RewardVoucherStatus;
  fulfilledAt?: string;
  refundedAt?: string;
  profileId?: string;
}

export interface CustomHanziList {
  id: string;
  title: string;
  chars: string[];
  createdAt: string;
}

export interface ExamPlan {
  title: string;
  examDate: string; // YYYY-MM-DD
  grade?: Grade;
  semester?: Semester;
  preset?: 'midterm' | 'final' | 'all' | 'custom';
  subjectIds: SubjectId[];
  stageIdsBySubject?: Record<string, string[]>;
  subjectExamDates?: Partial<Record<SubjectId, string>>;
  dailyMinutes?: number;
}

export interface MockExamUnitScore {
  stageTitle: string;
  correct: number;
  total: number;
}

export interface MockExamRecord {
  id: string;
  takenAt: string;
  grade: Grade;
  semester: Semester;
  subjectId: SubjectId;
  title: string;
  score: number;
  correctCount: number;
  totalCount: number;
  durationSec: number;
  timeLimitSec?: number;
  unitBreakdown: MockExamUnitScore[];
}

export type WrongReasonTag = 'careless' | 'misread' | 'concept';

export interface PlayerProgress {
  schemaVersion?: number;
  nickname: string;
  defaultGrade?: Grade;
  selectedAvatarId: string;
  unlockedAvatarIds: string[];
  xp: number;
  coins: number;
  stageStars: Record<string, number>;
  wrongQuestionIds: string[];
  wrongQuestionSnapshots?: Record<string, Question>;
  wrongMistakeCounts?: Record<string, number>;
  wrongReasonTags?: Record<string, WrongReasonTag>;
  totalCorrect: number;
  totalAnswered: number;
  totalRepairedCount?: number;
  soundEnabled: boolean;
  focusMode?: boolean;
  eyeCareEnabled?: boolean;
  speechRateMode?: 'normal' | 'slow';
  autoReadQuestion?: boolean;
  lowerGradeNudgeDismissed?: boolean;
  showZhuyin?: boolean;
  lowerGradeSimpleHome?: boolean;
  fsrsCards?: Record<string, FsrsCardState>;
  completedLessonIds?: string[];
  readStudyGuideUnitIds?: string[];
  studyGuideReadAt?: Record<string, string>;
  practicedHanzi?: Record<string, HanziPracticeRecord>;
  customHanziLists?: CustomHanziList[];
  unlockedBadgeIds?: string[];
  familyRewards?: FamilyRewardItem[];
  redeemedRewards?: RedeemedRewardRecord[];
  parentPin?: string;
  examPlan?: ExamPlan;
  mockExamHistory?: MockExamRecord[];
  customStages: Stage[];
  selectedView?: MapViewMode;
  selectedGrade?: Grade;
  selectedSemester?: Semester;
  selectedSubject?: SubjectId | 'all';
  dailyGoalQuestions?: number;
  studyStreakDays?: number;
  lastStudyDate?: string;
  streakGraceUsedWeek?: string;
  streakGraceDate?: string;
  dailyActivity?: DailyStudyActivity;
  dailyHistory?: Record<
    string,
    { answered: number; correct: number; studied?: boolean }
  >;
  lastExportedAt?: string;
  answeredSinceBackup?: number;
  /** 吉祥物裝扮系統（帽子／眼鏡／衣服／背景） */
  unlockedCosmeticIds?: string[];
  equippedCosmetics?: {
    hat?: string;
    glasses?: string;
    outfit?: string;
    backdrop?: string;
  };
  /** 冒險地圖主題（如 default / forest / ocean / mountain / space / taiwan / castle） */
  unlockedMapThemeIds?: string[];
  selectedMapThemeId?: string;
  /** 商店購買之消耗道具（補簽卡、解析卡） */
  makeupCardCount?: number;
  analysisCardCount?: number;
  /** 每日三任務已領取紀錄（key: YYYY-MM-DD -> taskId[]） */
  claimedDailyTaskIds?: Record<string, string[]>;
  /** 補簽過之日期（YYYY-MM-DD） */
  makeupCheckinDates?: string[];
  /** 小寵養成狀態（可選） */
  petState?: {
    name: string;
    stage: 'egg' | 'baby' | 'junior' | 'evolved';
    exp: number;
    fedCount: number;
    lastFedAt?: string;
  };
  /** 雙人對戰累計勝場與場次（供徽章與排行榜） */
  duoGamesPlayed?: number;
  duoWinsCount?: number;
  /** 滿分通關次數（供徽章） */
  perfectStageCount?: number;
  /** 自訂每日學習分鐘目標 */
  dailyGoalMinutes?: number;
  /** 護眼提醒間隔（分鐘，預設 25） */
  eyeCareIntervalMinutes?: 15 | 20 | 25 | 30;
  /** 無障礙字級縮放 */
  fontScale?: 'sm' | 'md' | 'lg';
  /** 色盲友善強化圖示模式（預設開啟圖示輔助，此欄位可強化高對比樣式） */
  highContrastFeedback?: boolean;
  /** 圓體優先字型開關 */
  roundedFont?: boolean;
  /** 已看過之一年級劇情格 ID */
  unlockedStoryPanelIds?: string[];
  /** 已收錄之課外知識百科卡 ID */
  collectedTriviaIds?: string[];
  /** 上次領取每日冷知識獎勵之日期（YYYY-MM-DD） */
  lastTriviaRewardDate?: string;
  /** 首頁偏好模式：冒險模式或自修模式 */
  preferredHomeMode?: 'adventure' | 'study';
  /** 已淨化收服的守護獸 ID（3★ 或無錯題解鎖） */
  purifiedMonsterIds?: string[];
  /** 進行中的單元迷霧探險路徑快照 */
  activeAdventureRun?: import('./adventure').AdventureRunState;
  /** 完成 FSRS 迷霧懸賞次數 */
  bountyClearedCount?: number;
  /** 已擊敗之每週世界魔王週次 key（例如 2027-W01） */
  unlockedWeeklyBossIds?: string[];
}

export interface LocalProfileMeta {
  id: string;
  nickname: string;
  selectedAvatarId: string;
  defaultGrade?: Grade;
  createdAt: string;
  lastExportedAt?: string;
}

export type ActiveTab =
  | 'map'
  | 'study-guide'
  | 'review'
  | 'toolkit'
  | 'exam'
  | 'wrong'
  | 'hanzi'
  | 'shop'
  | 'teacher';

export type BattleMode = 'stage' | 'wrong-review' | 'mock-exam';
