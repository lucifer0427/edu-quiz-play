import { RareGlyphText } from '../RubyText';
import {
  BookMarked,
  CheckCircle2,
  Clock,
  Printer,
  Sparkles,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { loadLessonPack } from '../../data/curriculum/lessonLoader';
import { getCurriculumCatalog, loadQuizPack } from '../../data/curriculum/loader';
import { loadStudyNotePack } from '../../data/curriculum/studyNoteLoader';
import { getGradeSubjects, SUBJECT_META } from '../../data/subjects';
import type { LessonPack, LessonScript } from '../../types/lesson';
import type {
  Grade,
  PlayerProgress,
  QuizPack,
  Semester,
  Stage,
  SubjectId,
} from '../../types/quiz';
import type { StudyNotePack, UnitStudyGuide } from '../../types/studyNote';
import { resolveLessonForStage } from '../../utils/lessonSynthesizer';
import { computeUnitMastery } from '../../utils/mastery';
import { playTap } from '../../utils/sound';
import { GRADE_LABELS, GRADES } from '../world-map/worldMapConstants';
import {
  StudyGuidePrintSheet,
  type StudyGuidePrintMode,
} from './StudyGuidePrintSheet';
import { StudyGuideUnitView } from './StudyGuideUnitView';

export interface StudyGuideDeepLink {
  grade?: Grade;
  semester?: Semester;
  subjectId?: Exclude<SubjectId, 'custom'>;
  unit?: string;
  highlight?: string;
}

export function parseStudyGuideHash(hash: string): StudyGuideDeepLink | null {
  if (!hash.startsWith('#study-guide')) return null;
  const qIdx = hash.indexOf('?');
  if (qIdx === -1) return {};
  const sp = new URLSearchParams(hash.slice(qIdx + 1));
  const out: StudyGuideDeepLink = {};
  const g = Number(sp.get('grade'));
  if (g >= 1 && g <= 6 && Number.isInteger(g)) out.grade = g as Grade;
  const sem = Number(sp.get('sem') ?? sp.get('semester'));
  if (sem === 1 || sem === 2) out.semester = sem as Semester;
  const sub = sp.get('subject')?.trim();
  if (sub && sub !== 'custom' && sub in SUBJECT_META) {
    out.subjectId = sub as Exclude<SubjectId, 'custom'>;
  }
  const unit = sp.get('unit')?.trim();
  if (unit) out.unit = unit;
  const highlight = sp.get('highlight')?.trim();
  if (highlight) out.highlight = highlight;
  return out;
}

export function buildStudyGuideHash(params: StudyGuideDeepLink): string {
  const sp = new URLSearchParams();
  if (params.grade) sp.set('grade', String(params.grade));
  if (params.semester) sp.set('sem', String(params.semester));
  if (params.subjectId) sp.set('subject', params.subjectId);
  if (params.unit) sp.set('unit', params.unit);
  if (params.highlight) sp.set('highlight', params.highlight);
  const qs = sp.toString();
  return qs ? `#study-guide?${qs}` : '#study-guide';
}

interface StudyGuideHubProps {
  progress: PlayerProgress;
  initialUnitId?: string | null;
  initialHighlightNoteId?: string | null;
  onClearInitialUnit?: () => void;
  onMarkRead: (unitId: string) => void;
  onToggleZhuyin?: (currentEffective: boolean) => void;
  onStartLesson: (lesson: LessonScript, stage: Stage) => void;
  onStartStage: (stage: Stage) => void;
  onPracticeHanziChar?: (char: string) => void;
  onUpdateMapFilter?: (
    patch: Partial<
      Pick<PlayerProgress, 'selectedGrade' | 'selectedSemester' | 'selectedSubject'>
    >,
  ) => void;
}

export function StudyGuideHub({
  progress,
  initialUnitId,
  initialHighlightNoteId,
  onClearInitialUnit,
  onMarkRead,
  onToggleZhuyin,
  onStartLesson,
  onStartStage,
  onPracticeHanziChar,
  onUpdateMapFilter,
}: StudyGuideHubProps) {
  const catalog = useMemo(() => getCurriculumCatalog(), []);
  const initialHash = useMemo(
    () => (typeof window !== 'undefined' ? parseStudyGuideHash(window.location.hash) : null),
    [],
  );
  const [grade, setGrade] = useState<Grade>(initialHash?.grade ?? progress.selectedGrade ?? 5);
  const [semester, setSemester] = useState<Semester>(
    initialHash?.semester ?? progress.selectedSemester ?? 1,
  );
  const gradeSubjects = useMemo(() => getGradeSubjects(grade), [grade]);
  const [subjectId, setSubjectId] = useState<Exclude<SubjectId, 'custom'>>(() => {
    if (initialHash?.subjectId) return initialHash.subjectId;
    const sel = progress.selectedSubject;
    if (sel && sel !== 'all' && sel !== 'custom' && gradeSubjects.includes(sel)) {
      return sel;
    }
    return gradeSubjects.includes('math') ? 'math' : gradeSubjects[0];
  });
  const [scopeFilter, setScopeFilter] = useState<'all' | 'midterm' | 'final'>('all');
  const [activeUnitId, setActiveUnitId] = useState<string | null>(
    initialUnitId ?? initialHash?.unit ?? null,
  );
  const [highlightNoteId, setHighlightNoteId] = useState<string | null>(
    initialHighlightNoteId ?? initialHash?.highlight ?? null,
  );
  const [selectedForPrint, setSelectedForPrint] = useState<Set<string>>(new Set());
  const [batchPrintMode, setBatchPrintMode] = useState<StudyGuidePrintMode>('full');
  const [includeAnswerKey, setIncludeAnswerKey] = useState(true);

  const [reloadToken, setReloadToken] = useState(0);
  const [packState, setPackState] = useState<{
    key: string;
    notePack: StudyNotePack | null;
    lessonPack: LessonPack | null;
    quizPack: QuizPack | null;
    loading: boolean;
    error: boolean;
  }>({ key: '', notePack: null, lessonPack: null, quizPack: null, loading: true, error: false });

  useEffect(() => {
    if (initialUnitId) {
      setActiveUnitId(initialUnitId);
      setHighlightNoteId(initialHighlightNoteId ?? null);
      onClearInitialUnit?.();
    }
  }, [initialHighlightNoteId, initialUnitId, onClearInitialUnit]);

  useEffect(() => {
    const onHashChange = () => {
      const parsed = parseStudyGuideHash(window.location.hash);
      if (!parsed) return;
      if (parsed.grade) setGrade(parsed.grade);
      if (parsed.semester) setSemester(parsed.semester);
      if (parsed.subjectId) setSubjectId(parsed.subjectId);
      if (parsed.unit) setActiveUnitId(parsed.unit);
      setHighlightNoteId(parsed.highlight ?? null);
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  useEffect(() => {
    if (!gradeSubjects.includes(subjectId)) {
      setSubjectId(gradeSubjects[0]);
    }
  }, [gradeSubjects, subjectId]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const nextHash = buildStudyGuideHash({
      grade,
      semester,
      subjectId,
      unit: activeUnitId ?? undefined,
      highlight: highlightNoteId ?? undefined,
    });
    if (window.location.hash !== nextHash) {
      window.history.replaceState(null, '', nextHash);
    }
  }, [activeUnitId, grade, highlightNoteId, semester, subjectId]);

  const packKey = `${catalog.academicYear}-s${semester}-g${grade}-${subjectId}`;

  useEffect(() => {
    let cancelled = false;
    setPackState((prev) =>
      prev.key === packKey && !prev.error
        ? prev
        : { key: packKey, notePack: null, lessonPack: null, quizPack: null, loading: true, error: false },
    );

    void Promise.all([
      loadStudyNotePack(catalog.academicYear, semester, grade, subjectId),
      loadLessonPack(catalog.academicYear, semester, grade, subjectId),
      loadQuizPack(catalog.academicYear, semester, grade, subjectId),
    ])
      .then(([notePack, lessonPack, quizPack]) => {
        if (!cancelled) {
          setPackState({ key: packKey, notePack, lessonPack, quizPack, loading: false, error: false });
          setSelectedForPrint(new Set());
        }
      })
      .catch(() => {
        if (!cancelled) {
          setPackState({
            key: packKey,
            notePack: null,
            lessonPack: null,
            quizPack: null,
            loading: false,
            error: true,
          });
        }
      });

    return () => {
      cancelled = true;
    };
  }, [catalog.academicYear, grade, packKey, reloadToken, semester, subjectId]);

  const effectiveZhuyin =
    progress.showZhuyin !== undefined ? progress.showZhuyin : grade === 1;
  const speechSlowMode = progress.speechRateMode === 'slow';
  const notePack = packState.key === packKey ? packState.notePack : null;
  const lessonPack = packState.key === packKey ? packState.lessonPack : null;
  const quizPack = packState.key === packKey ? packState.quizPack : null;
  const loading = packState.key !== packKey || packState.loading;
  const loadError = packState.key === packKey && packState.error;

  const visibleUnits = useMemo(() => {
    const list = notePack?.units ?? [];
    if (scopeFilter === 'all') return list;
    return list.filter((u) => u.examScope === scopeFilter);
  }, [notePack, scopeFilter]);

  const activeUnit: UnitStudyGuide | null = useMemo(() => {
    if (!activeUnitId || !notePack) return null;
    const exact = notePack.units.find((u) => u.unitId === activeUnitId);
    if (exact) return exact;
    const unitMatch = /^u0*(\d+)$/i.exec(activeUnitId.trim());
    if (unitMatch) {
      const targetNo = Number(unitMatch[1]);
      return (
        notePack.units.find((u) => u.unitId.endsWith(`-u${targetNo}`)) ??
        notePack.units[targetNo - 1] ??
        null
      );
    }
    return null;
  }, [activeUnitId, notePack]);

  if (activeUnit) {
    const matchedStage = quizPack?.stages.find((s) => s.id === activeUnit.unitId) ?? null;
    const matchedLesson =
      lessonPack?.lessons.find((l) => l.stageId === activeUnit.unitId) ??
      (matchedStage ? resolveLessonForStage(lessonPack, matchedStage).lesson : null);
    let resolvedHighlightNoteId: string | undefined;
    if (highlightNoteId) {
      const exactCard = activeUnit.cards.find((c) => c.noteId === highlightNoteId);
      if (exactCard) {
        resolvedHighlightNoteId = exactCard.noteId;
      } else {
        const trapMatch = /^trap-?(\d+)$/i.exec(highlightNoteId);
        if (trapMatch) {
          const traps = activeUnit.cards.filter((c) => c.type === 'trap_contrast');
          const idx = Math.max(0, Number(trapMatch[1]) - 1);
          resolvedHighlightNoteId = traps[idx]?.noteId ?? traps[0]?.noteId;
        }
      }
    }

    return (
      <StudyGuideUnitView
        unit={activeUnit}
        lesson={matchedLesson}
        isRead={Boolean(progress.readStudyGuideUnitIds?.includes(activeUnit.unitId))}
        showZhuyin={effectiveZhuyin}
        speechSlowMode={speechSlowMode}
        highlightNoteId={resolvedHighlightNoteId}
        onToggleZhuyin={onToggleZhuyin ? () => onToggleZhuyin(effectiveZhuyin) : undefined}
        onMarkRead={onMarkRead}
        onStartLesson={
          matchedLesson && matchedStage
            ? () => onStartLesson(matchedLesson, matchedStage)
            : undefined
        }
        onStartQuiz={matchedStage ? () => onStartStage(matchedStage) : undefined}
        onPracticeHanziChar={onPracticeHanziChar}
        onBack={() => {
          setActiveUnitId(null);
          setHighlightNoteId(null);
        }}
      />
    );
  }

  const meta = SUBJECT_META[subjectId];
  const printableUnits =
    selectedForPrint.size > 0
      ? visibleUnits.filter((u) => selectedForPrint.has(u.unitId))
      : visibleUnits;

  const handleBatchPrint = (mode: StudyGuidePrintMode) => {
    if (printableUnits.length === 0) return;
    playTap();
    setBatchPrintMode(mode);
    window.setTimeout(() => window.print(), 80);
  };

  return (
    <>
      <div className="mx-auto max-w-6xl space-y-5 px-4 py-5 print:hidden">
        <section className="rounded-2xl border border-[var(--border-subtle,#e5e0d5)] bg-white p-5 shadow-[0_1px_3px_rgba(15,23,42,0.06)]">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-white ${meta.iconBgClass}`}>
                <BookMarked className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-xl font-black text-slate-900 sm:text-2xl">
                  重點整理中心（數位自修）
                </h2>
                <p className="mt-0.5 text-xs font-medium text-slate-600 sm:text-sm">
                  一頁鳥瞰全單元核心公式、字詞表與紅綠易錯對照，支援「背誦遮罩」與「A4 挖空自測卷列印」。
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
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
                disabled={printableUnits.length === 0}
                onClick={() => handleBatchPrint('full')}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[var(--border-subtle,#e5e0d5)] bg-white px-3 py-2 text-xs font-black text-slate-700 hover:bg-slate-50 disabled:opacity-40"
              >
                <Printer className="h-4 w-4" />
                <span>
                  列印完整版 ({selectedForPrint.size > 0 ? selectedForPrint.size : '全'}單元)
                </span>
              </button>
              <button
                type="button"
                disabled={printableUnits.length === 0}
                onClick={() => handleBatchPrint('blank')}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-black text-white hover:bg-slate-800 disabled:opacity-40"
              >
                <Printer className="h-4 w-4" />
                <span>列印挖空卷</span>
              </button>
            </div>
          </div>

          {/* 篩選列：年級 / 學期 / 範圍 / 科目 */}
          <div className="mt-4 space-y-3 border-t border-slate-100 pt-4">
            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex flex-wrap gap-1 rounded-xl bg-[var(--surface-subtle,#f3f0e8)] p-1">
                {GRADES.map((g) => (
                  <button
                    key={g}
                    type="button"
                    onClick={() => {
                      playTap();
                      setGrade(g);
                      setActiveUnitId(null);
                      onUpdateMapFilter?.({ selectedGrade: g });
                    }}
                    className={`min-h-[40px] rounded-lg px-3 py-1.5 text-xs font-black transition ${
                      grade === g
                        ? 'bg-slate-900 text-white'
                        : 'text-slate-700 hover:bg-white'
                    }`}
                  >
                    {GRADE_LABELS[g]}
                  </button>
                ))}
              </div>

              <div className="inline-flex gap-1 rounded-xl bg-[var(--surface-subtle,#f3f0e8)] p-1">
                {([1, 2] as Semester[]).map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => {
                      playTap();
                      setSemester(s);
                      setActiveUnitId(null);
                      onUpdateMapFilter?.({ selectedSemester: s });
                    }}
                    className={`min-h-[40px] rounded-lg px-3 py-1.5 text-xs font-black transition ${
                      semester === s
                        ? 'bg-blue-700 text-white'
                        : 'text-slate-700 hover:bg-white'
                    }`}
                  >
                    {s === 1 ? '上學期' : '下學期'}
                  </button>
                ))}
              </div>

              <div className="inline-flex gap-1 rounded-xl bg-[var(--surface-subtle,#f3f0e8)] p-1">
                {(
                  [
                    ['all', '全部單元'],
                    ['midterm', '期中範圍'],
                    ['final', '期末範圍'],
                  ] as const
                ).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => {
                      playTap();
                      setScopeFilter(key);
                    }}
                    className={`min-h-[40px] rounded-lg px-3 py-1.5 text-xs font-black transition ${
                      scopeFilter === key
                        ? 'bg-amber-600 text-white'
                        : 'text-slate-700 hover:bg-white'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {gradeSubjects.map((sid) => {
                const sm = SUBJECT_META[sid];
                const Icon = sm.icon;
                const active = subjectId === sid;
                return (
                  <button
                    key={sid}
                    type="button"
                    onClick={() => {
                      playTap();
                      setSubjectId(sid);
                      setActiveUnitId(null);
                      onUpdateMapFilter?.({ selectedSubject: sid });
                    }}
                    className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-black transition ${
                      active
                        ? `${sm.iconBgClass} text-white shadow-xs`
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    <span>{sm.shortName}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {loading ? (
          <div
            className="grid min-h-[360px] gap-4 md:grid-cols-2"
            role="status"
            aria-label="載入重點整理中"
          >
            {[0, 1, 2, 3].map((i) => (
              <div
                key={i}
                className="h-44 animate-pulse rounded-2xl border border-[var(--border-subtle,#e5e0d5)] bg-white p-5"
              >
                <div className="h-5 w-24 rounded bg-slate-200" />
                <div className="mt-3 h-6 w-2/3 rounded bg-slate-200" />
                <div className="mt-2 h-4 w-full rounded bg-slate-100" />
                <div className="mt-6 h-10 w-28 rounded-xl bg-slate-100" />
              </div>
            ))}
          </div>
        ) : loadError ? (
          <div
            role="alert"
            className="rounded-2xl border border-rose-200 bg-rose-50/70 p-10 text-center"
          >
            <p className="text-sm font-black text-rose-900">
              重點整理載入失敗，請檢查網路連線或離線快取狀態後再試一次。
            </p>
            <button
              type="button"
              onClick={() => {
                playTap();
                setReloadToken((t) => t + 1);
              }}
              className="mt-4 inline-flex min-h-[44px] items-center rounded-xl bg-rose-700 px-5 py-2 text-sm font-black text-white hover:bg-rose-800"
            >
              重新載入
            </button>
          </div>
        ) : visibleUnits.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center text-sm font-bold text-slate-500">
            此篩選條件目前沒有重點整理單元。
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {visibleUnits.map((unit) => {
              const isRead = Boolean(progress.readStudyGuideUnitIds?.includes(unit.unitId));
              const isChecked = selectedForPrint.has(unit.unitId);
              const lesson = lessonPack?.lessons.find((l) => l.stageId === unit.unitId);
              const mastery = computeUnitMastery(unit.unitId, lesson?.lessonId, progress);
              const rawPreview = unit.tldrBullets[0]?.map((s) => s.text).join('').trim() ?? '';
              const previewText = (() => {
                if (rawPreview.length <= 72) return rawPreview;
                const slice = rawPreview.slice(0, 72);
                const boundary = Math.max(
                  slice.lastIndexOf('。'),
                  slice.lastIndexOf('！'),
                  slice.lastIndexOf('？'),
                  slice.lastIndexOf('；'),
                  slice.lastIndexOf('，'),
                );
                const cut = boundary >= 24 ? slice.slice(0, boundary) : slice;
                return `${cut.replace(/[，、；：──\s]+$/, '')}⋯`;
              })();

              return (
                <article
                  key={unit.unitId}
                  className="flex flex-col justify-between overflow-hidden rounded-2xl border border-[var(--border-subtle,#e5e0d5)] bg-white shadow-[0_1px_3px_rgba(15,23,42,0.06)] transition hover:border-slate-300 hover:shadow-md"
                >
                  <div className={`h-1 w-full ${meta.topBarClass}`} />
                  <div className="flex flex-1 flex-col justify-between p-5">
                    <div>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <label className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-lg bg-[var(--surface-subtle,#f3f0e8)] px-2.5 py-1 text-xs font-bold text-slate-700">
                            <input
                              type="checkbox"
                              checked={isChecked}
                              onChange={() => {
                                setSelectedForPrint((prev) => {
                                  const next = new Set(prev);
                                  if (next.has(unit.unitId)) next.delete(unit.unitId);
                                  else next.add(unit.unitId);
                                  return next;
                                });
                              }}
                              aria-label={`勾選列印 ${unit.title}`}
                              className="h-4 w-4 accent-slate-900"
                            />
                            <span>列印</span>
                          </label>
                          <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-bold text-slate-600">
                            {unit.examScope === 'midterm' ? '期中' : '期末'}
                          </span>
                          <span className="inline-flex items-center gap-1 rounded-md bg-amber-50 px-2 py-0.5 text-xs font-bold text-amber-900">
                            <Clock className="h-3 w-3" />
                            {unit.estimatedReadMinutes} 分鐘
                          </span>
                          {unit.sourceMode === 'curated' && (
                            <span className="inline-flex items-center gap-1 rounded-md bg-emerald-100 px-2 py-0.5 text-xs font-black text-emerald-800">
                              <Sparkles className="h-3 w-3" />
                              精修版
                            </span>
                          )}
                        </div>
                        {isRead && (
                          <span className="inline-flex items-center gap-1 text-xs font-black text-emerald-700">
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            已讀
                          </span>
                        )}
                      </div>

                      <h3 className="mt-2.5 text-lg font-black text-slate-900">
                        <RareGlyphText text={unit.title} />
                      </h3>
                      {previewText && (
                        <>
                          <p className="mt-1 line-clamp-3 text-sm text-slate-600">
                            {previewText}
                          </p>
                          <p className="mt-0.5 text-xs font-medium text-slate-400">
                            單元摘要預覽 · 點「開啟重點」看完整內容
                          </p>
                        </>
                      )}
                    </div>

                    <div className="mt-4 flex items-center justify-between gap-3 border-t border-slate-100 pt-3">
                      <div className="min-w-0 flex-1">
                        <div className="mb-1 text-xs font-bold text-slate-500">
                          {mastery.label} · {mastery.score}%
                        </div>
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                          <div
                            className={`h-full rounded-full ${mastery.barClass}`}
                            style={{ width: `${mastery.score}%` }}
                          />
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          playTap();
                          setActiveUnitId(unit.unitId);
                        }}
                        className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-sm font-black text-white hover:bg-slate-800"
                      >
                        <BookMarked className="h-4 w-4" />
                        <span>開啟重點</span>
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      <StudyGuidePrintSheet
        units={printableUnits}
        printMode={batchPrintMode}
        includeAnswerKey={includeAnswerKey}
        showZhuyin={effectiveZhuyin}
        scopeLabel={
          scopeFilter === 'midterm'
            ? '期中考範圍'
            : scopeFilter === 'final'
              ? '期末考範圍'
              : `${grade} 年級${semester === 1 ? '上' : '下'}全單元`
        }
      />
    </>
  );
}

export default StudyGuideHub;
