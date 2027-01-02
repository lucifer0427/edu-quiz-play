import { lazy, Suspense } from 'react';
import { ArrowLeft } from 'lucide-react';
import type { BattleResult } from '../BattleArena';
import type { MockExamFinishPayload } from '../MockExamArena';
import { MascotCompanion } from '../MascotCompanion';
import { ReviewHubHeader } from '../ReviewHubHeader';
import { ToolkitHub } from '../ToolkitHub';
import { WorldMap } from '../WorldMap';
import type { AdventureNode, AdventureRunState } from '../../types/adventure';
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
import { countDueWrongQuestions } from '../../utils/fsrs';
import { playTap } from '../../utils/sound';
import type { CosmeticSlot } from '../../data/mascotCosmetics';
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
const AdventurePathView = lazy(() =>
  import('../adventure/AdventurePathView').then((m) => ({
    default: m.AdventurePathView,
  })),
);
const MockExamArena = lazy(() => import('../MockExamArena'));
const ExamReview = lazy(() => import('../ExamReview'));
const HanziPractice = lazy(() => import('../HanziPractice'));
const HeroShop = lazy(() => import('../HeroShop'));
const LessonPlayer = lazy(() => import('../LessonPlayer'));
const StudyGuideHub = lazy(() => import('../study-guide/StudyGuideHub'));
const TeacherPanel = lazy(() => import('../TeacherPanel'));
const WrongBook = lazy(() => import('../WrongBook'));

function PageSkeleton({ label }: { label: string }) {
  return (
    <div
      role="status"
      aria-label={label}
      className="mx-auto min-h-[420px] max-w-5xl space-y-4 px-4 py-6"
    >
      <div className="flex flex-col items-center gap-2 rounded-2xl border border-[var(--border-subtle,#e5e0d5)] bg-white p-5">
        <MascotCompanion state="idle" size={64} />
        <p className="text-center text-xs font-bold text-slate-500">{label}</p>
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <div className="h-44 animate-pulse rounded-2xl border border-[var(--border-subtle,#e5e0d5)] bg-white" />
        <div className="h-44 animate-pulse rounded-2xl border border-[var(--border-subtle,#e5e0d5)] bg-white" />
      </div>
    </div>
  );
}

interface AppViewRouterProps {
  activeProfileId: string;
  profiles: LocalProfileMeta[];
  progress: PlayerProgress;
  activeTab: ActiveTab;
  activeBattle: ActiveBattleState | null;
  activeMockExam: ActiveMockExamState | null;
  activeLesson: ActiveLessonState | null;
  hanziContext: HanziContextState | null;
  studyGuideInitialUnitId?: string | null;
  isOverlayOpen: boolean;
  onSetActiveTab: (tab: ActiveTab) => void;
  onSetActiveBattle: (state: ActiveBattleState | null) => void;
  onSetActiveMockExam: (state: ActiveMockExamState | null) => void;
  onSetActiveLesson: (state: ActiveLessonState | null) => void;
  onClearHanziContext: () => void;
  onClearStudyGuideInitialUnit?: () => void;
  onOpenStudyGuideForStage?: (stage: Stage) => void;
  onOpenStudyGuideForQuestion?: (
    subjectId: SubjectId,
    stageTitle?: string,
    sourceGrade?: Grade,
    sourceSemester?: Semester,
    sourceStageId?: string,
    tags?: string[],
  ) => void;
  onPracticeHanziChar?: (char: string) => void;
  onSetCertificateState: (state: CertificateState) => void;
  onOpenDuoMode: () => void;
  onOpenMathTools: () => void;
  onOpenWeeklyReport: () => void;
  onOpenTeacherGated?: () => void;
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
  onScheduleRetry24h?: (question: Question, stage: Stage) => void;
  onFinishMockExam: (payload: MockExamFinishPayload) => void;
  onOpenLessonForWrongQuestion: (
    subjectId: SubjectId,
    stageTitle?: string,
    sourceGrade?: Grade,
    sourceSemester?: Semester,
    sourceStageId?: string,
  ) => Promise<void>;
  onMarkLessonCompleted: (lessonId: string) => void;
  onMarkStudyGuideRead?: (unitId: string) => void;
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
  onBuyCosmetic?: (itemId: string, slot: CosmeticSlot, price: number) => void;
  onEquipCosmetic?: (slot: CosmeticSlot, itemId: string | undefined) => void;
  onBuyMapTheme?: (themeId: string, price: number) => void;
  onSelectMapTheme?: (themeId: string) => void;
  onBuyConsumable?: (kind: 'makeup' | 'analysis', price: number) => void;
  onFeedPet?: (costCoins: number) => void;
  onClaimDailyTask?: (taskId: string, rewardCoins: number) => void;
  onCompleteTrivia?: (cardId: string, rewardCoins: number, rewardExp: number, dateKey: string) => void;
  onMakeupCheckin?: (dateKey: string, costCoins: number, useCard: boolean) => void;
  onOpenInteractivePractice?: () => void;
  activeAdventureStage?: Stage | null;
  activeAdventureRun?: AdventureRunState | null;
  onStartAdventurePath?: (stage: Stage) => void;
  onUpdateAdventureRun?: (nextRun: AdventureRunState, rewardCoinsDelta?: number) => void;
  onOpenAdventureMonumentLesson?: () => void;
  onLaunchAdventureNodeBattle?: (node: AdventureNode) => void;
  onExitAdventurePath?: () => void;
  onOpenEncyclopedia?: () => void;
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
  studyGuideInitialUnitId,
  isOverlayOpen,
  onSetActiveTab,
  onSetActiveBattle,
  onSetActiveMockExam,
  onSetActiveLesson,
  onClearHanziContext,
  onClearStudyGuideInitialUnit,
  onOpenStudyGuideForStage,
  onOpenStudyGuideForQuestion,
  onPracticeHanziChar,
  onSetCertificateState,
  onOpenDuoMode,
  onOpenMathTools,
  onOpenWeeklyReport,
  onOpenTeacherGated,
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
  onScheduleRetry24h,
  onFinishMockExam,
  onOpenLessonForWrongQuestion,
  onMarkLessonCompleted,
  onMarkStudyGuideRead,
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
  onBuyCosmetic,
  onEquipCosmetic,
  onBuyMapTheme,
  onSelectMapTheme,
  onBuyConsumable,
  onFeedPet,
  onClaimDailyTask,
  onCompleteTrivia,
  onMakeupCheckin,
  onOpenInteractivePractice,
  activeAdventureStage,
  activeAdventureRun,
  onStartAdventurePath,
  onUpdateAdventureRun,
  onOpenAdventureMonumentLesson,
  onLaunchAdventureNodeBattle,
  onExitAdventurePath,
  onOpenEncyclopedia,
}: AppViewRouterProps) {
  const resolveZhuyinEnabled = (stage: Stage) =>
    progress.showZhuyin !== undefined
      ? progress.showZhuyin
      : (stage.curriculum?.grade ?? progress.selectedGrade ?? 5) === 1;

  if (activeMockExam) {
    return (
      <Suspense fallback={<PageSkeleton label="正在準備真實段考考場..." />}>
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
      <Suspense fallback={<PageSkeleton label="正在準備冒險對戰關卡..." />}>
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
          wrongMistakeCounts={progress.wrongMistakeCounts}
          fsrsCards={progress.fsrsCards}
          equippedCosmetics={progress.equippedCosmetics}
          petExp={progress.petState?.exp ?? 0}
          openingBuffFirstStrike2x={Boolean(
            activeBattle.mode === 'stage' &&
              activeAdventureRun?.buffs.includes('armor_break_2x'),
          )}
          initialShieldBonus={
            activeBattle.mode === 'stage' ? (activeAdventureRun?.shield ?? 0) : 0
          }
          adventureBonusCoins={
            activeBattle.mode === 'stage' &&
            activeAdventureRun?.buffs.includes('bonus_coins_15')
              ? 15
              : 0
          }
          onScheduleRetry24h={onScheduleRetry24h}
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
          exitLabel={
            activeBattle.mode === 'wrong-review'
              ? '返回錯題本'
              : activeAdventureRun
                ? '返回探險路徑'
                : activeTab === 'study-guide'
                  ? '返回重點頁'
                  : '返回主畫面'
          }
          onExit={() => onSetActiveBattle(null)}
        />
      </Suspense>
    );
  }

  if (activeLesson) {
    return (
      <Suspense fallback={<PageSkeleton label="正在載入微課程內容..." />}>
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
          fontScale={progress.fontScale ?? 'md'}
          onToggleSpeechSlow={onToggleSpeechSlow}
          onToggleAutoRead={onToggleAutoRead}
          onToggleZhuyin={() =>
            onToggleZhuyin(resolveZhuyinEnabled(activeLesson.stage))
          }
          onChangeFontScale={(nextScale) =>
            onUpdatePreferences({ fontScale: nextScale })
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

  if (activeAdventureStage && activeAdventureRun && onUpdateAdventureRun && onLaunchAdventureNodeBattle && onExitAdventurePath) {
    return (
      <Suspense fallback={<PageSkeleton label="正在展開迷霧探險路徑..." />}>
        <AdventurePathView
          stage={activeAdventureStage}
          run={activeAdventureRun}
          dueWrongCount={countDueWrongQuestions(progress)}
          showZhuyin={resolveZhuyinEnabled(activeAdventureStage)}
          onUpdateRun={onUpdateAdventureRun}
          onOpenMonumentLesson={() => {
            if (onOpenAdventureMonumentLesson) {
              onOpenAdventureMonumentLesson();
            } else {
              void onReviewStageLesson(activeAdventureStage);
            }
          }}
          onLaunchNodeBattle={onLaunchAdventureNodeBattle}
          onOpenWrongReviewForCampfire={() => {
            onExitAdventurePath();
            onSetActiveTab('wrong');
          }}
          onExit={onExitAdventurePath}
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
        onStartAdventurePath={onStartAdventurePath}
        onStartLesson={(lesson: LessonScript, stage: Stage) => {
          playTap();
          onSetActiveLesson({ lesson, stage });
        }}
        onOpenStudyGuide={onOpenStudyGuideForStage}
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
        onClaimDailyTask={onClaimDailyTask}
        onCompleteTrivia={onCompleteTrivia}
        onOpenEncyclopedia={onOpenEncyclopedia}
        onMakeupCheckin={onMakeupCheckin}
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
          if (onOpenTeacherGated) onOpenTeacherGated();
          else onSetActiveTab('teacher');
        }}
        onUpdateDailyGoal={onUpdateDailyGoal}
        onUpdatePreferences={onUpdatePreferences}
        onUpdateMapFilter={onUpdateMapFilter}
      />
    );
  }

  if (activeTab === 'study-guide') {
    return (
      <Suspense fallback={<PageSkeleton label="正在載入重點整理中心..." />}>
        <StudyGuideHub
          progress={progress}
          initialUnitId={studyGuideInitialUnitId}
          onClearInitialUnit={onClearStudyGuideInitialUnit}
          onMarkRead={(unitId) => onMarkStudyGuideRead?.(unitId)}
          onToggleZhuyin={onToggleZhuyin}
          onStartLesson={(lesson, stage) => {
            playTap();
            onSetActiveLesson({ lesson, stage });
          }}
          onStartStage={(stage) => {
            playTap();
            onSetActiveBattle({ stage, mode: 'stage' });
          }}
          onPracticeHanziChar={onPracticeHanziChar}
          onUpdateMapFilter={onUpdateMapFilter}
        />
      </Suspense>
    );
  }

  if (activeTab === 'toolkit') {
    return (
      <ToolkitHub
        coins={progress.coins}
        activeGrade={progress.selectedGrade}
        focusMode={Boolean(progress.focusMode)}
        onOpenHanzi={() => {
          onClearHanziContext();
          onSetActiveTab('hanzi');
        }}
        onOpenMathTools={onOpenMathTools}
        onOpenDuoMode={onOpenDuoMode}
        onOpenShop={() => onSetActiveTab('shop')}
        collectedTriviaCount={progress.collectedTriviaIds?.length ?? 0}
        onOpenInteractivePractice={onOpenInteractivePractice}
        onOpenEncyclopedia={onOpenEncyclopedia}
      />
    );
  }

  if (activeTab === 'hanzi') {
    return (
      <>
        <div className="mx-auto max-w-5xl px-4 pt-4 print:hidden">
          <button
            type="button"
            onClick={() => {
              playTap();
              onSetActiveTab('toolkit');
            }}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[var(--border-subtle,#e5e0d5)] bg-white px-3 py-1.5 text-xs font-black text-slate-700 hover:bg-[var(--surface-subtle,#f3f0e8)]"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>返回工具箱</span>
          </button>
        </div>
        <Suspense fallback={<PageSkeleton label="正在載入平板手寫國字練字坊..." />}>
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
      </>
    );
  }

  if (activeTab === 'review' || activeTab === 'wrong' || activeTab === 'exam') {
    const dueWrongCount = countDueWrongQuestions(progress);
    const totalWrongCount = progress.wrongQuestionIds.length;
    const subTab = activeTab === 'exam' ? 'exam' : 'wrong';

    return (
      <>
        <ReviewHubHeader
          subTab={subTab}
          dueWrongCount={dueWrongCount}
          totalWrongCount={totalWrongCount}
          onChangeSubTab={(next) => onSetActiveTab(next)}
        />
        {subTab === 'exam' ? (
          <Suspense fallback={<PageSkeleton label="正在載入考前複習與模擬考..." />}>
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
              onOpenStudyGuideForStage={onOpenStudyGuideForStage}
              onUpdateExamPlan={onUpdateExamPlan}
              onUpdateMapFilter={onUpdateMapFilter}
            />
          </Suspense>
        ) : (
          <Suspense fallback={<PageSkeleton label="正在載入記憶樹錯題本..." />}>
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
              onOpenStudyGuideForQuestion={onOpenStudyGuideForQuestion}
            />
          </Suspense>
        )}
      </>
    );
  }

  if (activeTab === 'shop') {
    return (
      <>
        <div className="mx-auto max-w-5xl px-4 pt-4 print:hidden">
          <button
            type="button"
            onClick={() => {
              playTap();
              onSetActiveTab('toolkit');
            }}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[var(--border-subtle,#e5e0d5)] bg-white px-3 py-1.5 text-xs font-black text-slate-700 hover:bg-[var(--surface-subtle,#f3f0e8)]"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>返回工具箱</span>
          </button>
        </div>
        <Suspense fallback={<PageSkeleton label="正在載入英雄商店..." />}>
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
            onBuyCosmetic={onBuyCosmetic}
            onEquipCosmetic={onEquipCosmetic}
            onBuyMapTheme={onBuyMapTheme}
            onSelectMapTheme={onSelectMapTheme}
            onBuyConsumable={onBuyConsumable}
            onFeedPet={onFeedPet}
          />
        </Suspense>
      </>
    );
  }

  return (
    <Suspense fallback={<PageSkeleton label="正在載入老師出題專區..." />}>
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
