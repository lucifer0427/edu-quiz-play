import {
  Headphones,
  Lightbulb,
  PenTool,
  RefreshCw,
  Shuffle,
  Volume2,
} from 'lucide-react';
import type { Question, Stage, WorkedExampleData } from '../../types/quiz';
import { shouldShowScratchpadForQuestion } from '../../utils/questionUtils';
import { playTap } from '../../utils/sound';
import { shouldSuppressZhuyinForQuestion } from '../../utils/zhuyinRuby';
import { MathScratchpad, type ScratchpadLayout } from '../MathScratchpad';
import { QuestionVisual } from '../QuestionVisual';
import { RubyText } from '../RubyText';
import { WorkedExampleSplit } from '../WorkedExampleSplit';
import { BattleFeedbackPanel } from './BattleFeedbackPanel';
import { BattleNumericKeypad } from './BattleNumericKeypad';
import { OPTION_COLORS, OPTION_LABELS } from './battleTypes';

interface BattleQuestionCardProps {
  stageSubjectId: Stage['subjectId'];
  stageGrade?: number;
  currentQuestion: Question;
  currentIndex: number;
  queueLength: number;
  isRetry: boolean;
  isLowerGrade: boolean;
  hasInterleavedQuestions: boolean;
  activeScaffold: WorkedExampleData | null;
  onDismissScaffold: () => void;
  effectiveShowZhuyin: boolean;
  focusMode: boolean;
  speechSlowMode: boolean;
  autoReadQuestion: boolean;
  canPlayQuestionAudio: boolean;
  isLocalLang: boolean;
  onSpeakPrompt: () => void;
  onSpeakListeningPrompt: () => void;
  onToggleSpeechSlow?: () => void;
  onToggleAutoRead?: () => void;
  scratchpadOpen: boolean;
  scratchpadLayout?: ScratchpadLayout;
  onScratchpadLayoutChange?: (next: ScratchpadLayout) => void;
  onToggleScratchpad: () => void;
  numericFillMode: boolean;
  isNumericFillActive: boolean;
  numericInput: string;
  onToggleNumericFill: () => void;
  onNumericInputChange: (updater: (prev: string) => string) => void;
  onSubmitNumericInput: () => void;
  listeningMode: boolean;
  listeningRevealed: boolean;
  onToggleListeningMode: () => void;
  onRevealListening: () => void;
  manualEliminatedIndices: number[];
  manualEliminatedSet: Set<number>;
  onEliminateOptions: () => void;
  hintLevel: 0 | 1 | 2 | 3;
  hintLevels: [string, string, string] | null;
  isStubbornQuestion?: boolean;
  isVariantQuestion?: boolean;
  retry24hScheduled?: boolean;
  onScheduleRetry24h?: (question: Question) => void;
  onRevealNextHint: () => void;
  visibleOptionEntries: Array<{ option: string; origIndex: number }>;
  selectedOption: number | null;
  isAnswered: boolean;
  isAnswerCorrect: boolean;
  combo: number;
  hearts: number;
  allowHeartElimination: boolean;
  isNextLocked: boolean;
  readLockRemainingMs: number;
  onSelectOption: (optionIndex: number) => void;
  onOpenConceptDrawer: () => void;
  onNext: () => void;
}

export function BattleQuestionCard({
  stageSubjectId,
  stageGrade,
  currentQuestion,
  currentIndex,
  queueLength,
  isRetry,
  isLowerGrade,
  hasInterleavedQuestions,
  activeScaffold,
  onDismissScaffold,
  effectiveShowZhuyin,
  focusMode,
  speechSlowMode,
  autoReadQuestion,
  canPlayQuestionAudio,
  isLocalLang,
  onSpeakPrompt,
  onSpeakListeningPrompt,
  onToggleSpeechSlow,
  onToggleAutoRead,
  scratchpadOpen,
  scratchpadLayout = 'inline',
  onScratchpadLayoutChange,
  onToggleScratchpad,
  numericFillMode,
  isNumericFillActive,
  numericInput,
  onToggleNumericFill,
  onNumericInputChange,
  onSubmitNumericInput,
  listeningMode,
  listeningRevealed,
  onToggleListeningMode,
  onRevealListening,
  manualEliminatedIndices,
  manualEliminatedSet,
  onEliminateOptions,
  hintLevel,
  hintLevels,
  isStubbornQuestion = false,
  isVariantQuestion = false,
  retry24hScheduled = false,
  onScheduleRetry24h,
  onRevealNextHint,
  visibleOptionEntries,
  selectedOption,
  isAnswered,
  isAnswerCorrect,
  combo,
  hearts,
  allowHeartElimination,
  isNextLocked,
  readLockRemainingMs,
  onSelectOption,
  onOpenConceptDrawer,
  onNext,
}: BattleQuestionCardProps) {
  const suppressZhuyin = shouldSuppressZhuyinForQuestion(currentQuestion);
  const isMathQuestion =
    stageSubjectId === 'math' || currentQuestion.subjectId === 'math';
  const canShowScratchpad = shouldShowScratchpadForQuestion(
    stageSubjectId,
    currentQuestion,
  );
  const isNumericOption = /^-?\d+(?:\.\d+)?$/.test(
    currentQuestion.options[currentQuestion.answerIndex]?.trim() ?? '',
  );
  const isHakkaQuestion =
    stageSubjectId === 'hakka' || currentQuestion.subjectId === 'hakka';
  const isLowerGradeReadBtn =
    typeof stageGrade === 'number' &&
    stageGrade <= 2 &&
    !(isLocalLang && !currentQuestion.audioUrl);

  return (
    <section className="rounded-3xl border-2 border-amber-200 bg-white p-5 shadow-sm sm:p-6">
      {activeScaffold && !isAnswered && (
        <div className="mb-4">
          <WorkedExampleSplit
            compact
            data={activeScaffold}
            title="🧭 連錯 2 題降階鷹架：先對比正確步驟與常見陷阱，再挑戰這題！"
            onDismiss={onDismissScaffold}
          />
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2">
        {isVariantQuestion && (
          <div className="mb-3 inline-flex items-center gap-1.5 rounded-full border border-fuchsia-300 bg-fuchsia-50 px-3 py-1 text-xs font-black text-fuchsia-900">
            <Shuffle className="h-3.5 w-3.5" />
            <span>🔄 同觀念變體挑戰（防止背答案）</span>
          </div>
        )}
        {isRetry && (
          <div className="mb-3 inline-flex items-center gap-1.5 rounded-full border border-teal-300 bg-teal-50 px-3 py-1 text-xs font-black text-teal-800">
            <RefreshCw className="h-3.5 w-3.5" />
            <span>🔁 即時修復重測（不扣愛心，再想一次就能記牢！）</span>
          </div>
        )}

        {hasInterleavedQuestions &&
          currentQuestion.interleavingOriginTag === 'PREVIOUS_UNIT_REVIEW' && (
            <div className="mb-3 inline-flex items-center gap-1.5 rounded-full border border-indigo-200 bg-indigo-50 px-3 py-1 text-xs font-black text-indigo-800">
              <Shuffle className="h-3.5 w-3.5" />
              <span>
                🔀 前單元交錯複習
                {currentQuestion.interleavingSourceUnit
                  ? `（${currentQuestion.interleavingSourceUnit}）`
                  : ''}
              </span>
            </div>
          )}

        {hasInterleavedQuestions &&
          currentQuestion.interleavingOriginTag === 'CURRENT_UNIT' && (
            <div className="mb-3 inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-black text-emerald-800">
              <span>🎯 本單元主線</span>
            </div>
          )}
      </div>

      <div className="flex flex-col gap-3">
        {listeningMode &&
        (stageSubjectId === 'english' ||
          currentQuestion.subjectId === 'english') &&
        !isAnswered &&
        !listeningRevealed ? (
          <div className="flex flex-1 flex-col items-start gap-2 rounded-2xl border-2 border-violet-200 bg-violet-50/70 p-4">
            <div className="flex items-center gap-2 text-sm font-black text-violet-900">
              <Headphones className="h-5 w-5 text-violet-600" />
              <span>🎧 英語聽力挑戰中：先仔細聽發音，選出正確答案！</span>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={onSpeakListeningPrompt}
                className="rounded-xl bg-violet-600 px-3.5 py-1.5 text-xs font-black text-white hover:bg-violet-500"
              >
                🔊 再聽一次
              </button>
              <button
                type="button"
                onClick={() => {
                  playTap();
                  onRevealListening();
                }}
                className="rounded-xl border border-violet-300 bg-white px-3 py-1.5 text-xs font-bold text-violet-700 hover:bg-violet-100"
              >
                偷看題目文字
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-2">
            <h2
              className={`text-xl font-black text-slate-800 sm:text-2xl ${
                effectiveShowZhuyin && !suppressZhuyin
                  ? 'leading-[2.15]'
                  : 'leading-snug'
              }`}
            >
              <RubyText
                text={currentQuestion.prompt}
                enabled={effectiveShowZhuyin && !suppressZhuyin}
              />
            </h2>
            {effectiveShowZhuyin && suppressZhuyin && (
              <p className="inline-flex rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-xs font-bold text-amber-900">
                本題測驗讀音，已自動暫停注音標註
              </p>
            )}
          </div>
        )}

        <div className="flex max-w-full flex-wrap items-center gap-2">
          {canShowScratchpad && (
            <button
              type="button"
              onClick={() => {
                playTap();
                onToggleScratchpad();
              }}
              aria-pressed={scratchpadOpen}
              className={`inline-flex min-h-[44px] items-center gap-1 rounded-xl border px-3 py-2 text-xs font-black transition ${
                scratchpadOpen
                  ? 'border-sky-400 bg-sky-100 text-sky-900'
                  : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-sky-50'
              }`}
              title="開啟／收合計算草稿板"
            >
              <PenTool className="h-3.5 w-3.5" />
              <span>{scratchpadOpen ? '收合草稿板' : '計算草稿板'}</span>
            </button>
          )}
          {isMathQuestion && isNumericOption && (
            <button
              type="button"
              onClick={() => {
                playTap();
                onToggleNumericFill();
              }}
              aria-pressed={numericFillMode}
              className={`inline-flex min-h-[44px] items-center gap-1 rounded-xl border px-2.5 py-2 text-xs font-black transition ${
                numericFillMode
                  ? 'border-amber-400 bg-amber-100 text-amber-900'
                  : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-amber-50'
              }`}
              title="隱藏選項，改用數字鍵盤直接填答"
            >
              <span>🔢 {numericFillMode ? '直填挑戰中' : '直填挑戰'}</span>
            </button>
          )}

          {canPlayQuestionAudio &&
            (stageSubjectId === 'english' ||
              currentQuestion.subjectId === 'english' ||
              Boolean(currentQuestion.audioUrl)) && (
              <button
                type="button"
                onClick={() => {
                  playTap();
                  onToggleListeningMode();
                }}
                aria-pressed={listeningMode}
                className={`inline-flex items-center gap-1 rounded-xl border px-2.5 py-2 text-xs font-black transition ${
                  listeningMode
                    ? 'border-violet-400 bg-violet-100 text-violet-900'
                    : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-violet-50'
                }`}
                title="切換聽力測驗模式（隱藏文字只聽發音）"
              >
                <Headphones className="h-3.5 w-3.5" />
                <span>{listeningMode ? '聽力模式中' : '聽力模式'}</span>
              </button>
            )}

          {canPlayQuestionAudio && (
            <>
              <button
                type="button"
                onClick={onSpeakPrompt}
                className={
                  isLowerGradeReadBtn
                    ? 'inline-flex min-h-[48px] items-center gap-2 rounded-xl border border-violet-500 bg-violet-600 px-4 py-2.5 text-sm font-black text-white shadow-sm hover:bg-violet-700'
                    : 'inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-violet-200 bg-violet-50 px-3 py-2 text-xs font-black text-violet-700 hover:bg-violet-100'
                }
                title={
                  isLocalLang
                    ? '目前為華語朗讀題意，本土語發音請搭配課本或音檔練習'
                    : '念出題目'
                }
              >
                <Volume2 className="h-4 w-4" />
                <span>
                  {isLocalLang && !currentQuestion.audioUrl
                    ? '華語讀題（非母語原音）'
                    : isLowerGradeReadBtn
                      ? '朗讀給我聽'
                      : '朗讀'}
                </span>
              </button>
              {isLocalLang && !currentQuestion.audioUrl && (
                <div
                  role="note"
                  className="w-full rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-xs font-bold text-amber-900"
                >
                  ⚠️ 目前瀏覽器無原生
                  {isHakkaQuestion ? '客語' : '閩南語'}
                  語音引擎，已關閉自動朗讀以免干擾母語記憶；朗讀鈕僅以「華語」念讀題幹輔助理解，可搭配課本標音或教育部臺灣
                  {isHakkaQuestion ? '客語' : '台語'}
                  常用詞辭典發音練習。
                </div>
              )}
              {onToggleSpeechSlow && (
                <button
                  type="button"
                  onClick={() => {
                    playTap();
                    onToggleSpeechSlow();
                  }}
                  aria-pressed={speechSlowMode}
                  className={`rounded-xl border px-2.5 py-2 text-xs font-black transition ${
                    speechSlowMode
                      ? 'border-violet-300 bg-violet-100 text-violet-800'
                      : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100'
                  }`}
                  title="切換朗讀語速"
                >
                  {speechSlowMode ? '慢速' : '標準語速'}
                </button>
              )}
              {onToggleAutoRead && (() => {
                const localAudioOnly = isLocalLang && !currentQuestion.audioUrl;
                return (
                  <button
                    type="button"
                    onClick={() => {
                      playTap();
                      onToggleAutoRead();
                    }}
                    aria-pressed={autoReadQuestion}
                    className={`min-h-[44px] rounded-xl border px-2.5 py-2 text-xs font-black transition ${
                      localAudioOnly
                        ? 'border-amber-300 bg-amber-50 text-amber-900 hover:bg-amber-100'
                        : autoReadQuestion
                          ? 'border-emerald-300 bg-emerald-100 text-emerald-800'
                          : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100'
                    }`}
                    title={
                      localAudioOnly
                        ? '本題為母語題且無原生語音，已暫停自動朗讀（點擊可切換其他科自動朗讀設定）'
                        : '切換進題自動朗讀'
                    }
                  >
                    {localAudioOnly
                      ? `本題暫停（他科：${autoReadQuestion ? '開' : '關'}）`
                      : autoReadQuestion
                        ? '自動朗讀中'
                        : '自動朗讀'}
                  </button>
                );
              })()}
            </>
          )}

          {!isAnswered && !isNumericFillActive && (
            <button
              type="button"
              disabled={manualEliminatedIndices.length > 0}
              onClick={onEliminateOptions}
              className={`min-h-[40px] rounded-xl border px-2.5 py-2 text-xs font-black transition ${
                manualEliminatedIndices.length > 0
                  ? 'cursor-default border-slate-200 bg-slate-100 text-slate-400'
                  : 'border-sky-200 bg-sky-50 text-sky-800 hover:bg-sky-100'
              }`}
              title={isLowerGrade ? '排除 1 個錯誤選項' : '排除 2 個錯誤選項'}
            >
              {manualEliminatedIndices.length > 0
                ? isLowerGrade
                  ? '已刪去 1 項'
                  : '已 50/50'
                : isLowerGrade
                  ? '刪去 1 個干擾項'
                  : '50/50 減壓'}
            </button>
          )}

          {!isAnswered && hintLevels && (
            <button
              type="button"
              disabled={hintLevel >= 3}
              onClick={onRevealNextHint}
              className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-black transition ${
                hintLevel >= 3
                  ? 'cursor-default border-amber-200 bg-amber-100/60 text-amber-700'
                  : 'border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100'
              }`}
            >
              <Lightbulb className="h-4 w-4" />
              <span>
                {hintLevel === 0
                  ? '免費提示 (剩 3 次)'
                  : hintLevel === 1
                    ? '再提示 (剩 2 次)'
                    : hintLevel === 2
                      ? '第一步 (剩 1 次)'
                      : '已全開 (3/3)'}
              </span>
            </button>
          )}
        </div>
      </div>

      {currentQuestion.passage && (
        <div className="mt-3 whitespace-pre-line rounded-2xl border border-sky-200 bg-sky-50/70 p-4 text-sm leading-relaxed font-medium text-slate-800">
          <div className="mb-1 text-xs font-black text-sky-800">
            📖 閱讀材料／情境資料
          </div>
          <RubyText
            text={currentQuestion.passage}
            enabled={effectiveShowZhuyin && !suppressZhuyin}
          />
        </div>
      )}

      <QuestionVisual question={currentQuestion} />

      {scratchpadOpen && canShowScratchpad && scratchpadLayout !== 'split' && (
        <MathScratchpad
          questionKey={`${currentQuestion.id}-${currentIndex}`}
          layout={scratchpadLayout}
          onLayoutChange={onScratchpadLayoutChange}
          onClose={onToggleScratchpad}
        />
      )}

      <div
        className={
          scratchpadOpen && canShowScratchpad && scratchpadLayout === 'split'
            ? 'mt-3 grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(290px,360px)] lg:items-start'
            : ''
        }
      >
        <div className="min-w-0">
          {hintLevel > 0 && hintLevels && !isAnswered && (
            <div className="mt-3 space-y-2">
              <div className="flex flex-wrap items-center gap-2 text-xs font-bold text-slate-500">
                <span>💡 免費漸進提示（不扣金幣、不扣愛心，可依序開啟最多 3 層）</span>
                {isStubbornQuestion && (
                  <span className="rounded-full border border-amber-300 bg-amber-100 px-2 py-0.5 text-xs font-black text-amber-900">
                    🧭 頑固錯題階梯引導：已自動開啟觀念錨點
                  </span>
                )}
              </div>
              {hintLevels.slice(0, hintLevel).map((hintText, levelIdx) => (
                <div
                  key={levelIdx}
                  className={`${focusMode ? '' : 'animate-pop-in '}rounded-2xl border px-4 py-2.5 text-sm font-bold ${
                    levelIdx === 0
                      ? 'border-sky-200 bg-sky-50 text-sky-900'
                      : levelIdx === 1
                        ? 'border-amber-200 bg-amber-50 text-amber-900'
                        : 'border-emerald-200 bg-emerald-50 text-emerald-900'
                  }`}
                >
                  {hintText}
                </div>
              ))}
              {hintLevel >= 2 && manualEliminatedIndices.length > 0 && (
                <div className="text-xs font-bold text-amber-800">
                  {isMathQuestion
                    ? `已協助淡化 ${manualEliminatedIndices.length} 個干擾選項，請再確認單位與題幹關鍵詞！`
                    : `已協助淡化 ${manualEliminatedIndices.length} 個干擾選項，請再對照題幹關鍵詞與選項條件！`}
                </div>
              )}
            </div>
          )}

          {numericFillMode && !isAnswered && isMathQuestion && isNumericOption ? (
            <BattleNumericKeypad
              numericInput={numericInput}
              onNumericInputChange={onNumericInputChange}
              onSubmitNumericInput={onSubmitNumericInput}
            />
          ) : (
            <div className="mt-5 grid gap-3 sm:grid-cols-2">
              {visibleOptionEntries.map(({ option, origIndex }, visIdx) => {
                const isEliminated = manualEliminatedSet.has(origIndex);
                const isThisSelected = selectedOption === origIndex;
                const isCorrectOption = origIndex === currentQuestion.answerIndex;

                let buttonStyle = OPTION_COLORS[visIdx % OPTION_COLORS.length];
                if (isEliminated && !isAnswered) {
                  buttonStyle =
                    'cursor-not-allowed border-slate-200 bg-slate-100 text-slate-400 opacity-40 line-through';
                } else if (isAnswered) {
                  if (isCorrectOption) {
                    buttonStyle =
                      'bg-emerald-500 border-emerald-600 text-white shadow-[0_4px_0_#047857]';
                  } else if (isThisSelected) {
                    buttonStyle =
                      'bg-rose-500 border-rose-600 text-white shadow-[0_4px_0_#be123c]';
                  } else {
                    buttonStyle =
                      'bg-slate-100 border-slate-200 text-slate-400 opacity-75';
                  }
                }

                return (
                  <button
                    key={origIndex}
                    type="button"
                    disabled={isAnswered || isEliminated}
                    onClick={() => onSelectOption(origIndex)}
                    className={`btn-3d flex items-center gap-3 rounded-2xl border-2 px-4 py-4 text-left text-base font-black transition sm:text-lg ${buttonStyle}`}
                  >
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-white/80 text-sm font-black text-slate-800">
                      {OPTION_LABELS[visIdx]}
                    </span>
                    <span className="flex-1">
                      <RubyText
                        text={option}
                        enabled={effectiveShowZhuyin && !suppressZhuyin}
                      />
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {scratchpadOpen && canShowScratchpad && scratchpadLayout === 'split' && (
          <MathScratchpad
            questionKey={`${currentQuestion.id}-${currentIndex}`}
            layout="split"
            onLayoutChange={onScratchpadLayoutChange}
            onClose={onToggleScratchpad}
          />
        )}
      </div>

      {isAnswered && (
        <BattleFeedbackPanel
          stageSubjectId={stageSubjectId}
          stageGrade={stageGrade}
          currentQuestion={currentQuestion}
          isRetry={isRetry}
          isAnswerCorrect={isAnswerCorrect}
          selectedOption={selectedOption}
          combo={combo}
          hearts={hearts}
          allowHeartElimination={allowHeartElimination}
          currentIndex={currentIndex}
          queueLength={queueLength}
          focusMode={focusMode}
          speechSlowMode={speechSlowMode}
          canPlayQuestionAudio={canPlayQuestionAudio}
          isNextLocked={isNextLocked}
          readLockRemainingMs={readLockRemainingMs}
          isStubbornQuestion={isStubbornQuestion}
          retry24hScheduled={retry24hScheduled}
          onScheduleRetry24h={onScheduleRetry24h}
          onOpenConceptDrawer={onOpenConceptDrawer}
          onNext={onNext}
        />
      )}
    </section>
  );
}
