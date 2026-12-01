import { createStore } from 'zustand/vanilla';
import {
  preferencesRepository,
  type PreferencesRepository,
} from '@/lib/storage/preferencesRepository';
import type { Preferences, PreferenceKey } from '@/types/preferences';

import { parsePreferences } from '@/lib/storage/settingsSchema';
import { isGuest } from '@/lib/storage/storageSession';
export {
  defaultPreferences,
  parsePreferences,
} from '@/lib/storage/settingsSchema';

export interface PreferencesState {
  preferences: Preferences;
  status: 'loading' | 'ready' | 'memory' | 'guest';
  saveStatus: 'idle' | 'saving' | 'saved' | 'error';
  initialize: () => Promise<void>;
  resetDefaults: () => Promise<void>;
  resetSession: () => Promise<void>;
  flush: () => Promise<void>;
  updatePreference: <K extends PreferenceKey>(
    key: K,
    value: Preferences[K],
  ) => Promise<void>;
}

export function createPreferencesStore(repository: PreferencesRepository) {
  let initialization: Promise<void> | undefined;
  let writes = Promise.resolve();
  let revision = 0;
  let generation = 0;

  return createStore<PreferencesState>((set, get) => ({
    preferences: parsePreferences(null),
    status: 'loading',
    saveStatus: 'idle',
    initialize() {
      const session = generation;
      if (isGuest()) {
        set({ status: 'guest' });
        return Promise.resolve();
      }
      initialization ??= (async () => {
        try {
          const preferences = parsePreferences(await repository.load());
          if (session === generation) set({ preferences, status: 'ready' });
        } catch {
          if (session === generation) set({ status: 'memory' });
        }
      })();
      return initialization;
    },
    async flush() {
      await writes;
    },
    async resetSession() {
      generation++;
      revision++;
      initialization = undefined;
      set({
        preferences: parsePreferences(null),
        status: isGuest() ? 'guest' : 'loading',
        saveStatus: 'idle',
      });
      await get().initialize();
    },
    async resetDefaults() {
      const session = generation;
      await get().initialize();
      if (session !== generation) return;
      const preferences = parsePreferences(null);
      const currentRevision = ++revision;
      set({ preferences, saveStatus: isGuest() ? 'idle' : 'saving' });
      if (isGuest()) return;
      writes = writes.then(async () => {
        if (session !== generation) return;
        try {
          await repository.save(preferences);
          if (session === generation && revision === currentRevision)
            set({ saveStatus: 'saved', status: 'ready' });
        } catch {
          if (session === generation && revision === currentRevision)
            set({ saveStatus: 'error', status: 'memory' });
        }
      });
      await writes;
    },
    async updatePreference(key, value) {
      const session = generation;
      await get().initialize();
      if (session !== generation) return;
      const preferences = parsePreferences({
        ...get().preferences,
        [key]: value,
      });
      if (isGuest()) {
        set({ preferences, status: 'guest', saveStatus: 'idle' });
        return;
      }
      const currentRevision = ++revision;
      set({ preferences, saveStatus: 'saving' });
      // Serialize writes so rapid changes cannot persist an older snapshot last.
      writes = writes.then(async () => {
        if (session !== generation) return;
        try {
          await repository.save(preferences);
          if (session === generation && currentRevision === revision)
            set({ saveStatus: 'saved', status: 'ready' });
        } catch {
          if (session === generation && currentRevision === revision)
            set({ saveStatus: 'error', status: 'memory' });
        }
      });
      await writes;
    },
  }));
}

export const preferencesStore = createPreferencesStore(preferencesRepository);
