import { BookMarked, BookOpen, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { LessonScript } from '../../types/lesson';
import type { UnitStudyGuide } from '../../types/studyNote';
import { playTap } from '../../utils/sound';
import { speakText } from '../../utils/speech';
import { LessonDiagram } from '../lesson-diagrams/LessonDiagram';
import { WorkedExampleSplit } from '../WorkedExampleSplit';
import { StudyGuideUnitView } from './StudyGuideUnitView';

interface StudyGuideDrawerProps {
  open: boolean;
  stageTitle: string;
  stageGrade?: number;
  loading: boolean;
  studyGuide: UnitStudyGuide | null;
  lesson: LessonScript | null;
  highlightNoteId?: string;
  activeSteps: Record<string, number>;
  showZhuyin?: boolean;
  speechAvailable: boolean;
  speechSlowMode: boolean;
  defaultTab?: 'notes' | 'diagram';
  onActiveStepChange: (sceneId: string, stepIdx: number) => void;
  onMarkRead?: (unitId: string) => void;
  isRead?: boolean;
  onClose: () => void;
}

/**
 * 單一雙分頁抽屜：
 * - 分頁 1「本題重點」：高亮顯示對應 noteId 的重點卡片與背誦遮罩
 * - 分頁 2「互動觀念圖解」：完整保留原 ConceptDrawerModal 之互動圖表與分步例題
 */
export function StudyGuideDrawer({
  open,
  stageTitle,
  stageGrade,
  loading,
  studyGuide,
  lesson,
  highlightNoteId,
  activeSteps,
  showZhuyin = false,
  speechAvailable,
  speechSlowMode,
  defaultTab = 'notes',
  onActiveStepChange,
  onMarkRead,
  isRead = false,
  onClose,
}: StudyGuideDrawerProps) {
  const [tab, setTab] = useState<'notes' | 'diagram'>(defaultTab);

  useEffect(() => {
    if (open) {
      setTab(studyGuide ? defaultTab : 'diagram');
    }
  }, [open, studyGuide, defaultTab]);

  useEffect(() => {
    if (!open) return;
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

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/50 p-0 backdrop-blur-xs sm:items-center sm:p-4 print:hidden"
      role="dialog"
      aria-modal="true"
      aria-label="重點與觀念即時回看"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          playTap();
          onClose();
        }
      }}
    >
      <div className="flex max-h-[88vh] w-full max-w-2xl flex-col overflow-hidden rounded-t-2xl border border-[var(--border-subtle,#e5e0d5)] bg-[var(--surface-canvas,#faf8f4)] shadow-2xl sm:rounded-2xl">
        <div className="flex items-center justify-between gap-2 border-b border-[var(--border-subtle,#e5e0d5)] bg-white px-5 py-3.5">
          <div className="flex min-w-0 items-center gap-2">
            <BookMarked className="h-5 w-5 shrink-0 text-amber-700" />
            <h3 className="truncate text-base font-black text-slate-900 sm:text-lg">
              {stageTitle} · 重點與觀念
            </h3>
          </div>
          <button
            type="button"
            onClick={() => {
              playTap();
              onClose();
            }}
            aria-label="關閉重點抽屜"
            className="flex min-h-[40px] min-w-[40px] shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-600 hover:bg-slate-200"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* 雙分頁切換 */}
        <div className="flex gap-2 border-b border-[var(--border-subtle,#e5e0d5)] bg-white px-5 py-2">
          <button
            type="button"
            aria-pressed={tab === 'notes'}
            onClick={() => {
              playTap();
              setTab('notes');
            }}
            className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-black transition ${
              tab === 'notes'
                ? 'bg-slate-900 text-white'
                : 'bg-[var(--surface-subtle,#f3f0e8)] text-slate-700 hover:bg-slate-200'
            }`}
          >
            <BookMarked className="h-3.5 w-3.5" />
            <span>本題重點</span>
          </button>
          <button
            type="button"
            aria-pressed={tab === 'diagram'}
            onClick={() => {
              playTap();
              setTab('diagram');
            }}
            className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-black transition ${
              tab === 'diagram'
                ? 'bg-slate-900 text-white'
                : 'bg-[var(--surface-subtle,#f3f0e8)] text-slate-700 hover:bg-slate-200'
            }`}
          >
            <BookOpen className="h-3.5 w-3.5" />
            <span>互動觀念圖解</span>
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 sm:p-5">
          {loading ? (
            <div className="space-y-3" role="status" aria-label="載入重點整理中">
              <div className="h-24 animate-pulse rounded-2xl bg-slate-200/70" />
              <div className="h-32 animate-pulse rounded-2xl bg-slate-200/50" />
            </div>
          ) : tab === 'notes' && studyGuide ? (
            <StudyGuideUnitView
              unit={studyGuide}
              lesson={lesson}
              isRead={isRead}
              showZhuyin={showZhuyin}
              speechSlowMode={speechSlowMode}
              highlightNoteId={highlightNoteId}
              onMarkRead={(id) => onMarkRead?.(id)}
              compact
            />
          ) : lesson ? (
            <div className="space-y-4">
              {lesson.scenes
                .filter(
                  (s) =>
                    s.componentType === 'ANCHOR_SCENE' ||
                    s.componentType === 'WORKED_EXAMPLE_SPLIT',
                )
                .slice(0, 2)
                .map((scene) => (
                  <div
                    key={scene.sceneId}
                    className="space-y-3 rounded-2xl border border-[var(--border-subtle,#e5e0d5)] bg-white p-4"
                  >
                    <h4 className="text-base font-black text-slate-800">
                      {scene.title}
                    </h4>
                    <p className="text-sm leading-relaxed font-medium text-slate-700">
                      {scene.narrationText}
                    </p>
                    {scene.visualSpec && (
                      <LessonDiagram
                        spec={scene.visualSpec}
                        activeStepIndex={
                          scene.workedExampleData
                            ? (activeSteps[scene.sceneId] ?? 0)
                            : undefined
                        }
                        onNodeSpeak={(text) => {
                          playTap();
                          if (!speechAvailable) return;
                          speakText(text, 'zh-TW', {
                            grade: stageGrade,
                            slowMode: speechSlowMode,
                          });
                        }}
                      />
                    )}
                    {scene.workedExampleData && (
                      <WorkedExampleSplit
                        compact
                        data={scene.workedExampleData}
                        activeStepIndex={activeSteps[scene.sceneId] ?? 0}
                        onActiveStepChange={(stepIdx) => {
                          playTap();
                          onActiveStepChange(scene.sceneId, stepIdx);
                        }}
                      />
                    )}
                    {scene.cognitiveChunks.length > 0 && (
                      <div className="flex flex-wrap gap-1.5">
                        {scene.cognitiveChunks.map((chunk, cIdx) => (
                          <span
                            key={cIdx}
                            className="rounded-lg border border-sky-200 bg-sky-50 px-2.5 py-1 text-xs font-black text-sky-900"
                          >
                            ✓ {chunk}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
            </div>
          ) : (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm font-bold text-slate-500">
              暫無額外重點整理或圖解資料，請先參考解析說明喔！
            </div>
          )}
        </div>

        <div className="flex justify-end border-t border-[var(--border-subtle,#e5e0d5)] bg-white px-5 py-3">
          <button
            type="button"
            onClick={() => {
              playTap();
              onClose();
            }}
            className="min-h-[44px] rounded-xl bg-slate-900 px-5 py-2 text-sm font-black text-white hover:bg-slate-800"
          >
            看懂了，繼續學習
          </button>
        </div>
      </div>
    </div>
  );
}

export default StudyGuideDrawer;
