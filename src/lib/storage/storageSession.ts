import { createStore } from 'zustand/vanilla';

export type StorageMode = 'local' | 'guest';
// Guest choice is deliberately never persisted. Reload starts a fresh local session.
export const storageSession = createStore(() => ({
  mode: 'local' as StorageMode,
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
