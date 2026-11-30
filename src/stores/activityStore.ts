import { createStore } from 'zustand/vanilla';
import { isGuest } from '@/lib/storage/storageSession';
import { migrateProgress } from '@/lib/storage/progressSchema';
import {
  activityRepository,
  type ActivityRepository,
} from '@/lib/storage/activityRepository';
import {
  activityKey,
  isActivityProgress,
  type ActivityProgress,
} from '@/types/activity';

interface ActivityState {
  records: Record<string, ActivityProgress>;
  status: 'loading' | 'ready' | 'memory' | 'guest';
  saveStatus: 'idle' | 'saving' | 'saved' | 'error';
  activePath: string | null;
  initialize: () => Promise<void>;
  resetSession: () => Promise<void>;
  save: (progress: Omit<ActivityProgress, 'updatedAt'>) => Promise<void>;
  activate: (path: string) => void;
  deactivate: () => void;
  flush: () => Promise<void>;
  retry: () => Promise<void>;
}

export function createActivityStore(repository: ActivityRepository) {
  let initialization: Promise<void> | undefined;
  let writes = Promise.resolve();
  let revision = 0;
  let generation = 0;
  // Retry all failed snapshots, including activities from earlier routes.
  const dirty = new Map<string, ActivityProgress>();
  return createStore<ActivityState>((set, get) => ({
    records: {},
    status: 'loading',
    saveStatus: 'idle',
    activePath: null,
    initialize() {
      const session = generation;
      if (isGuest()) {
        set({ status: 'guest' });
        return Promise.resolve();
      }
      initialization ??= (async () => {
        try {
          const records: Record<string, ActivityProgress> = {};
          for (const record of await repository.loadAll()) {
            if (isActivityProgress(record))
              records[activityKey(record.kind, record.id)] = record;
          }
          if (session === generation) set({ records, status: 'ready' });
        } catch {
          if (session === generation) set({ status: 'memory' });
        }
      })();
      return initialization;
    },
    async save(progress) {
      const session = generation;
      await get().initialize();
      if (session !== generation) return;
      const key = activityKey(progress.kind, progress.id);
      const snapshot = migrateProgress({ ...progress, updatedAt: Date.now() });
      if (!snapshot) return;
      if (isGuest()) {
        set({
          records: { ...get().records, [key]: snapshot },
          status: 'guest',
          saveStatus: 'idle',
        });
        return;
      }
      dirty.set(key, snapshot);
      const currentRevision = ++revision;
      set({
        records: { ...get().records, [key]: snapshot },
        saveStatus: 'saving',
      });
      writes = writes.then(async () => {
        if (session !== generation) return;
        try {
          await repository.save(snapshot);
          if (session === generation && dirty.get(key) === snapshot)
            dirty.delete(key);
          if (session === generation && revision === currentRevision)
            set({
              saveStatus: dirty.size ? 'error' : 'saved',
              status: dirty.size ? 'memory' : 'ready',
            });
        } catch {
          if (session === generation && revision === currentRevision)
            set({ saveStatus: 'error', status: 'memory' });
        }
      });
      await writes;
    },
    async resetSession() {
      generation++;
      revision++;
      initialization = undefined;
      dirty.clear();
      set({
        records: {},
        activePath: null,
        status: isGuest() ? 'guest' : 'loading',
        saveStatus: 'idle',
      });
      await get().initialize();
    },
    activate(path) {
      set({ activePath: path });
    },
    deactivate() {
      set({ activePath: null });
    },
    async flush() {
      await writes;
    },
    async retry() {
      await get().flush();
      for (const progress of [...dirty.values()]) await get().save(progress);
    },
  }));
}

export const activityStore = createActivityStore(activityRepository);
