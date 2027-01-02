import { RefreshCw, X } from 'lucide-react';
import { useEffect, useState } from 'react';

/**
 * 監聽 Service Worker 新版本（waiting / controllerchange）並於底部顯示非阻斷式更新橫幅。
 * 僅在偵測到既有 controller（升級情境）時顯示，避免首次造訪誤跳更新通知。
 * 點選「稍後更新」僅於當前頁面暫時收起，改以右下角小標籤保留入口；重新整理後仍會再次提示。
 */
export const CHECK_UPDATE_EVENT = 'edu-quiz-check-update';
export const UPDATE_STATUS_EVENT = 'edu-quiz-update-status';

export type UpdateCheckStatus = 'available' | 'up-to-date' | 'unsupported';

function emitUpdateStatus(status: UpdateCheckStatus): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent(UPDATE_STATUS_EVENT, { detail: { status } }));
}

export function PwaUpdateBanner() {
  const [waitingWorker, setWaitingWorker] = useState<ServiceWorker | null>(null);
  const [dismissed, setDismissed] = useState(false);
  const [statusToast, setStatusToast] = useState<string | null>(null);

  useEffect(() => {
    const hasSw =
      import.meta.env.PROD &&
      typeof navigator !== 'undefined' &&
      'serviceWorker' in navigator;

    let refreshing = false;
    let activeReg: ServiceWorkerRegistration | null = null;
    let toastTimer: number | null = null;
    const showToast = (msg: string) => {
      setStatusToast(msg);
      if (toastTimer !== null) window.clearTimeout(toastTimer);
      toastTimer = window.setTimeout(() => setStatusToast(null), 3500);
    };
    const hadController = hasSw ? Boolean(navigator.serviceWorker.controller) : false;

    const handleControllerChange = () => {
      if (!hadController || refreshing) return;
      refreshing = true;
      window.location.reload();
    };

    const showWaiting = (worker: ServiceWorker) => {
      setWaitingWorker(worker);
      setDismissed(false);
      setStatusToast(null);
    };

    const handleUpdateFound = () => {
      const installing = activeReg?.installing;
      if (!installing) return;
      installing.addEventListener('statechange', () => {
        if (installing.state === 'installed' && navigator.serviceWorker.controller) {
          showWaiting(installing);
        }
      });
    };

    const handleManualCheck = () => {
      if (!hasSw) {
        emitUpdateStatus('unsupported');
        showToast('目前為開發預覽環境，無需手動更新。');
        return;
      }
      if (activeReg?.waiting) {
        showWaiting(activeReg.waiting);
        emitUpdateStatus('available');
        return;
      }
      if (!activeReg) {
        void navigator.serviceWorker.getRegistration().then((reg) => {
          if (!reg) {
            emitUpdateStatus('up-to-date');
            showToast('目前已是最新版本。');
            return;
          }
          activeReg = reg;
          return reg
            .update()
            .then(() => {
              if (reg.waiting || reg.installing) {
                if (reg.waiting) showWaiting(reg.waiting);
                emitUpdateStatus('available');
              } else {
                emitUpdateStatus('up-to-date');
                showToast('目前已是最新版本。');
              }
            })
            .catch(() => {
              emitUpdateStatus('up-to-date');
              showToast('目前無法連線檢查更新，請稍後再試。');
            });
        });
        return;
      }
      void activeReg
        .update()
        .then(() => {
          if (activeReg?.waiting || activeReg?.installing) {
            if (activeReg.waiting) showWaiting(activeReg.waiting);
            emitUpdateStatus('available');
          } else {
            emitUpdateStatus('up-to-date');
            showToast('目前已是最新版本。');
          }
        })
        .catch(() => {
          emitUpdateStatus('up-to-date');
          showToast('目前無法連線檢查更新，請稍後再試。');
        });
    };

    window.addEventListener(CHECK_UPDATE_EVENT, handleManualCheck);

    if (!hasSw) {
      return () => {
        window.removeEventListener(CHECK_UPDATE_EVENT, handleManualCheck);
        if (toastTimer !== null) window.clearTimeout(toastTimer);
      };
    }

    navigator.serviceWorker.addEventListener('controllerchange', handleControllerChange);

    const registerSw = () => {
      void navigator.serviceWorker
        .register(`${import.meta.env.BASE_URL}sw.js`)
        .then((reg) => {
          activeReg = reg;
          if (reg.waiting && navigator.serviceWorker.controller) {
            showWaiting(reg.waiting);
          }
          reg.addEventListener('updatefound', handleUpdateFound);
        })
        .catch(() => {
          // Ignore service worker registration errors in restricted webviews
        });
    };

    if (document.readyState === 'complete') {
      registerSw();
    } else {
      window.addEventListener('load', registerSw, { once: true });
    }

    return () => {
      window.removeEventListener(CHECK_UPDATE_EVENT, handleManualCheck);
      window.removeEventListener('load', registerSw);
      navigator.serviceWorker.removeEventListener('controllerchange', handleControllerChange);
      activeReg?.removeEventListener('updatefound', handleUpdateFound);
      if (toastTimer !== null) window.clearTimeout(toastTimer);
    };
  }, []);

  if (!waitingWorker) {
    if (!statusToast) return null;
    return (
      <div
        role="status"
        aria-live="polite"
        className="fixed right-4 bottom-4 z-50 rounded-xl border border-slate-700 bg-slate-900 px-4 py-2.5 text-xs font-bold text-white shadow-xl print:hidden"
      >
        {statusToast}
      </div>
    );
  }

  const handleApplyUpdate = () => {
    waitingWorker.postMessage({ type: 'SKIP_WAITING' });
  };

  if (dismissed) {
    return (
      <div className="fixed right-4 bottom-4 z-50 print:hidden">
        <button
          type="button"
          onClick={() => setDismissed(false)}
          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border-2 border-amber-300 bg-slate-900 px-3.5 py-2 text-xs font-black text-amber-300 shadow-lg hover:bg-slate-800"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          <span>有新版本可更新</span>
        </button>
      </div>
    );
  }

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed right-4 bottom-4 left-4 z-50 mx-auto flex max-w-lg flex-wrap items-center justify-between gap-2.5 rounded-2xl border-2 border-amber-300 bg-slate-900 px-4 py-3 text-white shadow-2xl print:hidden"
    >
      <div className="min-w-0 flex-1 text-xs font-bold leading-snug sm:text-sm">
        發現新版本題庫與功能，點此立即更新
      </div>
      <div className="flex shrink-0 items-center gap-1.5">
        <button
          type="button"
          onClick={handleApplyUpdate}
          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-amber-400 px-3.5 py-2 text-xs font-black text-slate-900 hover:bg-amber-300"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          <span>立即更新</span>
        </button>
        <button
          type="button"
          onClick={() => setDismissed(true)}
          aria-label="稍後更新"
          className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl bg-white/10 text-white hover:bg-white/20"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
