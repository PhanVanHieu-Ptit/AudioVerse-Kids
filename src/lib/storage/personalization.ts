import { preferencesStore } from '@/stores/preferencesStore';
import { activityStore } from '@/stores/activityStore';
import { openDatabase } from './database';
import {
  beginStorageSession,
  storageOperation,
  storageSession,
  type StorageMode,
} from './storageSession';
import { stopAudio } from '@/engines/audio/audioFocus';
import { voiceGuidance } from '@/engines/audio/VoiceGuidance';
import {
  MUSIC_STORAGE_KEY,
  resetCompositionSession,
} from '@/lib/music/compositions';
import { commitTransaction } from './transaction';

async function resetStores() {
  resetCompositionSession();
  await Promise.all([
    preferencesStore.getState().resetSession(),
    activityStore.getState().resetSession(),
  ]);
}

export async function changeStorageMode(mode: StorageMode) {
  if (storageSession.getState().busy || mode === storageSession.getState().mode)
    return;
  storageSession.setState({ busy: true });
  voiceGuidance.stop();
  stopAudio();
  beginStorageSession(mode);
  try {
    await resetStores();
  } finally {
    storageSession.setState({ busy: false });
  }
}

/** UI asks for explicit confirmation. Clearing all stores is one atomic transaction. */
export async function deleteAllPersonalizationData() {
  if (storageSession.getState().busy)
    throw new Error('Storage operation in progress');
  const previousMode = storageSession.getState().mode;
  storageSession.setState({ busy: true });
  voiceGuidance.stop();
  stopAudio();
  beginStorageSession('guest');
  await resetStores();
  try {
    await Promise.all([
      preferencesStore.getState().flush(),
      activityStore.getState().flush(),
    ]);
    await storageOperation(async () => {
      const db = await openDatabase();
      try {
        const tx = db.transaction(
          ['preferences', 'activityProgress', 'audioAssets', 'compositions'],
          'readwrite',
        );
        await commitTransaction(tx, async () => {
          await Promise.all(
            Array.from(tx.objectStoreNames).map(async (name) =>
              tx.objectStore(name).clear(),
            ),
          );
        });
      } finally {
        db.close();
      }
      // Only the application's legacy key; never erase unrelated origin storage.
      localStorage.removeItem(MUSIC_STORAGE_KEY);
    });
    beginStorageSession(previousMode);
    await resetStores();
  } finally {
    // On failure stay in guest mode and report failure. Do not claim successful erasure.
    storageSession.setState({ busy: false });
  }
}
