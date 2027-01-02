import { BookOpen, Clock, ExternalLink, Volume2 } from 'lucide-react';
import { getPostAnswerSpeech } from '../../hooks/useQuestionAudio';
import type { Question, Stage } from '../../types/quiz';
import { speakText } from '../../utils/speech';
import { ShadowReadRecorder } from './ShadowReadRecorder';

interface BattleFeedbackPanelProps {
  stageSubjectId: Stage['subjectId'];
  stageGrade?: number;
  currentQuestion: Question;
  isRetry: boolean;
  isAnswerCorrect: boolean;
  selectedOption: number | null;
  combo: number;
  hearts: number;
  allowHeartElimination: boolean;
  currentIndex: number;
  queueLength: number;
  focusMode: boolean;
  speechSlowMode: boolean;
  canPlayQuestionAudio: boolean;
  isNextLocked: boolean;
  readLockRemainingMs: number;
  isStubbornQuestion?: boolean;
  retry24hScheduled?: boolean;
  onScheduleRetry24h?: (question: Question) => void;
  onOpenConceptDrawer: () => void;
  onNext: () => void;
}

function resolveSafePapermorphUrl(slug?: string): string | null {
  if (!slug) return null;
  const cleaned = slug.trim().replace(/^\/+/, '');
  if (!/^[a-z0-9][a-z0-9/_-]*$/i.test(cleaned) || cleaned.includes('..')) {
    return null;
  }
  const base = import.meta.env.BASE_URL || '/';
  const normalized = cleaned.startsWith('papermorph/')
    ? cleaned
    : `papermorph/${cleaned}`;
  const suffix = normalized.endsWith('.html') ? normalized : `${normalized}/index.html`;
  return `${base}${suffix}`;
}

export function BattleFeedbackPanel({
  stageSubjectId,
  stageGrade,
  currentQuestion,
  isRetry,
  isAnswerCorrect,
  selectedOption,
  combo,
  hearts,
  allowHeartElimination,
  currentIndex,
  queueLength,
  focusMode,
  speechSlowMode,
  canPlayQuestionAudio,
  isNextLocked,
  readLockRemainingMs,
  isStubbornQuestion = false,
  retry24hScheduled = false,
  onScheduleRetry24h,
  onOpenConceptDrawer,
  onNext,
}: BattleFeedbackPanelProps) {
  const isLocalLangStage =
    stageSubjectId === 'hakka' || stageSubjectId === 'minnan';
  const demoAudioUrl =
    currentQuestion.audioUrl || currentQuestion.answerAudioUrl;
  const papermorphUrl = resolveSafePapermorphUrl(
    currentQuestion.hints?.papermorphSlug,
  );

  const renderAudioControl = () => {
    if (isLocalLangStage && demoAudioUrl) {
      return (
        <button
          type="button"
          onClick={() =>
            speakText(
              currentQuestion.answerSpeechText || currentQuestion.explanation,
              isLocalLangStage
                ? 'zh-TW'
                : currentQuestion.speechLang || 'zh-TW',
              {
                grade: stageGrade,
                slowMode: speechSlowMode,
                audioUrl: demoAudioUrl,
              },
            )
          }
          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-violet-300 bg-white px-3 py-1.5 text-xs font-black text-violet-800 shadow-2xs hover:bg-violet-50"
        >
          <Volume2 className="h-3.5 w-3.5" />
          <span>
            {currentQuestion.audioUrl
              ? '🔊 聽教育部真人原音'
              : '🔊 聽單詞原音示範'}
          </span>
        </button>
      );
    }
    if (isLocalLangStage && !demoAudioUrl) {
      const promptTermMatch = String(currentQuestion.prompt ?? '').match(
        /「([^」]{1,12})」/,
      );
      const rawPromptTerm = promptTermMatch
        ? promptTermMatch[1].replace(/（[^）]*）|\([^)]*\)/g, '').trim()
        : '';
      const answerCandidate = String(
        currentQuestion.options[currentQuestion.answerIndex] ?? '',
      ).trim();
      const validCjkTerm = (val: string) =>
        val.length >= 1 &&
        val.length <= 8 &&
        /^[\u3400-\u9fff\u{20000}-\u{2ffff}]+$/u.test(val);
      const lookupTerm = validCjkTerm(rawPromptTerm)
        ? rawPromptTerm
        : validCjkTerm(answerCandidate)
          ? answerCandidate
          : null;
      const dictUrl =
        stageSubjectId === 'hakka'
          ? lookupTerm
            ? `https://hakka.dict.edu.tw/hakkadict/search.html?keyword=${encodeURIComponent(lookupTerm)}`
            : 'https://hakka.dict.edu.tw/'
          : lookupTerm
            ? `https://sutian.moe.edu.tw/zh-hant/tshiau/?lui=tai_su&tsha=${encodeURIComponent(lookupTerm)}`
            : 'https://sutian.moe.edu.tw/';
      const dictLabel =
        stageSubjectId === 'hakka'
          ? lookupTerm
            ? `📖 查「${lookupTerm}」教育部客語辭典發音`
            : '📖 查教育部客語辭典發音'
          : lookupTerm
            ? `📖 查「${lookupTerm}」教育部臺語辭典發音`
            : '📖 查教育部臺語辭典發音';
      return (
        <a
          href={dictUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-amber-300 bg-white px-3 py-1.5 text-xs font-black text-amber-800 shadow-2xs hover:bg-amber-50"
        >
          <span>{dictLabel}</span>
        </a>
      );
    }
    if (!canPlayQuestionAudio) return null;
    const postSpeech = getPostAnswerSpeech(currentQuestion, stageSubjectId);
    if (!postSpeech) return null;
    return (
      <button
        type="button"
        onClick={() =>
          speakText(postSpeech.text, postSpeech.lang, {
            grade: stageGrade,
            slowMode: speechSlowMode,
            audioUrl: demoAudioUrl,
          })
        }
        className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-violet-300 bg-white px-3 py-1.5 text-xs font-black text-violet-800 shadow-2xs hover:bg-violet-50"
      >
        <Volume2 className="h-3.5 w-3.5" />
        <span>🔊 聽示範發音</span>
      </button>
    );
  };

  return (
    <div
      className={`${focusMode ? '' : 'animate-pop-in '}mt-5 rounded-2xl border-2 p-4 ${
        isAnswerCorrect
          ? 'border-emerald-300 bg-emerald-50'
          : 'border-rose-300 bg-rose-50'
      }`}
    >
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div className="min-w-0 flex-1 space-y-1">
          <div
            className={`flex items-center gap-1.5 text-base font-black ${
              isAnswerCorrect ? 'text-emerald-800' : 'text-rose-800'
            }`}
          >
            <span aria-hidden="true">{isAnswerCorrect ? '✓' : '△'}</span>
            <span>
              {isAnswerCorrect
                ? isRetry
                  ? '太棒了！你成功修復這題的觀念囉！'
                  : combo >= 3
                    ? `太神啦！${combo} 連擊大爆擊！`
                    : '答對了！漂亮的一擊！'
                : isRetry
                  ? '差一點！先記進怪獸圖鑑，之後我們再慢慢練熟：'
                  : hearts > 0
                    ? '差一點！看看解析就懂了，這題等一下還會再出現一次喔！'
                    : '差一點！先休息一下深呼吸，看看小老師解析就會了：'}
            </span>
          </div>
          {!isAnswerCorrect && selectedOption !== null && (
            <div className="mb-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-bold text-amber-950">
              {currentQuestion.distractorNotes?.[selectedOption as 0 | 1 | 2 | 3] ? (
                <>
                  🎯 針對你選的「{currentQuestion.options[selectedOption]}」：
                  {currentQuestion.distractorNotes[selectedOption as 0 | 1 | 2 | 3]}
                </>
              ) : (
                <>
                  🎯 你剛選了「{currentQuestion.options[selectedOption]}」，
                  {currentQuestion.hint
                    ? `提示一下：${currentQuestion.hint}`
                    : `再對照一下題目關鍵詞與正確答案「${currentQuestion.options[currentQuestion.answerIndex]}」的差別喔！`}
                </>
              )}
            </div>
          )}
          <p className="text-sm leading-relaxed font-medium text-slate-700">
            {currentQuestion.explanation}
          </p>
          {!isAnswerCorrect && !focusMode && (
            <p className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-amber-100/90 px-3 py-1 text-xs font-black text-amber-900">
              <span aria-hidden="true">🌫️</span>
              <span>迷霧小怪逃進記憶樹森林了！到懸賞公告討伐可領 +15 金幣</span>
            </p>
          )}
          <div className="mt-2 flex flex-wrap items-center gap-2">
            {renderAudioControl()}
            {!isAnswerCorrect && stageSubjectId !== 'custom' && (
              <button
                type="button"
                onClick={onOpenConceptDrawer}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-sky-300 bg-white px-3 py-1.5 text-xs font-black text-sky-800 shadow-2xs hover:bg-sky-50"
              >
                <BookOpen className="h-3.5 w-3.5" />
                <span>查看對應重點與圖解</span>
              </button>
            )}
            {!isAnswerCorrect && papermorphUrl && (
              <a
                href={papermorphUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-indigo-300 bg-white px-3 py-1.5 text-xs font-black text-indigo-800 shadow-2xs hover:bg-indigo-50"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                <span>看互動圖解</span>
              </a>
            )}
            {!isAnswerCorrect &&
              (isStubbornQuestion || isRetry) &&
              onScheduleRetry24h && (
                <button
                  type="button"
                  disabled={retry24hScheduled}
                  onClick={() => onScheduleRetry24h(currentQuestion)}
                  className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-black shadow-2xs transition ${
                    retry24hScheduled
                      ? 'cursor-default border-emerald-300 bg-emerald-100 text-emerald-900'
                      : 'border-amber-300 bg-white text-amber-900 hover:bg-amber-50'
                  }`}
                >
                  <Clock className="h-3.5 w-3.5" />
                  <span>
                    {retry24hScheduled ? '已排入 24 小時後重測' : '24 小時後重測'}
                  </span>
                </button>
              )}
          </div>
          {(stageSubjectId === 'english' ||
            currentQuestion.subjectId === 'english' ||
            isLocalLangStage) &&
            (Boolean(demoAudioUrl) || canPlayQuestionAudio) && (
              <ShadowReadRecorder
                questionId={currentQuestion.id}
                onPlayModel={() => {
                  const postSpeech = getPostAnswerSpeech(currentQuestion, stageSubjectId);
                  speakText(
                    currentQuestion.answerSpeechText ||
                      postSpeech?.text ||
                      currentQuestion.explanation,
                    isLocalLangStage
                      ? 'zh-TW'
                      : postSpeech?.lang || currentQuestion.speechLang || 'en-US',
                    {
                      grade: stageGrade,
                      slowMode: speechSlowMode,
                      audioUrl: demoAudioUrl,
                    },
                  );
                }}
              />
            )}
        </div>

        <button
          type="button"
          disabled={isNextLocked}
          onClick={onNext}
          className={`btn-3d min-h-[44px] w-full shrink-0 rounded-2xl px-6 py-3 text-base font-black transition sm:w-auto ${
            isNextLocked
              ? 'cursor-not-allowed bg-slate-200 text-slate-500 shadow-none'
              : 'bg-amber-400 text-slate-900 shadow-[0_4px_0_#d97706] hover:bg-amber-300'
          }`}
        >
          {isNextLocked
            ? `先讀解析 (${(readLockRemainingMs / 1000).toFixed(1)}s)`
            : (allowHeartElimination && hearts <= 0) ||
                currentIndex >= queueLength - 1
              ? '查看結算'
              : '下一題 →'}
        </button>
      </div>
    </div>
  );
}
