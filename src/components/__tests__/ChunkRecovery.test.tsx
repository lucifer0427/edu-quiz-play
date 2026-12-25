import { describe, expect, it, vi } from 'vitest';
import {
  CHUNK_RELOAD_COOLDOWN_MS,
  CHUNK_RELOAD_STORAGE_KEY,
  installChunkErrorRecovery,
  isChunkLoadError,
  tryRecoverFromChunkError,
} from '../../utils/chunkRecovery';

describe('chunkRecovery', () => {
  it('detects dynamic import and stale MIME chunk errors while ignoring unrelated errors', () => {
    expect(
      isChunkLoadError(
        new TypeError(
          'Failed to fetch dynamically imported module: https://example.com/assets/BattleArena-abc.js',
        ),
      ),
    ).toBe(true);
    expect(
      isChunkLoadError(
        new Error('Expected a JavaScript-or-Wasm module script but got text/html'),
      ),
    ).toBe(true);
    expect(isChunkLoadError('Importing a module script failed.')).toBe(true);
    expect(isChunkLoadError(new Error('Loading chunk 42 failed.'))).toBe(true);
    expect(isChunkLoadError(new Error('error loading dynamically imported module'))).toBe(
      true,
    );
    expect(isChunkLoadError(new Error('Cannot read properties of undefined'))).toBe(
      false,
    );
    expect(isChunkLoadError(null)).toBe(false);
  });

  it('reloads once, suppresses repeat reloads inside cooldown, and allows reload after cooldown', () => {
    const store = new Map<string, string>();
    const storage = {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => {
        store.set(k, v);
      },
    };
    const reload = vi.fn();

    expect(tryRecoverFromChunkError(1_000, reload, storage)).toBe(true);
    expect(reload).toHaveBeenCalledTimes(1);
    expect(store.get(CHUNK_RELOAD_STORAGE_KEY)).toBe('1000');

    expect(tryRecoverFromChunkError(1_000 + 5_000, reload, storage)).toBe(false);
    expect(reload).toHaveBeenCalledTimes(1);

    expect(
      tryRecoverFromChunkError(1_000 + CHUNK_RELOAD_COOLDOWN_MS, reload, storage),
    ).toBe(true);
    expect(reload).toHaveBeenCalledTimes(2);
  });

  it('hooks vite:preloadError, calls preventDefault, and triggers reload once', () => {
    sessionStorage.clear();
    const listeners = new Map<string, EventListener>();
    const fakeTarget = {
      addEventListener: (type: string, listener: EventListener) => {
        listeners.set(type, listener);
      },
    };
    installChunkErrorRecovery(fakeTarget);

    const handler = listeners.get('vite:preloadError');
    expect(handler).toBeDefined();

    const reloadSpy = vi.fn();
    const originalLocation = window.location;
    Object.defineProperty(window, 'location', {
      configurable: true,
      value: { ...originalLocation, reload: reloadSpy },
    });

    try {
      const event = new Event('vite:preloadError', { cancelable: true });
      handler!(event);
      expect(event.defaultPrevented).toBe(true);
      expect(reloadSpy).toHaveBeenCalledTimes(1);
    } finally {
      Object.defineProperty(window, 'location', {
        configurable: true,
        value: originalLocation,
      });
    }
  });
});
