import { BookCheck } from 'lucide-react';
import { SUBJECT_META } from '../data/subjects';
import { useWrongBookData } from '../hooks/useWrongBookData';
import { playTap } from '../utils/sound';
import { isSpeechSupported } from '../utils/speech';
import { WrongBookHeader } from './wrong-book/WrongBookHeader';
import { WrongBookPrintSheet } from './wrong-book/WrongBookPrintSheet';
import type { WrongBookProps } from './wrong-book/wrongBookTypes';
import { WrongQuestionCard } from './wrong-book/WrongQuestionCard';

export function WrongBook({
  progress,
  onRemoveWrongId,
  onSetWrongReasonTag,
  onStartWrongReview,
  onOpenLessonForQuestion,
  onOpenStudyGuideForQuestion,
}: WrongBookProps) {
  const speechAvailable = isSpeechSupported();
  const {
    revealedIds,
    toggleReveal,
    focusFilter,
    reviewCap,
    setSubjectFilter,
    setFocusFilter,
    setReviewCap,
    wrongItems,
    subjectCounts,
    availableSubjects,
    effectiveFilter,
    examSubjectSet,
    stubbornCount,
    filteredItems,
    dueFilteredItems,
    printableItems,
    totalDueCount,
    totalScheduledCount,
    totalMasteredCount,
    gardenCounts,
    launchReview,
  } = useWrongBookData(progress, onStartWrongReview);

  return (
    <>
      <div className="mx-auto max-w-4xl space-y-6 px-4 py-6 print:hidden">
        <WrongBookHeader
          totalWrongCount={wrongItems.length}
          filteredCount={filteredItems.length}
          dueFilteredCount={dueFilteredItems.length}
          reviewCap={reviewCap}
          focusFilter={focusFilter}
          stubbornCount={stubbornCount}
          hasExamSubjects={examSubjectSet.size > 0}
          totalDueCount={totalDueCount}
          totalScheduledCount={totalScheduledCount}
          totalMasteredCount={totalMasteredCount}
          gardenCounts={gardenCounts}
          onPrint={() => {
            playTap();
            window.print();
          }}
          onLaunchDueReview={() => launchReview(dueFilteredItems, false)}
          onLaunchEarlyReview={() => launchReview(filteredItems, true)}
          onSelectReviewCap={setReviewCap}
          onSelectFocusFilter={setFocusFilter}
        />

        {availableSubjects.length >= 2 && (
          <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-3 shadow-xs">
            <button
              type="button"
              onClick={() => {
                playTap();
                setSubjectFilter('all');
              }}
              className={`rounded-xl px-3.5 py-1.5 text-xs font-black transition ${
                effectiveFilter === 'all'
                  ? 'bg-slate-800 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              全部錯題 ({wrongItems.length})
            </button>
            {availableSubjects.map((subjectId) => {
              const meta = SUBJECT_META[subjectId];
              const isSelected = effectiveFilter === subjectId;
              return (
                <button
                  key={subjectId}
                  type="button"
                  onClick={() => {
                    playTap();
                    setSubjectFilter(subjectId);
                  }}
                  className={`rounded-xl px-3.5 py-1.5 text-xs font-black transition ${
                    isSelected
                      ? `${meta.iconBgClass} text-white`
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  {meta.shortName} ({subjectCounts.get(subjectId) ?? 0})
                </button>
              );
            })}
          </div>
        )}

        {wrongItems.length === 0 ? (
          <div className="rounded-3xl border-2 border-dashed border-emerald-300 bg-white p-12 text-center">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
              <BookCheck className="h-8 w-8" />
            </div>
            <h3 className="mt-4 text-xl font-black text-slate-800">
              太棒了！目前沒有任何錯題
            </h3>
            <p className="mt-1 text-sm font-medium text-slate-500">
              繼續去「冒險地圖」挑戰新的關卡吧！
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {filteredItems.map((item, idx) => (
              <WrongQuestionCard
                key={item.question.id}
                item={item}
                index={idx}
                speechAvailable={speechAvailable}
                isRevealed={revealedIds.has(item.question.id)}
                selectedGrade={progress.selectedGrade}
                speechRateMode={progress.speechRateMode}
                onToggleReveal={toggleReveal}
                onRemoveWrongId={(id) => {
                  const ids =
                    item.duplicateIds && item.duplicateIds.length > 0
                      ? item.duplicateIds
                      : [id];
                  ids.forEach((dupId) => onRemoveWrongId(dupId));
                }}
                onSetWrongReasonTag={onSetWrongReasonTag}
                onOpenLessonForQuestion={onOpenLessonForQuestion}
                onOpenStudyGuideForQuestion={onOpenStudyGuideForQuestion}
              />
            ))}
          </div>
        )}
      </div>

      <WrongBookPrintSheet
        nickname={progress.nickname}
        printableItems={printableItems}
      />
    </>
  );
}

export default WrongBook;
