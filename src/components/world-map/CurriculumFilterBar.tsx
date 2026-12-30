import { Compass, Download, Layers, Sparkles } from 'lucide-react';
import { hasQuizPack } from '../../data/curriculum/loader';
import { SUBJECT_META } from '../../data/subjects';
import type {
  Grade,
  MapViewMode,
  PlayerProgress,
  Semester,
  Stage,
  SubjectId,
} from '../../types/quiz';
import { playTap } from '../../utils/sound';
import { GRADE_LABELS, GRADES } from './worldMapConstants';

interface CurriculumFilterBarProps {
  academicYear: number;
  school?: string;
  viewMode: MapViewMode;
  activeGrade: Grade;
  activeSemester: Semester;
  isLowerGrade: boolean;
  effectiveSimpleHome: boolean;
  offlineCaching: boolean;
  isOfflineCached: boolean;
  classicStages: Stage[];
  classicSubjectOrder: SubjectId[];
  classicSubjectFilter: SubjectId | 'all';
  gradeSubjectsCount: number;
  coreGradeSubjects: Exclude<SubjectId, 'custom'>[];
  extendedGradeSubjects: Exclude<SubjectId, 'custom'>[];
  activeCurriculumSubject: Exclude<SubjectId, 'custom'>;
  semesterPublisherBySubject: Map<string, string>;
  lowerGradeNudgeDismissed?: boolean;
  focusMode?: boolean;
  speechRateMode?: PlayerProgress['speechRateMode'];
  autoReadQuestion?: boolean;
  interactiveOnly?: boolean;
  interactiveCount?: number;
  onToggleInteractiveOnly?: () => void;
  onCacheOfflineGrade: () => void;
  onSwitchToSimpleHome: () => void;
  onUpdatePreferences?: (
    patch: Partial<
      Pick<
        PlayerProgress,
        | 'focusMode'
        | 'speechRateMode'
        | 'autoReadQuestion'
        | 'lowerGradeNudgeDismissed'
        | 'showZhuyin'
        | 'lowerGradeSimpleHome'
      >
    >,
  ) => void;
  onUpdateMapFilter: (
    patch: Partial<
      Pick<
        PlayerProgress,
        'selectedView' | 'selectedGrade' | 'selectedSemester' | 'selectedSubject'
      >
    >,
  ) => void;
}

export function CurriculumFilterBar({
  academicYear,
  viewMode,
  activeGrade,
  activeSemester,
  isLowerGrade,
  effectiveSimpleHome,
  offlineCaching,
  isOfflineCached,
  classicStages,
  classicSubjectOrder,
  classicSubjectFilter,
  gradeSubjectsCount,
  coreGradeSubjects,
  extendedGradeSubjects,
  activeCurriculumSubject,
  semesterPublisherBySubject,
  lowerGradeNudgeDismissed,
  focusMode,
  speechRateMode,
  autoReadQuestion,
  interactiveOnly = false,
  interactiveCount = 0,
  onToggleInteractiveOnly,
  onCacheOfflineGrade,
  onSwitchToSimpleHome,
  onUpdatePreferences,
  onUpdateMapFilter,
}: CurriculumFilterBarProps) {
  const renderSubjectButton = (subjectId: Exclude<SubjectId, 'custom'>) => {
    const meta = SUBJECT_META[subjectId];
    const Icon = meta.icon;
    const isSelected = !interactiveOnly && activeCurriculumSubject === subjectId;
    const publisherBadge = semesterPublisherBySubject.get(subjectId);
    const ready = hasQuizPack(academicYear, activeSemester, activeGrade, subjectId);
    return (
      <button
        key={subjectId}
        type="button"
        onClick={() => {
          playTap();
          onUpdateMapFilter({ selectedSubject: subjectId });
        }}
        className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-black transition ${
          isSelected
            ? `${meta.iconBgClass} text-white shadow-xs`
            : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
        }`}
      >
        <Icon className="h-3.5 w-3.5 shrink-0" />
        <span>{meta.shortName}</span>
        {publisherBadge && (
          <span
            className={`rounded-md px-1.5 py-0.5 text-xs leading-none font-bold ${
              isSelected ? 'bg-white/25 text-white' : 'bg-white text-slate-600'
            }`}
          >
            {publisherBadge}
          </span>
        )}
        {ready && (
          <span
            className={`h-2 w-2 shrink-0 rounded-full ${
              isSelected ? 'bg-white' : 'bg-emerald-500'
            }`}
            title="已有可挑戰題庫"
          />
        )}
      </button>
    );
  };

  return (
    <section
      id="curriculum-stage-section"
      className="space-y-4 rounded-2xl border border-[var(--border-subtle,#e5e0d5)] bg-[var(--surface-card,#ffffff)] p-4 shadow-[0_1px_3px_rgba(15,23,42,0.06)] sm:p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        {!effectiveSimpleHome ? (
          <div className="inline-flex flex-wrap rounded-2xl bg-amber-50 p-1">
            <button
              type="button"
              onClick={() => {
                playTap();
                onUpdateMapFilter({ selectedView: 'classic' });
              }}
              className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-xl px-4 py-2 text-sm font-black transition ${
                !interactiveOnly && viewMode === 'classic'
                  ? 'bg-amber-400 text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Compass className="h-4 w-4" />
              <span>綜合冒險</span>
            </button>
            <button
              type="button"
              onClick={() => {
                playTap();
                onUpdateMapFilter({ selectedView: 'curriculum' });
              }}
              className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-xl px-4 py-2 text-sm font-black transition ${
                !interactiveOnly && viewMode === 'curriculum'
                  ? 'bg-amber-400 text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Layers className="h-4 w-4" />
              <span>{academicYear} 課綱地圖</span>
            </button>
          </div>
        ) : (
          <div className="inline-flex items-center gap-1.5 text-sm font-black text-slate-800">
            <Layers className="h-4 w-4 text-amber-600" />
            <span>選擇年級、學期與科目</span>
          </div>
        )}

        <div className="flex flex-wrap items-center gap-2">
          {onToggleInteractiveOnly && interactiveCount > 0 && (
            <button
              type="button"
              aria-pressed={interactiveOnly}
              onClick={() => {
                playTap();
                onToggleInteractiveOnly();
              }}
              className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-black transition ${
                interactiveOnly
                  ? 'border-violet-600 bg-violet-600 text-white shadow-xs'
                  : 'border-violet-200 bg-violet-50 text-violet-800 hover:bg-violet-100'
              }`}
            >
              <Sparkles className="h-3.5 w-3.5 shrink-0" />
              <span>精選旗艦互動 ({interactiveCount})</span>
            </button>
          )}
          {viewMode === 'curriculum' && (
            <>
              {isLowerGrade && !effectiveSimpleHome && (
                <button
                  type="button"
                  onClick={() => {
                    playTap();
                    onSwitchToSimpleHome();
                  }}
                  className="min-h-[40px] rounded-xl border border-sky-200 bg-sky-50 px-3 py-1.5 text-xs font-black text-sky-800 hover:bg-sky-100"
                >
                  🌟 切回低年級專注首頁
                </button>
              )}
              <div className="inline-flex rounded-xl border border-slate-200 bg-slate-50 p-1">
                {([1, 2] as Semester[]).map((sem) => (
                  <button
                    key={sem}
                    type="button"
                    onClick={() => {
                      playTap();
                      onUpdateMapFilter({ selectedSemester: sem });
                    }}
                    className={`min-h-[40px] rounded-lg px-3.5 py-2 text-xs font-black transition ${
                      !interactiveOnly && activeSemester === sem
                        ? 'bg-sky-500 text-white shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {sem === 1 ? '上學期' : '下學期'}
                  </button>
                ))}
              </div>
              {!effectiveSimpleHome && (
                <>
                  <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-900">
                    115 學年度國小課綱進度（非出版社官方教材）· 共 {gradeSubjectsCount} 科
                  </span>
                <button
                  type="button"
                  disabled={offlineCaching}
                  onClick={onCacheOfflineGrade}
                  className={`inline-flex min-h-[40px] items-center gap-1 rounded-full border px-3.5 py-2 text-xs font-black transition ${
                    isOfflineCached
                      ? 'border-emerald-300 bg-emerald-50 text-emerald-800'
                      : 'border-sky-200 bg-sky-50 text-sky-800 hover:bg-sky-100'
                  }`}
                  title="預先下載本年級上下學期全部題庫與微課程至瀏覽器離線快取"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>
                    {offlineCaching
                      ? '下載離線教材中...'
                      : isOfflineCached
                        ? `✓ ${activeGrade} 年級教材已離線快取`
                        : `下載 ${activeGrade} 年級離線教材`}
                  </span>
                  </button>
                </>
              )}
            </>
          )}
        </div>
      </div>

      {viewMode === 'classic' ? (
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              playTap();
              onUpdateMapFilter({ selectedSubject: 'all' });
            }}
            className={`min-h-[40px] rounded-xl px-3.5 py-2 text-xs font-black transition ${
              classicSubjectFilter === 'all'
                ? 'bg-slate-800 text-white shadow-xs'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            全部科目 ({classicStages.length})
          </button>
          {classicSubjectOrder.map((subjectId) => {
            const meta = SUBJECT_META[subjectId];
            const Icon = meta.icon;
            const isSelected = classicSubjectFilter === subjectId;
            const count = classicStages.filter(
              (s) => s.subjectId === subjectId,
            ).length;
            return (
              <button
                key={subjectId}
                type="button"
                onClick={() => {
                  playTap();
                  onUpdateMapFilter({ selectedSubject: subjectId });
                }}
                className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-black transition ${
                  isSelected
                    ? `${meta.iconBgClass} text-white shadow-xs`
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>
                  {meta.shortName} ({count})
                </span>
              </button>
            );
          })}
        </div>
      ) : (
        <div className="space-y-3 border-t border-slate-100 pt-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="mr-1 text-xs font-black text-slate-400">
              年級：
            </span>
            {GRADES.map((grade) => (
              <button
                key={grade}
                type="button"
                onClick={() => {
                  playTap();
                  onUpdateMapFilter({ selectedGrade: grade });
                }}
                className={`min-h-[40px] rounded-xl px-3.5 py-2 text-xs font-black transition ${
                  activeGrade === grade
                    ? 'bg-slate-800 text-white shadow-xs'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {GRADE_LABELS[grade]}
              </button>
            ))}
          </div>
          <p className="text-xs font-medium text-slate-500">
            目前單元順序依 115 學年對應版本編排，若學校版本不同，可直接依單元名稱挑選對應關卡。
          </p>

          {onUpdatePreferences &&
            activeGrade <= 2 &&
            !lowerGradeNudgeDismissed &&
            (!focusMode ||
              speechRateMode !== 'slow' ||
              !autoReadQuestion) && (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-indigo-200 bg-indigo-50 px-4 py-3 text-xs font-bold text-indigo-900">
                <span>
                  ✨ 低年級貼心建議：開啟「專注模式」＋「慢速／自動朗讀」，能減少畫面干擾、聽得更清楚喔！
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      playTap();
                      onUpdatePreferences({
                        focusMode: true,
                        speechRateMode: 'slow',
                        autoReadQuestion: true,
                        lowerGradeNudgeDismissed: true,
                      });
                    }}
                    className="min-h-[40px] rounded-xl bg-indigo-600 px-3.5 py-2 font-black text-white shadow-2xs hover:bg-indigo-500"
                  >
                    一鍵開啟
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      playTap();
                      onUpdatePreferences({
                        lowerGradeNudgeDismissed: true,
                      });
                    }}
                    className="min-h-[40px] rounded-xl bg-white px-3.5 py-2 font-bold text-indigo-700 hover:bg-indigo-100"
                  >
                    先不用
                  </button>
                </div>
              </div>
            )}

          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="mr-1 text-xs font-black text-slate-400">
                核心主科：
              </span>
              {coreGradeSubjects.map(renderSubjectButton)}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span className="mr-1 text-xs font-black text-slate-400">
                藝能與本土語：
              </span>
              {extendedGradeSubjects.map(renderSubjectButton)}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
