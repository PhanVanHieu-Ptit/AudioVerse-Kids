import { openDatabase } from '@/lib/storage/database';
import {
  isGuest,
  localOperation,
  storageGeneration,
} from '@/lib/storage/storageSession';
import {
  isMusicStep,
  MAX_MUSIC_STEPS,
  type MusicStep,
} from '@/engines/music/InstrumentLibrary';

export const MUSIC_STORAGE_KEY = 'audioverse.music.v1';
export const MAX_COMPOSITIONS = 30;
export interface Composition {
  id: string;
  name: string;
  tempo: number;
  steps: MusicStep[];
}

function isComposition(value: unknown): value is Composition {
  if (!value || typeof value !== 'object') return false;
  const song = value as Partial<Composition>;
  return (
    typeof song.id === 'string' &&
    song.id.length > 0 &&
    song.id.length <= 80 &&
    typeof song.name === 'string' &&
    song.name.trim().length > 0 &&
    song.name.length <= 80 &&
    typeof song.tempo === 'number' &&
    Number.isFinite(song.tempo) &&
    song.tempo >= 60 &&
    song.tempo <= 160 &&
    Array.isArray(song.steps) &&
    song.steps.length > 0 &&
    song.steps.length <= MAX_MUSIC_STEPS &&
    song.steps.every(isMusicStep)
  );
}

function validSongs(value: unknown): value is Composition[] {
  return (
    Array.isArray(value) &&
    value.length <= MAX_COMPOSITIONS &&
    value.every(isComposition) &&
    new Set(value.map((song) => song.id)).size === value.length
  );
}

let guestSongs: Composition[] = [];
let guestGeneration = -1;
export function resetCompositionSession() {
  guestGeneration = storageGeneration();
  guestSongs = [];
}
function guestLibrary() {
  if (guestGeneration !== storageGeneration()) {
    resetCompositionSession();
  }
  return guestSongs;
}
function parseLibrary(data: unknown): Composition[] {
  if (
    !data ||
    typeof data !== 'object' ||
    !('version' in data) ||
    data.version !== 1 ||
    !('songs' in data) ||
    !validSongs(data.songs)
  )
    throw new Error('Invalid music storage');
  return data.songs.map((song) => ({
    id: song.id,
    name: song.name,
    tempo: song.tempo,
    steps: song.steps.map((step) => ({
      note: step.note,
      instrument: step.instrument,
      beats: step.beats,
    })),
  }));
}

export async function loadCompositions(): Promise<Composition[]> {
  if (isGuest()) return structuredClone(guestLibrary());
  return localOperation(async () => {
    const db = await openDatabase();
    try {
      const saved = await db.get('compositions', 'library');
      if (saved !== undefined) return parseLibrary(saved);
      // Import the old localStorage library only once, after a successful IDB commit.
      let raw: string | null = null;
      try {
        raw = localStorage.getItem(MUSIC_STORAGE_KEY);
      } catch {
        return [];
      }
      if (raw === null) return [];
      if (raw.length > 300_000) throw new Error('Music storage too large');
      const songs = parseLibrary(JSON.parse(raw));
      await db.put('compositions', { version: 1, songs }, 'library');
      localStorage.removeItem(MUSIC_STORAGE_KEY);
      return songs;
    } finally {
      db.close();
    }
  }, []);
}

/** Commit before changing the UI so storage failures never pretend to save. */
export async function saveCompositions(songs: Composition[]) {
  const clean = parseLibrary({ version: 1, songs });
  if (isGuest()) {
    guestLibrary();
    guestSongs = structuredClone(clean);
    return;
  }
  return localOperation(async () => {
    const db = await openDatabase();
    try {
      const current = await db.get('compositions', 'library');
      if (current !== undefined) parseLibrary(current);
      await db.put('compositions', { version: 1, songs: clean }, 'library');
    } finally {
      db.close();
    }
  }, undefined);
}
