import { Archive, BookOpen, Flame, Trash2, Volume2 } from 'lucide-react';
import { SUBJECT_META } from '../../data/subjects';
import type { Grade, PlayerProgress, WrongReasonTag } from '../../types/quiz';
import { resolvePreAnswerSpeech } from '../../utils/questionUtils';
import { playTap } from '../../utils/sound';
import { speakText } from '../../utils/speech';
import { QuestionVisual } from '../QuestionVisual';
import {
  REASON_TAGS,
  type WrongBookProps,
  type WrongQuestionItem,
} from './wrongBookTypes';

interface WrongQuestionCardProps {
  item: WrongQuestionItem;
  index: number;
  speechAvailable: boolean;
  isRevealed: boolean;
  selectedGrade?: Grade;
  speechRateMode?: PlayerProgress['speechRateMode'];
  onToggleReveal: (id: string) => void;
  onRemoveWrongId: (questionId: string) => void;
  onSetWrongReasonTag?: (
    questionId: string,
    tag: WrongReasonTag | undefined,
  ) => void;
  onOpenLessonForQuestion?: WrongBookProps['onOpenLessonForQuestion'];
  onOpenStudyGuideForQuestion?: WrongBookProps['onOpenStudyGuideForQuestion'];
}

export function WrongQuestionCard({
  item,
  index,
  speechAvailable,
  isRevealed,
  selectedGrade,
  speechRateMode,
  onToggleReveal,
  onRemoveWrongId,
  onSetWrongReasonTag,
  onOpenLessonForQuestion,
  onOpenStudyGuideForQuestion,
}: WrongQuestionCardProps) {
  const { question: q, subjectId, stageTitle, isDue, isMastered, mastery } =
    item;
  const meta = SUBJECT_META[subjectId];

  return (
    <div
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
        {(item.duplicateCount ?? 1) > 1 && (
          <span
            className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-bold text-indigo-700"
            title="系統已自動合併相同題幹的重複紀錄，原紀錄仍安全保存"
          >
            已合併 {item.duplicateCount} 筆同題
          </span>
        )}
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-start gap-2.5">
          <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-rose-100 text-xs font-black text-rose-700">
            {index + 1}
          </span>
          <h3 className="text-lg font-black text-slate-800">{q.prompt}</h3>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-1.5">
          {onOpenStudyGuideForQuestion && subjectId !== 'custom' && (
            <button
              type="button"
              onClick={() => {
                playTap();
                onOpenStudyGuideForQuestion(
                  subjectId,
                  stageTitle,
                  item.sourceGrade,
                  item.sourceSemester,
                  item.sourceStageId,
                  q.tags,
                );
              }}
              className="inline-flex min-h-[40px] items-center gap-1 rounded-xl border border-amber-200 bg-amber-50 px-2.5 py-1.5 text-xs font-black text-amber-900 hover:bg-amber-100"
              title="開啟本單元重點整理並高亮對應規則"
            >
              <BookOpen className="h-3.5 w-3.5" />
              <span>單元重點</span>
            </button>
          )}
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
          {(speechAvailable || Boolean(q.audioUrl)) &&
            (() => {
              const isLocalLang =
                subjectId === 'hakka' || subjectId === 'minnan';
              const isMandarinFallback = isLocalLang && !q.audioUrl;
              return (
                <button
                  type="button"
                  onClick={() => {
                    const preSpeech = resolvePreAnswerSpeech(q, subjectId);
                    const itemGrade = item.sourceGrade ?? selectedGrade ?? 5;
                    const slowMode =
                      speechRateMode === 'slow' || itemGrade <= 2;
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
          <div className="mb-1 text-xs font-black text-sky-800">
            📖 閱讀材料／情境資料
          </div>
          {q.passage}
        </div>
      )}

      <QuestionVisual question={q} />

      <div className="mt-3 grid gap-2 sm:grid-cols-2">
        {q.options.map((opt, oIdx) => {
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
          onClick={() => onToggleReveal(q.id)}
          aria-expanded={isRevealed}
          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2 text-xs font-black text-amber-800 transition hover:bg-amber-100"
        >
          {isRevealed ? '🙈 隱藏答案與解析' : '👀 查看答案與解析'}
        </button>
      </div>

      {isRevealed && (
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
                        const itemGrade = item.sourceGrade ?? selectedGrade ?? 5;
                        const slowMode =
                          speechRateMode === 'slow' || itemGrade <= 2;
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
          <span className="text-xs font-bold text-slate-500">錯因備忘：</span>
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
}
