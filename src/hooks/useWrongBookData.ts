import { useEffect, useMemo, useRef, useState } from 'react';
import {
  buildWrongReviewStage,
  normalizeWrongPrompt,
  readStoredWrongBookFilters,
  WRONG_BOOK_FILTER_STORAGE_KEY,
  type FocusFilter,
  type GardenCounts,
  type StoredWrongBookFilters,
  type WrongQuestionItem,
} from '../components/wrong-book/wrongBookTypes';
import { loadQuizPack } from '../data/curriculum/loader';
import { BUILTIN_STAGES } from '../data/quizzes';
import { SUBJECT_ORDER } from '../data/subjects';
import type {
  Grade,
  PlayerProgress,
  Question,
  Semester,
  Stage,
  SubjectId,
} from '../types/quiz';
import { getMasteryStage, isCardDue, isCardMastered } from '../utils/fsrs';
import { shuffleQuestionOptions } from '../utils/questionUtils';
import { playTap } from '../utils/sound';
import { stopSpeech } from '../utils/speech';

export function useWrongBookData(
  progress: PlayerProgress,
  onStartWrongReview: (reviewStage: Stage) => void,
) {
  useEffect(() => {
    return () => {
      stopSpeech();
    };
  }, []);

  const [revealedIds, setRevealedIds] = useState<Set<string>>(() => new Set());
  const [lockedSnapshots, setLockedSnapshots] = useState<Map<string, Question>>(
    () => new Map(),
  );
  const latestMergedRef = useRef(new Map<string, Question>());

  useEffect(() => {
    const activeIds = new Set(progress.wrongQuestionIds);
    setLockedSnapshots((prev) => {
      let removed = false;
      for (const k of prev.keys()) {
        if (!activeIds.has(k)) {
          removed = true;
          break;
        }
      }
      if (!removed) return prev;
      const next = new Map<string, Question>();
      for (const [k, v] of prev) {
        if (activeIds.has(k)) next.set(k, v);
      }
      return next;
    });
  }, [progress.wrongQuestionIds]);

  const toggleReveal = (id: string) => {
    playTap();
    const isCurrentlyRevealed = revealedIds.has(id);
    setRevealedIds((prev) => {
      const next = new Set(prev);
      if (isCurrentlyRevealed) next.delete(id);
      else next.add(id);
      return next;
    });
    if (isCurrentlyRevealed) {
      setLockedSnapshots((mapPrev) => {
        if (!mapPrev.has(id)) return mapPrev;
        const mapNext = new Map(mapPrev);
        mapNext.delete(id);
        return mapNext;
      });
    } else {
      const cur = latestMergedRef.current.get(id);
      if (cur) {
        setLockedSnapshots((mapPrev) => {
          const mapNext = new Map(mapPrev);
          mapNext.set(id, cur);
          return mapNext;
        });
      }
    }
  };

  const [filters, setFilters] = useState<StoredWrongBookFilters>(
    readStoredWrongBookFilters,
  );
  const { subjectFilter, focusFilter, reviewCap } = filters;

  const setSubjectFilter = (next: SubjectId | 'all') => {
    setFilters((prev) => ({ ...prev, subjectFilter: next }));
  };
  const setFocusFilter = (next: FocusFilter) => {
    setFilters((prev) => ({ ...prev, focusFilter: next }));
  };
  const setReviewCap = (next: number) => {
    setFilters((prev) => ({ ...prev, reviewCap: next }));
  };

  useEffect(() => {
    try {
      sessionStorage.setItem(
        WRONG_BOOK_FILTER_STORAGE_KEY,
        JSON.stringify({ subjectFilter, focusFilter, reviewCap }),
      );
    } catch {
      // ignore storage errors
    }
  }, [subjectFilter, focusFilter, reviewCap]);

  const [liveQuestionMap, setLiveQuestionMap] = useState<Map<string, Question>>(
    () => new Map(),
  );

  useEffect(() => {
    let cancelled = false;
    const needed = new Map<
      string,
      { semester: Semester; grade: Grade; subjectId: Exclude<SubjectId, 'custom'> }
    >();
    const targetIds = new Set<string>();

    for (const id of progress.wrongQuestionIds) {
      const snap = progress.wrongQuestionSnapshots?.[id];
      const idMatch = /^115-s([12])-g([1-6])-([a-z-]+)-/.exec(id);
      const semester =
        snap?.sourceSemester ?? (idMatch ? (Number(idMatch[1]) as Semester) : undefined);
      const grade =
        snap?.sourceGrade ?? (idMatch ? (Number(idMatch[2]) as Grade) : undefined);
      const rawSubject = snap?.subjectId ?? (idMatch ? idMatch[3] : undefined);
      if (
        (semester === 1 || semester === 2) &&
        grade &&
        grade >= 1 &&
        grade <= 6 &&
        rawSubject &&
        rawSubject !== 'custom'
      ) {
        const subjectId = rawSubject as Exclude<SubjectId, 'custom'>;
        const key = `115-s${semester}-g${grade}-${subjectId}`;
        needed.set(key, { semester, grade, subjectId });
        targetIds.add(id);
      }
    }

    if (needed.size === 0) return;

    Promise.all(
      [...needed.values()].map(async ({ semester, grade, subjectId }) => {
        try {
          const pack = await loadQuizPack(115, semester, grade, subjectId);
          return { pack, semester, grade, subjectId };
        } catch {
          return { pack: null, semester, grade, subjectId };
        }
      }),
    ).then((results) => {
      if (cancelled) return;
      const next = new Map<string, Question>();
      for (const { pack, semester, grade, subjectId } of results) {
        if (!pack) continue;
        for (const st of pack.stages ?? []) {
          for (const q of st.questions ?? []) {
            if (targetIds.has(q.id)) {
              next.set(q.id, {
                ...q,
                subjectId: q.subjectId ?? subjectId,
                stageTitle: q.stageTitle ?? st.title,
                sourceGrade: q.sourceGrade ?? grade,
                sourceSemester: q.sourceSemester ?? semester,
                sourceStageId: q.sourceStageId ?? st.id,
              });
            }
          }
        }
      }
      if (next.size > 0) {
        setLiveQuestionMap((prev) => {
          let changed = next.size !== prev.size;
          if (!changed) {
            for (const [k, v] of next) {
              const old = prev.get(k);
              if (
                !old ||
                old.prompt !== v.prompt ||
                old.explanation !== v.explanation ||
                old.audioUrl !== v.audioUrl ||
                old.answerAudioUrl !== v.answerAudioUrl
              ) {
                changed = true;
                break;
              }
            }
          }
          return changed ? next : prev;
        });
      }
    });

    return () => {
      cancelled = true;
    };
  }, [progress.wrongQuestionIds, progress.wrongQuestionSnapshots]);

  const wrongItems = useMemo(() => {
    const now = new Date();
    const fallbackLookup = new Map<
      string,
      { question: Question; subjectId: SubjectId; stageTitle: string }
    >();
    [...BUILTIN_STAGES, ...progress.customStages].forEach((stage) => {
      stage.questions.forEach((q) => {
        fallbackLookup.set(q.id, {
          question: q,
          subjectId: stage.subjectId,
          stageTitle: stage.title,
        });
      });
    });

    const items: WrongQuestionItem[] = [];
    for (const id of progress.wrongQuestionIds) {
      const snap = progress.wrongQuestionSnapshots?.[id];
      const fallback = fallbackLookup.get(id);
      const live = liveQuestionMap.get(id);
      const mergedQuestion = live
        ? {
            ...snap,
            ...live,
            subjectId: snap?.subjectId ?? live.subjectId ?? fallback?.subjectId,
            stageTitle: snap?.stageTitle ?? live.stageTitle ?? fallback?.stageTitle,
            sourceGrade: snap?.sourceGrade ?? live.sourceGrade,
            sourceSemester: snap?.sourceSemester ?? live.sourceSemester,
            sourceStageId: snap?.sourceStageId ?? live.sourceStageId,
          }
        : snap ?? fallback?.question;
      if (!mergedQuestion) continue;
      const question =
        revealedIds.has(id) && lockedSnapshots.has(id)
          ? lockedSnapshots.get(id)!
          : mergedQuestion;

      const card = progress.fsrsCards?.[id];
      const due = isCardDue(card, now);
      const mastered = isCardMastered(card);
      const parsedDue = card ? new Date(card.dueAt).getTime() : 0;
      const mistakeCount = progress.wrongMistakeCounts?.[id] ?? 1;

      items.push({
        question,
        subjectId: snap?.subjectId ?? live?.subjectId ?? fallback?.subjectId ?? 'custom',
        stageTitle: snap?.stageTitle ?? live?.stageTitle ?? fallback?.stageTitle,
        sourceGrade: snap?.sourceGrade ?? live?.sourceGrade,
        sourceSemester: snap?.sourceSemester ?? live?.sourceSemester,
        sourceStageId: snap?.sourceStageId ?? live?.sourceStageId,
        card,
        mistakeCount,
        reasonTag: progress.wrongReasonTags?.[id],
        isDue: due,
        isMastered: mastered,
        mastery: getMasteryStage(card),
        dueTimestamp: Number.isNaN(parsedDue) ? 0 : parsedDue,
      });
    }

    items.sort((a, b) => {
      if (a.isDue !== b.isDue) return a.isDue ? -1 : 1;
      if (b.mistakeCount !== a.mistakeCount) {
        return b.mistakeCount - a.mistakeCount;
      }
      if (a.dueTimestamp !== b.dueTimestamp) {
        return a.dueTimestamp - b.dueTimestamp;
      }
      return a.question.id.localeCompare(b.question.id);
    });

    const deduped: WrongQuestionItem[] = [];
    const seenByKey = new Map<string, WrongQuestionItem>();
    for (const item of items) {
      const normalizedPrompt = normalizeWrongPrompt(item.question.prompt);
      const correctOption = (
        item.question.options[item.question.answerIndex] ?? ''
      ).trim();
      const key = `${item.subjectId}::${normalizedPrompt}::${correctOption}`;
      const existing = seenByKey.get(key);
      if (existing) {
        existing.duplicateCount = (existing.duplicateCount ?? 1) + 1;
        existing.mistakeCount = Math.max(existing.mistakeCount, item.mistakeCount);
        existing.duplicateIds = [
          ...(existing.duplicateIds ?? [existing.question.id]),
          item.question.id,
        ];
        continue;
      }
      const kept: WrongQuestionItem = {
        ...item,
        duplicateCount: 1,
        duplicateIds: [item.question.id],
      };
      seenByKey.set(key, kept);
      deduped.push(kept);
    }

    return deduped;
  }, [
    liveQuestionMap,
    lockedSnapshots,
    progress.customStages,
    progress.fsrsCards,
    progress.wrongMistakeCounts,
    progress.wrongQuestionIds,
    progress.wrongQuestionSnapshots,
    progress.wrongReasonTags,
    revealedIds,
  ]);

  useEffect(() => {
    const map = new Map<string, Question>();
    for (const item of wrongItems) {
      map.set(item.question.id, item.question);
    }
    latestMergedRef.current = map;
  }, [wrongItems]);

  const subjectCounts = useMemo(() => {
    const counts = new Map<SubjectId, number>();
    for (const item of wrongItems) {
      counts.set(item.subjectId, (counts.get(item.subjectId) ?? 0) + 1);
    }
    return counts;
  }, [wrongItems]);

  const availableSubjects = useMemo(
    () => SUBJECT_ORDER.filter((id) => subjectCounts.has(id)),
    [subjectCounts],
  );

  const effectiveFilter: SubjectId | 'all' =
    subjectFilter === 'all' || subjectCounts.has(subjectFilter)
      ? subjectFilter
      : 'all';

  const examSubjectSet = useMemo(
    () => new Set(progress.examPlan?.subjectIds ?? []),
    [progress.examPlan?.subjectIds],
  );

  const stubbornCount = useMemo(
    () => wrongItems.filter((item) => item.mistakeCount >= 2).length,
    [wrongItems],
  );

  const filteredItems = useMemo(() => {
    let list =
      effectiveFilter === 'all'
        ? wrongItems
        : wrongItems.filter((item) => item.subjectId === effectiveFilter);
    if (focusFilter === 'stubborn') {
      list = list.filter((item) => item.mistakeCount >= 2);
    } else if (focusFilter === 'exam' && examSubjectSet.size > 0) {
      list = list.filter((item) => examSubjectSet.has(item.subjectId));
    }
    return list;
  }, [effectiveFilter, examSubjectSet, focusFilter, wrongItems]);

  const dueFilteredItems = useMemo(
    () => filteredItems.filter((item) => item.isDue),
    [filteredItems],
  );

  // 紙本複習卷自動洗牌選項順序並同步更新解答索引，避免學童依固定位置作答
  const printableItems = useMemo(
    () =>
      filteredItems.map((item) => ({
        ...item,
        question: shuffleQuestionOptions(item.question),
      })),
    [filteredItems],
  );

  const totalDueCount = useMemo(
    () => wrongItems.filter((item) => item.isDue).length,
    [wrongItems],
  );
  const totalScheduledCount = wrongItems.length - totalDueCount;
  const totalMasteredCount = useMemo(
    () => wrongItems.filter((item) => item.isMastered).length,
    [wrongItems],
  );
  const gardenCounts = useMemo<GardenCounts>(() => {
    let seeds = 0;
    let sprouts = 0;
    let trees = 0;
    for (const item of wrongItems) {
      if (item.mastery.level === 'mastered') trees++;
      else if (item.mastery.level === 'growing') sprouts++;
      else seeds++;
    }
    return { seeds, sprouts, trees };
  }, [wrongItems]);

  const launchReview = (
    sourceItems: WrongQuestionItem[],
    earlyPractice: boolean,
  ) => {
    const reviewStage = buildWrongReviewStage(
      sourceItems,
      reviewCap,
      effectiveFilter,
      earlyPractice,
    );
    if (!reviewStage) return;
    playTap();
    onStartWrongReview(reviewStage);
  };

  return {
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
  };
}
