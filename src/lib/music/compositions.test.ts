import { deleteDB } from 'idb';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  loadCompositions,
  MUSIC_STORAGE_KEY,
  saveCompositions,
  type Composition,
} from './compositions';
import { openDatabase } from '@/lib/storage/database';

const song: Composition = {
  id: 'one',
  name: 'Vườn nhỏ',
  tempo: 100,
  steps: [{ note: 'C4', instrument: 'flute', beats: 1 }],
};
beforeEach(async () => {
  localStorage.clear();
  await deleteDB('audioverse-kids');
});
afterEach(() => vi.restoreAllMocks());

describe('IndexedDB music library', () => {
  it('saves, reloads, updates and deletes without shared references', async () => {
    expect(await loadCompositions()).toEqual([]);
    await saveCompositions([song]);
    const loaded = await loadCompositions();
    loaded[0]!.name = 'Bản sửa';
    expect((await loadCompositions())[0]!.name).toBe('Vườn nhỏ');
    await saveCompositions(loaded);
    expect((await loadCompositions())[0]!.name).toBe('Bản sửa');
    await saveCompositions([]);
    expect(await loadCompositions()).toEqual([]);
    expect(localStorage.getItem(MUSIC_STORAGE_KEY)).toBeNull();
  });
  it('migrates the legacy library after committing IndexedDB', async () => {
    localStorage.setItem(
      MUSIC_STORAGE_KEY,
      JSON.stringify({ version: 1, songs: [song] }),
    );
    expect(await loadCompositions()).toEqual([song]);
    expect(localStorage.getItem(MUSIC_STORAGE_KEY)).toBeNull();
    expect(await loadCompositions()).toEqual([song]);
  });
  it.each([
    '{bad',
    '{"version":2,"songs":[]}',
    JSON.stringify({ version: 1, songs: [song, song] }),
    JSON.stringify({ version: 1, songs: [{ ...song, tempo: 900 }] }),
  ])('preserves invalid legacy data for recovery: %s', async (raw) => {
    localStorage.setItem(MUSIC_STORAGE_KEY, raw);
    await expect(loadCompositions()).rejects.toThrow();
    expect(localStorage.getItem(MUSIC_STORAGE_KEY)).toBe(raw);
  });
  it('bounds storage and surfaces quota failures without losing the saved library', async () => {
    await expect(
      saveCompositions(
        Array.from({ length: 31 }, (_, i) => ({ ...song, id: String(i) })),
      ),
    ).rejects.toThrow();
    await expect(saveCompositions([{ ...song, name: ' ' }])).rejects.toThrow();
    await saveCompositions([song]);
    const put = vi
      .spyOn(IDBObjectStore.prototype, 'put')
      .mockImplementation(() => {
        throw new DOMException('Full', 'QuotaExceededError');
      });
    await expect(saveCompositions([])).rejects.toThrow('Full');
    put.mockRestore();
    expect(await loadCompositions()).toEqual([song]);
  });
  it('preserves a future library version on save', async () => {
    const db = await openDatabase();
    await db.put('compositions', { version: 2, songs: [] }, 'library');
    db.close();
    await expect(saveCompositions([song])).rejects.toThrow();
  });
});
