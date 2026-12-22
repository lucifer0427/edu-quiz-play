import {
  Archive,
  BookCheck,
  BookOpen,
  Clock,
  Flame,
  Play,
  Printer,
  Sprout,
  Trash2,
  Volume2,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { loadQuizPack } from '../data/curriculum/loader';
import { BUILTIN_STAGES } from '../data/quizzes';
import { SUBJECT_META, SUBJECT_ORDER } from '../data/subjects';
import type {
  FsrsCardState,
  Grade,
  PlayerProgress,
  Question,
  Semester,
  Stage,
  SubjectId,
  WrongReasonTag,
} from '../types/quiz';
import {
  getMasteryStage,
  isCardDue,
  isCardMastered,
  type MasteryStageInfo,
} from '../utils/fsrs';
import {
  resolvePreAnswerSpeech,
  shuffleQuestionOptions,
} from '../utils/questionUtils';
import { playTap } from '../utils/sound';
import { isSpeechSupported, speakText, stopSpeech } from '../utils/speech';
import { QuestionVisual } from './QuestionVisual';

interface WrongBookProps {
  progress: PlayerProgress;
  onRemoveWrongId: (questionId: string) => void;
  onSetWrongReasonTag?: (
    questionId: string,
    tag: WrongReasonTag | undefined,
  ) => void;
  onStartWrongReview: (reviewStage: Stage) => void;
  onOpenLessonForQuestion?: (
    subjectId: SubjectId,
    stageTitle?: string,
    sourceGrade?: Grade,
    sourceSemester?: Semester,
    sourceStageId?: string,
  ) => void;
}

interface WrongQuestionItem {
  question: Question;
  subjectId: SubjectId;
  stageTitle?: string;
  sourceGrade?: Grade;
  sourceSemester?: Semester;
  sourceStageId?: string;
  card?: FsrsCardState;
  mistakeCount: number;
  reasonTag?: WrongReasonTag;
  isDue: boolean;
  isMastered: boolean;
  mastery: MasteryStageInfo;
  dueTimestamp: number;
}

const REVIEW_CAP_OPTIONS = [
  { value: 5, label: '日常 5 題' },
  { value: 10, label: '掃雷 10 題' },
  { value: 15, label: '15 題' },
  { value: 999, label: '全部一次清' },
] as const;

const REASON_TAGS: Array<{ id: WrongReasonTag; label: string }> = [
  { id: 'careless', label: '粗心算錯' },
  { id: 'misread', label: '看錯題意' },
  { id: 'concept', label: '觀念不熟' },
];

export function WrongBook({
  progress,
  onRemoveWrongId,
  onSetWrongReasonTag,
  onStartWrongReview,
  onOpenLessonForQuestion,
}: WrongBookProps) {
  const speechAvailable = isSpeechSupported();

  useEffect(() => {
    return () => {
      stopSpeech();
    };
  }, []);
  const [revealedIds, setRevealedIds] = useState<Set<string>>(() => new Set());
  const toggleReveal = (id: string) => {
    playTap();
    setRevealedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };
  const [subjectFilter, setSubjectFilter] = useState<SubjectId | 'all'>(() => {
    try {
      const raw = sessionStorage.getItem('edu_wrongbook_filter_v1');
      if (raw) {
        const parsed = JSON.parse(raw) as { subjectFilter?: SubjectId | 'all' };
        if (parsed.subjectFilter) return parsed.subjectFilter;
      }
    } catch {
      // ignore storage errors
    }
    return 'all';
  });
  const [focusFilter, setFocusFilter] = useState<'all' | 'stubborn' | 'exam'>(
    () => {
      try {
        const raw = sessionStorage.getItem('edu_wrongbook_filter_v1');
        if (raw) {
          const parsed = JSON.parse(raw) as {
            focusFilter?: 'all' | 'stubborn' | 'exam';
          };
          if (parsed.focusFilter) return parsed.focusFilter;
        }
      } catch {
        // ignore storage errors
      }
      return 'all';
    },
  );
  const [reviewCap, setReviewCap] = useState<number>(() => {
    try {
      const raw = sessionStorage.getItem('edu_wrongbook_filter_v1');
      if (raw) {
        const parsed = JSON.parse(raw) as { reviewCap?: number };
        if (typeof parsed.reviewCap === 'number' && parsed.reviewCap > 0) {
          return parsed.reviewCap;
        }
      }
    } catch {
      // ignore storage errors
    }
    return 5;
  });

  useEffect(() => {
    try {
      sessionStorage.setItem(
        'edu_wrongbook_filter_v1',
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
      const semester = snap?.sourceSemester ?? (idMatch ? (Number(idMatch[1]) as Semester) : undefined);
      const grade = snap?.sourceGrade ?? (idMatch ? (Number(idMatch[2]) as Grade) : undefined);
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
      const question = live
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
      if (!question) continue;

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
      return a.dueTimestamp - b.dueTimestamp;
    });

    return items;
  }, [
    liveQuestionMap,
    progress.customStages,
    progress.fsrsCards,
    progress.wrongMistakeCounts,
    progress.wrongQuestionIds,
    progress.wrongQuestionSnapshots,
    progress.wrongReasonTags,
  ]);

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
  const gardenCounts = useMemo(() => {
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

  const launchReview = (sourceItems: WrongQuestionItem[], earlyPractice: boolean) => {
    if (sourceItems.length === 0) return;
    playTap();
    const seenPrompts = new Set<string>();
    const dedupedItems = sourceItems.filter((item) => {
      const normalized = item.question.prompt
        .replace(/^配合「[^」]+」[^：:]*[：:]\s*/, '')
        .trim();
      if (seenPrompts.has(normalized)) return false;
      seenPrompts.add(normalized);
      return true;
    });
    const effectiveCap = Math.min(dedupedItems.length, reviewCap);
    const reviewQuestions = dedupedItems
      .slice(0, effectiveCap)
      .map((item) => item.question);
    const reviewSubjectId =
      effectiveFilter === 'all' ? 'custom' : effectiveFilter;
    const prefix = earlyPractice ? '提前鞏固' : '今日複習';
    const reviewStage: Stage = {
      id: 'wrong-review-stage',
      subjectId: reviewSubjectId,
      title:
        effectiveFilter === 'all'
          ? `${prefix}特訓戰`
          : `${SUBJECT_META[effectiveFilter].shortName}${prefix}戰`,
      description:
        '高效率主動回想複習，答對後記憶樹會自動成長並延長複習間隔！',
      difficulty: 'medium',
      monsterId: 'bookSpirit',
      monsterName: '遺忘曲線魔王',
      monsterHp: reviewQuestions.length * 20,
      questions: reviewQuestions,
    };
    onStartWrongReview(reviewStage);
  };

  return (
    <>
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-6 print:hidden">
      <section className="space-y-4 rounded-3xl border-2 border-rose-200 bg-gradient-to-r from-rose-50 to-orange-50 p-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-2xl font-black text-slate-800">
              記憶樹錯題本（共 {wrongItems.length} 題 · FSRS 排程）
            </h2>
            <p className="mt-1 text-sm font-medium text-slate-600">
              答對不會立刻消失，而是依記憶曲線跨日鞏固。平時建議每次 5 題，考前可切換集中掃雷！
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {filteredItems.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  playTap();
                  window.print();
                }}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-2xl border-2 border-slate-300 bg-white px-3.5 py-2.5 text-xs font-black text-slate-700 shadow-xs hover:bg-slate-50"
              >
                <Printer className="h-4 w-4" />
                <span>列印 A4 錯題卷</span>
              </button>
            )}
            {dueFilteredItems.length > 0 ? (
              <button
                type="button"
                onClick={() => launchReview(dueFilteredItems, false)}
                className="btn-3d inline-flex shrink-0 items-center gap-2 rounded-2xl bg-rose-500 px-5 py-3 text-base font-black text-white shadow-[0_4px_0_#be123c] hover:bg-rose-400"
              >
                <Play className="h-5 w-5 fill-white" />
                <span>
                  啟動今日複習戰 ({Math.min(dueFilteredItems.length, reviewCap)}{' '}
                  題)
                </span>
              </button>
            ) : (
              filteredItems.length > 0 && (
                <button
                  type="button"
                  onClick={() => launchReview(filteredItems, true)}
                  className="btn-3d inline-flex shrink-0 items-center gap-2 rounded-2xl border-2 border-emerald-400 bg-white px-4 py-2.5 text-sm font-black text-emerald-800 shadow-[0_3px_0_#34d399] hover:bg-emerald-50"
                >
                  <Play className="h-4 w-4 fill-emerald-600 text-emerald-600" />
                  <span>
                    提前練習 ({Math.min(filteredItems.length, reviewCap)}{' '}
                    題 · 今日已達標)
                  </span>
                </button>
              )
            )}
          </div>
        </div>

        {wrongItems.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-rose-200/80 bg-white/80 px-3.5 py-2.5">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-xs font-black text-slate-600">
                考前掃雷題數：
              </span>
              {REVIEW_CAP_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => {
                    playTap();
                    setReviewCap(opt.value);
                  }}
                  className={`rounded-xl px-2.5 py-1 text-xs font-black transition ${
                    reviewCap === opt.value
                      ? 'bg-rose-500 text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-rose-100'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  playTap();
                  setFocusFilter('all');
                }}
                className={`rounded-xl px-2.5 py-1 text-xs font-black ${
                  focusFilter === 'all'
                    ? 'bg-slate-800 text-white'
                    : 'bg-slate-100 text-slate-600'
                }`}
              >
                全部
              </button>
              {stubbornCount > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    playTap();
                    setFocusFilter('stubborn');
                  }}
                  className={`inline-flex items-center gap-1 rounded-xl px-2.5 py-1 text-xs font-black ${
                    focusFilter === 'stubborn'
                      ? 'bg-orange-500 text-white'
                      : 'bg-orange-50 text-orange-800 hover:bg-orange-100'
                  }`}
                >
                  <Flame className="h-3 w-3" />
                  頑固錯題 ({stubbornCount})
                </button>
              )}
              {examSubjectSet.size > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    playTap();
                    setFocusFilter('exam');
                  }}
                  className={`rounded-xl px-2.5 py-1 text-xs font-black ${
                    focusFilter === 'exam'
                      ? 'bg-indigo-600 text-white'
                      : 'bg-indigo-50 text-indigo-800 hover:bg-indigo-100'
                  }`}
                >
                  📅 段考科目
                </button>
              )}
            </div>
          </div>
        )}

        {wrongItems.length > 0 && (
          <div className="grid grid-cols-3 gap-2.5 sm:gap-3">
            <div className="rounded-2xl border border-rose-200 bg-white/90 px-3.5 py-2.5">
              <div className="flex items-center gap-1.5 text-xs font-bold text-rose-700">
                <Clock className="h-3.5 w-3.5" />
                <span>今日到期複習</span>
              </div>
              <div className="mt-0.5 text-xl font-black text-rose-600">
                {totalDueCount} 題
              </div>
            </div>
            <div className="rounded-2xl border border-teal-200 bg-white/90 px-3.5 py-2.5">
              <div className="flex items-center gap-1.5 text-xs font-bold text-teal-700">
                <Sprout className="h-3.5 w-3.5" />
                <span>尚未到期（鞏固中）</span>
              </div>
              <div className="mt-0.5 text-xl font-black text-teal-700">
                {totalScheduledCount} 題
              </div>
            </div>
            <div className="rounded-2xl border border-emerald-200 bg-white/90 px-3.5 py-2.5">
              <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-700">
                <Archive className="h-3.5 w-3.5" />
                <span>🌳 已長期掌握</span>
              </div>
              <div className="mt-0.5 text-xl font-black text-emerald-700">
                {totalMasteredCount} 題
              </div>
            </div>
          </div>
        )}
        {wrongItems.length > 0 && (
          <div className="rounded-2xl border border-emerald-200 bg-gradient-to-r from-emerald-50 to-lime-50 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-sm font-black text-emerald-900">
                🏡 我的知識花園（每答對一次複習，就幫小樹澆水！）
              </div>
              <div className="flex flex-wrap items-center gap-3 text-xs font-black">
                <span className="text-amber-800">🌱 種子 {gardenCounts.seeds}</span>
                <span className="text-emerald-700">🌿 嫩芽 {gardenCounts.sprouts}</span>
                <span className="text-green-800">🌳 大樹 {gardenCounts.trees}</span>
              </div>
            </div>
            <div className="mt-2.5 flex flex-wrap gap-1.5 rounded-xl bg-white/80 p-2.5 text-xl">
              {Array.from({ length: Math.min(12, gardenCounts.trees) }).map((_, i) => (
                <span key={`t-${i}`} title="長期記憶大樹">🌳</span>
              ))}
              {Array.from({ length: Math.min(12, gardenCounts.sprouts) }).map((_, i) => (
                <span key={`s-${i}`} title="穩固成長嫩芽">🌿</span>
              ))}
              {Array.from({ length: Math.min(12, gardenCounts.seeds) }).map((_, i) => (
                <span key={`g-${i}`} title="剛播下的種子">🌱</span>
              ))}
              {wrongItems.length > 36 && (
                <span className="self-center text-xs font-black text-slate-500">
                  ⋯等共 {wrongItems.length} 株
                </span>
              )}
            </div>
          </div>
        )}
      </section>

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
          {filteredItems.map((item, idx) => {
            const { question: q, subjectId, stageTitle, isDue, isMastered, mastery } =
              item;
            const meta = SUBJECT_META[subjectId];
            return (
              <div
                key={q.id}
                className={`rounded-3xl border-2 bg-white p-5 shadow-xs ${
                  isDue ? 'border-rose-200' : 'border-slate-200'
                }`}
              >
                <div className="mb-2.5 flex flex-wrap items-center gap-1.5">
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs font-black ${meta.badgeClass}`}
                  >
                    {meta.shortName}
                  </span>
                  {stageTitle && (
                    <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-bold text-slate-600">
                      {stageTitle}
                    </span>
                  )}
                  <span
                    className={`rounded-full border px-2.5 py-0.5 text-xs font-black ${mastery.badgeClass}`}
                  >
                    {mastery.emoji} {mastery.label}
                  </span>
                  {isDue ? (
                    <span className="rounded-full bg-rose-100 px-2.5 py-0.5 text-xs font-black text-rose-700">
                      ⏰ 今日待複習
                    </span>
                  ) : (
                    <span className="rounded-full bg-sky-50 px-2.5 py-0.5 text-xs font-bold text-sky-700">
                      ⏳ 鞏固排程中
                    </span>
                  )}
                  {item.mistakeCount >= 2 && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-orange-100 px-2.5 py-0.5 text-xs font-black text-orange-800">
                      <Flame className="h-3 w-3" />
                      頑固錯題（錯 {item.mistakeCount} 次）
                    </span>
                  )}
                </div>

                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div className="flex items-start gap-2.5">
                    <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-rose-100 text-xs font-black text-rose-700">
                      {idx + 1}
                    </span>
                    <h3 className="text-lg font-black text-slate-800">
                      {q.prompt}
                    </h3>
                  </div>

                  <div className="flex shrink-0 flex-wrap items-center gap-1.5">
                    {onOpenLessonForQuestion && subjectId !== 'custom' && (
                      <button
                        type="button"
                        onClick={() => {
                          playTap();
                          if (item.sourceGrade !== undefined) {
                            onOpenLessonForQuestion(
                              subjectId,
                              stageTitle,
                              item.sourceGrade,
                              item.sourceSemester,
                              item.sourceStageId,
                            );
                          } else {
                            onOpenLessonForQuestion(subjectId, stageTitle);
                          }
                        }}
                        className="inline-flex items-center gap-1 rounded-xl bg-sky-50 px-2.5 py-1.5 text-xs font-black text-sky-700 hover:bg-sky-100"
                        title="回到該單元微課程複習觀念"
                      >
                        <BookOpen className="h-3.5 w-3.5" />
                        <span>回看微課</span>
                      </button>
                    )}
                    {(speechAvailable || Boolean(q.audioUrl)) && (() => {
                      const isLocalLang =
                        subjectId === 'hakka' || subjectId === 'minnan';
                      const isMandarinFallback = isLocalLang && !q.audioUrl;
                      return (
                        <button
                          type="button"
                          onClick={() => {
                            const preSpeech = resolvePreAnswerSpeech(q, subjectId);
                            const itemGrade =
                              item.sourceGrade ?? progress.selectedGrade ?? 5;
                            const slowMode =
                              progress.speechRateMode === 'slow' || itemGrade <= 2;
                            speakText(preSpeech.text, preSpeech.lang, {
                              grade: itemGrade,
                              slowMode,
                              audioUrl: q.audioUrl,
                              bilingual: !isLocalLang,
                            });
                          }}
                          className={`inline-flex min-h-[40px] min-w-[40px] items-center justify-center gap-1 rounded-xl px-2.5 py-2 text-xs font-black ${
                            isMandarinFallback
                              ? 'border border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100'
                              : 'bg-violet-50 text-violet-600 hover:bg-violet-100'
                          }`}
                          title={
                            isMandarinFallback
                              ? '華語讀題（非母語原音）'
                              : q.audioUrl
                                ? '播放母語原音'
                                : '朗讀題目'
                          }
                          aria-label={
                            isMandarinFallback
                              ? '華語讀題（非母語原音）'
                              : q.audioUrl
                                ? '播放母語原音'
                                : '朗讀題目'
                          }
                        >
                          <Volume2 className="h-4 w-4" />
                          {isMandarinFallback && <span>華語讀題</span>}
                        </button>
                      );
                    })()}
                    {isMastered ? (
                      <button
                        type="button"
                        onClick={() => {
                          playTap();
                          onRemoveWrongId(q.id);
                        }}
                        className="inline-flex items-center gap-1 rounded-xl border border-emerald-300 bg-emerald-50 px-2.5 py-1.5 text-xs font-black text-emerald-800 hover:bg-emerald-100"
                        title="已長期掌握，歸檔移出錯題本"
                      >
                        <Archive className="h-3.5 w-3.5" />
                        <span>歸檔掌握</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          playTap();
                          onRemoveWrongId(q.id);
                        }}
                        className="rounded-xl bg-slate-100 p-2 text-slate-500 hover:bg-rose-100 hover:text-rose-600"
                        title="暫時移出錯題本"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </div>

                {q.passage && (
                  <div className="mt-3 whitespace-pre-line rounded-2xl border border-sky-200 bg-sky-50/70 p-3.5 text-sm leading-relaxed font-medium text-slate-800">
                    <div className="mb-1 text-xs font-black text-sky-800">📖 閱讀材料／情境資料</div>
                    {q.passage}
                  </div>
                )}

                <QuestionVisual question={q} />

                <div className="mt-3 grid gap-2 sm:grid-cols-2">
                  {q.options.map((opt, oIdx) => {
                    const isRevealed = revealedIds.has(q.id);
                    const isCorrect = isRevealed && oIdx === q.answerIndex;
                    return (
                      <div
                        key={oIdx}
                        className={`rounded-xl border px-3 py-2 text-sm font-bold ${
                          isCorrect
                            ? 'border-emerald-300 bg-emerald-50 text-emerald-800'
                            : 'border-slate-200 bg-slate-50 text-slate-600'
                        }`}
                      >
                        {isCorrect ? '✓ ' : ''}
                        {opt}
                      </div>
                    );
                  })}
                </div>

                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => toggleReveal(q.id)}
                    aria-expanded={revealedIds.has(q.id)}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2 text-xs font-black text-amber-800 transition hover:bg-amber-100"
                  >
                    {revealedIds.has(q.id) ? '🙈 隱藏答案與解析' : '👀 查看答案與解析'}
                  </button>
                </div>

                {revealedIds.has(q.id) && (
                  <>
                    <div className="mt-2.5 rounded-xl bg-amber-50 px-3.5 py-2.5 text-sm font-medium text-amber-900">
                      <span className="font-black">小老師解析：</span>
                      {q.explanation}
                      {(() => {
                        const demoAudioUrl = q.answerAudioUrl || q.audioUrl;
                        const isLocalLang =
                          subjectId === 'hakka' || subjectId === 'minnan';
                        if (isLocalLang && demoAudioUrl) {
                          return (
                            <div className="mt-2">
                              <button
                                type="button"
                                onClick={() => {
                                  const itemGrade =
                                    item.sourceGrade ?? progress.selectedGrade ?? 5;
                                  const slowMode =
                                    progress.speechRateMode === 'slow' ||
                                    itemGrade <= 2;
                                  speakText(
                                    q.answerSpeechText || q.explanation,
                                    'zh-TW',
                                    {
                                      grade: itemGrade,
                                      slowMode,
                                      audioUrl: demoAudioUrl,
                                    },
                                  );
                                }}
                                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-violet-300 bg-white px-3 py-1.5 text-xs font-black text-violet-800 hover:bg-violet-50"
                              >
                                <Volume2 className="h-3.5 w-3.5" />
                                <span>
                                  {q.audioUrl ? '🔊 原音示範' : '🔊 核心詞原音'}
                                </span>
                              </button>
                            </div>
                          );
                        }
                        if (isLocalLang && !demoAudioUrl) {
                          const dictUrl =
                            subjectId === 'hakka'
                              ? 'https://hakka.dict.edu.tw/'
                              : 'https://sutian.moe.edu.tw/';
                          return (
                            <div className="mt-2">
                              <a
                                href={dictUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-amber-300 bg-white px-3 py-1.5 text-xs font-black text-amber-800 hover:bg-amber-50"
                              >
                                <span>
                                  {subjectId === 'hakka'
                                    ? '📖 查教育部客語辭典發音'
                                    : '📖 查教育部臺語辭典發音'}
                                </span>
                              </a>
                            </div>
                          );
                        }
                        return null;
                      })()}
                    </div>
                    {q.distractorNotes &&
                      Object.entries(q.distractorNotes).some(
                        ([k, v]) => Number(k) !== q.answerIndex && Boolean(v?.trim()),
                      ) && (
                        <div className="mt-2 rounded-xl border border-rose-200 bg-rose-50/80 px-3.5 py-2.5 text-xs font-medium text-rose-900">
                          <div className="mb-1 font-black text-rose-800">
                            🎯 常見迷思診斷
                          </div>
                          <ul className="space-y-1">
                            {Object.entries(q.distractorNotes)
                              .filter(
                                ([k, v]) =>
                                  Number(k) !== q.answerIndex && Boolean(v?.trim()),
                              )
                              .map(([k, v]) => {
                                const optIdx = Number(k);
                                const optText = q.options[optIdx];
                                return (
                                  <li key={k} className="leading-relaxed">
                                    <span className="font-black">
                                      「{optText ?? `選項 ${optIdx + 1}`}」
                                    </span>
                                    ：{v}
                                  </li>
                                );
                              })}
                          </ul>
                        </div>
                      )}
                  </>
                )}

                {onSetWrongReasonTag && (
                  <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                    <span className="text-xs font-bold text-slate-500">
                      錯因備忘：
                    </span>
                    {REASON_TAGS.map((rt) => {
                      const active = item.reasonTag === rt.id;
                      return (
                        <button
                          key={rt.id}
                          type="button"
                          onClick={() => {
                            playTap();
                            onSetWrongReasonTag(q.id, active ? undefined : rt.id);
                          }}
                          className={`rounded-lg border px-2 py-0.5 text-[11px] font-black transition ${
                            active
                              ? 'border-indigo-400 bg-indigo-50 text-indigo-800'
                              : 'border-slate-200 bg-white text-slate-500 hover:bg-slate-50'
                          }`}
                        >
                          {rt.label}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>

    {filteredItems.length > 0 && (
      <div className="hidden print:block print:p-6 print:text-slate-900">
        <div className="mb-6 border-b-2 border-slate-800 pb-3">
          <h1 className="text-xl font-black">
            知識大冒險 · 錯題精選複習卷
          </h1>
          <div className="mt-1 flex justify-between text-xs font-bold text-slate-600">
            <span>學生：{progress.nickname}</span>
            <span>
              列印日期：{new Date().toLocaleDateString('zh-TW')} · 共{' '}
              {filteredItems.length} 題
            </span>
          </div>
        </div>

        <ol className="space-y-5">
          {printableItems.map((item, idx) => (
            <li
              key={`print-${item.question.id}`}
              className="break-inside-avoid border-b border-slate-200 pb-3"
            >
              <div className="text-sm font-bold">
                {idx + 1}. {item.question.prompt}
              </div>
              <div className="mt-2 grid grid-cols-2 gap-2 text-xs">
                {item.question.options.map((opt, oIdx) => (
                  <div key={oIdx}>
                    ({['A', 'B', 'C', 'D'][oIdx]}) {opt}
                  </div>
                ))}
              </div>
              <div className="mt-2 text-xs text-slate-500">
                作答：________
              </div>
            </li>
          ))}
        </ol>

        <div className="mt-8 break-before-page border-t-2 border-slate-800 pt-4">
          <h2 className="mb-3 text-base font-black">解答與解析</h2>
          <ol className="space-y-2 text-xs">
            {printableItems.map((item, idx) => (
              <li key={`ans-${item.question.id}`}>
                <span className="font-bold">
                  {idx + 1}. 答案：({['A', 'B', 'C', 'D'][item.question.answerIndex]}){' '}
                  {item.question.options[item.question.answerIndex]}
                </span>
                {' — '}
                <span>{item.question.explanation}</span>
              </li>
            ))}
          </ol>
        </div>
      </div>
    )}
    </>
  );
}

export default WrongBook;
