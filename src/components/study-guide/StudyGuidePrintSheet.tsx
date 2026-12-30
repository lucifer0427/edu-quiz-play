import { SUBJECT_META } from '../../data/subjects';
import type { UnitStudyGuide } from '../../types/studyNote';
import { ClozeText } from './blocks/ClozeText';

export type StudyGuidePrintMode = 'full' | 'blank';

interface StudyGuidePrintSheetProps {
  units: UnitStudyGuide[];
  printMode: StudyGuidePrintMode;
  includeAnswerKey: boolean;
  showZhuyin: boolean;
  scopeLabel?: string;
}

export function StudyGuidePrintSheet({
  units,
  printMode,
  includeAnswerKey,
  showZhuyin,
  scopeLabel,
}: StudyGuidePrintSheetProps) {
  if (units.length === 0) return null;

  const first = units[0];
  const subjLabel = SUBJECT_META[first.subjectId]?.shortName ?? first.subjectId;
  const isBlank = printMode === 'blank';

  const answerItems: Array<{ unitTitle: string; label: string; answer: string }> = [];
  if (isBlank && includeAnswerKey) {
    for (const u of units) {
      let qNum = 1;
      for (const segs of u.tldrBullets) {
        for (const s of segs) {
          if (s.cloze) {
            answerItems.push({
              unitTitle: u.title,
              label: `重點空格 ${qNum++}`,
              answer: s.text,
            });
          }
        }
      }
      for (const c of u.cards) {
        for (const s of c.segments ?? []) {
          if (s.cloze) {
            answerItems.push({
              unitTitle: u.title,
              label: `${c.title} #${qNum++}`,
              answer: s.text,
            });
          }
        }
        for (const row of c.tableRows ?? []) {
          for (const cell of row) {
            for (const s of cell) {
              if (s.cloze) {
                answerItems.push({
                  unitTitle: u.title,
                  label: `${c.title} #${qNum++}`,
                  answer: s.text,
                });
              }
            }
          }
        }
      }
    }
  }

  return (
    <div
      data-testid="study-guide-print-sheet"
      className="hidden print:block print:bg-white print:p-6 print:text-slate-900"
    >
      <header className="mb-5 border-b-2 border-slate-900 pb-3">
        <h1 className="text-xl font-black">
          知識大冒險 · {first.grade} 年級{first.semester === 1 ? '上' : '下'}學期{' '}
          {subjLabel}重點整理（{isBlank ? '挖空自測卷' : '完整閱讀版'}）
        </h1>
        <div className="mt-1 flex flex-wrap justify-between gap-2 text-xs font-bold text-slate-700">
          <span>
            {scopeLabel ? `範圍：${scopeLabel}` : `共 ${units.length} 單元`}
            {first.publisher ? ` · 課綱對照：${first.publisher}版` : ''}
          </span>
          <span>列印日期：{new Date().toLocaleDateString('zh-TW')}</span>
        </div>
      </header>

      <div className="space-y-6">
        {units.map((u) => (
          <section
            key={`print-unit-${u.unitId}`}
            className="break-inside-avoid rounded-xl border border-slate-400 p-4"
          >
            <h2 className="border-b border-slate-300 pb-1.5 text-base font-black">
              {u.title}
            </h2>

            <div className="mt-2.5">
              <div className="mb-1 text-xs font-black text-slate-800">
                一、核心重點速記
              </div>
              <ul
                className={`list-disc space-y-1.5 pl-5 text-sm ${
                  showZhuyin ? 'leading-[2.35]' : 'leading-relaxed'
                }`}
              >
                {u.tldrBullets.map((segs, idx) => (
                  <li key={idx}>
                    <ClozeText
                      segments={segs}
                      clozeEnabled={false}
                      showZhuyin={showZhuyin}
                      printBlank={isBlank}
                    />
                  </li>
                ))}
              </ul>
            </div>

            {u.cards.map((card) => {
              if (card.type === 'visual_diagram' && !card.segments?.length) {
                return null;
              }
              return (
                <div
                  key={`print-card-${card.noteId}`}
                  className="mt-3 break-inside-avoid border-t border-slate-200 pt-2.5"
                >
                  <div className="mb-1 text-xs font-black text-slate-800">
                    {card.title}
                  </div>
                  {card.segments && card.segments.length > 0 && (
                    <p
                      className={`text-xs ${
                        showZhuyin ? 'leading-[2.25]' : 'leading-relaxed'
                      }`}
                    >
                      <ClozeText
                        segments={card.segments}
                        clozeEnabled={false}
                        showZhuyin={showZhuyin}
                        printBlank={isBlank}
                      />
                    </p>
                  )}
                  {card.tableHeaders && card.tableRows && card.tableRows.length > 0 && (
                    <table className="mt-1.5 w-full border-collapse border border-slate-400 text-xs">
                      <thead>
                        <tr className="bg-slate-100">
                          {card.tableHeaders.map((h, i) => (
                            <th
                              key={i}
                              className="border border-slate-400 px-2 py-1 text-left font-black"
                            >
                              {h}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {card.tableRows.map((row, rIdx) => (
                          <tr key={rIdx}>
                            {row.map((cell, cIdx) => (
                              <td
                                key={cIdx}
                                className={`border border-slate-400 px-2 py-1.5 ${
                                  showZhuyin ? 'leading-[2.2]' : 'leading-normal'
                                }`}
                              >
                                <ClozeText
                                  segments={cell}
                                  clozeEnabled={false}
                                  showZhuyin={showZhuyin}
                                  printBlank={isBlank}
                                />
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                  {card.trapExample && (
                    <div className="mt-1.5 grid grid-cols-2 gap-2 text-xs">
                      <div className="rounded border border-slate-400 p-2">
                        <div className="font-black">常見錯誤：</div>
                        <p>{card.trapExample.wrongApproach}</p>
                      </div>
                      <div className="rounded border border-slate-400 p-2">
                        <div className="font-black">正確步驟：</div>
                        <ol className="list-decimal pl-4">
                          {card.trapExample.correctSteps.map((st, sIdx) => (
                            <li key={sIdx}>{st}</li>
                          ))}
                        </ol>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </section>
        ))}
      </div>

      {isBlank && includeAnswerKey && answerItems.length > 0 && (
        <section className="mt-8 break-before-page border-t-2 border-slate-900 pt-4">
          <h2 className="mb-3 text-base font-black">家長核對解答頁</h2>
          <div className="space-y-4">
            {Array.from(
              answerItems.reduce((map, item) => {
                const list = map.get(item.unitTitle) ?? [];
                list.push(item);
                map.set(item.unitTitle, list);
                return map;
              }, new Map<string, typeof answerItems>()),
            ).map(([unitTitle, items]) => (
              <div key={unitTitle} className="break-inside-avoid">
                <h3 className="mb-1.5 border-b border-slate-300 pb-0.5 text-xs font-black text-slate-900">
                  {unitTitle}
                </h3>
                <ol className="grid grid-cols-2 gap-x-4 gap-y-1 text-xs">
                  {items.map((item, idx) => (
                    <li key={idx} className="break-inside-avoid">
                      <span className="font-bold">
                        {idx + 1}. {item.label}：
                      </span>
                      <span>{item.answer}</span>
                    </li>
                  ))}
                </ol>
              </div>
            ))}
          </div>
        </section>
      )}

      <footer className="mt-6 border-t border-slate-300 pt-2 text-center text-xs text-slate-600">
        知識大冒險 EduQuiz Play · 原創學習整理（非出版社官方教材）
      </footer>
    </div>
  );
}
