import { openDatabase } from '@/lib/storage/database';
import type { Preferences } from '@/types/preferences';
import { migrateSettings, settingsRecord } from './settingsSchema';
import { localOperation } from './storageSession';
import { commitTransaction } from './transaction';

export interface PreferencesRepository {
  load: () => Promise<unknown>;
  save: (preferences: Preferences) => Promise<void>;
}

export const SETTINGS_KEY = 'personalization-v2';

export const preferencesRepository: PreferencesRepository = {
  load: () =>
    localOperation(async () => {
      const database = await openDatabase();
      try {
        const tx = database.transaction('preferences', 'readwrite');
        return await commitTransaction(tx, async () => {
          const current = await tx.store.get(SETTINGS_KEY);
          const legacy =
            current === undefined
              ? await tx.store.get('display-v1')
              : undefined;
          const raw = current ?? legacy;
          if (raw === undefined) return undefined;
          // Compute before mutating: unsupported versions are preserved, never overwritten.
          const preferences = migrateSettings(raw);
          await tx.store.put(settingsRecord(preferences), SETTINGS_KEY);
          await tx.store.delete('display-v1');
          return preferences;
        });
      } finally {
        database.close();
      }
    }, undefined),
  save: (preferences) =>
    localOperation(async () => {
      const database = await openDatabase();
      try {
        const tx = database.transaction('preferences', 'readwrite');
        await commitTransaction(tx, async () => {
          const current = await tx.store.get(SETTINGS_KEY);
          if (current !== undefined) migrateSettings(current);
          await tx.store.put(settingsRecord(preferences), SETTINGS_KEY);
          await tx.store.delete('display-v1');
        });
      } finally {
        database.close();
      }
    }, undefined),
};
