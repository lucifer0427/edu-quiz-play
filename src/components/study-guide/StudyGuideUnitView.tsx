import { RareGlyphText } from '../RubyText';
import {
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  Eye,
  EyeOff,
  Play,
  Printer,
  Sparkles,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { SUBJECT_META } from '../../data/subjects';
import type { LessonScript } from '../../types/lesson';
import type { UnitStudyGuide } from '../../types/studyNote';
import { playTap } from '../../utils/sound';
import { isSpeechSupported, speakText } from '../../utils/speech';
import { LessonDiagram } from '../lesson-diagrams/LessonDiagram';
import { KeyTakeawaysCard } from './blocks/KeyTakeawaysCard';
import { StructuredCheatSheet } from './blocks/StructuredCheatSheet';
import { TrapContrastCard } from './blocks/TrapContrastCard';
import {
  StudyGuidePrintSheet,
  type StudyGuidePrintMode,
} from './StudyGuidePrintSheet';

interface StudyGuideUnitViewProps {
  unit: UnitStudyGuide;
  lesson?: LessonScript | null;
  isRead: boolean;
  showZhuyin: boolean;
  speechSlowMode: boolean;
  highlightNoteId?: string;
  onToggleZhuyin?: () => void;
  onMarkRead: (unitId: string) => void;
  onStartLesson?: () => void;
  onStartQuiz?: () => void;
  onPracticeHanziChar?: (char: string) => void;
  onBack?: () => void;
  compact?: boolean;
}

export function StudyGuideUnitView({
  unit,
  lesson,
  isRead,
  showZhuyin,
  speechSlowMode,
  highlightNoteId,
  onToggleZhuyin,
  onMarkRead,
  onStartLesson,
  onStartQuiz,
  onPracticeHanziChar,
  onBack,
  compact = false,
}: StudyGuideUnitViewProps) {
  const meta = SUBJECT_META[unit.subjectId];
  const speechAvailable = isSpeechSupported();

  const [clozeEnabled, setClozeEnabled] = useState(false);
  const [revealSignal, setRevealSignal] = useState<'show' | 'hide' | null>(null);
  const [revealVersion, setRevealVersion] = useState(0);
  const [printMode, setPrintMode] = useState<StudyGuidePrintMode>('full');
  const [includeAnswerKey, setIncludeAnswerKey] = useState(true);

  useEffect(() => {
    if (!highlightNoteId) return;
    const el = document.querySelector(`[data-note-id="${highlightNoteId}"]`);
    if (el && typeof el.scrollIntoView === 'function') {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, [highlightNoteId, unit.unitId]);

  const handlePrint = (mode: StudyGuidePrintMode) => {
    playTap();
    setPrintMode(mode);
    window.setTimeout(() => {
      window.print();
    }, 80);
  };

  return (
    <>
      <div
        className={`${compact ? 'space-y-4' : 'mx-auto max-w-4xl space-y-5 px-4 py-5'} print:hidden`}
      >
        <section className="overflow-hidden rounded-2xl border border-[var(--border-subtle,#e5e0d5)] bg-white shadow-[0_1px_3px_rgba(15,23,42,0.06)]">
          <div className={`h-1.5 w-full ${meta.topBarClass}`} />
          <div className="p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                {onBack && (
                  <button
                    type="button"
                    onClick={() => {
                      playTap();
                      onBack();
                    }}
                    className="inline-flex min-h-[40px] items-center gap-1 rounded-xl border border-[var(--border-subtle,#e5e0d5)] bg-[var(--surface-subtle,#f3f0e8)] px-3 py-1.5 text-xs font-black text-slate-700 hover:bg-slate-200"
                  >
                    <ArrowLeft className="h-4 w-4" />
                    <span>返回列表</span>
                  </button>
                )}
                <span className={`rounded-md px-2 py-0.5 text-xs font-bold ${meta.badgeClass}`}>
                  {meta.shortName}
                </span>
                <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-bold text-slate-600">
                  {unit.grade} 年級{unit.semester === 1 ? '上' : '下'}
                </span>
                {unit.publisher && (
                  <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-bold text-slate-600">
                    {unit.publisher}版
                  </span>
                )}
                {unit.sourceMode === 'curated' && (
                  <span className="inline-flex items-center gap-1 rounded-md bg-emerald-100 px-2 py-0.5 text-xs font-black text-emerald-800">
                    <Sparkles className="h-3 w-3" />
                    精修標竿版
                  </span>
                )}
                <span className="rounded-md bg-amber-50 px-2 py-0.5 text-xs font-bold text-amber-900">
                  約 {unit.estimatedReadMinutes} 分鐘速讀
                </span>
              </div>
              {isRead && (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-black text-emerald-800">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  已讀完本單元
                </span>
              )}
            </div>

            <h2 className="mt-3 text-xl font-black text-slate-900 sm:text-2xl">
              <RareGlyphText text={unit.title} />
            </h2>

            {/* 控制列：背誦遮罩、全部顯示/遮罩、注音、列印 */}
            <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3">
              <button
                type="button"
                aria-pressed={clozeEnabled}
                onClick={() => {
                  playTap();
                  setClozeEnabled((prev) => !prev);
                  setRevealSignal(null);
                }}
                className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-black transition ${
                  clozeEnabled
                    ? 'border-slate-900 bg-slate-900 text-amber-200'
                    : 'border-[var(--border-subtle,#e5e0d5)] bg-white text-slate-700 hover:bg-[var(--surface-subtle,#f3f0e8)]'
                }`}
              >
                {clozeEnabled ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
                <span>{clozeEnabled ? '背誦遮罩：開' : '開啟背誦遮罩'}</span>
              </button>

              {clozeEnabled && (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      playTap();
                      setRevealSignal('show');
                      setRevealVersion((v) => v + 1);
                    }}
                    className="min-h-[40px] rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-black text-emerald-800 hover:bg-emerald-100"
                  >
                    全部顯示
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      playTap();
                      setRevealSignal('hide');
                      setRevealVersion((v) => v + 1);
                    }}
                    className="min-h-[40px] rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-black text-slate-700 hover:bg-slate-100"
                  >
                    全部遮罩
                  </button>
                </>
              )}

              {onToggleZhuyin && (
                <button
                  type="button"
                  aria-pressed={showZhuyin}
                  onClick={() => {
                    playTap();
                    onToggleZhuyin();
                  }}
                  className={`min-h-[44px] rounded-xl border px-3.5 py-2 text-xs font-black transition ${
                    showZhuyin
                      ? 'border-amber-400 bg-amber-100 text-amber-950'
                      : 'border-[var(--border-subtle,#e5e0d5)] bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {showZhuyin ? '注音：開' : '注音：關'}
                </button>
              )}

              {!compact && (
                <div className="flex flex-wrap items-center gap-2 sm:ml-auto">
                  <label className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 text-xs font-bold text-slate-600">
                    <input
                      type="checkbox"
                      checked={includeAnswerKey}
                      onChange={(e) => setIncludeAnswerKey(e.target.checked)}
                      className="h-4 w-4 rounded border-slate-300 accent-slate-900"
                    />
                    <span>挖空附解答頁</span>
                  </label>
                  <button
                    type="button"
                    onClick={() => handlePrint('full')}
                    className="inline-flex min-h-[40px] items-center gap-1 rounded-xl border border-[var(--border-subtle,#e5e0d5)] bg-white px-3 py-2 text-xs font-black text-slate-700 hover:bg-slate-50"
                  >
                    <Printer className="h-4 w-4" />
                    <span>列印完整版</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handlePrint('blank')}
                    className="inline-flex min-h-[40px] items-center gap-1 rounded-xl border border-slate-900 bg-slate-900 px-3 py-2 text-xs font-black text-white hover:bg-slate-800"
                  >
                    <Printer className="h-4 w-4" />
                    <span>列印挖空卷</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </section>

        <KeyTakeawaysCard
          tldrBullets={unit.tldrBullets}
          grade={unit.grade}
          clozeEnabled={clozeEnabled}
          revealAllSignal={revealSignal}
          revealVersion={revealVersion}
          showZhuyin={showZhuyin}
          speechSlowMode={speechSlowMode}
        />

        {unit.cards.map((card) => {
          const isHighlighted = highlightNoteId === card.noteId;
          if (card.type === 'trap_contrast') {
            return (
              <TrapContrastCard
                key={card.noteId}
                card={card}
                showZhuyin={showZhuyin}
                highlighted={isHighlighted}
              />
            );
          }

          if (card.type === 'visual_diagram' && card.visualRef?.sceneId) {
            const matchedScene = lesson?.scenes.find(
              (s) => s.sceneId === card.visualRef?.sceneId,
            );
            if (!matchedScene?.visualSpec) return null;
            return (
              <section
                key={card.noteId}
                id={card.noteId}
                data-note-id={card.noteId}
                className={`rounded-2xl border bg-white p-5 transition ${
                  isHighlighted
                    ? 'border-amber-400 bg-amber-50/40 ring-2 ring-amber-300'
                    : 'border-[var(--border-subtle,#e5e0d5)] shadow-[0_1px_2px_rgba(15,23,42,0.04)]'
                }`}
              >
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <h4 className="text-base font-black text-slate-900">
                    {card.title}
                  </h4>
                  <span className="rounded-md bg-sky-50 px-2 py-0.5 text-xs font-bold text-sky-800">
                    觀念圖解
                  </span>
                </div>
                <LessonDiagram
                  spec={matchedScene.visualSpec}
                  onNodeSpeak={(text) => {
                    playTap();
                    if (!speechAvailable) return;
                    speakText(text, 'zh-TW', {
                      grade: unit.grade,
                      slowMode: speechSlowMode,
                    });
                  }}
                />
              </section>
            );
          }

          return (
            <StructuredCheatSheet
              key={card.noteId}
              card={card}
              grade={unit.grade}
              subjectId={unit.subjectId}
              clozeEnabled={clozeEnabled}
              revealAllSignal={revealSignal}
              revealVersion={revealVersion}
              showZhuyin={showZhuyin}
              speechSlowMode={speechSlowMode}
              highlighted={isHighlighted}
              onPracticeHanziChar={onPracticeHanziChar}
            />
          );
        })}

        {/* 頁尾確認與學習閉環導流 */}
        {!compact && (
          <section className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--border-subtle,#e5e0d5)] bg-white p-5 shadow-[0_1px_3px_rgba(15,23,42,0.06)]">
            <div className="flex flex-col gap-1.5">
              <button
                type="button"
                onClick={() => {
                  playTap();
                  onMarkRead(unit.unitId);
                }}
                className={`inline-flex min-h-[44px] w-fit items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-black transition ${
                  isRead
                    ? 'border border-emerald-300 bg-emerald-50 text-emerald-800'
                    : 'bg-emerald-700 text-white hover:bg-emerald-600'
                }`}
              >
                <CheckCircle2 className="h-4 w-4" />
                <span>{isRead ? '已完成本單元重點閱讀' : '我已讀懂本單元重點 (+5 XP)'}</span>
              </button>
              <p className="text-xs font-bold text-slate-500">
                精熟里程碑：讀重點 25% → 練習／微課 60% → 達 3 星且清完到期錯題 100%
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {onStartLesson && (
                <button
                  type="button"
                  onClick={() => {
                    playTap();
                    onStartLesson();
                  }}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-sky-200 bg-sky-50 px-4 py-2.5 text-xs font-black text-sky-900 hover:bg-sky-100"
                >
                  <BookOpen className="h-4 w-4" />
                  <span>看互動微課程</span>
                </button>
              )}
              {onStartQuiz && (
                <button
                  type="button"
                  onClick={() => {
                    playTap();
                    onStartQuiz();
                  }}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-[var(--brand-primary,#d97706)] px-5 py-2.5 text-sm font-black text-white hover:bg-[var(--brand-primary-hover,#b45309)]"
                >
                  <Play className="h-4 w-4 fill-white" />
                  <span>開始挑戰</span>
                </button>
              )}
            </div>
          </section>
        )}
      </div>

      {!compact && (
        <StudyGuidePrintSheet
          units={[unit]}
          printMode={printMode}
          includeAnswerKey={includeAnswerKey}
          showZhuyin={showZhuyin}
          scopeLabel={unit.title}
        />
      )}
    </>
  );
}
