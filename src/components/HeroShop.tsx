import {
  Award,
  Check,
  Coins,
  Copy,
  Download,
  Edit3,
  Eye,
  Gift,
  Lock,
  Plus,
  Sparkles,
  Trash2,
  Unlock,
  Users,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { HERO_AVATARS } from '../data/avatars';
import type { FamilyRewardItem, Grade, PlayerProgress } from '../types/quiz';
import { DEFAULT_FAMILY_REWARDS, evaluateBadges } from '../utils/badges';
import {
  decodeProgressSyncCode,
  encodeProgressSyncCode,
} from '../utils/progressImport';
import { playTap, playUnlock } from '../utils/sound';
import {
  exportProgressJson,
  getActiveProfileId,
  getBackupReminderStatus,
  getLevelFromXp,
  listProfiles,
  loadProgress,
} from '../utils/storage';
import { HeroSprite } from './GameSprites';
import { ParentGateModal } from './ParentGateModal';

interface HeroShopProps {
  progress: PlayerProgress;
  onSelectAvatar: (avatarId: string) => void;
  onUnlockAvatar: (avatarId: string, price: number) => void;
  onUpdateNickname: (nickname: string) => void;
  onRedeemFamilyReward?: (reward: FamilyRewardItem) => void;
  onMarkRewardUsed?: (redeemedId: string) => void;
  onUpdateFamilyRewards?: (rewards: FamilyRewardItem[]) => void;
  onUpdateParentPin?: (pin: string | undefined) => void;
  onToggleEyeCare?: () => void;
  onUpdateDefaultGrade?: (grade: Grade | undefined) => void;
  onImportProgress?: (imported: PlayerProgress) => void;
  onExportBackup?: () => void;
  onMarkExported?: () => void;
}

export function HeroShop({
  progress,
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
}: HeroShopProps) {
  const [nameInput, setNameInput] = useState(progress.nickname);
  const [nameError, setNameError] = useState<string | null>(null);
  const [savedNotice, setSavedNotice] = useState(false);
  const [newRewardTitle, setNewRewardTitle] = useState('');
  const [newRewardError, setNewRewardError] = useState<string | null>(null);
  const [newRewardCost, setNewRewardCost] = useState(300);
  const [parentModeUnlocked, setParentModeUnlocked] = useState(false);
  const [parentGateOpen, setParentGateOpen] = useState(false);
  const [pinInput, setPinInput] = useState(progress.parentPin ?? '');
  const [pinNotice, setPinNotice] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);
  const [syncCodeInput, setSyncCodeInput] = useState('');
  const [syncNotice, setSyncNotice] = useState<string | null>(null);
  const [reportCopied, setReportCopied] = useState(false);
  const [pendingUnlockHero, setPendingUnlockHero] = useState<{
    id: string;
    name: string;
    price: number;
  } | null>(null);
  const [pendingRedeemReward, setPendingRedeemReward] =
    useState<FamilyRewardItem | null>(null);
  const noticeTimersRef = useRef<number[]>([]);

  const scheduleNoticeClear = (fn: () => void, ms: number) => {
    const id = window.setTimeout(() => {
      noticeTimersRef.current = noticeTimersRef.current.filter((t) => t !== id);
      fn();
    }, ms);
    noticeTimersRef.current.push(id);
  };

  useEffect(() => {
    return () => {
      for (const id of noticeTimersRef.current) {
        window.clearTimeout(id);
      }
      noticeTimersRef.current = [];
    };
  }, []);

  const badges = useMemo(() => evaluateBadges(progress), [progress]);
  const unlockedBadgeCount = badges.filter((b) => b.unlocked).length;
  const familyRewards = progress.familyRewards ?? DEFAULT_FAMILY_REWARDS;
  const redeemedRewards = progress.redeemedRewards ?? [];

  useEffect(() => {
    setNameInput(progress.nickname);
    setNameError(null);
    setParentModeUnlocked(false);
  }, [progress.nickname]);

  useEffect(() => {
    setPinInput(progress.parentPin ?? '');
  }, [progress.parentPin]);

  const handleSaveName = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = nameInput.trim();
    if (!trimmed) {
      setSavedNotice(false);
      setNameError('請輸入至少 1 個字的冒險者暱稱喔！');
      return;
    }
    setNameError(null);
    playTap();
    onUpdateNickname(trimmed.slice(0, 12));
    setSavedNotice(true);
    scheduleNoticeClear(() => setSavedNotice(false), 1800);
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6 px-4 py-6">
      <section className="rounded-3xl border-2 border-amber-200 bg-white p-5 shadow-xs sm:p-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-2xl font-black text-slate-800">
              英雄基地與換裝商店
            </h2>
            <p className="mt-1 text-sm font-medium text-slate-500">
              用答題賺來的金幣解鎖可愛新夥伴，還能自訂你的冒險者暱稱！
            </p>
          </div>
          <div className="inline-flex items-center gap-2 self-start rounded-2xl border border-yellow-300 bg-yellow-50 px-4 py-2.5 text-base font-black text-yellow-800">
            <Coins className="h-5 w-5 text-yellow-500" />
            <span>目前金幣：{progress.coins}</span>
          </div>
        </div>

        <form
          onSubmit={handleSaveName}
          className="mt-5 flex flex-wrap items-center gap-2 rounded-2xl bg-amber-50 p-3.5"
        >
          <label
            htmlFor="nickname-input"
            className="flex items-center gap-1.5 text-sm font-black text-slate-700"
          >
            <Edit3 className="h-4 w-4 text-amber-600" />
            <span>冒險者暱稱：</span>
          </label>
          <input
            id="nickname-input"
            type="text"
            maxLength={12}
            value={nameInput}
            onChange={(e) => {
              setNameInput(e.target.value);
              if (nameError) setNameError(null);
            }}
            aria-invalid={Boolean(nameError)}
            placeholder="輸入你的名字"
            className={`rounded-xl border bg-white px-3 py-1.5 text-sm font-bold text-slate-800 focus:ring-2 focus:ring-amber-400 focus:outline-none ${
              nameError ? 'border-rose-400 ring-2 ring-rose-200' : 'border-amber-300'
            }`}
          />
          <button
            type="submit"
            className="min-h-[40px] rounded-xl bg-amber-400 px-4 py-1.5 text-sm font-black text-slate-900 hover:bg-amber-300"
          >
            儲存暱稱
          </button>
          {nameError && (
            <span role="alert" className="text-xs font-black text-rose-600">
              {nameError}
            </span>
          )}
          {savedNotice && (
            <span className="text-xs font-black text-emerald-600">
              ✓ 已更新暱稱！
            </span>
          )}
        </form>
      </section>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {HERO_AVATARS.map((hero) => {
          const isUnlocked = progress.unlockedAvatarIds.includes(hero.id);
          const isSelected = progress.selectedAvatarId === hero.id;
          const canAfford = progress.coins >= hero.price;

          return (
            <div
              key={hero.id}
              className={`flex flex-col justify-between rounded-3xl border-2 bg-white p-5 shadow-xs transition ${
                isSelected
                  ? `ring-4 ${hero.ringClass} border-transparent`
                  : 'border-slate-200'
              }`}
            >
              <div>
                <div
                  className={`flex items-center justify-center rounded-2xl py-4 ${hero.bgClass}`}
                >
                  <HeroSprite
                    avatarId={hero.id}
                    size={96}
                    className={isSelected ? 'animate-bob' : ''}
                  />
                </div>
                <div className="mt-4 flex items-center justify-between gap-2">
                  <h3 className="text-xl font-black text-slate-800">
                    {hero.name}
                  </h3>
                  <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-bold text-slate-600">
                    {hero.title}
                  </span>
                </div>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                  {hero.description}
                </p>
              </div>

              <div className="mt-5 pt-2">
                {isSelected ? (
                  <div className="flex w-full items-center justify-center gap-1.5 rounded-2xl bg-emerald-100 py-2.5 text-sm font-black text-emerald-700">
                    <Check className="h-4 w-4" />
                    <span>目前出戰中</span>
                  </div>
                ) : isUnlocked ? (
                  <button
                    type="button"
                    onClick={() => {
                      playTap();
                      onSelectAvatar(hero.id);
                    }}
                    className="btn-3d w-full rounded-2xl bg-sky-500 py-2.5 text-sm font-black text-white shadow-[0_3px_0_#0369a1] hover:bg-sky-400"
                  >
                    換上這個角色
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={!canAfford}
                    onClick={() => {
                      playTap();
                      setPendingUnlockHero({
                        id: hero.id,
                        name: hero.name,
                        price: hero.price,
                      });
                    }}
                    className={`btn-3d flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-2xl py-2.5 text-sm font-black ${
                      canAfford
                        ? 'bg-amber-400 text-slate-900 shadow-[0_3px_0_#d97706] hover:bg-amber-300'
                        : 'cursor-not-allowed bg-slate-100 text-slate-400'
                    }`}
                  >
                    {canAfford ? (
                      <Sparkles className="h-4 w-4" />
                    ) : (
                      <Lock className="h-4 w-4" />
                    )}
                    <span>
                      {canAfford
                        ? `花費 ${hero.price} 金幣解鎖`
                        : `還差 ${hero.price - progress.coins} 金幣`}
                    </span>
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* 努力導向成就徽章牆 */}
      <section className="space-y-4 rounded-3xl border-2 border-violet-200 bg-white p-5 shadow-xs sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Award className="h-6 w-6 text-violet-600" />
            <div>
              <h3 className="text-xl font-black text-slate-800">
                冒險成就徽章牆（累積努力就有獎！）
              </h3>
              <p className="text-xs font-medium text-slate-500">
                不用考滿分也能收集！完成微課程、手寫練字、修復錯題或連續打卡即可解鎖
              </p>
            </div>
          </div>
          <span className="rounded-full bg-violet-100 px-3 py-1 text-xs font-black text-violet-800">
            已解鎖 {unlockedBadgeCount} / {badges.length}
          </span>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {badges.map((badge) => (
            <div
              key={badge.id}
              className={`flex flex-col justify-between rounded-2xl border-2 p-3.5 transition ${
                badge.unlocked
                  ? 'border-amber-300 bg-gradient-to-b from-amber-50 to-white shadow-2xs'
                  : 'border-slate-200 bg-slate-50/70 opacity-85'
              }`}
            >
              <div>
                <div className="flex items-center justify-between">
                  <span className="text-2xl">{badge.emoji}</span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-xs font-black ${
                      badge.unlocked
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-slate-200 text-slate-600'
                    }`}
                  >
                    {badge.unlocked ? '✓ 已獲得' : `+${badge.rewardCoins} 幣`}
                  </span>
                </div>
                <div className="mt-2 text-sm font-black text-slate-800">
                  {badge.title}
                </div>
                <p className="mt-0.5 text-xs leading-snug font-medium text-slate-500">
                  {badge.description}
                </p>
              </div>
              <div className="mt-3">
                <div className="mb-1 flex justify-between text-xs font-black text-slate-500">
                  <span>進度</span>
                  <span>
                    {badge.current} / {badge.target}
                  </span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200">
                  <div
                    className={`h-full rounded-full ${
                      badge.unlocked ? 'bg-emerald-500' : 'bg-violet-400'
                    }`}
                    style={{ width: `${badge.percent}%` }}
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 家長自訂家庭實體獎勵兌換券 */}
      {onRedeemFamilyReward && (
        <section className="space-y-4 rounded-3xl border-2 border-emerald-200 bg-white p-5 shadow-xs sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Gift className="h-6 w-6 text-emerald-600" />
              <div>
                <h3 className="text-xl font-black text-slate-800">
                  家庭獎勵兌換券（家長自訂實體獎勵）
                </h3>
                <p className="text-xs font-medium text-slate-500">
                  把答題存到的金幣，換成真實生活中的小確幸！兌換後可請爸爸媽媽驗證核銷
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                playTap();
                if (parentModeUnlocked) {
                  setParentModeUnlocked(false);
                } else {
                  setParentGateOpen(true);
                }
              }}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-black transition ${
                parentModeUnlocked
                  ? 'border-emerald-300 bg-emerald-100 text-emerald-900'
                  : 'border-slate-300 bg-slate-50 text-slate-700 hover:bg-slate-100'
              }`}
            >
              {parentModeUnlocked ? (
                <>
                  <Unlock className="h-3.5 w-3.5" />
                  <span>家長模式已解鎖（點擊鎖定）</span>
                </>
              ) : (
                <>
                  <Lock className="h-3.5 w-3.5" />
                  <span>🔒 家長管理鎖</span>
                </>
              )}
            </button>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            {familyRewards
              .filter((reward) => parentModeUnlocked || reward.enabled !== false)
              .map((reward) => {
                const weekAgoMs = Date.now() - 7 * 86_400_000;
                const usedThisWeek = (progress.redeemedRewards ?? []).filter(
                  (r) =>
                    r.rewardId === reward.id &&
                    r.status !== 'REFUNDED' &&
                    Date.parse(r.redeemedAt) >= weekAgoMs,
                ).length;
                const hitLimit =
                  Boolean(reward.weeklyLimit && reward.weeklyLimit > 0) &&
                  usedThisWeek >= (reward.weeklyLimit ?? Infinity);
                const canRedeem =
                  reward.enabled !== false &&
                  !hitLimit &&
                  progress.coins >= reward.costCoins;
                return (
                  <div
                    key={reward.id}
                    className={`flex flex-col justify-between rounded-2xl border-2 p-4 ${
                      reward.enabled === false
                        ? 'border-slate-200 bg-slate-50 opacity-70'
                        : 'border-emerald-100 bg-emerald-50/40'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="text-2xl">{reward.emoji}</span>
                        <div>
                          <span className="text-sm font-black text-slate-800">
                            {reward.title}
                          </span>
                          {reward.weeklyLimit && reward.weeklyLimit > 0 && (
                            <div className="text-xs font-bold text-emerald-800">
                              本週 {usedThisWeek} / {reward.weeklyLimit} 次
                            </div>
                          )}
                        </div>
                      </div>
                      {parentModeUnlocked &&
                        onUpdateFamilyRewards &&
                        familyRewards.length > 1 && (
                          <button
                            type="button"
                            onClick={() => {
                              playTap();
                              onUpdateFamilyRewards(
                                familyRewards.filter((r) => r.id !== reward.id),
                              );
                            }}
                            aria-label={`刪除 ${reward.title}`}
                            className="rounded-lg p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                    </div>
                    <button
                      type="button"
                      disabled={!canRedeem}
                      onClick={() => {
                        playTap();
                        setPendingRedeemReward(reward);
                        if (!parentModeUnlocked) {
                          setParentGateOpen(true);
                        }
                      }}
                      className={`btn-3d mt-3 min-h-[44px] w-full rounded-xl py-2 text-xs font-black ${
                        canRedeem
                          ? 'bg-emerald-500 text-white shadow-[0_3px_0_#047857] hover:bg-emerald-400'
                          : 'cursor-not-allowed bg-slate-100 text-slate-400'
                      }`}
                    >
                      {reward.enabled === false
                        ? '已暫停兌換'
                        : hitLimit
                          ? '已達本週兌換上限'
                          : canRedeem
                            ? `花費 ${reward.costCoins} 金幣兌換`
                            : `需要 ${reward.costCoins} 金幣（還差 ${reward.costCoins - progress.coins}）`}
                    </button>
                  </div>
                );
              })}
          </div>

          {parentModeUnlocked && onUpdateFamilyRewards && (
            <div className="space-y-2">
              {!progress.parentPin && (
                <div className="rounded-2xl border border-amber-300 bg-amber-50 px-3.5 py-2.5 text-xs font-bold leading-relaxed text-amber-900">
                  建議設定 4 位數家長密碼，避免高年級孩子自行計算解鎖。
                </div>
              )}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const trimmed = newRewardTitle.trim();
                  if (!trimmed) {
                    setNewRewardError('請輸入獎勵名稱喔！');
                    return;
                  }
                  setNewRewardError(null);
                  playTap();
                  onUpdateFamilyRewards([
                    ...familyRewards,
                    {
                      id: `reward-${Date.now()}`,
                      title: trimmed.slice(0, 30),
                      costCoins: Math.max(10, Math.min(9999, newRewardCost)),
                      emoji: '🎁',
                    },
                  ]);
                  setNewRewardTitle('');
                }}
                className="flex flex-wrap items-center gap-2 rounded-2xl bg-slate-50 p-3 text-xs"
              >
                <span className="font-black text-slate-600">
                  家長新增獎勵：
                </span>
                <input
                  type="text"
                  value={newRewardTitle}
                  onChange={(e) => {
                    setNewRewardTitle(e.target.value);
                    if (newRewardError) setNewRewardError(null);
                  }}
                  aria-invalid={Boolean(newRewardError)}
                  placeholder="例如：週末去吃冰淇淋"
                  className={`w-48 rounded-xl border bg-white px-3 py-1.5 font-bold text-slate-800 focus:border-emerald-400 focus:outline-none ${
                    newRewardError
                      ? 'border-rose-400 ring-2 ring-rose-200'
                      : 'border-slate-300'
                  }`}
                />
                <input
                  type="number"
                  min={10}
                  max={9999}
                  step={10}
                  value={newRewardCost}
                  onChange={(e) => setNewRewardCost(Number(e.target.value) || 100)}
                  className="w-24 rounded-xl border border-slate-300 bg-white px-2.5 py-1.5 font-bold text-slate-800 focus:border-emerald-400 focus:outline-none"
                />
                <span className="font-bold text-slate-500">金幣</span>
                <button
                  type="submit"
                  className="inline-flex min-h-[40px] items-center gap-1 rounded-xl bg-emerald-600 px-3 py-1.5 font-black text-white hover:bg-emerald-500"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>新增</span>
                </button>
                {newRewardError && (
                  <span role="alert" className="w-full text-xs font-black text-rose-600">
                    {newRewardError}
                  </span>
                )}
              </form>

              {onUpdateParentPin && (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    const cleaned = pinInput.trim();
                    if (cleaned !== '' && !/^\d{4}$/.test(cleaned)) {
                      setPinNotice({
                        type: 'error',
                        text: '請輸入完整 4 位數字密碼（或留空清除）',
                      });
                      return;
                    }
                    playTap();
                    onUpdateParentPin(cleaned === '' ? undefined : cleaned);
                    setPinNotice({
                      type: 'success',
                      text:
                        cleaned === ''
                          ? '✓ 已清除自訂密碼（恢復成人乘法驗證）'
                          : '✓ 已儲存 4 碼家長密碼',
                    });
                    scheduleNoticeClear(() => setPinNotice(null), 2400);
                  }}
                  className="flex flex-wrap items-center gap-2 rounded-2xl bg-slate-50 p-3 text-xs"
                >
                  <span className="font-black text-slate-600">
                    設定 4 碼家長密碼（選填，留空則用成人乘法題）：
                  </span>
                  <input
                    type="password"
                    inputMode="numeric"
                    autoComplete="new-password"
                    maxLength={4}
                    value={pinInput}
                    onChange={(e) => {
                      setPinInput(e.target.value.replace(/\D/g, '').slice(0, 4));
                      setPinNotice(null);
                    }}
                    placeholder="4 碼數字"
                    className="w-28 rounded-xl border border-slate-300 bg-white px-3 py-1.5 font-bold text-slate-800 focus:border-emerald-400 focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="min-h-[40px] rounded-xl bg-slate-700 px-3 py-1.5 font-black text-white hover:bg-slate-600"
                  >
                    儲存密碼
                  </button>
                  {pinNotice && (
                    <span
                      role="status"
                      className={`font-black ${
                        pinNotice.type === 'error'
                          ? 'text-rose-600'
                          : 'text-emerald-600'
                      }`}
                    >
                      {pinNotice.text}
                    </span>
                  )}
                </form>
              )}

              {/* 雙寶學習並排總覽 & 週報 */}
              {(() => {
                const allProfiles = listProfiles();
                const activeId = getActiveProfileId();
                const summaries = allProfiles.map((meta) => {
                  const p = meta.id === activeId ? progress : loadProgress(meta.id);
                  const lv = getLevelFromXp(p.xp);
                  const acc =
                    p.totalAnswered > 0
                      ? Math.round((p.totalCorrect / p.totalAnswered) * 100)
                      : 0;
                  return { meta, p, lv, acc };
                });

                const handleCopyReport = () => {
                  playTap();
                  const lines = summaries.map(
                    ({ p, lv, acc }) =>
                      `• ${p.nickname}（${p.defaultGrade ?? p.selectedGrade ?? 5}年級）Lv.${lv.level}｜金幣 ${p.coins}｜連續 ${p.studyStreakDays ?? 0} 天｜總答對率 ${acc}%｜待複習錯題 ${p.wrongQuestionIds.length} 題`,
                  );
                  const report = `【知識大冒險 · 雙寶學習週報】\n${lines.join('\n')}`;
                  if (navigator.clipboard?.writeText) {
                    navigator.clipboard
                      .writeText(report)
                      .then(() => {
                        setReportCopied(true);
                        scheduleNoticeClear(() => setReportCopied(false), 2000);
                      })
                      .catch(() => {});
                  }
                };

                return (
                  <div className="space-y-3 rounded-2xl border-2 border-sky-200 bg-sky-50/50 p-4 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 text-sm font-black text-sky-900">
                        <Users className="h-4 w-4 text-sky-600" />
                        <span>雙寶並排學習總覽</span>
                      </div>
                      <button
                        type="button"
                        onClick={handleCopyReport}
                        className="inline-flex items-center gap-1 rounded-xl bg-white px-3 py-1.5 font-black text-sky-700 shadow-2xs hover:bg-sky-100"
                      >
                        <Copy className="h-3.5 w-3.5" />
                        <span>{reportCopied ? '✓ 已複製週報' : '複製學習週報'}</span>
                      </button>
                    </div>
                    <div className="grid gap-2.5 sm:grid-cols-2">
                      {summaries.map(({ meta, p, lv, acc }) => (
                        <div
                          key={meta.id}
                          className="rounded-xl border border-sky-200 bg-white p-3"
                        >
                          <div className="flex items-center justify-between">
                            <span className="text-sm font-black text-slate-800">
                              {p.nickname}
                            </span>
                            <span className="rounded-full bg-sky-100 px-2 py-0.5 text-xs font-black text-sky-700">
                              {p.defaultGrade ?? p.selectedGrade ?? 5} 年級 · Lv.
                              {lv.level}
                            </span>
                          </div>
                          <div className="mt-2 grid grid-cols-2 gap-1.5 text-xs font-bold text-slate-600">
                            <span>🔥 連勝：{p.studyStreakDays ?? 0} 天</span>
                            <span>🪙 金幣：{p.coins}</span>
                            <span>🎯 正確率：{acc}%</span>
                            <span>📝 錯題：{p.wrongQuestionIds.length} 題</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })()}

              {/* 護眼提醒與綁定年級 */}
              {(onToggleEyeCare || onUpdateDefaultGrade) && (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-slate-50 p-3 text-xs">
                  {onToggleEyeCare && (
                    <label className="inline-flex cursor-pointer items-center gap-2 font-black text-slate-700">
                      <Eye className="h-4 w-4 text-emerald-600" />
                      <input
                        type="checkbox"
                        checked={progress.eyeCareEnabled !== false}
                        onChange={() => {
                          playTap();
                          onToggleEyeCare();
                        }}
                        className="h-4 w-4 rounded accent-emerald-600"
                      />
                      每 20 分鐘護眼休息提醒（完成送 20 金幣）
                    </label>
                  )}
                  {onUpdateDefaultGrade && (
                    <div className="flex items-center gap-1">
                      <span className="font-black text-slate-600">
                        此檔案綁定年級：
                      </span>
                      {([1, 2, 3, 4, 5, 6] as Grade[]).map((g) => (
                        <button
                          key={g}
                          type="button"
                          onClick={() => {
                            playTap();
                            onUpdateDefaultGrade(
                              progress.defaultGrade === g ? undefined : g,
                            );
                          }}
                          className={`min-h-[40px] min-w-[40px] rounded-lg px-2 font-black ${
                            progress.defaultGrade === g
                              ? 'bg-sky-600 text-white'
                              : 'bg-white text-slate-600 hover:bg-slate-200'
                          }`}
                        >
                          {g}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* 跨裝置同步碼與本機備份 */}
              {onImportProgress && (
                <div className="space-y-2 rounded-2xl bg-slate-50 p-3 text-xs">
                  {getBackupReminderStatus(progress).shouldRemind && (
                    <div className="rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 font-bold text-amber-900">
                      已累積 {progress.totalAnswered} 題學習紀錄，建議下載一份備份檔或保存同步碼，避免資料遺失。
                    </div>
                  )}
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-black text-slate-700">
                      📲 跨裝置同步碼（平板 ↔ 手機快速轉移目前檔案進度）
                    </span>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          playTap();
                          if (onExportBackup) {
                            onExportBackup();
                          } else {
                            exportProgressJson(progress);
                          }
                          setSyncNotice('✓ 已下載學習紀錄 JSON 備份檔！');
                        }}
                        className="inline-flex min-h-[40px] items-center gap-1 rounded-xl border border-sky-300 bg-sky-50 px-3 py-1.5 font-black text-sky-800 hover:bg-sky-100"
                      >
                        <Download className="h-3.5 w-3.5" />
                        <span>下載 JSON 備份檔</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          playTap();
                          const code = encodeProgressSyncCode(progress);
                          setSyncCodeInput(code);
                          onMarkExported?.();
                          if (navigator.clipboard?.writeText) {
                            navigator.clipboard
                              .writeText(code)
                              .then(() => {
                                setSyncNotice('已產生並複製同步碼！可貼到另一台裝置匯入。');
                              })
                              .catch(() => {
                                setSyncNotice('已產生同步碼，請手動全選複製下方文字。');
                              });
                          } else {
                            setSyncNotice('已產生同步碼，請手動全選複製下方文字。');
                          }
                        }}
                        className="inline-flex min-h-[40px] items-center gap-1 rounded-xl bg-indigo-600 px-3 py-1.5 font-black text-white hover:bg-indigo-500"
                      >
                        <Copy className="h-3.5 w-3.5" />
                        <span>產生並複製同步碼</span>
                      </button>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      type="text"
                      value={syncCodeInput}
                      onChange={(e) => setSyncCodeInput(e.target.value)}
                      placeholder="貼上 EQP1:... 同步碼"
                      className="min-w-[200px] flex-1 rounded-xl border border-slate-300 bg-white px-3 py-1.5 font-mono text-xs text-slate-800"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        playTap();
                        const res = decodeProgressSyncCode(syncCodeInput);
                        if (!res.ok) {
                          setSyncNotice(res.error);
                          return;
                        }
                        onImportProgress(res.progress);
                        setSyncCodeInput('');
                        setSyncNotice('✓ 同步碼匯入成功！');
                      }}
                      className="rounded-xl bg-emerald-600 px-3 py-1.5 font-black text-white hover:bg-emerald-500"
                    >
                      匯入同步碼
                    </button>
                  </div>
                  {syncNotice && (
                    <div className="font-bold text-indigo-700">{syncNotice}</div>
                  )}
                </div>
              )}
            </div>
          )}

          {redeemedRewards.length > 0 && (
            <div className="space-y-2 border-t border-slate-100 pt-3">
              <div className="text-xs font-black text-slate-600">
                🎟️ 已兌換的獎勵券（共 {redeemedRewards.length} 張）
              </div>
              <div className="grid gap-2 sm:grid-cols-2">
                {redeemedRewards.slice(0, 6).map((item) => {
                  const isRefunded = item.status === 'REFUNDED';
                  const isFulfilled = item.status === 'FULFILLED' || (item.used && !isRefunded);
                  return (
                    <div
                      key={item.id}
                      className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-xs ${
                        isRefunded
                          ? 'border-sky-200 bg-sky-50 text-sky-900'
                          : isFulfilled
                            ? 'border-slate-200 bg-slate-50 text-slate-400 line-through'
                            : 'border-amber-300 bg-amber-50 text-amber-950'
                      }`}
                    >
                      <div className="font-bold">
                        {item.emoji} {item.title}
                        <span className="ml-1.5 text-xs opacity-75">
                          ({new Date(item.redeemedAt).toLocaleDateString('zh-TW')})
                        </span>
                      </div>
                      {!isFulfilled && !isRefunded && onMarkRewardUsed && (
                        <button
                          type="button"
                          onClick={() => {
                            playTap();
                            if (!parentModeUnlocked) {
                              setParentGateOpen(true);
                              return;
                            }
                            onMarkRewardUsed(item.id);
                          }}
                          className="min-h-[40px] shrink-0 rounded-lg bg-white px-2.5 py-1 text-xs font-black text-emerald-700 shadow-2xs hover:bg-emerald-50"
                        >
                          {parentModeUnlocked ? '家長核銷 ✓' : '待核銷（解鎖）'}
                        </button>
                      )}
                      {isFulfilled && (
                        <span className="shrink-0 text-xs font-black">已兌現</span>
                      )}
                      {isRefunded && (
                        <span className="shrink-0 text-xs font-black text-sky-800">
                          已退回 {item.costCoins} 金幣
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </section>
      )}

      {pendingUnlockHero && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="hero-unlock-confirm-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setPendingUnlockHero(null);
          }}
        >
          <div className="w-full max-w-sm rounded-3xl border-2 border-amber-200 bg-white p-6 shadow-xl">
            <h3
              id="hero-unlock-confirm-title"
              className="text-lg font-black text-slate-900"
            >
              確定要兌換「{pendingUnlockHero.name}」嗎？
            </h3>
            <p className="mt-2 text-sm font-bold leading-relaxed text-slate-600">
              將花費 <span className="text-amber-700">{pendingUnlockHero.price} 金幣</span>，兌換後餘額為{' '}
              <span className="text-slate-900">
                {Math.max(0, progress.coins - pendingUnlockHero.price)} 金幣
              </span>
              。
            </p>
            <div className="mt-5 flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => {
                  playTap();
                  setPendingUnlockHero(null);
                }}
                className="min-h-[44px] rounded-2xl border-2 border-slate-200 bg-white px-4 py-2 text-sm font-black text-slate-700 hover:bg-slate-50"
              >
                先不要
              </button>
              <button
                type="button"
                onClick={() => {
                  playUnlock();
                  onUnlockAvatar(pendingUnlockHero.id, pendingUnlockHero.price);
                  setPendingUnlockHero(null);
                }}
                className="min-h-[44px] rounded-2xl bg-amber-400 px-4 py-2 text-sm font-black text-slate-900 shadow-xs hover:bg-amber-300"
              >
                確定兌換
              </button>
            </div>
          </div>
        </div>
      )}

      {pendingRedeemReward && parentModeUnlocked && onRedeemFamilyReward && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="family-reward-confirm-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setPendingRedeemReward(null);
          }}
        >
          <div className="w-full max-w-sm rounded-3xl border-2 border-emerald-200 bg-white p-6 shadow-xl">
            <h3
              id="family-reward-confirm-title"
              className="text-lg font-black text-slate-900"
            >
              家長確認兌換家庭獎勵
            </h3>
            <p className="mt-2 text-sm font-bold leading-relaxed text-slate-600">
              項目：{pendingRedeemReward.emoji} {pendingRedeemReward.title}
              <br />
              花費：<span className="text-emerald-700">{pendingRedeemReward.costCoins} 金幣</span>（兌換後剩餘{' '}
              {Math.max(0, progress.coins - pendingRedeemReward.costCoins)} 金幣）
            </p>
            <div className="mt-5 flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => {
                  playTap();
                  setPendingRedeemReward(null);
                }}
                className="min-h-[44px] rounded-2xl border-2 border-slate-200 bg-white px-4 py-2 text-sm font-black text-slate-700 hover:bg-slate-50"
              >
                取消
              </button>
              <button
                type="button"
                onClick={() => {
                  playUnlock();
                  onRedeemFamilyReward(pendingRedeemReward);
                  setPendingRedeemReward(null);
                }}
                className="min-h-[44px] rounded-2xl bg-emerald-500 px-4 py-2 text-sm font-black text-white shadow-xs hover:bg-emerald-400"
              >
                家長確認兌換
              </button>
            </div>
          </div>
        </div>
      )}

      <ParentGateModal
        open={parentGateOpen}
        savedPin={progress.parentPin}
        onResetPin={onUpdateParentPin ? () => onUpdateParentPin(undefined) : undefined}
        onSuccess={() => {
          setParentGateOpen(false);
          setParentModeUnlocked(true);
        }}
        onClose={() => {
          setParentGateOpen(false);
          setPendingRedeemReward(null);
        }}
      />
    </div>
  );
}

export default HeroShop;
