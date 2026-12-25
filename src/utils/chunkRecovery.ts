export const CHUNK_RELOAD_STORAGE_KEY = 'edu_quiz_chunk_reload_at';
export const CHUNK_RELOAD_COOLDOWN_MS = 30_000;

const CHUNK_LOAD_ERROR_RE =
  /Failed to fetch dynamically imported module|Importing a module script failed|error loading dynamically imported module|Expected a JavaScript-or-Wasm module script|Loading chunk .* failed/i;

export function isChunkLoadError(error: unknown): boolean {
  const message =
    error instanceof Error
      ? error.message
      : typeof error === 'string'
        ? error
        : '';
  return CHUNK_LOAD_ERROR_RE.test(message);
}

export function tryRecoverFromChunkError(
  now = Date.now(),
  reload: () => void = () => window.location.reload(),
  storage: Pick<Storage, 'getItem' | 'setItem'> | undefined = typeof sessionStorage !==
  'undefined'
    ? sessionStorage
    : undefined,
): boolean {
  try {
    const raw = storage?.getItem(CHUNK_RELOAD_STORAGE_KEY);
    const lastReload = raw ? Number(raw) : Number.NaN;
    if (Number.isFinite(lastReload) && now - lastReload < CHUNK_RELOAD_COOLDOWN_MS) {
      return false;
    }
    storage?.setItem(CHUNK_RELOAD_STORAGE_KEY, String(now));
  } catch {
    // Restricted storage (e.g. private webviews) should not crash error recovery
  }

  reload();
  return true;
}

export function installChunkErrorRecovery(
  target: Pick<Window, 'addEventListener'> = window,
): void {
  target.addEventListener('vite:preloadError', (event) => {
    if (tryRecoverFromChunkError()) {
      event.preventDefault();
    }
  });
}
