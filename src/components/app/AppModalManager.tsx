import { lazy, Suspense } from 'react';
import { CertificateModal } from '../CertificateModal';
import type { Grade, LocalProfileMeta, PlayerProgress } from '../../types/quiz';
import type { CertificateState } from './appTypes';

const EyeCareModal = lazy(() => import('../EyeCareModal'));
const KnowledgeEncyclopediaModal = lazy(() =>
  import('../knowledge/KnowledgeEncyclopediaModal').then((m) => ({
    default: m.KnowledgeEncyclopediaModal,
  })),
);
const MathToolsModal = lazy(() => import('../MathToolsModal'));
const ParentWeeklyReportModal = lazy(() => import('../ParentWeeklyReportModal'));
const ProfileSelectorModal = lazy(() => import('../ProfileSelectorModal'));
const SiblingDuoArena = lazy(() => import('../SiblingDuoArena'));

interface AppModalManagerProps {
  certificateState: CertificateState;
  nickname: string;
  onCloseCertificate: () => void;
  weeklyReportOpen: boolean;
  onCloseWeeklyReport: () => void;
  progress: PlayerProgress;
  profiles: LocalProfileMeta[];
  activeProfileId: string;
  onExportBackup: () => void;
  onGoToWrongBookFromReport: () => void;
  duoOpen: boolean;
  onCloseDuo: () => void;
  mathToolsOpen: boolean;
  onCloseMathTools: () => void;
  eyeCareOpen: boolean;
  onCompleteEyeCare: (coins: number) => void;
  onSkipEyeCare: () => void;
  profileSelectorOpen: boolean;
  onSelectProfile: (id: string) => void;
  onCreateProfile: (name: string, grade?: Grade) => void;
  onCloseProfileSelector: () => void;
  onAwardCoins: (amount: number) => void;
  onAwardDuoCoins?: (amount: number) => void;
  onWeeklyBossDefeated?: (weekKey: string) => void;
  encyclopediaOpen?: boolean;
  onCloseEncyclopedia?: () => void;
  onCollectTrivia?: (cardId: string) => void;
}

export function AppModalManager({
  certificateState,
  nickname,
  onCloseCertificate,
  weeklyReportOpen,
  onCloseWeeklyReport,
  progress,
  profiles,
  activeProfileId,
  onExportBackup,
  onGoToWrongBookFromReport,
  duoOpen,
  onCloseDuo,
  mathToolsOpen,
  onCloseMathTools,
  eyeCareOpen,
  onCompleteEyeCare,
  onSkipEyeCare,
  profileSelectorOpen,
  onSelectProfile,
  onCreateProfile,
  onCloseProfileSelector,
  onAwardCoins,
  onAwardDuoCoins,
  onWeeklyBossDefeated,
  encyclopediaOpen = false,
  onCloseEncyclopedia,
  onCollectTrivia,
}: AppModalManagerProps) {
  return (
    <>
      <CertificateModal
        open={certificateState.open}
        nickname={nickname}
        achievementTitle={certificateState.title}
        subtitle={certificateState.subtitle}
        onClose={onCloseCertificate}
      />

      <Suspense
        fallback={
          duoOpen || mathToolsOpen || weeklyReportOpen || eyeCareOpen || encyclopediaOpen ? (
            <div
              role="status"
              aria-live="polite"
              className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 backdrop-blur-xs"
            >
              <div className="flex items-center gap-3 rounded-2xl border-2 border-violet-200 bg-white px-5 py-4 text-sm font-black text-slate-800 shadow-xl">
                <span className="h-5 w-5 animate-spin rounded-full border-2 border-violet-500 border-t-transparent" />
                <span>
                  {duoOpen
                    ? '載入雙人對戰模式中⋯'
                    : mathToolsOpen
                      ? '載入數學教具中⋯'
                      : weeklyReportOpen
                        ? '載入家長學習週報中⋯'
                        : encyclopediaOpen
                          ? '載入課外知識百科館中⋯'
                          : '載入護眼提醒中⋯'}
                </span>
              </div>
            </div>
          ) : null
        }
      >
        {weeklyReportOpen && (
          <ParentWeeklyReportModal
            open={weeklyReportOpen}
            progress={progress}
            profileMeta={profiles.find((p) => p.id === activeProfileId)}
            onExportBackup={onExportBackup}
            onClose={onCloseWeeklyReport}
            onGoToWrongBook={onGoToWrongBookFromReport}
            onJumpToWeakUnit={onGoToWrongBookFromReport}
          />
        )}
        {duoOpen && (
          <SiblingDuoArena
            open={duoOpen}
            profiles={profiles}
            defaultGradeA={
              profiles.find((p) => (p.defaultGrade ?? 0) >= 3)?.defaultGrade ?? 5
            }
            defaultGradeB={
              profiles.find((p) => (p.defaultGrade ?? 9) <= 2)?.defaultGrade ?? 2
            }
            defaultNameA={
              profiles.find((p) => (p.defaultGrade ?? 0) >= 3)?.nickname ?? '大寶'
            }
            defaultNameB={
              profiles.find((p) => (p.defaultGrade ?? 9) <= 2)?.nickname ?? '二寶'
            }
            onAwardCoins={onAwardDuoCoins ?? onAwardCoins}
            onWeeklyBossDefeated={onWeeklyBossDefeated}
            onClose={onCloseDuo}
          />
        )}
        {mathToolsOpen && (
          <MathToolsModal
            open={mathToolsOpen}
            initialTab={
              (progress.selectedGrade ?? 3) <= 2
                ? 'clock'
                : (progress.selectedGrade ?? 3) <= 4
                  ? 'blitz'
                  : 'fraction'
            }
            onAwardCoins={onAwardCoins}
            onClose={onCloseMathTools}
          />
        )}
        {eyeCareOpen && (
          <EyeCareModal
            open={eyeCareOpen}
            intervalMinutes={progress.eyeCareIntervalMinutes ?? 25}
            equippedCosmetics={progress.equippedCosmetics}
            onComplete={onCompleteEyeCare}
            onSkip={onSkipEyeCare}
          />
        )}
        {profileSelectorOpen && (
          <ProfileSelectorModal
            open={profileSelectorOpen}
            profiles={profiles}
            activeProfileId={activeProfileId}
            onSelectProfile={onSelectProfile}
            onCreateProfile={onCreateProfile}
            onClose={onCloseProfileSelector}
          />
        )}
        {encyclopediaOpen && onCloseEncyclopedia && (
          <KnowledgeEncyclopediaModal
            open={encyclopediaOpen}
            defaultGrade={progress.selectedGrade}
            showZhuyin={Boolean(progress.showZhuyin)}
            collectedTriviaIds={progress.collectedTriviaIds}
            onCollectTrivia={onCollectTrivia}
            onClose={onCloseEncyclopedia}
          />
        )}
      </Suspense>
    </>
  );
}
