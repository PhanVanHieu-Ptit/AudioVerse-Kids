import { openDatabase } from '@/lib/storage/database';
import { activityKey, type ActivityProgress } from '@/types/activity';
import { migrateProgress } from './progressSchema';
import { localOperation } from './storageSession';
import { commitTransaction } from './transaction';

export interface ActivityRepository {
  loadAll: () => Promise<unknown[]>;
  save: (progress: ActivityProgress) => Promise<void>;
}

export const activityRepository: ActivityRepository = {
  loadAll: () =>
    localOperation(async () => {
      const database = await openDatabase();
      try {
        const tx = database.transaction('activityProgress', 'readwrite');
        return await commitTransaction(tx, async () => {
          const keys = await tx.store.getAllKeys();
          const values = await tx.store.getAll();
          // Validate all versions before writing anything, preserving newer data on rollback.
          const records = values.map(migrateProgress);
          for (const [index, record] of records.entries()) {
            if (record)
              await tx.store.put(
                { schemaVersion: 1, progress: record },
                keys[index]!,
              );
            else await tx.store.delete(keys[index]!);
          }
          return records.filter(
            (record): record is ActivityProgress => !!record,
          );
        });
      } finally {
        database.close();
      }
    }, []),
  save: (progress) =>
    localOperation(async () => {
      const database = await openDatabase();
      try {
        const clean = migrateProgress(progress);
        if (!clean) throw new Error('Invalid activity progress');
        const key = activityKey(clean.kind, clean.id);
        const tx = database.transaction('activityProgress', 'readwrite');
        await commitTransaction(tx, async () => {
          const current = await tx.store.get(key);
          if (current !== undefined) migrateProgress(current);
          await tx.store.put({ schemaVersion: 1, progress: clean }, key);
        });
      } finally {
        database.close();
      }
    }, undefined),
};
