import { RefreshCw, X } from 'lucide-react';
import { useEffect, useState } from 'react';

/**
 * 監聽 Service Worker 新版本（waiting / controllerchange）並於底部顯示非阻斷式更新橫幅。
 * 僅在偵測到既有 controller（升級情境）時顯示，避免首次造訪誤跳更新通知。
 */
const DISMISS_KEY = 'edu_pwa_update_dismissed_v1';

function readDismissedKey(): string | null {
  try {
    return window.sessionStorage.getItem(DISMISS_KEY);
  } catch {
    return null;
  }
}

function writeDismissedKey(value: string): void {
  try {
    window.sessionStorage.setItem(DISMISS_KEY, value);
  } catch {
    // Ignore storage errors
  }
}

export function PwaUpdateBanner() {
  const [waitingWorker, setWaitingWorker] = useState<ServiceWorker | null>(null);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    if (!import.meta.env.PROD || typeof navigator === 'undefined' || !('serviceWorker' in navigator)) {
      return;
    }

    let refreshing = false;
    const hadController = Boolean(navigator.serviceWorker.controller);
    const handleControllerChange = () => {
      if (!hadController || refreshing) return;
      refreshing = true;
      window.location.reload();
    };
    navigator.serviceWorker.addEventListener('controllerchange', handleControllerChange);

    let activeReg: ServiceWorkerRegistration | null = null;
    const showIfNotDismissed = (worker: ServiceWorker) => {
      const workerKey = worker.scriptURL || 'sw-update';
      setWaitingWorker(worker);
      setDismissed(readDismissedKey() === workerKey);
    };
    const handleUpdateFound = () => {
      const installing = activeReg?.installing;
      if (!installing) return;
      installing.addEventListener('statechange', () => {
        if (installing.state === 'installed' && navigator.serviceWorker.controller) {
          showIfNotDismissed(installing);
        }
      });
    };

    const registerSw = () => {
      void navigator.serviceWorker
        .register(`${import.meta.env.BASE_URL}sw.js`)
        .then((reg) => {
          activeReg = reg;
          if (reg.waiting && navigator.serviceWorker.controller) {
            showIfNotDismissed(reg.waiting);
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
      window.removeEventListener('load', registerSw);
      navigator.serviceWorker.removeEventListener('controllerchange', handleControllerChange);
      activeReg?.removeEventListener('updatefound', handleUpdateFound);
    };
  }, []);

  if (!waitingWorker || dismissed) return null;

  const handleApplyUpdate = () => {
    try {
      window.sessionStorage.removeItem(DISMISS_KEY);
    } catch {
      // Ignore storage errors
    }
    waitingWorker.postMessage({ type: 'SKIP_WAITING' });
  };

  const handleDismiss = () => {
    writeDismissedKey(waitingWorker.scriptURL || 'sw-update');
    setDismissed(true);
  };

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
          onClick={handleDismiss}
          aria-label="稍後更新"
          className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl bg-white/10 text-white hover:bg-white/20"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
