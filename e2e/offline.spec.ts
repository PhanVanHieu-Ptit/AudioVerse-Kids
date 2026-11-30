import { expect, test, type Page } from '@playwright/test';
import packages from '../src/content/offline/packages.json' with { type: 'json' };

const pack = packages.find((p) => p.id === 'story-ba-chu-heo-con')!;
const status = (page: Page) =>
  page.getByRole('status', { name: 'Trạng thái tải truyện' });
const start = (page: Page) =>
  page
    .getByRole('button', {
      name: /Tải truyện để nghe ngoại tuyến|Thử tải truyện lại|Kiểm tra bản lưu/,
    })
    .click();
async function controlled(page: Page) {
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
    if (!navigator.serviceWorker.controller)
      await new Promise<void>((resolve) =>
        navigator.serviceWorker.addEventListener(
          'controllerchange',
          () => resolve(),
          { once: true },
        ),
      );
  });
}
async function open(page: Page) {
  await page.goto('/stories/ba-chu-heo-con');
  await controlled(page);
  await expect(status(page)).toContainText('Chưa lưu đủ');
}
async function downloaded(page: Page) {
  await start(page);
  await expect(status(page)).toContainText('Đã lưu đủ âm thanh', {
    timeout: 20000,
  });
}
async function savedCount(page: Page) {
  return page.evaluate(async () => {
    const db = await new Promise<IDBDatabase>((resolve) => {
      const r = indexedDB.open('audioverse-kids');
      r.onsuccess = () => resolve(r.result);
    });
    try {
      return await new Promise<number>((resolve) => {
        const r = db
          .transaction('audioAssets')
          .objectStore('audioAssets')
          .count();
        r.onsuccess = () => resolve(r.result);
      });
    } finally {
      db.close();
    }
  });
}

test('first install distinguishes shell from undownloaded content and keeps install prompt across routes', async ({
  page,
}) => {
  await page.goto('/');
  await controlled(page);
  const manifest = await page.request.get('/manifest.webmanifest');
  expect((await manifest.json()).display).toBe('standalone');
  await expect(
    page.getByRole('status').filter({ hasText: 'Giao diện đã sẵn sàng' }),
  ).toBeVisible();
  await page.evaluate(() => {
    const event = new Event('beforeinstallprompt', { cancelable: true });
    Object.assign(event, {
      prompt: async () => undefined,
      userChoice: Promise.resolve({ outcome: 'accepted' }),
    });
    window.dispatchEvent(event);
  });
  await page.getByRole('link', { name: 'Cài đặt', exact: true }).click();
  await page
    .getByRole('button', { name: 'Cài đặt ứng dụng', exact: true })
    .click();
  await expect(page.getByText('Đã chấp nhận yêu cầu cài đặt.')).toBeVisible();
  await expect(page.getByText(/Dung lượng dự kiến:/)).toBeVisible();
  await page.getByLabel('Gói nội dung').selectOption(pack.id);
  await expect(
    page.getByRole('status', { name: `Trạng thái gói ${pack.id}` }),
  ).toContainText('Chưa lưu đủ gói');
});

test('partial download never reports ready and retry reuses verified files', async ({
  page,
}) => {
  await open(page);
  const first = pack.resources.find((r) => r.src.endsWith('.mp3'))!;
  const failed = pack.resources.filter((r) => r.src.endsWith('.mp3'))[1]!;
  let requests = 0;
  page.on('request', (request) => {
    if (request.url().endsWith(first.src)) requests++;
  });
  await page.route(`**${failed.src}`, (route) => route.abort());
  await start(page);
  await expect(status(page)).toContainText('Chưa tải đủ truyện');
  expect(await savedCount(page)).toBeGreaterThan(0);
  expect(requests).toBe(1);
  await page.unroute(`**${failed.src}`);
  await downloaded(page);
  expect(requests).toBe(1);
});

test('reload during a download leaves resumable files without a ready receipt', async ({
  page,
}) => {
  await open(page);
  const blocked = pack.resources.filter((r) => r.src.endsWith('.mp3'))[1]!;
  let release: () => void = () => undefined;
  const paused = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route(`**${blocked.src}`, async (route) => {
    await paused;
    await route.abort().catch(() => undefined);
  });
  await start(page);
  await expect.poll(() => savedCount(page)).toBeGreaterThan(1);
  await page.reload();
  release();
  await page.unroute(`**${blocked.src}`);
  await expect(status(page)).toContainText('Chưa lưu đủ');
  await downloaded(page);
});

test('same-size corruption is detected offline, repaired online and playable after offline reload', async ({
  page,
  context,
}, testInfo) => {
  await open(page);
  await downloaded(page);
  const asset = pack.resources.find((r) => r.src.endsWith('.mp3'))!;
  await page.evaluate(async (item) => {
    const db = await new Promise<IDBDatabase>((resolve) => {
      const r = indexedDB.open('audioverse-kids');
      r.onsuccess = () => resolve(r.result);
    });
    const tx = db.transaction('audioAssets', 'readwrite');
    tx.objectStore('audioAssets').put(
      { src: item.src, blob: new Blob([new Uint8Array(item.bytes).fill(42)]) },
      `asset:${item.src}:${item.sha256}`,
    );
    await new Promise<void>((resolve) => {
      tx.oncomplete = () => resolve();
    });
    db.close();
  }, asset);
  await context.setOffline(true);
  await page.reload();
  await expect(status(page)).toContainText('Chưa lưu đủ');
  await context.setOffline(false);
  let repaired = 0;
  page.on('request', (r) => {
    if (r.url().includes('/audio/stories/')) repaired++;
  });
  await downloaded(page);
  expect(repaired).toBe(1);
  await context.setOffline(true);
  await page.reload();
  await expect(status(page)).toContainText('Đã lưu đủ âm thanh');
  const snapshot = await page.evaluate(
    async (src) => (await fetch(src)).json(),
    pack.resources[0]!.src,
  );
  expect(snapshot.title).toBe('Ba chú heo con');
  await page.getByRole('button', { name: 'Phát', exact: true }).click();
  await expect(
    page.getByRole('status', { name: 'Trạng thái âm thanh', exact: true }),
  ).toContainText('Đang phát');
  await page
    .getByRole('region', { name: 'Nghe truyện ngoại tuyến' })
    .screenshot({
      path: testInfo.outputPath('offline-ready.png'),
    });
});

test('game package data and recordings work offline after a fresh route navigation', async ({
  page,
  context,
}) => {
  const games = packages.find((p) => p.id === 'games')!;
  await page.goto('/settings');
  await controlled(page);
  const state = page.getByRole('status', { name: 'Trạng thái gói games' });
  await expect(state).toContainText('Chưa lưu đủ');
  await page.getByRole('button', { name: 'Tải hoặc tiếp tục tải gói' }).click();
  await expect(state).toContainText('Gói sẵn sàng ngoại tuyến', {
    timeout: 20000,
  });
  await context.setOffline(true);
  const snapshot = await page.evaluate(
    async (src) => (await fetch(src)).json(),
    games.resources[0]!.src,
  );
  expect(snapshot.activityGames).toHaveLength(8);
  await page.goto('/games/doan-tieng-dong-vat');
  await page.evaluate(() => {
    const original = window.fetch;
    window.fetch = (...args) => {
      if (String(args[0]).includes('/audio/animals/'))
        throw new Error('Network must not be used for downloaded recordings');
      return original(...args);
    };
  });
  await page.getByRole('button', { name: 'Bắt đầu trò chơi' }).click();
  await page
    .getByRole('button', { name: 'Nghe âm thanh', exact: true })
    .click();
  await expect(
    page.getByRole('button', { name: 'Dừng âm thanh', exact: true }),
  ).toBeVisible();
  await expect(page.getByRole('alert')).toHaveCount(0);
});

test('evicted content invalidates readiness even when its receipt survives', async ({
  page,
  context,
}) => {
  await open(page);
  await downloaded(page);
  await page.evaluate(async () => {
    const db = await new Promise<IDBDatabase>((resolve) => {
      const r = indexedDB.open('audioverse-kids');
      r.onsuccess = () => resolve(r.result);
    });
    const tx = db.transaction('audioAssets', 'readwrite');
    tx.objectStore('audioAssets').clear();
    await new Promise<void>((resolve) => {
      tx.oncomplete = () => resolve();
    });
    db.close();
  });
  await context.setOffline(true);
  await page.reload();
  await expect(status(page)).toContainText('Chưa lưu đủ');
});

test('corrupt shell revokes package readiness and supports explicit online repair', async ({
  page,
  context,
}) => {
  await open(page);
  await downloaded(page);
  await page.evaluate(async () => {
    for (const name of await caches.keys()) {
      const cache = await caches.open(name);
      for (const key of await cache.keys()) {
        if (new URL(key.url).pathname.endsWith('/icons/icon-192.png'))
          await cache.put(key, new Response('invalid icon', { status: 200 }));
      }
    }
  });
  await context.setOffline(true);
  await page.reload();
  await expect(status(page)).toContainText('giao diện chưa đầy đủ');
  await expect(
    page
      .getByRole('status')
      .filter({ hasText: 'Bộ nhớ giao diện chưa đầy đủ' }),
  ).toBeVisible();
  await context.setOffline(false);
  await page
    .getByRole('button', { name: 'Khôi phục giao diện ngoại tuyến' })
    .click();
  await expect(
    page.getByRole('status').filter({ hasText: 'Giao diện đã sẵn sàng' }),
  ).toBeVisible();
  await downloaded(page);
});

for (const mode of ['estimate', 'write'] as const) {
  test(`low storage (${mode}) shows quota guidance and never reports ready`, async ({
    page,
  }) => {
    await open(page);
    await page.evaluate((mode) => {
      if (mode === 'estimate')
        Object.defineProperty(navigator.storage, 'estimate', {
          configurable: true,
          value: async () => ({ quota: 1, usage: 1 }),
        });
      else {
        const put = IDBObjectStore.prototype.put;
        IDBObjectStore.prototype.put = function (...args) {
          if (this.name === 'audioAssets')
            throw new DOMException('Storage full', 'QuotaExceededError');
          return put.apply(this, args);
        };
      }
    }, mode);
    await start(page);
    await expect(status(page)).toContainText('Không đủ dung lượng');
    await expect(status(page)).not.toContainText('Đã lưu đủ');
    await page.reload();
    await expect(status(page)).toContainText('Chưa lưu đủ');
    await downloaded(page);
  });
}
