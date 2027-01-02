import {
  BarChart3,
  Check,
  Download,
  Eye,
  Focus,
  Gift,
  GraduationCap,
  Lock,
  Scale,
  ShieldCheck,
  Trash2,
  Undo2,
  Unlock,
  UserPlus,
  Users,
  WifiOff,
  X,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import type { LocalProfileMeta, PlayerProgress } from '../types/quiz';
import { getAnalyticsSummary } from '../utils/localAnalytics';
import { playTap } from '../utils/sound';
import { DEFAULT_PROFILE_ID, getBackupReminderStatus } from '../utils/storage';
import { HeroSprite } from './GameSprites';
import { ParentGateModal } from './ParentGateModal';
import { SyncQrPanel } from './SyncQrPanel';

interface ParentCenterModalProps {
  open: boolean;
  progress: PlayerProgress;
  profiles: LocalProfileMeta[];
  activeProfileId: string;
  onClose: () => void;
  onOpenWeeklyReport: () => void;
  onOpenTeacherPanel: () => void;
  onOpenProfileSelector: () => void;
  onOpenLegalModal: () => void;
  onSwitchProfile: (profileId: string) => void;
  onCreateProfile: (nickname: string) => void;
  onDeleteProfile: (profileId: string) => void;
  onExportBackup: () => void;
  onImportProgress?: (imported: PlayerProgress) => void;
  onMarkRewardUsed?: (redeemedId: string) => void;
  onRefundRewardVoucher?: (redeemedId: string) => void;
  onUpdateParentPin?: (pin: string | undefined) => void;
  onUpdatePreferences?: (
    patch: Partial<
      Pick<
        PlayerProgress,
        | 'dailyGoalQuestions'
        | 'dailyGoalMinutes'
        | 'eyeCareIntervalMinutes'
        | 'fontScale'
        | 'roundedFont'
        | 'highContrastFeedback'
      >
    >,
  ) => void;
  onToggleFocusMode: () => void;
  onToggleEyeCare: () => void;
}

export function ParentCenterModal({
  open,
  progress,
  profiles,
  activeProfileId,
  onClose,
  onOpenWeeklyReport,
  onOpenTeacherPanel,
  onOpenProfileSelector,
  onOpenLegalModal,
  onSwitchProfile,
  onCreateProfile,
  onDeleteProfile,
  onExportBackup,
  onImportProgress,
  onMarkRewardUsed,
  onRefundRewardVoucher,
  onUpdateParentPin,
  onUpdatePreferences,
  onToggleFocusMode,
  onToggleEyeCare,
}: ParentCenterModalProps) {
  const [newProfileName, setNewProfileName] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [rewardUnlocked, setRewardUnlocked] = useState(false);
  const [rewardGateOpen, setRewardGateOpen] = useState(false);

  useEffect(() => {
    if (!open) {
      setConfirmDeleteId(null);
      setRewardUnlocked(false);
      setRewardGateOpen(false);
      return;
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        playTap();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const isFocusMode = Boolean(progress.focusMode);
  const eyeCareEnabled = progress.eyeCareEnabled !== false;
  const backupReminder = getBackupReminderStatus(progress);
  const lastExportLabel = progress.lastExportedAt
    ? new Date(progress.lastExportedAt).toLocaleDateString('zh-TW')
    : '尚未備份';

  const offlineStatus = (() => {
    try {
      const raw = window.localStorage.getItem('edu_offline_cached_grades_v1');
      if (!raw) return '尚未預載離線年級包';
      const parsed = JSON.parse(raw) as { keys?: string[] };
      const count = Array.isArray(parsed.keys) ? parsed.keys.length : 0;
      return count > 0 ? `已快取 ${count} 個年級離線教材` : '尚未預載離線年級包';
    } catch {
      return '瀏覽器離線快取可用';
    }
  })();

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newProfileName.trim();
    if (!trimmed) return;
    onCreateProfile(trimmed);
    setNewProfileName('');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="家長與教師中心"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          playTap();
          onClose();
        }
      }}
    >
      <div className="max-h-[88vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-[var(--border-subtle,#e5e0d5)] bg-white p-5 shadow-2xl sm:p-6">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-emerald-700" />
            <h3 className="text-lg font-black text-slate-800">
              家長與教師中心
            </h3>
          </div>
          <button
            type="button"
            onClick={() => {
              playTap();
              onClose();
            }}
            aria-label="關閉家長與教師中心"
            className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl bg-slate-100 text-slate-600 hover:bg-slate-200"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 space-y-5">
          {backupReminder.shouldRemind && (
            <div
              role="note"
              className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2.5 text-xs font-bold text-amber-950"
            >
              <span className="min-w-0 flex-1">{backupReminder.message}</span>
              <button
                type="button"
                onClick={() => {
                  playTap();
                  onExportBackup();
                }}
                className="inline-flex min-h-[40px] shrink-0 items-center gap-1 rounded-lg bg-amber-500 px-3 py-1.5 text-xs font-black text-slate-900 hover:bg-amber-400"
              >
                <Download className="h-3.5 w-3.5" />
                <span>立即備份</span>
              </button>
            </div>
          )}
          {/* Quick Actions (Tiered unlock: reports free, teacher management gated) */}
          <div className="grid gap-2.5 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => {
                playTap();
                onClose();
                onOpenWeeklyReport();
              }}
              className="flex min-h-[44px] items-center gap-2.5 rounded-xl border border-amber-200 bg-amber-50/80 px-4 py-3 text-left text-sm font-black text-amber-900 hover:bg-amber-100"
            >
              <BarChart3 className="h-5 w-5 shrink-0 text-amber-700" />
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1">
                  <span>家長學習週報</span>
                  <Lock className="h-3.5 w-3.5 text-amber-700" />
                </div>
                <div className="text-xs font-medium text-amber-800">
                  弱點與本週進度（需家長驗證解鎖）
                </div>
              </div>
            </button>

            <button
              type="button"
              onClick={() => {
                playTap();
                onClose();
                onOpenTeacherPanel();
              }}
              className="flex min-h-[44px] items-center gap-2.5 rounded-xl border border-indigo-200 bg-indigo-50/80 px-4 py-3 text-left text-sm font-black text-indigo-900 hover:bg-indigo-100"
            >
              <GraduationCap className="h-5 w-5 shrink-0 text-indigo-700" />
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1">
                  <span>老師出題管理</span>
                  <Lock className="h-3.5 w-3.5 text-indigo-600" />
                </div>
                <div className="text-xs font-medium text-indigo-800">
                  需家長驗證解鎖
                </div>
              </div>
            </button>
          </div>

          {/* Child Profiles */}
          <section className="rounded-xl border border-[var(--border-subtle,#e5e0d5)] bg-[var(--surface-subtle,#f3f0e8)]/50 p-4">
            <div className="mb-2.5 flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-xs font-black text-slate-700">
                <Users className="h-4 w-4 text-amber-700" />
                <span>本機學童檔案 ({profiles.length})</span>
              </div>
              <button
                type="button"
                onClick={() => {
                  playTap();
                  onClose();
                  onOpenProfileSelector();
                }}
                className="min-h-[40px] rounded-lg bg-white px-3 py-1.5 text-xs font-black text-amber-800 ring-1 ring-amber-200 hover:bg-amber-50"
              >
                大頭像選單
              </button>
            </div>

            <div className="max-h-44 space-y-1.5 overflow-y-auto">
              {profiles.map((profile) => {
                const isCurrent = profile.id === activeProfileId;
                return (
                  <div
                    key={profile.id}
                    className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2 ${
                      isCurrent
                        ? 'border-amber-400 bg-white'
                        : 'border-slate-200 bg-white/70 hover:bg-white'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        if (!isCurrent) onSwitchProfile(profile.id);
                      }}
                      className="flex min-h-[40px] flex-1 items-center gap-2.5 text-left"
                    >
                      <HeroSprite
                        avatarId={profile.selectedAvatarId}
                        size={28}
                      />
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-xs font-black text-slate-800">
                          {profile.nickname}
                          {profile.defaultGrade
                            ? `（${profile.defaultGrade} 年級）`
                            : ''}
                        </div>
                        {isCurrent && (
                          <div className="text-xs font-bold text-amber-700">
                            目前使用中
                          </div>
                        )}
                      </div>
                      {isCurrent && (
                        <Check className="h-4 w-4 shrink-0 text-amber-600" />
                      )}
                    </button>
                    {profile.id !== DEFAULT_PROFILE_ID &&
                      (confirmDeleteId === profile.id ? (
                        <div className="flex shrink-0 items-center gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              setConfirmDeleteId(null);
                              onDeleteProfile(profile.id);
                            }}
                            aria-label={`確認刪除 ${profile.nickname} 檔案`}
                            className="min-h-[40px] rounded-lg bg-rose-600 px-2.5 py-1 text-xs font-black text-white hover:bg-rose-700"
                          >
                            確定刪除
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="min-h-[40px] rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-bold text-slate-600 hover:bg-slate-200"
                          >
                            取消
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(profile.id)}
                          aria-label={`刪除 ${profile.nickname} 檔案`}
                          className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg text-slate-400 hover:bg-rose-100 hover:text-rose-600"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      ))}
                  </div>
                );
              })}
            </div>

            <form
              onSubmit={handleCreateSubmit}
              className="mt-3 flex items-center gap-2 border-t border-slate-200/80 pt-3"
            >
              <input
                type="text"
                value={newProfileName}
                onChange={(e) => setNewProfileName(e.target.value)}
                placeholder="新增學童暱稱（如：妹妹）"
                maxLength={20}
                className="min-h-[40px] min-w-0 flex-1 rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-bold text-slate-800 focus:border-amber-500 focus:outline-none"
              />
              <button
                type="submit"
                disabled={!newProfileName.trim()}
                className="inline-flex min-h-[40px] shrink-0 items-center gap-1 rounded-xl bg-slate-900 px-3.5 py-1.5 text-xs font-black text-white hover:bg-slate-800 disabled:opacity-40"
              >
                <UserPlus className="h-3.5 w-3.5" />
                <span>新增</span>
              </button>
            </form>
          </section>

          {/* Preferences & Data Portability */}
          <section className="space-y-2.5">
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                aria-pressed={isFocusMode}
                onClick={onToggleFocusMode}
                className={`inline-flex min-h-[40px] flex-1 items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-black transition ${
                  isFocusMode
                    ? 'border-indigo-300 bg-indigo-50 text-indigo-800'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                <Focus className="h-4 w-4" />
                <span>專注模式：{isFocusMode ? '開' : '關'}</span>
              </button>
              <button
                type="button"
                aria-pressed={eyeCareEnabled}
                onClick={onToggleEyeCare}
                className={`inline-flex min-h-[40px] flex-1 items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-black transition ${
                  eyeCareEnabled
                    ? 'border-emerald-300 bg-emerald-50 text-emerald-800'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                <Eye className="h-4 w-4" />
                <span>護眼提醒：{eyeCareEnabled ? '開' : '關'}</span>
              </button>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3.5">
              <div className="space-y-0.5 text-xs">
                <div className="font-black text-slate-800">
                  學習紀錄備份與離線狀態
                </div>
                <div className="font-medium text-slate-600">
                  上次備份：{lastExportLabel}
                </div>
                <div className="inline-flex items-center gap-1 font-medium text-slate-600">
                  <WifiOff className="h-3.5 w-3.5" />
                  <span>{offlineStatus}</span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  playTap();
                  onExportBackup();
                }}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-emerald-700 px-3.5 py-2 text-xs font-black text-white hover:bg-emerald-600"
              >
                <Download className="h-4 w-4" />
                <span>匯出 JSON 備份</span>
              </button>
            </div>

            {onImportProgress && (
              <SyncQrPanel
                progress={progress}
                onImportProgress={onImportProgress}
              />
            )}

            {(onMarkRewardUsed || onRefundRewardVoucher) && (
              <div className="rounded-xl border border-emerald-200 bg-emerald-50/40 p-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 text-xs font-black text-emerald-950">
                    <Gift className="h-4 w-4 text-emerald-700" />
                    <span>
                      家庭獎勵核銷（待核銷{' '}
                      {
                        (progress.redeemedRewards ?? []).filter(
                          (r) => !r.used && r.status !== 'FULFILLED' && r.status !== 'REFUNDED',
                        ).length
                      }{' '}
                      張）
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      playTap();
                      if (rewardUnlocked) setRewardUnlocked(false);
                      else setRewardGateOpen(true);
                    }}
                    className="inline-flex min-h-[40px] items-center gap-1 rounded-xl border border-emerald-300 bg-white px-3 py-1.5 text-xs font-black text-emerald-900 hover:bg-emerald-100"
                  >
                    {rewardUnlocked ? <Unlock className="h-3.5 w-3.5" /> : <Lock className="h-3.5 w-3.5" />}
                    <span>{rewardUnlocked ? '已解鎖（點擊鎖定）' : '解鎖核銷'}</span>
                  </button>
                </div>

                {(progress.redeemedRewards ?? []).length === 0 ? (
                  <p className="mt-2 text-xs font-medium text-slate-600">
                    目前尚無兌換券紀錄，孩子可在「工具箱 → 英雄商店」以金幣兌換家庭獎勵。
                  </p>
                ) : (
                  <div className="mt-2.5 max-h-48 space-y-1.5 overflow-y-auto">
                    {(progress.redeemedRewards ?? []).slice(0, 8).map((v) => {
                      const isRefunded = v.status === 'REFUNDED';
                      const isFulfilled = v.status === 'FULFILLED' || (v.used && !isRefunded);
                      return (
                        <div
                          key={v.id}
                          className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs"
                        >
                          <div className="min-w-0 flex-1 font-bold text-slate-800">
                            {v.emoji} {v.title}（{v.costCoins} 金幣）
                          </div>
                          {!isFulfilled && !isRefunded ? (
                            rewardUnlocked ? (
                              <div className="flex shrink-0 items-center gap-1.5">
                                {onMarkRewardUsed && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      playTap();
                                      onMarkRewardUsed(v.id);
                                    }}
                                    className="inline-flex min-h-[40px] items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1 text-xs font-black text-white hover:bg-emerald-500"
                                  >
                                    <Check className="h-3.5 w-3.5" />
                                    <span>確認已兌現</span>
                                  </button>
                                )}
                                {onRefundRewardVoucher && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      playTap();
                                      onRefundRewardVoucher(v.id);
                                    }}
                                    className="inline-flex min-h-[40px] items-center gap-1 rounded-lg border border-sky-300 bg-sky-50 px-2.5 py-1 text-xs font-black text-sky-800 hover:bg-sky-100"
                                  >
                                    <Undo2 className="h-3.5 w-3.5" />
                                    <span>退回金幣</span>
                                  </button>
                                )}
                              </div>
                            ) : (
                              <span className="shrink-0 font-black text-amber-800">
                                待家長核銷
                              </span>
                            )
                          ) : (
                            <span
                              className={`shrink-0 font-black ${
                                isRefunded ? 'text-sky-700' : 'text-slate-400 line-through'
                              }`}
                            >
                              {isRefunded ? '已退回金幣' : '已兌現'}
                            </span>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </section>

          {/* 護眼間隔、每日目標與無障礙設定 */}
          {onUpdatePreferences && (
            <section className="space-y-3 rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
              <div className="text-sm font-black text-slate-800">
                護眼間隔、每日目標與無障礙閱讀
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <div className="text-xs font-bold text-slate-600">護眼提醒間隔（分鐘）</div>
                  <div className="flex flex-wrap gap-1.5">
                    {([15, 20, 25, 30] as const).map((min) => (
                      <button
                        key={min}
                        type="button"
                        onClick={() => {
                          playTap();
                          onUpdatePreferences({ eyeCareIntervalMinutes: min });
                        }}
                        className={`min-h-[40px] rounded-xl px-3 py-1.5 text-xs font-black ${
                          (progress.eyeCareIntervalMinutes ?? 25) === min
                            ? 'bg-emerald-600 text-white'
                            : 'bg-white text-slate-700 ring-1 ring-slate-200'
                        }`}
                      >
                        {min} 分鐘
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="text-xs font-bold text-slate-600">每日目標題數</div>
                  <div className="flex flex-wrap gap-1.5">
                    {([5, 10, 15, 20] as const).map((q) => (
                      <button
                        key={q}
                        type="button"
                        onClick={() => {
                          playTap();
                          onUpdatePreferences({
                            dailyGoalQuestions: q,
                          });
                        }}
                        className={`min-h-[40px] rounded-xl px-3 py-1.5 text-xs font-black ${
                          (progress.dailyGoalQuestions ?? 10) === q
                            ? 'bg-sky-600 text-white'
                            : 'bg-white text-slate-700 ring-1 ring-slate-200'
                        }`}
                      >
                        {q} 題
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="text-xs font-bold text-slate-600">全站閱讀字體大小</div>
                  <div className="flex flex-wrap gap-1.5">
                    {([
                      ['sm', '標準'],
                      ['md', '舒適'],
                      ['lg', '加大'],
                    ] as const).map(([val, label]) => (
                      <button
                        key={val}
                        type="button"
                        onClick={() => {
                          playTap();
                          onUpdatePreferences({ fontScale: val });
                        }}
                        className={`min-h-[40px] rounded-xl px-3 py-1.5 text-xs font-black ${
                          (progress.fontScale ?? 'md') === val
                            ? 'bg-slate-900 text-white'
                            : 'bg-white text-slate-700 ring-1 ring-slate-200'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="text-xs font-bold text-slate-600">字體風格（圓體優先）</div>
                  <button
                    type="button"
                    onClick={() => {
                      playTap();
                      onUpdatePreferences({ roundedFont: !progress.roundedFont });
                    }}
                    className={`min-h-[40px] rounded-xl px-3.5 py-1.5 text-xs font-black ${
                      progress.roundedFont
                        ? 'bg-amber-400 text-slate-900'
                        : 'bg-white text-slate-700 ring-1 ring-slate-200'
                    }`}
                  >
                    {progress.roundedFont ? '已開啟圓體優先' : '切換為圓體優先'}
                  </button>
                </div>
              </div>
            </section>
          )}

          {/* 本機留存與學習統計（零個資，僅儲存於此裝置） */}
          {(() => {
            const analytics = getAnalyticsSummary();
            return (
              <section className="space-y-2 rounded-2xl border border-indigo-200 bg-indigo-50/50 p-4">
                <div className="text-xs font-black text-indigo-950">
                  📈 本機使用統計（零追蹤・僅儲存於此裝置）
                </div>
                <div className="grid grid-cols-2 gap-2 text-center sm:grid-cols-4">
                  <div className="rounded-xl bg-white p-2 shadow-2xs">
                    <div className="text-base font-black text-indigo-700 tabular-nums">
                      {analytics.activeDaysTotal}
                    </div>
                    <div className="text-xs font-bold text-slate-500">活躍天數</div>
                  </div>
                  <div className="rounded-xl bg-white p-2 shadow-2xs">
                    <div className="text-base font-black text-emerald-700 tabular-nums">
                      {analytics.unitsCompleted}
                    </div>
                    <div className="text-xs font-bold text-slate-500">完成單元</div>
                  </div>
                  <div className="rounded-xl bg-white p-2 shadow-2xs">
                    <div className="text-base font-black text-amber-700 tabular-nums">
                      {analytics.avgSummaryDwellSec}s
                    </div>
                    <div className="text-xs font-bold text-slate-500">結算平均停留</div>
                  </div>
                  <div className="rounded-xl bg-white p-2 shadow-2xs">
                    <div className="text-base font-black text-violet-700 tabular-nums">
                      {analytics.tasksCompleted + analytics.cosmeticsBought}
                    </div>
                    <div className="text-xs font-bold text-slate-500">任務／換裝次數</div>
                  </div>
                </div>
              </section>
            );
          })()}

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
            <button
              type="button"
              onClick={() => {
                playTap();
                onClose();
                onOpenLegalModal();
              }}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold text-slate-600 hover:bg-slate-100 hover:text-slate-900"
            >
              <Scale className="h-4 w-4" />
              <span>授權與著作權聲明</span>
            </button>
            <button
              type="button"
              onClick={() => {
                playTap();
                onClose();
              }}
              className="min-h-[40px] rounded-xl bg-slate-100 px-4 py-1.5 text-xs font-black text-slate-700 hover:bg-slate-200"
            >
              完成
            </button>
          </div>
        </div>
      </div>

      <ParentGateModal
        open={rewardGateOpen}
        savedPin={progress.parentPin}
        description="核銷或退回家庭獎勵券需完成家長驗證，避免誤操作。"
        onSuccess={() => {
          setRewardGateOpen(false);
          setRewardUnlocked(true);
        }}
        onClose={() => setRewardGateOpen(false)}
        onResetPin={onUpdateParentPin ? () => onUpdateParentPin(undefined) : undefined}
      />
    </div>
  );
}

export default ParentCenterModal;
