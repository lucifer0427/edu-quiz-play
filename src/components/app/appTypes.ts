import type { LessonScript } from '../../types/lesson';
import type {
  BattleMode,
  Grade,
  PlayerProgress,
  Semester,
  Stage,
} from '../../types/quiz';

export interface ActiveBattleState {
  stage: Stage;
  mode: BattleMode;
}

export interface ActiveMockExamState {
  stage: Stage;
  grade: Grade;
  semester: Semester;
  timeLimitSec?: number;
  submitted?: boolean;
}

export interface ActiveLessonState {
  lesson: LessonScript;
  stage: Stage;
}

export interface CertificateState {
  open: boolean;
  title: string;
  subtitle: string;
}

export interface HanziContextState {
  chars: string[];
  title: string;
}

export type PreferencePatch = Partial<
  Pick<
    PlayerProgress,
    | 'focusMode'
    | 'speechRateMode'
    | 'autoReadQuestion'
    | 'lowerGradeNudgeDismissed'
    | 'showZhuyin'
    | 'lowerGradeSimpleHome'
    | 'dailyGoalQuestions'
    | 'dailyGoalMinutes'
    | 'eyeCareIntervalMinutes'
    | 'fontScale'
    | 'roundedFont'
    | 'highContrastFeedback'
  >
>;

export type MapFilterPatch = Partial<
  Pick<
    PlayerProgress,
    'selectedView' | 'selectedGrade' | 'selectedSemester' | 'selectedSubject'
  >
>;
