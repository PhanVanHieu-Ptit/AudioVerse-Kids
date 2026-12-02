import { act, renderHook } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { GameAudio } from '@/engines/audio/GameAudio';
import { stopAudio } from '@/engines/audio/audioFocus';
import { memorySounds } from '@/content/gameSounds';
import { deferred } from '@/test/audioTestUtils';
import { useGameAudio } from './useGameAudio';

afterEach(() => vi.unstubAllGlobals());

it('does not revive pending playback after narration takes audio focus', async () => {
  const pending = deferred<void>();
  vi.spyOn(GameAudio.prototype, 'play').mockReturnValue(pending.promise);
  const { result } = renderHook(() => useGameAudio());
  let playing: Promise<void> | undefined;
  act(() => {
    playing = result.current.play(memorySounds[0]!);
  });
  expect(result.current.status).toBe('loading');
  act(() => stopAudio());
  await act(async () => {
    pending.resolve();
    await playing;
  });
  expect(result.current.status).toBe('idle');
});

it('stops and disposes all game audio on unmount', async () => {
  vi.spyOn(GameAudio.prototype, 'play').mockResolvedValue();
  const dispose = vi.spyOn(GameAudio.prototype, 'dispose').mockResolvedValue();
  const { result, unmount } = renderHook(() => useGameAudio());
  await act(() => result.current.play(memorySounds[0]!));
  expect(result.current.status).toBe('playing');
  unmount();
  expect(dispose).toHaveBeenCalledOnce();
});

it('ignores a stale playback failure after a newer request starts', async () => {
  const first = deferred<void>();
  vi.spyOn(GameAudio.prototype, 'play')
    .mockReturnValueOnce(first.promise)
    .mockResolvedValueOnce();
  const { result } = renderHook(() => useGameAudio());
  let oldRequest: Promise<void> | undefined;
  act(() => {
    oldRequest = result.current.play(memorySounds[0]!);
  });
  await act(() => result.current.play(memorySounds[1]!));
  expect(result.current.status).toBe('playing');
  await act(async () => {
    first.reject(new Error('Old network request failed'));
    await oldRequest;
  });
  expect(result.current.status).toBe('playing');
});

it('recovers after a missing recording without remounting the game', async () => {
  vi.spyOn(GameAudio.prototype, 'play')
    .mockRejectedValueOnce(new Error('Recording unavailable'))
    .mockResolvedValueOnce();
  const { result } = renderHook(() => useGameAudio());
  await act(() => result.current.play(memorySounds[0]!));
  expect(result.current.status).toBe('error');
  await act(() => result.current.play(memorySounds[0]!));
  expect(result.current.status).toBe('playing');
});

it('stops hidden-page playback and ignores its pending completion', async () => {
  const pending = deferred<void>();
  vi.spyOn(GameAudio.prototype, 'play').mockReturnValue(pending.promise);
  const stop = vi.spyOn(GameAudio.prototype, 'stop');
  const { result } = renderHook(() => useGameAudio());
  let request: Promise<void> | undefined;
  act(() => {
    request = result.current.play(memorySounds[0]!);
  });
  vi.spyOn(document, 'hidden', 'get').mockReturnValue(true);
  act(() => {
    document.dispatchEvent(new Event('visibilitychange'));
  });
  expect(stop).toHaveBeenCalled();
  expect(result.current.status).toBe('idle');
  await act(async () => {
    pending.resolve();
    await request;
  });
  expect(result.current.status).toBe('idle');
});

it('does not affect a newly mounted game when an unmounted request resolves', async () => {
  const pending = deferred<void>();
  vi.spyOn(GameAudio.prototype, 'play')
    .mockReturnValueOnce(pending.promise)
    .mockResolvedValueOnce();
  const first = renderHook(() => useGameAudio());
  let oldRequest: Promise<void> | undefined;
  act(() => {
    oldRequest = first.result.current.play(memorySounds[0]!);
  });
  first.unmount();
  const second = renderHook(() => useGameAudio());
  await act(() => second.result.current.play(memorySounds[1]!));
  await act(async () => {
    pending.resolve();
    await oldRequest;
  });
  expect(second.result.current.status).toBe('playing');
});
