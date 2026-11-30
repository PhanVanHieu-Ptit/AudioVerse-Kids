import { Blob as NodeBlob } from 'node:buffer';
import { createHash, webcrypto } from 'node:crypto';
import { deleteDB } from 'idb';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { audioRepository } from '../src/lib/storage/audioRepository';
import { openDatabase } from '../src/lib/storage/database';
import { beginStorageSession } from '../src/lib/storage/storageSession';
import {
  downloadError,
  downloadPackage,
  inspectPackage,
  packageKey,
} from '../src/lib/offline/packages';
import type { ContentPackage, PackageResource } from '../src/lib/offline/types';

const bodies = new Map([
  ['/a.v1.json', '{"a":1}'],
  ['/b.v1.mp3', 'audio 1'],
  ['/a.v2.json', '{"a":2}'],
]);
function resource(src: string): PackageResource {
  const body = bodies.get(src)!;
  return {
    id: src,
    src,
    bytes: Buffer.byteLength(body),
    sha256: createHash('sha256').update(body).digest('hex'),
  };
}
const a = resource('/a.v1.json');
const b = resource('/b.v1.mp3');
const next = resource('/a.v2.json');
const pack: ContentPackage = {
  id: 'test',
  title: 'Test',
  version: 'v1',
  resources: [a, b],
  bytes: a.bytes + b.bytes,
};
const signal = () => new AbortController().signal;
const download = (item = pack, progress = vi.fn()) =>
  downloadPackage(item, signal(), progress);
let fetcher: ReturnType<typeof vi.fn<typeof fetch>>;
beforeEach(async () => {
  vi.stubGlobal('Blob', NodeBlob);
  vi.stubGlobal('crypto', webcrypto);
  beginStorageSession('local');
  await deleteDB('audioverse-kids');
  fetcher = vi.fn<typeof fetch>(
    async (url) => new Response(bodies.get(String(url)), { status: 200 }),
  );
  vi.stubGlobal('fetch', fetcher);
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

async function replace(item: PackageResource, text?: string) {
  const db = await openDatabase();
  try {
    if (text === undefined) await db.delete('audioAssets', packageKey(item));
    else
      await db.put(
        'audioAssets',
        { src: item.src, blob: new Blob([text]) },
        packageKey(item),
      );
  } finally {
    db.close();
  }
}

describe('verified versioned content packages', () => {
  it('commits only a complete verified package and reports byte/file progress', async () => {
    expect((await inspectPackage(pack)).ready).toBe(false);
    const progress = vi.fn();
    await download(pack, progress);
    expect(await inspectPackage(pack)).toMatchObject({
      ready: true,
      completed: 2,
      bytes: pack.bytes,
    });
    expect(progress.mock.calls.at(-1)?.[0]).toEqual({
      completed: 2,
      total: 2,
      bytes: pack.bytes,
      totalBytes: pack.bytes,
    });
    fetcher.mockClear();
    await download();
    expect(fetcher).not.toHaveBeenCalled();
  });

  it('keeps a partial download honest and resumes without fetching completed files', async () => {
    fetcher.mockImplementation(async (url) => {
      if (url === b.src) throw new TypeError('Offline');
      return new Response(bodies.get(String(url)));
    });
    await expect(download()).rejects.toThrow('Offline');
    expect(await inspectPackage(pack)).toMatchObject({
      ready: false,
      completed: 1,
    });
    fetcher.mockImplementation(
      async (url) => new Response(bodies.get(String(url))),
    );
    fetcher.mockClear();
    await download();
    expect(fetcher.mock.calls.map(([url]) => url)).toEqual([b.src]);
    expect((await inspectPackage(pack)).ready).toBe(true);
  });

  it('retains completed files across cancellation and accepts retry', async () => {
    const controller = new AbortController();
    await expect(
      downloadPackage(pack, controller.signal, (p) => {
        if (p.completed === 1) controller.abort();
      }),
    ).rejects.toMatchObject({ name: 'AbortError' });
    expect(await inspectPackage(pack)).toMatchObject({
      ready: false,
      completed: 1,
    });
    await download();
    expect((await inspectPackage(pack)).ready).toBe(true);
  });

  it('detects same-size corruption, missing files and missing receipts, then repairs', async () => {
    await download();
    await replace(b, 'audio X');
    expect(await inspectPackage(pack)).toMatchObject({
      ready: false,
      completed: 1,
    });
    await download();
    await replace(a);
    expect((await inspectPackage(pack)).ready).toBe(false);
    await download();
    const db = await openDatabase();
    await db.delete('preferences', 'offline-package:test:v1');
    db.close();
    expect((await inspectPackage(pack)).ready).toBe(false);
    fetcher.mockClear();
    await download();
    expect(fetcher).not.toHaveBeenCalled();
    expect((await inspectPackage(pack)).ready).toBe(true);
  });

  it('preserves the committed old package when a new version fails, then updates safely', async () => {
    await download();
    const updated: ContentPackage = {
      ...pack,
      version: 'v2',
      resources: [next, b],
    };
    fetcher.mockRejectedValueOnce(new TypeError('Interrupted update'));
    await expect(download(updated)).rejects.toThrow('Interrupted update');
    expect((await inspectPackage(pack)).ready).toBe(true);
    expect(await inspectPackage(updated)).toMatchObject({
      ready: false,
      previousVersion: true,
    });
    await download(updated);
    expect((await inspectPackage(updated)).ready).toBe(true);
    expect((await inspectPackage(pack)).ready).toBe(true);
    expect(
      await audioRepository.read({ ...a, title: '', transcript: '' }),
    ).toBeDefined();
  });

  it('preserves bytes for active readers even when a publisher reuses a URL', async () => {
    await download();
    const body = '{"a":9}';
    const changed = {
      ...a,
      sha256: createHash('sha256').update(body).digest('hex'),
    };
    const updated = { ...pack, version: 'v2', resources: [changed, next] };
    fetcher.mockImplementation(async (url) => {
      if (url === next.src) throw new TypeError('Interrupted');
      return new Response(body);
    });
    await expect(download(updated)).rejects.toThrow('Interrupted');
    expect((await inspectPackage(pack)).ready).toBe(true);
    const old = await audioRepository.read({ ...a, title: '', transcript: '' });
    expect(await old?.text()).toBe(bodies.get(a.src));
  });

  it('handles storage estimates and actual quota errors without destroying old content', async () => {
    await download();
    const updated: ContentPackage = {
      ...pack,
      version: 'v2',
      resources: [next, b],
    };
    Object.defineProperty(navigator, 'storage', {
      configurable: true,
      value: { estimate: async () => ({ usage: 100, quota: 101 }) },
    });
    try {
      await expect(download(updated)).rejects.toMatchObject({
        name: 'QuotaExceededError',
      });
      expect((await inspectPackage(pack)).ready).toBe(true);
    } finally {
      Reflect.deleteProperty(navigator, 'storage');
    }
    vi.spyOn(audioRepository, 'download').mockRejectedValueOnce(
      new DOMException('Full', 'QuotaExceededError'),
    );
    await expect(download(updated)).rejects.toMatchObject({
      name: 'QuotaExceededError',
    });
    expect((await inspectPackage(pack)).ready).toBe(true);
    expect(
      downloadError(new DOMException('Full', 'QuotaExceededError')),
    ).toContain('Không đủ dung lượng');
    await download(updated);
    expect((await inspectPackage(updated)).ready).toBe(true);
  });

  it('rejects truncated or checksum-invalid responses without committing readiness', async () => {
    fetcher.mockResolvedValueOnce(new Response('bad'));
    await expect(download()).rejects.toThrow('size mismatch');
    fetcher.mockResolvedValueOnce(new Response('{"a":9}'));
    await expect(download()).rejects.toThrow('checksum mismatch');
    expect((await inspectPackage(pack)).ready).toBe(false);
  });

  it('does not commit after storage session changes or for an empty package', async () => {
    await expect(
      downloadPackage(pack, signal(), (p) => {
        if (p.completed === 1) beginStorageSession('guest');
      }),
    ).rejects.toThrow('Phiên lưu trữ');
    beginStorageSession('local');
    expect((await inspectPackage(pack)).ready).toBe(false);
    await expect(download({ ...pack, resources: [] })).rejects.toThrow(
      'bắt buộc',
    );
    expect((await inspectPackage({ ...pack, resources: [] })).ready).toBe(
      false,
    );
  });
});
