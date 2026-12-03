import { deleteDB, openDB } from 'idb';
import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest';
import { preferencesRepository, SETTINGS_KEY } from './preferencesRepository';
import { activityRepository } from './activityRepository';
import { audioRepository } from './audioRepository';
import { openDatabase } from './database';
import {
  defaultPreferences,
  migrateSettings,
  parsePreferences,
} from './settingsSchema';
import {
  preferencesStore,
  createPreferencesStore,
} from '@/stores/preferencesStore';
import { activityStore, createActivityStore } from '@/stores/activityStore';
import {
  changeStorageMode,
  deleteAllPersonalizationData,
} from './personalization';
import {
  beginStorageSession,
  storageSession,
  storageOperation,
  readStorageMode,
  STORAGE_MODE_KEY,
} from './storageSession';
import {
  loadCompositions,
  saveCompositions,
  MUSIC_STORAGE_KEY,
} from '@/lib/music/compositions';

const progress = {
  kind: 'game' as const,
  id: 'am-cao-am-tram',
  position: 1,
  completed: false,
  updatedAt: 1,
};
const song = {
  id: 'one',
  name: 'Giai điệu',
  tempo: 100,
  steps: [
    { note: 'C4' as const, instrument: 'flute' as const, beats: 1 as const },
  ],
};
beforeEach(async () => {
  beginStorageSession('local');
  storageSession.setState({ busy: false });
  await Promise.all([
    preferencesStore.getState().flush(),
    activityStore.getState().flush(),
  ]);
  await storageOperation(async () => {
    await deleteDB('audioverse-kids');
  });
  localStorage.clear();
  await Promise.all([
    preferencesStore.getState().resetSession(),
    activityStore.getState().resetSession(),
  ]);
});
afterEach(() => vi.restoreAllMocks());

describe('settings schema and migrations', () => {
  it('rejects malformed values, deduplicates approved topics, strips identity and never infers a level', () => {
    expect(
      parsePreferences({
        contentLevel: 9,
        volume: NaN,
        readingRate: Infinity,
        controlMode: 'auto',
        favoriteTopics: ['nature', 'nature', 'secret'],
        fullName: 'Private',
        birthDate: '2020-01-01',
        score: 999,
      }),
    ).toEqual({ ...defaultPreferences, favoriteTopics: ['nature'] });
    expect(
      parsePreferences({ volume: 0, readingRate: 0.5, contentLevel: 2 }),
    ).toMatchObject({ volume: 0, readingRate: 0.5, contentLevel: 2 });
    expect(
      parsePreferences({ favoriteTopics: ['private'], completed: true })
        .contentLevel,
    ).toBeNull();
    expect(
      migrateSettings({
        schemaVersion: 1,
        settings: { highContrast: true, guidanceRate: 0.8 },
      }),
    ).toEqual({ ...defaultPreferences, highContrast: true, guidanceRate: 0.8 });
  });
  it.each([1, 2, 3])(
    'upgrades database v%i while retaining old display and voice choices',
    async (version) => {
      await deleteDB('audioverse-kids');
      const old = await openDB('audioverse-kids', version, {
        upgrade(db) {
          db.createObjectStore('preferences');
          if (version >= 2) db.createObjectStore('activityProgress');
          if (version >= 3) db.createObjectStore('audioAssets');
        },
      });
      await old.put(
        'preferences',
        {
          theme: 'dark',
          largeText: true,
          voiceGuidance: true,
          guidanceVolume: 0,
          guidanceRate: 1.2,
          fullName: 'discard',
        },
        'display-v1',
      );
      old.close();
      expect(await preferencesRepository.load()).toEqual({
        ...defaultPreferences,
        theme: 'dark',
        largeText: true,
        voiceGuidance: true,
        guidanceVolume: 0,
        guidanceRate: 1.2,
      });
      const db = await openDatabase();
      expect(db.version).toBe(4);
      expect(await db.get('preferences', 'display-v1')).toBeUndefined();
      expect(await db.get('preferences', SETTINGS_KEY)).toMatchObject({
        schemaVersion: 2,
        settings: { contentLevel: null },
      });
      expect(
        JSON.stringify(await db.get('preferences', SETTINGS_KEY)),
      ).not.toContain('discard');
      db.close();
      expect(await preferencesRepository.load()).toMatchObject({
        guidanceVolume: 0,
        theme: 'dark',
      });
    },
  );
  it('preserves future settings on read, edits, and reset until an explicit erase', async () => {
    const future = { schemaVersion: 99, settings: { future: true } };
    const db = await openDatabase();
    await db.put('preferences', future, SETTINGS_KEY);
    db.close();
    const store = createPreferencesStore(preferencesRepository);
    await store.getState().initialize();
    expect(store.getState().status).toBe('memory');
    await store.getState().updatePreference('highContrast', true);
    expect(store.getState().saveStatus).toBe('error');
    await store.getState().resetDefaults();
    expect(store.getState().saveStatus).toBe('error');
    const check = await openDatabase();
    expect(await check.get('preferences', SETTINGS_KEY)).toEqual(future);
    check.close();
  });
  it('migrates legacy progress, strips extra fields and safely drops malformed records', async () => {
    const db = await openDatabase();
    await db.put(
      'activityProgress',
      {
        ...progress,
        fullName: 'discard',
        game: {
          version: 1,
          selectedLevel: 1,
          levels: {
            1: {
              round: 0,
              phase: 'playing',
              firstTry: 0,
              mistakes: 0,
              roundMistakes: 0,
              feedback: null,
              input: [],
              matched: [],
              birthDate: 'discard',
            },
          },
        },
      },
      'game:am-cao-am-tram',
    );
    await db.put('activityProgress', { ...progress, position: -1 }, 'invalid');
    db.close();
    expect(await activityRepository.loadAll()).toHaveLength(1);
    const check = await openDatabase();
    const saved = await check.get('activityProgress', 'game:am-cao-am-tram');
    expect(saved).toMatchObject({
      schemaVersion: 1,
      progress: { game: { selectedLevel: 1 } },
    });
    expect(JSON.stringify(saved)).not.toContain('discard');
    expect(await check.get('activityProgress', 'invalid')).toBeUndefined();
    check.close();
  });
  it('does not partially migrate when progress contains a future envelope', async () => {
    const db = await openDatabase();
    await db.put('activityProgress', progress, 'a');
    await db.put('activityProgress', { schemaVersion: 50 }, 'z');
    db.close();
    await expect(activityRepository.loadAll()).rejects.toThrow();
    const check = await openDatabase();
    expect(await check.get('activityProgress', 'a')).toEqual(progress);
    check.close();
  });
});

describe('local and guest sessions', () => {
  it('retains only the guest mode across reload and fails closed when session storage is denied', () => {
    beginStorageSession('guest');
    expect(sessionStorage.getItem(STORAGE_MODE_KEY)).toBe('guest');
    expect(readStorageMode()).toBe('guest');
    beginStorageSession('local');
    expect(readStorageMode()).toBe('local');
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new DOMException('Denied', 'SecurityError');
    });
    expect(readStorageMode()).toBe('guest');
  });
  it('isolates guest settings, all progress and music without reading or writing local storage', async () => {
    await preferencesStore.getState().updatePreference('contentLevel', 2);
    await activityStore.getState().save(progress);
    await saveCompositions([song]);
    const open = vi.spyOn(indexedDB, 'open');
    await changeStorageMode('guest');
    await preferencesStore.getState().updatePreference('contentLevel', 3);
    await activityStore.getState().save({ ...progress, position: 5 });
    await saveCompositions([]);
    expect(await loadCompositions()).toEqual([]);
    expect(await preferencesRepository.load()).toBeUndefined();
    expect(await activityRepository.loadAll()).toEqual([]);
    await expect(
      audioRepository.download({
        id: 'test',
        src: '/audio/test.mp3',
        title: 'test',
        transcript: 'test',
      }),
    ).rejects.toThrow('guest');
    expect(open).not.toHaveBeenCalled();
    expect(preferencesStore.getState().status).toBe('guest');
    await changeStorageMode('local');
    expect(preferencesStore.getState().preferences.contentLevel).toBe(2);
    expect(
      activityStore.getState().records['game:am-cao-am-tram']?.position,
    ).toBe(1);
    expect(await loadCompositions()).toEqual([song]);
  });
  it('reset keeps progress and does not derive difficulty from success', async () => {
    await preferencesStore.getState().updatePreference('contentLevel', 1);
    await preferencesStore.getState().updatePreference('volume', 0);
    await activityStore
      .getState()
      .save({ ...progress, completed: true, position: 24 });
    expect(preferencesStore.getState().preferences.contentLevel).toBe(1);
    await preferencesStore.getState().resetDefaults();
    expect(preferencesStore.getState().preferences).toEqual(defaultPreferences);
    expect(await activityRepository.loadAll()).toHaveLength(1);
    expect(await preferencesRepository.load()).toEqual(defaultPreferences);
  });
  it('deletes every app store and legacy data from guest, while retaining unrelated origin keys', async () => {
    await preferencesStore.getState().updatePreference('highContrast', true);
    await activityStore.getState().save(progress);
    await saveCompositions([song]);
    const db = await openDatabase();
    await db.put(
      'audioAssets',
      { src: '/audio/test.mp3', blob: new Blob(['audio']) },
      'test',
    );
    db.close();
    localStorage.setItem(MUSIC_STORAGE_KEY, 'legacy');
    localStorage.setItem('other-app', 'keep');
    await changeStorageMode('guest');
    await activityStore.getState().save({ ...progress, position: 10 });
    await deleteAllPersonalizationData();
    expect(storageSession.getState().mode).toBe('guest');
    expect(activityStore.getState().records).toEqual({});
    expect(preferencesStore.getState().preferences).toEqual(defaultPreferences);
    const check = await openDatabase();
    for (const store of Array.from(check.objectStoreNames))
      expect(await check.count(store)).toBe(0);
    check.close();
    expect(localStorage.getItem(MUSIC_STORAGE_KEY)).toBeNull();
    expect(localStorage.getItem('other-app')).toBe('keep');
    await changeStorageMode('local');
    expect(await preferencesRepository.load()).toBeUndefined();
    expect(await activityRepository.loadAll()).toEqual([]);
  });
  it('discards pending writes, hydration and failed retries after resetting a session', async () => {
    let finishLoad!: (value: unknown) => void;
    const repository = {
      load: vi.fn(
        () =>
          new Promise<unknown>((resolve) => {
            finishLoad = resolve;
          }),
      ),
      save: vi.fn().mockResolvedValue(undefined),
    };
    const preferences = createPreferencesStore(repository);
    const pending = preferences.getState().updatePreference('contentLevel', 3);
    beginStorageSession('guest');
    await preferences.getState().resetSession();
    finishLoad({ highContrast: true });
    await pending;
    expect(preferences.getState().preferences).toEqual(defaultPreferences);
    expect(repository.save).not.toHaveBeenCalled();
    const failed = {
      loadAll: vi.fn().mockResolvedValue([]),
      save: vi.fn().mockRejectedValue(new Error('quota')),
    };
    beginStorageSession('local');
    const activities = createActivityStore(failed);
    await activities.getState().save(progress);
    beginStorageSession('guest');
    await activities.getState().resetSession();
    await activities.getState().retry();
    expect(activities.getState().records).toEqual({});
    expect(failed.save).toHaveBeenCalledTimes(1);
  });
  it('does not restore a queued settings write after erasure', async () => {
    const write = preferencesStore
      .getState()
      .updatePreference('highContrast', true);
    const erase = deleteAllPersonalizationData();
    await Promise.all([write, erase]);
    expect(await preferencesRepository.load()).toBeUndefined();
    expect(preferencesStore.getState().preferences).toEqual(defaultPreferences);
  });
  it('reports deletion failure, stays usable as guest, and allows retry', async () => {
    await preferencesStore.getState().updatePreference('highContrast', true);
    await activityStore.getState().save(progress);
    await saveCompositions([song]);
    const originalClear = IDBObjectStore.prototype.clear;
    let clearCount = 0;
    const clear = vi
      .spyOn(IDBObjectStore.prototype, 'clear')
      .mockImplementation(function (this: IDBObjectStore) {
        if (++clearCount === 2) throw new Error('denied');
        return originalClear.call(this);
      });
    await expect(deleteAllPersonalizationData()).rejects.toThrow('denied');
    expect(storageSession.getState()).toMatchObject({
      mode: 'guest',
      busy: false,
    });
    const preserved = await openDatabase();
    expect(await preserved.count('preferences')).toBe(1);
    expect(await preserved.count('activityProgress')).toBe(1);
    expect(await preserved.count('compositions')).toBe(1);
    preserved.close();
    await preferencesStore.getState().updatePreference('largeText', true);
    expect(preferencesStore.getState().preferences.largeText).toBe(true);
    clear.mockRestore();
    await deleteAllPersonalizationData();
    expect(preferencesStore.getState().preferences).toEqual(defaultPreferences);
  });
});
