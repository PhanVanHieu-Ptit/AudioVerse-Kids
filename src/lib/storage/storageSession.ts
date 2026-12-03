import { createStore } from 'zustand/vanilla';

export type StorageMode = 'local' | 'guest';
export const STORAGE_MODE_KEY = 'audioverse.storage-mode.v1';

/** Remember only the mode in this tab, never the guest's activity or settings. */
export function readStorageMode(): StorageMode {
  try {
    return sessionStorage.getItem(STORAGE_MODE_KEY) === 'guest'
      ? 'guest'
      : 'local';
  } catch {
    // Restricted storage must not silently enable persistence.
    return 'guest';
  }
}

export const storageSession = createStore(() => ({
  mode: readStorageMode(),
  generation: 0,
  busy: false,
}));

export function isGuest() {
  return storageSession.getState().mode === 'guest';
}
export function storageGeneration() {
  return storageSession.getState().generation;
}

export function beginStorageSession(mode: StorageMode) {
  try {
    sessionStorage.setItem(STORAGE_MODE_KEY, mode);
  } catch {
    // Mode still works in memory when the browser blocks sessionStorage.
  }
  storageSession.setState((state) => ({
    mode,
    generation: state.generation + 1,
  }));
}

let operations = Promise.resolve();
/** One queue for writes/migrations/deletion. Old async work cannot resurrect erased data. */
export function storageOperation<T>(operation: () => Promise<T>): Promise<T> {
  const result = operations.then(operation);
  operations = result.then(
    () => undefined,
    () => undefined,
  );
  return result;
}

export function localOperation<T>(
  operation: () => Promise<T>,
  fallback: T,
  generation = storageGeneration(),
): Promise<T> {
  return storageOperation(() =>
    isGuest() || generation !== storageGeneration()
      ? Promise.resolve(fallback)
      : operation(),
  );
}
