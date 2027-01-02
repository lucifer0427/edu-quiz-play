import {
  BookMarked,
  ClipboardCheck,
  Coins,
  Compass,
  Menu,
  Music,
  ShieldCheck,
  Sparkles,
  Volume2,
  VolumeX,
  Wrench,
  X,
} from 'lucide-react';
import { useState } from 'react';
import type {
  ActiveTab,
  LocalProfileMeta,
  PlayerProgress,
} from '../types/quiz';
import { countDueWrongQuestions } from '../utils/fsrs';
import { resolveHomeMode } from '../utils/homeMode';
import { isBgmEnabled, playTap, toggleBgm } from '../utils/sound';
import { getBackupReminderStatus, getLevelFromXp } from '../utils/storage';
import { HeroSprite } from './GameSprites';

interface NavbarProps {
  progress: PlayerProgress;
  activeTab: ActiveTab;
  profiles?: LocalProfileMeta[];
  activeProfileId?: string;
  inSession?: boolean;
  onChangeTab: (tab: ActiveTab) => void;
  onToggleSound: () => void;
  onToggleFocusMode?: () => void;
  onToggleHomeMode?: () => void;
  onSwitchProfile?: (profileId: string) => void;
  onCreateProfile?: (nickname: string) => void;
  onDeleteProfile?: (profileId: string) => void;
  onOpenParentCenter?: () => void;
  onOpenDuoMode?: () => void;
  onOpenMathTools?: () => void;
  onOpenWeeklyReport?: () => void;
  onOpenProfileSelector?: () => void;
}

function resolvePrimaryAxis(tab: ActiveTab): 'map' | 'study-guide' | 'review' | 'toolkit' | 'teacher' {
  if (tab === 'exam' || tab === 'wrong' || tab === 'review') return 'review';
  if (tab === 'hanzi' || tab === 'shop' || tab === 'toolkit') return 'toolkit';
  if (tab === 'study-guide') return 'study-guide';
  if (tab === 'teacher') return 'teacher';
  return 'map';
}

export function Navbar({
  progress,
  activeTab,
  inSession = false,
  onChangeTab,
  onToggleSound,
  onToggleHomeMode,
  onOpenParentCenter,
  onOpenProfileSelector,
}: NavbarProps) {
  const levelInfo = getLevelFromXp(progress.xp);
  const dueWrongCount = countDueWrongQuestions(progress);
  const backupReminder = getBackupReminderStatus(progress);
  const isFocusMode = Boolean(progress.focusMode);
  const activeAxis = resolvePrimaryAxis(activeTab);

  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [bgmOn, setBgmOn] = useState(() => isBgmEnabled());

  const allNavItems: Array<{
    id: 'map' | 'study-guide' | 'review' | 'toolkit';
    label: string;
    icon: typeof Compass;
    badge?: number;
  }> = [
    { id: 'map', label: '學習地圖', icon: Compass },
    { id: 'study-guide', label: '重點整理', icon: BookMarked },
    { id: 'review', label: '考前與錯題', icon: ClipboardCheck, badge: dueWrongCount },
    { id: 'toolkit', label: '工具箱', icon: Wrench },
  ];

  // 專注模式實質縮減入口：僅保留「學習地圖」「重點整理」「考前與錯題」核心學習路徑
  const navItems = isFocusMode
    ? allNavItems.filter((item) => item.id !== 'toolkit')
    : allNavItems;

  return (
    <header
      className={`${
        inSession ? 'md:sticky' : 'sticky'
      } safe-area-top top-0 z-30 border-b border-[var(--border-subtle,#e5e0d5)] bg-white/95 backdrop-blur-sm print:hidden`}
    >
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-3 py-2 sm:gap-3 sm:px-4 sm:py-2.5">
        <button
          type="button"
          onClick={() => {
            setMobileNavOpen(false);
            onChangeTab('map');
          }}
          className="flex min-h-[40px] min-w-0 items-center gap-2 rounded-xl text-left transition hover:opacity-90 sm:gap-2.5"
        >
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-amber-500 to-orange-600 text-white shadow-xs sm:h-10 sm:w-10">
            <Sparkles className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <h1 className="truncate text-sm font-black tracking-tight text-slate-900 sm:text-lg">
              知識大冒險
            </h1>
            <p className="hidden text-xs font-medium text-slate-500 sm:block">
              {isFocusMode ? '專注模式中 · 核心學習路徑' : 'EduQuiz Play · 國小數位自修'}
            </p>
          </div>
        </button>

        <nav
          id="primary-nav"
          aria-label="主導覽"
          className={`${
            mobileNavOpen
              ? 'grid grid-cols-2 md:flex'
              : 'hidden md:flex'
          } order-3 w-full items-center gap-1.5 pt-1.5 lg:order-2 lg:w-auto lg:flex-nowrap lg:pt-0`}
        >
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeAxis === item.id;
            return (
              <button
                key={item.id}
                type="button"
                aria-current={isActive ? 'page' : undefined}
                onClick={() => {
                  setMobileNavOpen(false);
                  onChangeTab(item.id);
                }}
                className={`relative flex min-h-[40px] shrink-0 items-center justify-center gap-1.5 rounded-xl px-3.5 py-2 text-sm font-bold transition md:justify-start ${
                  isActive
                    ? 'bg-slate-900 text-white shadow-xs'
                    : 'bg-[var(--surface-subtle,#f3f0e8)]/70 text-slate-700 hover:bg-[var(--surface-subtle,#f3f0e8)]'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span className="whitespace-nowrap">{item.label}</span>
                {item.badge !== undefined && item.badge > 0 && (
                  <span
                    title={`今日到期複習 ${item.badge} 題`}
                    className="ml-0.5 rounded-full bg-rose-600 px-1.5 py-0.5 text-xs leading-none font-black text-white"
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
          {onToggleHomeMode && !isFocusMode && (
            <button
              type="button"
              onClick={() => {
                playTap();
                setMobileNavOpen(false);
                onToggleHomeMode();
              }}
              aria-label="切換冒險模式與自修模式"
              className="flex min-h-[40px] shrink-0 items-center justify-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-sm font-bold text-emerald-900 sm:hidden"
            >
              <Compass className="h-4 w-4 shrink-0" />
              <span className="whitespace-nowrap">
                {resolveHomeMode(progress) === 'adventure' ? '冒險模式' : '自修模式'}
              </span>
            </button>
          )}
        </nav>

        <div className="order-2 flex items-center gap-1.5 sm:gap-2 lg:order-3">
          <button
            type="button"
            onClick={() => setMobileNavOpen((prev) => !prev)}
            aria-expanded={mobileNavOpen}
            aria-controls="primary-nav"
            aria-label={mobileNavOpen ? '收合主導覽選單' : '展開主導覽選單'}
            className="relative flex min-h-[40px] items-center gap-1 rounded-xl border border-[var(--border-subtle,#e5e0d5)] bg-[var(--surface-subtle,#f3f0e8)] px-2.5 text-xs font-black text-slate-700 hover:bg-slate-200/70 md:hidden"
          >
            {mobileNavOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            <span>選單</span>
            {!mobileNavOpen && dueWrongCount > 0 && (
              <span className="ml-0.5 rounded-full bg-rose-600 px-1.5 py-0.5 text-xs leading-none font-black text-white">
                {dueWrongCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              if (onOpenParentCenter) onOpenParentCenter();
              else if (onOpenProfileSelector) onOpenProfileSelector();
            }}
            title={
              backupReminder.shouldRemind
                ? `家長與教師中心（建議備份：${backupReminder.message}）`
                : '家長與教師中心（週報、老師出題、角色切換、備份）'
            }
            aria-label={
              backupReminder.shouldRemind
                ? '開啟家長與教師中心（有備份提醒）'
                : '開啟家長與教師中心'
            }
            className="relative flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[var(--border-subtle,#e5e0d5)] bg-white px-2.5 py-1.5 text-xs font-black text-slate-700 transition hover:bg-[var(--surface-subtle,#f3f0e8)]"
          >
            {backupReminder.shouldRemind && (
              <span
                aria-hidden="true"
                data-testid="backup-reminder-dot"
                className="absolute -top-1 -right-1 h-2.5 w-2.5 rounded-full bg-amber-500 ring-2 ring-white"
              />
            )}
            <HeroSprite avatarId={progress.selectedAvatarId} size={26} />
            <span className="hidden max-w-[72px] truncate sm:inline">
              {progress.nickname}
            </span>
            <span className="hidden rounded-md bg-amber-100 px-1.5 py-0.5 text-xs font-black text-amber-900 sm:inline">
              Lv.{levelInfo.level}
            </span>
            <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-700" />
            <span className="hidden whitespace-nowrap xl:inline">家長中心</span>
          </button>

          <div
            className="flex min-h-[40px] shrink-0 items-center gap-1 rounded-xl border border-amber-200 bg-amber-50/70 px-2.5 text-xs font-black text-amber-900"
            title="冒險金幣"
          >
            <Coins className="h-4 w-4 shrink-0 text-amber-500" />
            <span className="tabular-nums">{progress.coins}</span>
          </div>

          {onToggleHomeMode && !isFocusMode && (
            <button
              type="button"
              onClick={() => {
                playTap();
                onToggleHomeMode();
              }}
              aria-label="切換冒險模式與自修模式"
              title="一鍵切換首頁「冒險模式」與「自修模式」"
              className="hidden min-h-[40px] shrink-0 items-center gap-1 rounded-xl border border-emerald-200 bg-emerald-50 px-2.5 text-xs font-black text-emerald-900 transition hover:bg-emerald-100 sm:inline-flex"
            >
              <Compass className="h-3.5 w-3.5" />
              <span>{resolveHomeMode(progress) === 'adventure' ? '冒險模式' : '自修模式'}</span>
            </button>
          )}

          {!isFocusMode && (
            <button
              type="button"
              onClick={() => {
                const next = toggleBgm();
                setBgmOn(next);
                if (next && progress.soundEnabled) playTap();
              }}
              aria-pressed={bgmOn}
              aria-label={bgmOn ? '關閉背景音樂' : '開啟背景音樂'}
              title={
                bgmOn
                  ? progress.soundEnabled
                    ? '輕柔背景音樂已開啟'
                    : '背景音樂已開啟（目前總音效靜音中）'
                  : '開啟輕柔背景音樂'
              }
              className={`flex min-h-[40px] min-w-[40px] shrink-0 items-center justify-center rounded-xl border transition ${
                bgmOn && progress.soundEnabled
                  ? 'border-violet-300 bg-violet-50 text-violet-700 hover:bg-violet-100'
                  : 'border-[var(--border-subtle,#e5e0d5)] bg-white text-slate-400 hover:bg-slate-50'
              }`}
            >
              <Music className="h-4 w-4" />
            </button>
          )}

          <button
            type="button"
            onClick={onToggleSound}
            aria-label={progress.soundEnabled ? '關閉音效' : '開啟音效'}
            title={progress.soundEnabled ? '音效已開啟' : '音效已靜音'}
            className="flex min-h-[40px] min-w-[40px] shrink-0 items-center justify-center rounded-xl border border-[var(--border-subtle,#e5e0d5)] bg-white text-slate-600 transition hover:bg-slate-50"
          >
            {progress.soundEnabled ? (
              <Volume2 className="h-4 w-4 text-emerald-700" />
            ) : (
              <VolumeX className="h-4 w-4 text-slate-400" />
            )}
          </button>
        </div>
      </div>
    </header>
  );
}
