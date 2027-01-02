import { lazy, Suspense, useState } from 'react';
import { ChevronDown, ChevronUp, Users } from 'lucide-react';
import { getAllInteractiveExplainers } from '../data/curriculum/papermorphManifest';
import { useWorldMapData } from '../hooks/useWorldMapData';
import type { LessonScript } from '../types/lesson';
import type { LocalProfileMeta, PlayerProgress, Stage } from '../types/quiz';
import {
  extractSpellingWords,
  type SpellingWordItem,
} from '../utils/englishSpelling';
import { playTap } from '../utils/sound';
import { ActionFirstHero } from './world-map/ActionFirstHero';
import { AdventureLobby } from './adventure/AdventureLobby';
import { MonsterCodexModal } from './adventure/MonsterCodexModal';
import { ClassicStageList } from './world-map/ClassicStageList';
import { CurriculumFilterBar } from './world-map/CurriculumFilterBar';
import { CurriculumStageList } from './world-map/CurriculumStageList';
import { DailyTasksStrip } from './world-map/DailyTasksStrip';
import { DailyTriviaCard } from './knowledge/DailyTriviaCard';
import { FamilyEffortWall } from './world-map/FamilyEffortWall';
import { InteractiveExplainerList } from './world-map/InteractiveExplainerList';
import { LowGradeFocusHome } from './world-map/LowGradeFocusHome';
import { GRADE_LABELS } from './world-map/worldMapConstants';
import { getDailyThreeTasks } from '../utils/dailyTasks';

const EnglishSpellingModal = lazy(() => import('./EnglishSpellingModal'));

interface WorldMapProps {
  progress: PlayerProgress;
  profiles?: LocalProfileMeta[];
  activeProfileId?: string;
  onStartStage: (stage: Stage) => void;
  onStartAdventurePath?: (stage: Stage) => void;
  onStartLesson?: (lesson: LessonScript, stage: Stage) => void;
  onOpenStudyGuide?: (stage: Stage) => void;
  onPracticeHanzi?: (stage: Stage) => void;
  onGoWrongBook: () => void;
  onGoExamReview?: () => void;
  onGoHanzi?: () => void;
  onGoShop?: () => void;
  onOpenDuoMode?: () => void;
  onOpenMathTools?: () => void;
  onOpenWeeklyReport?: () => void;
  onOpenCertificate?: () => void;
  onGoTeacher: () => void;
  onUpdateDailyGoal?: (goal: number) => void;
  onClaimDailyTask?: (taskId: string, rewardCoins: number) => void;
  onCompleteTrivia?: (cardId: string, rewardCoins: number, rewardExp: number, dateKey: string) => void;
  onOpenEncyclopedia?: () => void;
  onMakeupCheckin?: (dateKey: string, costCoins: number, useCard: boolean) => void;
  onUpdatePreferences?: (
    patch: Partial<
      Pick<
        PlayerProgress,
        | 'focusMode'
        | 'speechRateMode'
        | 'autoReadQuestion'
        | 'lowerGradeNudgeDismissed'
        | 'showZhuyin'
        | 'lowerGradeSimpleHome'
      >
    >,
  ) => void;
  onUpdateMapFilter: (
    patch: Partial<
      Pick<
        PlayerProgress,
        'selectedView' | 'selectedGrade' | 'selectedSemester' | 'selectedSubject'
      >
    >,
  ) => void;
}

export function WorldMap({
  progress,
  profiles,
  activeProfileId,
  onStartStage,
  onStartAdventurePath,
  onStartLesson,
  onOpenStudyGuide,
  onPracticeHanzi,
  onGoWrongBook,
  onGoExamReview,
  onGoHanzi,
  onGoShop,
  onOpenDuoMode,
  onOpenMathTools,
  onOpenWeeklyReport,
  onOpenCertificate,
  onGoTeacher,
  onClaimDailyTask,
  onCompleteTrivia,
  onOpenEncyclopedia,
  onMakeupCheckin,
  onUpdatePreferences,
  onUpdateMapFilter,
}: WorldMapProps) {
  const data = useWorldMapData(progress);
  const dailyTasksDone = getDailyThreeTasks(progress).filter((t) => t.completed).length;
  const interactiveCount = getAllInteractiveExplainers().length;
  const [interactiveOnly, setInteractiveOnly] = useState(false);
  const [toolsDrawerOpen, setToolsDrawerOpen] = useState(false);
  const [familyWallExpanded, setFamilyWallExpanded] = useState(false);
  const [codexOpen, setCodexOpen] = useState(false);
  const [localSimpleHome, setLocalSimpleHome] = useState<boolean | undefined>(
    undefined,
  );
  const [spellingModal, setSpellingModal] = useState<{
    title: string;
    words: SpellingWordItem[];
  } | null>(null);

  const isBrandNewProfile =
    Object.keys(progress.stageStars ?? {}).length === 0 && progress.totalAnswered === 0;
  const explicitFullStudyHome =
    data.isLowerGrade &&
    (localSimpleHome === false || progress.lowerGradeSimpleHome === false);
  const effectiveHomeMode: 'adventure' | 'study' =
    progress.preferredHomeMode ??
    (explicitFullStudyHome
      ? 'study'
      : data.activeGrade <= 4 || isBrandNewProfile
        ? 'adventure'
        : 'study');

  const handleUpdateMapFilter: WorldMapProps['onUpdateMapFilter'] = (patch) => {
    setInteractiveOnly(false);
    onUpdateMapFilter(patch);
  };

  const effectiveSimpleHome =
    data.isLowerGrade &&
    (localSimpleHome ?? progress.lowerGradeSimpleHome !== false);

  const handleSetSimpleHome = (enabled: boolean) => {
    if (onUpdatePreferences) {
      onUpdatePreferences({ lowerGradeSimpleHome: enabled });
    } else {
      setLocalSimpleHome(enabled);
    }
  };

  const handleGoToCurriculum = () => {
    handleUpdateMapFilter({ selectedView: 'curriculum' });
    document
      .getElementById('curriculum-stage-section')
      ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handlePracticeStageSpelling = (stage: Stage) => {
    playTap();
    const words = extractSpellingWords(stage.questions);
    if (words.length === 0) return;
    setSpellingModal({
      title: `${stage.title} 英語拼字練習`,
      words,
    });
  };

  return (
    <div className="mx-auto max-w-6xl space-y-5 px-4 py-5">
      {effectiveSimpleHome ? (
        <LowGradeFocusHome
          activeGrade={data.activeGrade}
          todayStats={data.todayStats}
          curriculumShortName={data.curriculumMeta.shortName}
          dueWrongCount={data.dueWrongCount}
          totalWrongCount={progress.wrongQuestionIds.length}
          recommendedNext={data.recommendedNext}
          toolsDrawerOpen={toolsDrawerOpen}
          onToggleToolsDrawer={() => setToolsDrawerOpen((prev) => !prev)}
          onSwitchToFullHome={() => handleSetSimpleHome(false)}
          onStartStage={onStartStage}
          onStartLesson={onStartLesson}
          onGoToCurriculum={handleGoToCurriculum}
          onGoWrongBook={onGoWrongBook}
          onGoHanzi={onGoHanzi}
          onGoExamReview={onGoExamReview}
          onOpenMathTools={onOpenMathTools}
          onOpenDuoMode={onOpenDuoMode}
          onGoShop={onGoShop}
          onOpenWeeklyReport={onOpenWeeklyReport}
          onGoTeacher={onGoTeacher}
        />
      ) : effectiveHomeMode === 'adventure' ? (
        <AdventureLobby
          progress={progress}
          profiles={profiles ?? []}
          activeProfileId={activeProfileId}
          activeGrade={data.activeGrade}
          dueWrongCount={data.dueWrongCount}
          recommendedStage={data.recommendedNext?.stage ?? null}
          onContinueAdventure={() => {
            const target = data.recommendedNext?.stage;
            if (target && onStartAdventurePath) {
              onStartAdventurePath(target);
            } else {
              handleGoToCurriculum();
            }
          }}
          onOpenCodex={() => setCodexOpen(true)}
          onOpenDuoMode={onOpenDuoMode}
          onOpenWrongBook={onGoWrongBook}
          onOpenEncyclopedia={() => onOpenEncyclopedia?.()}
          onCompleteTrivia={onCompleteTrivia}
        />
      ) : (
        <>
          <ActionFirstHero
            selectedAvatarId={progress.selectedAvatarId}
            nickname={progress.nickname}
            focusMode={progress.focusMode}
            level={data.levelInfo.level}
            levelTitle={data.levelInfo.title}
            activeGradeLabel={GRADE_LABELS[data.activeGrade]}
            activeSemester={data.activeSemester}
            subjectShortName={data.curriculumMeta.shortName}
            scopedStars={data.scopedStars}
            maxScopedStars={data.maxScopedStars}
            accuracy={data.accuracy}
            todayStats={data.todayStats}
            dueWrongCount={data.dueWrongCount}
            equippedCosmetics={progress.equippedCosmetics}
            dailyTasksDone={dailyTasksDone}
            recommendedNext={data.recommendedNext}
            examSprint={data.examSprint}
            onStartStage={onStartStage}
            onStartLesson={onStartLesson}
            onOpenStudyGuide={onOpenStudyGuide}
            onGoWrongBook={onGoWrongBook}
            onGoExamReview={onGoExamReview}
            onOpenCertificate={onOpenCertificate}
          />

          {onClaimDailyTask && onMakeupCheckin && (
            <DailyTasksStrip
              progress={progress}
              onClaimDailyTask={onClaimDailyTask}
              onMakeupCheckin={onMakeupCheckin}
            />
          )}

          {!progress.focusMode && (
            <DailyTriviaCard
              grade={data.activeGrade}
              showZhuyin={Boolean(progress.showZhuyin)}
              collectedTriviaIds={progress.collectedTriviaIds}
              lastTriviaRewardDate={progress.lastTriviaRewardDate}
              onCompleteTrivia={onCompleteTrivia}
              onOpenEncyclopedia={onOpenEncyclopedia}
            />
          )}

          {profiles && profiles.length >= 2 && (
            <div className="space-y-2">
              <button
                type="button"
                aria-expanded={familyWallExpanded}
                onClick={() => {
                  playTap();
                  setFamilyWallExpanded((prev) => !prev);
                }}
                className="flex min-h-[40px] w-full items-center justify-between rounded-xl border border-[var(--border-subtle,#e5e0d5)] bg-white px-4 py-2 text-xs font-bold text-slate-700 transition hover:bg-[var(--surface-subtle,#f3f0e8)]/60"
              >
                <span className="inline-flex items-center gap-2">
                  <Users className="h-4 w-4 text-emerald-700" />
                  <span>家庭努力牆（{profiles.length} 位成員）</span>
                </span>
                {familyWallExpanded ? (
                  <ChevronUp className="h-4 w-4 text-slate-500" />
                ) : (
                  <ChevronDown className="h-4 w-4 text-slate-500" />
                )}
              </button>
              {familyWallExpanded && (
                <FamilyEffortWall
                  profiles={profiles}
                  activeProfileId={activeProfileId}
                  activeProgress={progress}
                />
              )}
            </div>
          )}
        </>
      )}

      <CurriculumFilterBar
        academicYear={data.catalog.academicYear}
        viewMode={data.viewMode}
        activeGrade={data.activeGrade}
        activeSemester={data.activeSemester}
        isLowerGrade={data.isLowerGrade}
        effectiveSimpleHome={effectiveSimpleHome}
        offlineCaching={data.offlineCaching}
        isOfflineCached={data.offlineCachedKeys.has(
          `${data.catalog.academicYear}-g${data.activeGrade}`,
        )}
        classicStages={data.classicStages}
        classicSubjectOrder={data.classicSubjectOrder}
        classicSubjectFilter={data.classicSubjectFilter}
        gradeSubjectsCount={data.gradeSubjects.length}
        coreGradeSubjects={data.coreGradeSubjects}
        extendedGradeSubjects={data.extendedGradeSubjects}
        activeCurriculumSubject={data.activeCurriculumSubject}
        semesterPublisherBySubject={data.semesterPublisherBySubject}
        lowerGradeNudgeDismissed={progress.lowerGradeNudgeDismissed}
        focusMode={progress.focusMode}
        speechRateMode={progress.speechRateMode}
        autoReadQuestion={progress.autoReadQuestion}
        interactiveOnly={interactiveOnly}
        interactiveCount={interactiveCount}
        onToggleInteractiveOnly={() => setInteractiveOnly((prev) => !prev)}
        onCacheOfflineGrade={data.handleCacheOfflineGrade}
        onSwitchToSimpleHome={() => handleSetSimpleHome(true)}
        onUpdatePreferences={onUpdatePreferences}
        onUpdateMapFilter={handleUpdateMapFilter}
      />

      {interactiveOnly ? (
        <InteractiveExplainerList
          progress={progress}
          onStartStage={onStartStage}
          onStartLesson={onStartLesson}
          onPracticeHanzi={onPracticeHanzi}
          onExitInteractiveOnly={() => setInteractiveOnly(false)}
        />
      ) : data.viewMode === 'classic' ? (
        <ClassicStageList
          classicSubjectOrder={data.classicSubjectOrder}
          classicSubjectFilter={data.classicSubjectFilter}
          visibleClassicStages={data.visibleClassicStages}
          progress={progress}
          onStartStage={onStartStage}
          onStartAdventurePath={onStartAdventurePath}
          onStartLesson={onStartLesson}
          onOpenStudyGuide={onOpenStudyGuide}
          onGoTeacher={onGoTeacher}
        />
      ) : (
        <CurriculumStageList
          activeGrade={data.activeGrade}
          activeSemester={data.activeSemester}
          activeCurriculumSubject={data.activeCurriculumSubject}
          curriculumMeta={data.curriculumMeta}
          curriculumEntry={data.curriculumEntry}
          catalogLoading={data.catalogLoading}
          packLoading={data.packLoading}
          loadedPack={data.loadedPack}
          loadedLessonPack={data.loadedLessonPack}
          stagesByUnit={data.stagesByUnit}
          packSpellingWords={data.packSpellingWords}
          progress={progress}
          onOpenPackSpelling={(title, words) =>
            setSpellingModal({ title, words })
          }
          onPracticeStageSpelling={handlePracticeStageSpelling}
          onStartStage={onStartStage}
          onStartAdventurePath={onStartAdventurePath}
          onStartLesson={onStartLesson}
          onOpenStudyGuide={onOpenStudyGuide}
          onPracticeHanzi={onPracticeHanzi}
        />
      )}

      {spellingModal && (
        <Suspense
          fallback={
            <div
              role="status"
              aria-live="polite"
              className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 backdrop-blur-xs"
            >
              <div className="flex items-center gap-3 rounded-2xl border border-violet-200 bg-white px-5 py-4 text-sm font-black text-slate-800 shadow-xl">
                <span className="h-5 w-5 animate-spin rounded-full border-2 border-violet-500 border-t-transparent" />
                <span>載入英語聽音拼字積木中⋯</span>
              </div>
            </div>
          }
        >
          <EnglishSpellingModal
            open={true}
            title={spellingModal.title}
            grade={data.activeGrade}
            words={spellingModal.words}
            speechSlowMode={progress.speechRateMode === 'slow'}
            onClose={() => setSpellingModal(null)}
          />
        </Suspense>
      )}
      <MonsterCodexModal
        open={codexOpen}
        purifiedMonsterIds={progress.purifiedMonsterIds}
        onClose={() => setCodexOpen(false)}
      />
    </div>
  );
}
