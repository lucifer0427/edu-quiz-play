import { lazy, Suspense } from 'react';
import type { BattleResult } from '../BattleArena';
import type { MockExamFinishPayload } from '../MockExamArena';
import { WorldMap } from '../WorldMap';
import type { LessonScript } from '../../types/lesson';
import type {
  ActiveTab,
  ExamPlan,
  FamilyRewardItem,
  Grade,
  LocalProfileMeta,
  PlayerProgress,
  Question,
  Semester,
  Stage,
  SubjectId,
  WrongReasonTag,
} from '../../types/quiz';
import { playTap } from '../../utils/sound';
import type {
  ActiveBattleState,
  ActiveLessonState,
  ActiveMockExamState,
  CertificateState,
  HanziContextState,
  MapFilterPatch,
  PreferencePatch,
} from './appTypes';

const BattleArena = lazy(() =>
  import('../BattleArena').then((m) => ({ default: m.BattleArena })),
);
const MockExamArena = lazy(() => import('../MockExamArena'));
const ExamReview = lazy(() => import('../ExamReview'));
const HanziPractice = lazy(() => import('../HanziPractice'));
const HeroShop = lazy(() => import('../HeroShop'));
const LessonPlayer = lazy(() => import('../LessonPlayer'));
const TeacherPanel = lazy(() => import('../TeacherPanel'));
const WrongBook = lazy(() => import('../WrongBook'));

interface AppViewRouterProps {
  activeProfileId: string;
  profiles: LocalProfileMeta[];
  progress: PlayerProgress;
  activeTab: ActiveTab;
  activeBattle: ActiveBattleState | null;
  activeMockExam: ActiveMockExamState | null;
  activeLesson: ActiveLessonState | null;
  hanziContext: HanziContextState | null;
  isOverlayOpen: boolean;
  onSetActiveTab: (tab: ActiveTab) => void;
  onSetActiveBattle: (state: ActiveBattleState | null) => void;
  onSetActiveMockExam: (state: ActiveMockExamState | null) => void;
  onSetActiveLesson: (state: ActiveLessonState | null) => void;
  onClearHanziContext: () => void;
  onSetCertificateState: (state: CertificateState) => void;
  onOpenDuoMode: () => void;
  onOpenMathTools: () => void;
  onOpenWeeklyReport: () => void;
  onToggleFocusMode: () => void;
  onToggleSpeechSlow: () => void;
  onToggleAutoRead: () => void;
  onToggleZhuyin: (currentEffective: boolean) => void;
  onUpdatePreferences: (patch: PreferencePatch) => void;
  onUpdateMapFilter: (patch: MapFilterPatch) => void;
  onUpdateDailyGoal: (goal: number) => void;
  onReviewStageLesson: (stage: Stage) => Promise<void>;
  onFinishBattle: (result: BattleResult) => void;
  onRetreatWithWrongs: (wrongQuestions: Question[], stage: Stage) => void;
  onFinishMockExam: (payload: MockExamFinishPayload) => void;
  onOpenLessonForWrongQuestion: (
    subjectId: SubjectId,
    stageTitle?: string,
    sourceGrade?: Grade,
    sourceSemester?: Semester,
    sourceStageId?: string,
  ) => Promise<void>;
  onMarkLessonCompleted: (lessonId: string) => void;
  onPracticeStageHanzi: (stage: Stage) => void;
  onCompleteHanzi: (char: string) => void;
  onSaveCustomHanziList: (title: string, chars: string[]) => void;
  onDeleteCustomHanziList: (id: string) => void;
  onUpdateExamPlan: (plan: ExamPlan | undefined) => void;
  onRemoveWrongId: (questionId: string) => void;
  onSetWrongReasonTag: (
    questionId: string,
    tag: WrongReasonTag | undefined,
  ) => void;
  onSelectAvatar: (avatarId: string) => void;
  onUnlockAvatar: (avatarId: string, price: number) => void;
  onUpdateNickname: (nickname: string) => void;
  onRedeemFamilyReward: (reward: FamilyRewardItem) => void;
  onMarkRewardUsed: (redeemedId: string) => void;
  onUpdateFamilyRewards: (rewards: FamilyRewardItem[]) => void;
  onUpdateParentPin: (pin: string | undefined) => void;
  onToggleEyeCare: () => void;
  onUpdateDefaultGrade: (grade: Grade | undefined) => void;
  onImportProgress: (imported: PlayerProgress) => void;
  onExportBackup: () => void;
  onMarkExported: (exportedAt?: string) => void;
  onAddCustomStage: (stage: Stage) => void;
  onDeleteCustomStage: (stageId: string) => void;
}

export function AppViewRouter({
  activeProfileId,
  profiles,
  progress,
  activeTab,
  activeBattle,
  activeMockExam,
  activeLesson,
  hanziContext,
  isOverlayOpen,
  onSetActiveTab,
  onSetActiveBattle,
  onSetActiveMockExam,
  onSetActiveLesson,
  onClearHanziContext,
  onSetCertificateState,
  onOpenDuoMode,
  onOpenMathTools,
  onOpenWeeklyReport,
  onToggleFocusMode,
  onToggleSpeechSlow,
  onToggleAutoRead,
  onToggleZhuyin,
  onUpdatePreferences,
  onUpdateMapFilter,
  onUpdateDailyGoal,
  onReviewStageLesson,
  onFinishBattle,
  onRetreatWithWrongs,
  onFinishMockExam,
  onOpenLessonForWrongQuestion,
  onMarkLessonCompleted,
  onPracticeStageHanzi,
  onCompleteHanzi,
  onSaveCustomHanziList,
  onDeleteCustomHanziList,
  onUpdateExamPlan,
  onRemoveWrongId,
  onSetWrongReasonTag,
  onSelectAvatar,
  onUnlockAvatar,
  onUpdateNickname,
  onRedeemFamilyReward,
  onMarkRewardUsed,
  onUpdateFamilyRewards,
  onUpdateParentPin,
  onToggleEyeCare,
  onUpdateDefaultGrade,
  onImportProgress,
  onExportBackup,
  onMarkExported,
  onAddCustomStage,
  onDeleteCustomStage,
}: AppViewRouterProps) {
  const resolveZhuyinEnabled = (stage: Stage) =>
    progress.showZhuyin !== undefined
      ? progress.showZhuyin
      : (stage.curriculum?.grade ?? progress.selectedGrade ?? 5) === 1;

  if (activeMockExam) {
    return (
      <Suspense
        fallback={
          <div className="mx-auto max-w-2xl px-4 py-12 text-center text-sm font-black text-slate-600">
            正在準備真實段考考場...
          </div>
        }
      >
        <MockExamArena
          key={activeMockExam.stage.id}
          stage={activeMockExam.stage}
          grade={activeMockExam.grade}
          semester={activeMockExam.semester}
          timeLimitSec={activeMockExam.timeLimitSec}
          previousRecord={(progress.mockExamHistory ?? []).find(
            (r) =>
              r.subjectId === activeMockExam.stage.subjectId &&
              r.grade === activeMockExam.grade &&
              r.semester === activeMockExam.semester,
          )}
          speechSlowMode={progress.speechRateMode === 'slow'}
          onFinishExam={onFinishMockExam}
          onRetryWrongOnly={(wrongQs) => {
            onSetActiveMockExam({
              ...activeMockExam,
              stage: {
                ...activeMockExam.stage,
                id: `exam-retry-${Date.now()}`,
                title: `${activeMockExam.stage.title}（錯題重考）`,
                questions: wrongQs,
              },
              timeLimitSec: undefined,
              submitted: false,
            });
          }}
          onOpenUnitLesson={(stageTitle, sourceStageId) => {
            void onOpenLessonForWrongQuestion(
              activeMockExam.stage.subjectId,
              stageTitle,
              activeMockExam.grade,
              activeMockExam.semester,
              sourceStageId,
            );
          }}
          onExit={() => onSetActiveMockExam(null)}
        />
      </Suspense>
    );
  }

  if (activeBattle) {
    return (
      <Suspense
        fallback={
          <div className="mx-auto max-w-2xl px-4 py-12 text-center text-sm font-black text-slate-600">
            正在準備冒險對戰關卡...
          </div>
        }
      >
        <BattleArena
          key={activeBattle.stage.id}
          stage={activeBattle.stage}
          selectedAvatarId={progress.selectedAvatarId}
          currentXp={progress.xp}
          previousStars={progress.stageStars[activeBattle.stage.id]}
          battleMode={activeBattle.mode}
          isWrongReviewMode={activeBattle.mode === 'wrong-review'}
          focusMode={Boolean(progress.focusMode)}
          speechSlowMode={progress.speechRateMode === 'slow'}
          autoReadQuestion={Boolean(progress.autoReadQuestion)}
          showZhuyin={resolveZhuyinEnabled(activeBattle.stage)}
          isOverlayOpen={isOverlayOpen}
          onToggleFocusMode={onToggleFocusMode}
          onToggleSpeechSlow={onToggleSpeechSlow}
          onToggleAutoRead={onToggleAutoRead}
          onToggleZhuyin={() =>
            onToggleZhuyin(resolveZhuyinEnabled(activeBattle.stage))
          }
          onReviewLesson={
            activeBattle.stage.subjectId !== 'custom'
              ? () => {
                  void onReviewStageLesson(activeBattle.stage);
                }
              : undefined
          }
          onOpenCertificate={() =>
            onSetCertificateState({
              open: true,
              title: `成功通關「${activeBattle.stage.title}」`,
              subtitle: '完成關卡挑戰，持續累積學習能量！',
            })
          }
          onFinishBattle={onFinishBattle}
          onRetreatWithWrongs={onRetreatWithWrongs}
          onExit={() => onSetActiveBattle(null)}
        />
      </Suspense>
    );
  }

  if (activeLesson) {
    return (
      <Suspense
        fallback={
          <div className="mx-auto max-w-2xl px-4 py-12 text-center text-sm font-black text-slate-600">
            正在載入微課程內容...
          </div>
        }
      >
        <LessonPlayer
          key={activeLesson.lesson.lessonId}
          lesson={activeLesson.lesson}
          stage={activeLesson.stage}
          alreadyCompleted={Boolean(
            progress.completedLessonIds?.includes(activeLesson.lesson.lessonId),
          )}
          focusMode={Boolean(progress.focusMode)}
          speechSlowMode={progress.speechRateMode === 'slow'}
          autoReadQuestion={Boolean(progress.autoReadQuestion)}
          showZhuyin={resolveZhuyinEnabled(activeLesson.stage)}
          onToggleSpeechSlow={onToggleSpeechSlow}
          onToggleAutoRead={onToggleAutoRead}
          onToggleZhuyin={() =>
            onToggleZhuyin(resolveZhuyinEnabled(activeLesson.stage))
          }
          onCompleteAndStartQuiz={() => {
            onMarkLessonCompleted(activeLesson.lesson.lessonId);
            const targetStage = activeLesson.stage;
            onSetActiveLesson(null);
            onSetActiveBattle({ stage: targetStage, mode: 'stage' });
          }}
          onCompleteAndExit={() => {
            onMarkLessonCompleted(activeLesson.lesson.lessonId);
            onSetActiveLesson(null);
          }}
          onSkipToQuizWithoutReward={() => {
            const targetStage = activeLesson.stage;
            onSetActiveLesson(null);
            onSetActiveBattle({ stage: targetStage, mode: 'stage' });
          }}
          onExit={() => onSetActiveLesson(null)}
        />
      </Suspense>
    );
  }

  if (activeTab === 'map') {
    return (
      <WorldMap
        progress={progress}
        profiles={profiles}
        activeProfileId={activeProfileId}
        onStartStage={(stage) => {
          playTap();
          onSetActiveBattle({ stage, mode: 'stage' });
        }}
        onStartLesson={(lesson: LessonScript, stage: Stage) => {
          playTap();
          onSetActiveLesson({ lesson, stage });
        }}
        onPracticeHanzi={onPracticeStageHanzi}
        onGoWrongBook={() => {
          playTap();
          onSetActiveTab('wrong');
        }}
        onGoExamReview={() => {
          playTap();
          onSetActiveTab('exam');
        }}
        onGoHanzi={() => {
          playTap();
          onClearHanziContext();
          onSetActiveTab('hanzi');
        }}
        onGoShop={() => {
          playTap();
          onSetActiveTab('shop');
        }}
        onOpenDuoMode={() => {
          playTap();
          onOpenDuoMode();
        }}
        onOpenMathTools={() => {
          playTap();
          onOpenMathTools();
        }}
        onOpenWeeklyReport={() => {
          playTap();
          onOpenWeeklyReport();
        }}
        onOpenCertificate={() =>
          onSetCertificateState({
            open: true,
            title: `達成今日學習目標（連續 ${progress.studyStreakDays ?? 1} 天）`,
            subtitle: '每天穩穩進步一點點，就是最棒的冒險家！',
          })
        }
        onGoTeacher={() => {
          playTap();
          onSetActiveTab('teacher');
        }}
        onUpdateDailyGoal={onUpdateDailyGoal}
        onUpdatePreferences={onUpdatePreferences}
        onUpdateMapFilter={onUpdateMapFilter}
      />
    );
  }

  if (activeTab === 'hanzi') {
    return (
      <Suspense
        fallback={
          <div className="mx-auto max-w-2xl px-4 py-12 text-center text-sm font-black text-slate-600">
            正在載入平板手寫國字練字坊...
          </div>
        }
      >
        <HanziPractice
          key={activeProfileId}
          progress={progress}
          initialChars={hanziContext?.chars}
          initialTitle={hanziContext?.title}
          onCompleteHanzi={onCompleteHanzi}
          onSaveCustomList={onSaveCustomHanziList}
          onDeleteCustomList={onDeleteCustomHanziList}
        />
      </Suspense>
    );
  }

  if (activeTab === 'exam') {
    return (
      <Suspense
        fallback={
          <div className="mx-auto max-w-2xl px-4 py-12 text-center text-sm font-black text-slate-600">
            正在載入考前重點複習...
          </div>
        }
      >
        <ExamReview
          key={activeProfileId}
          progress={progress}
          onStartMockExam={(mockStage) => {
            playTap();
            onSetActiveBattle({ stage: mockStage, mode: 'mock-exam' });
          }}
          onStartRealMockExam={(mockStage, examGrade, examSemester, timeLimitSec) => {
            playTap();
            onSetActiveMockExam({
              stage: mockStage,
              grade: examGrade,
              semester: examSemester,
              timeLimitSec,
            });
          }}
          onStartStage={(stage) => {
            playTap();
            onSetActiveBattle({ stage, mode: 'stage' });
          }}
          onStartLesson={(lesson, stage) => {
            playTap();
            onSetActiveLesson({ lesson, stage });
          }}
          onUpdateExamPlan={onUpdateExamPlan}
          onUpdateMapFilter={onUpdateMapFilter}
        />
      </Suspense>
    );
  }

  if (activeTab === 'wrong') {
    return (
      <Suspense
        fallback={
          <div className="mx-auto max-w-2xl px-4 py-12 text-center text-sm font-black text-slate-600">
            正在載入記憶樹錯題本...
          </div>
        }
      >
        <WrongBook
          key={activeProfileId}
          progress={progress}
          onRemoveWrongId={onRemoveWrongId}
          onSetWrongReasonTag={onSetWrongReasonTag}
          onStartWrongReview={(reviewStage) =>
            onSetActiveBattle({ stage: reviewStage, mode: 'wrong-review' })
          }
          onOpenLessonForQuestion={(
            subjectId,
            stageTitle,
            sourceGrade,
            sourceSemester,
            sourceStageId,
          ) => {
            void onOpenLessonForWrongQuestion(
              subjectId,
              stageTitle,
              sourceGrade,
              sourceSemester,
              sourceStageId,
            );
          }}
        />
      </Suspense>
    );
  }

  if (activeTab === 'shop') {
    return (
      <Suspense
        fallback={
          <div className="mx-auto max-w-2xl px-4 py-12 text-center text-sm font-black text-slate-600">
            正在載入英雄商店...
          </div>
        }
      >
        <HeroShop
          key={activeProfileId}
          progress={progress}
          onSelectAvatar={onSelectAvatar}
          onUnlockAvatar={onUnlockAvatar}
          onUpdateNickname={onUpdateNickname}
          onRedeemFamilyReward={onRedeemFamilyReward}
          onMarkRewardUsed={onMarkRewardUsed}
          onUpdateFamilyRewards={onUpdateFamilyRewards}
          onUpdateParentPin={onUpdateParentPin}
          onToggleEyeCare={onToggleEyeCare}
          onUpdateDefaultGrade={onUpdateDefaultGrade}
          onImportProgress={onImportProgress}
          onExportBackup={onExportBackup}
          onMarkExported={onMarkExported}
        />
      </Suspense>
    );
  }

  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-2xl px-4 py-12 text-center text-sm font-black text-slate-600">
          正在載入老師出題專區...
        </div>
      }
    >
      <TeacherPanel
        key={activeProfileId}
        progress={progress}
        onAddCustomStage={onAddCustomStage}
        onDeleteCustomStage={onDeleteCustomStage}
        onImportProgress={onImportProgress}
        onUpdateParentPin={onUpdateParentPin}
        onExportBackup={onExportBackup}
        onStartStage={(stage) => onSetActiveBattle({ stage, mode: 'stage' })}
      />
    </Suspense>
  );
}
