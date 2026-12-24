import { BookOpen, X } from 'lucide-react';
import type { LessonScript } from '../../types/lesson';
import { playTap } from '../../utils/sound';
import { speakText } from '../../utils/speech';
import { LessonDiagram } from '../lesson-diagrams/LessonDiagram';
import { WorkedExampleSplit } from '../WorkedExampleSplit';

interface ConceptDrawerModalProps {
  open: boolean;
  stageTitle: string;
  stageGrade?: number;
  loading: boolean;
  lesson: LessonScript | null;
  activeSteps: Record<string, number>;
  speechAvailable: boolean;
  speechSlowMode: boolean;
  onActiveStepChange: (sceneId: string, stepIdx: number) => void;
  onClose: () => void;
}

export function ConceptDrawerModal({
  open,
  stageTitle,
  stageGrade,
  loading,
  lesson,
  activeSteps,
  speechAvailable,
  speechSlowMode,
  onActiveStepChange,
  onClose,
}: ConceptDrawerModalProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="單元觀念即時回看"
    >
      <div className="max-h-[85vh] w-full max-w-2xl overflow-y-auto rounded-3xl border-2 border-sky-300 bg-white p-5 shadow-2xl sm:p-6">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2">
            <BookOpen className="h-5 w-5 text-sky-600" />
            <h3 className="text-lg font-black text-slate-800">
              {stageTitle} · 觀念即時回看
            </h3>
          </div>
          <button
            type="button"
            onClick={() => {
              playTap();
              onClose();
            }}
            aria-label="關閉觀念回看"
            className="rounded-xl bg-slate-100 p-2 text-slate-600 hover:bg-slate-200"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {loading ? (
          <div className="py-10 text-center text-sm font-black text-slate-500">
            正在載入單元觀念圖解...
          </div>
        ) : lesson ? (
          <div className="mt-4 space-y-5">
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
                  className="space-y-3 rounded-2xl border border-slate-200 bg-slate-50/70 p-4"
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
                          className="rounded-lg border border-sky-200 bg-white px-2.5 py-1 text-xs font-black text-sky-900"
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
          <div className="py-8 text-center text-sm font-bold text-slate-500">
            暫無額外微課程資料，請先參考上方小老師解析喔！
          </div>
        )}

        <div className="mt-5 flex justify-end">
          <button
            type="button"
            onClick={() => {
              playTap();
              onClose();
            }}
            className="btn-3d rounded-2xl bg-sky-500 px-5 py-2.5 text-sm font-black text-white shadow-[0_3px_0_#0284c7] hover:bg-sky-400"
          >
            看懂了，繼續戰鬥！
          </button>
        </div>
      </div>
    </div>
  );
}
