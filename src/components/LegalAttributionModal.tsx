import { ExternalLink, Scale, ShieldCheck, X } from 'lucide-react';
import { useEffect } from 'react';
import { playTap } from '../utils/sound';

interface LegalAttributionModalProps {
  open: boolean;
  onClose: () => void;
}

export function LegalAttributionModal({
  open,
  onClose,
}: LegalAttributionModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        playTap();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="授權與著作權聲明"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          playTap();
          onClose();
        }
      }}
    >
      <div className="max-h-[85vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-[var(--border-subtle,#E5E0D5)] bg-white p-5 shadow-2xl sm:p-6">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2">
            <Scale className="h-5 w-5 text-amber-700" />
            <h3 className="text-lg font-black text-slate-800">
              授權、著作權與商標聲明
            </h3>
          </div>
          <button
            type="button"
            onClick={() => {
              playTap();
              onClose();
            }}
            aria-label="關閉授權聲明"
            className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl bg-slate-100 text-slate-600 hover:bg-slate-200"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 space-y-4 text-sm leading-relaxed text-slate-700">
          <section className="rounded-xl border border-amber-200 bg-amber-50/70 p-4">
            <div className="mb-1 flex items-center gap-1.5 font-black text-amber-900">
              <ShieldCheck className="h-4 w-4 shrink-0" />
              <span>獨立非官方聲明</span>
            </div>
            <p className="text-xs font-medium leading-relaxed text-amber-950">
              本平台為獨立開發之學習輔助工具，<strong>非出版社官方教材</strong>
              （與康軒、南一、翰林、何嘉仁、真平或其他政府機關／學校皆無授權或合作關係）。畫面中顯示之出版社名稱僅供純文字課綱進度對照（指示性合理使用）；所有題目、微課程與重點整理皆為獨立原創編寫，不收錄教科書課文全文或段考原題。
            </p>
          </section>

          <section className="space-y-2">
            <h4 className="font-black text-slate-800">
              教育部辭典與本土語音檔（CC BY-ND 3.0 TW）
            </h4>
            <p className="text-xs text-slate-600">
              下列音檔與辭典資料依{' '}
              <a
                href="https://creativecommons.org/licenses/by-nd/3.0/tw/"
                target="_blank"
                rel="noopener noreferrer"
                className="font-bold text-sky-700 underline hover:text-sky-900"
              >
                創用 CC 姓名標示-禁止改作 3.0 臺灣授權條款（CC BY-ND 3.0 TW）
              </a>{' '}
              釋出，本平台均原樣呈現／播放，未進行剪輯、變速或改作：
            </p>
            <ul className="list-disc space-y-1 pl-5 text-xs text-slate-700">
              <li>
                中華民國教育部《臺灣台語常用詞辭典》原音音檔：
                <a
                  href="https://sutian.moe.edu.tw/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="ml-1 font-bold text-sky-700 underline"
                >
                  sutian.moe.edu.tw
                </a>
              </li>
              <li>
                中華民國教育部《臺灣客語辭典》原音音檔：
                <a
                  href="https://hakkadict.moe.edu.tw/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="ml-1 font-bold text-sky-700 underline"
                >
                  hakkadict.moe.edu.tw
                </a>
              </li>
              <li>
                中華民國教育部《重編國語辭典修訂本》（注音對照）：
                <a
                  href="https://dict.revised.moe.edu.tw/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="ml-1 font-bold text-sky-700 underline"
                >
                  dict.revised.moe.edu.tw
                </a>
              </li>
            </ul>
          </section>

          <section className="space-y-1.5">
            <h4 className="font-black text-slate-800">
              開源程式碼、筆順字庫與字型授權
            </h4>
            <ul className="list-disc space-y-1 pl-5 text-xs text-slate-700">
              <li>
                <strong>EduQuiz Play 程式碼與原創內容</strong>：MIT License。
              </li>
              <li>
                <strong>Make Me a Hanzi / hanzi-writer-data</strong>
                （筆順向量資料，按需載入）：Arphic Public License（圖形）／GNU
                LGPL v3（字典資料）。
              </li>
              <li>
                <strong>Google Fonts（Noto Sans TC、Fredoka）</strong>：SIL
                Open Font License 1.1（OFL 1.1）。
              </li>
            </ul>
          </section>

          <section className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs text-slate-700">
            <h4 className="font-black text-slate-800">
              權利人通知與下架窗口（Notice & Takedown）
            </h4>
            <p className="mt-1 leading-relaxed">
              若您發現任何文字、音檔、連結或分享內容涉及授權標示遺漏或著作權疑慮，請透過本專案
              GitHub Issues 回報，我們將儘速查核修正或移除：
            </p>
            <a
              href="https://github.com/lucifer0427/edu-quiz-play/issues"
              target="_blank"
              rel="noopener noreferrer"
              className="mt-2 inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-1.5 font-bold text-slate-800 hover:bg-slate-100"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              <span>前往 GitHub Issues 回報</span>
            </a>
          </section>
        </div>

        <div className="mt-5 flex justify-end">
          <button
            type="button"
            onClick={() => {
              playTap();
              onClose();
            }}
            className="min-h-[44px] rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-black text-white hover:bg-slate-800"
          >
            我已了解
          </button>
        </div>
      </div>
    </div>
  );
}

export default LegalAttributionModal;
