import {
  BarChart3,
  Check,
  Download,
  Eye,
  Focus,
  GraduationCap,
  Lock,
  Scale,
  ShieldCheck,
  Trash2,
  UserPlus,
  Users,
  WifiOff,
  X,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import type { LocalProfileMeta, PlayerProgress } from '../types/quiz';
import { playTap } from '../utils/sound';
import { DEFAULT_PROFILE_ID } from '../utils/storage';
import { HeroSprite } from './GameSprites';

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
  onToggleFocusMode,
  onToggleEyeCare,
}: ParentCenterModalProps) {
  const [newProfileName, setNewProfileName] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  useEffect(() => {
    if (!open) {
      setConfirmDeleteId(null);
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
              <div>
                <div>家長學習週報</div>
                <div className="text-xs font-medium text-amber-800">
                  弱點與本週進度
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
          </section>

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
    </div>
  );
}

export default ParentCenterModal;
