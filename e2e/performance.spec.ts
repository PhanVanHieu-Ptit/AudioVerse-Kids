import { test, expect } from '@playwright/test';

declare global {
  interface Window {
    performanceAudioAudit: {
      created: number;
      closed: number;
      decodes: { milliseconds: number; pcmBytes: number }[];
    };
  }
}

test('shell caches only essential guidance and a tone game does not evaluate other game engines', async ({
  page,
  context,
}) => {
  const audioRequests: string[] = [];
  context.on('request', (request) => {
    if (/\.(mp3|ogg|wav|m4a)(\?|$)/.test(request.url()))
      audioRequests.push(request.url());
  });
  await page.goto('/');
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  const scripts = () =>
    page.evaluate(() =>
      performance
        .getEntriesByType('resource')
        .map((entry) => entry.name)
        .filter((name) => name.endsWith('.js')),
    );
  expect(
    (await scripts()).some((url) =>
      /\/(GamePage|ToneGame|ActivityGame|MusicPage)-/.test(url),
    ),
  ).toBe(false);
  await page.getByRole('link', { name: 'Trò chơi', exact: true }).click();
  await page
    .getByRole('link', { name: 'Mở trò chơi: Âm cao hay âm trầm?' })
    .click();
  await expect(
    page.getByRole('button', { name: 'Bắt đầu trò chơi' }),
  ).toBeVisible();
  const loaded = await scripts();
  expect(loaded.some((url) => /\/ToneGame-/.test(url))).toBe(true);
  expect(
    loaded.some((url) => /\/(ActivityGame|useGameAudio|MusicPage)-/.test(url)),
  ).toBe(false);
  expect(
    audioRequests.every((url) =>
      /\/audio\/guidance\/(?:app-help\.v1|audio-error\.v1|settings\.v1|music-[a-z-]+\.v2)\.mp3(?:\?|$)/.test(
        url,
      ),
    ),
  ).toBe(true);
  const cachedAudio = await page.evaluate(async () => {
    const requests = (
      await Promise.all(
        (await caches.keys()).map(async (name) =>
          (await caches.open(name)).keys(),
        ),
      )
    ).flat();
    return requests
      .map((request) => request.url)
      .filter((url) => /\.mp3(?:\?|$)/.test(url));
  });
  expect(cachedAudio).toHaveLength(17);
  expect(cachedAudio.every((url) => url.includes('/audio/guidance/'))).toBe(
    true,
  );
});

test('real recording decode is reused on replay and AudioContexts close after leaving', async ({
  page,
}, testInfo) => {
  await page.addInitScript(() => {
    const NativeAudioContext = window.AudioContext;
    const audit = (window.performanceAudioAudit = {
      created: 0,
      closed: 0,
      decodes: [] as { milliseconds: number; pcmBytes: number }[],
    });
    window.AudioContext = class extends NativeAudioContext {
      constructor(options?: AudioContextOptions) {
        super(options);
        audit.created++;
      }
      override async decodeAudioData(data: ArrayBuffer) {
        const start = performance.now();
        const buffer = await super.decodeAudioData(data);
        audit.decodes.push({
          milliseconds: performance.now() - start,
          pcmBytes: buffer.length * buffer.numberOfChannels * 4,
        });
        return buffer;
      }
      override async close() {
        await super.close();
        audit.closed++;
      }
    };
  });
  await page.goto('/games');
  for (let cycle = 1; cycle <= 3; cycle++) {
    await page
      .getByRole('link', { name: 'Mở trò chơi: Đoán tiếng động vật' })
      .click();
    await page
      .getByRole('button', { name: /^(Bắt đầu|Tiếp tục) trò chơi$/ })
      .click();
    for (let play = 0; play < 2; play++) {
      await page
        .getByRole('button', { name: 'Nghe âm thanh', exact: true })
        .click();
      await expect(
        page.getByRole('button', { name: 'Dừng âm thanh', exact: true }),
      ).toBeVisible();
      await page
        .getByRole('button', { name: 'Dừng âm thanh', exact: true })
        .click();
    }
    expect(
      await page.evaluate(() => window.performanceAudioAudit.decodes.length),
    ).toBe(cycle);
    await page.getByRole('link', { name: 'Về danh sách trò chơi' }).click();
    await page.getByRole('button', { name: 'Lưu và tạm rời' }).click();
    await expect(
      page.getByRole('heading', { name: 'Trò chơi', exact: true }),
    ).toBeVisible();
    await expect
      .poll(() => page.evaluate(() => window.performanceAudioAudit.closed))
      .toBe(cycle);
  }
  const audit = await page.evaluate(() => window.performanceAudioAudit);
  expect(audit.created).toBe(3);
  expect(audit.closed).toBe(3);
  expect(
    audit.decodes.every(
      (item) => Number.isFinite(item.milliseconds) && item.pcmBytes > 0,
    ),
  ).toBe(true);
  await testInfo.attach('real-audio-decode', {
    body: JSON.stringify(audit, null, 2),
    contentType: 'application/json',
  });
});
