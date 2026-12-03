import { expect, test } from '@playwright/test';
import { activityGames } from '../src/content/activityGames';
import { games } from '../src/content/games';
import stories from '../src/content/stories/stories.json' with { type: 'json' };

test('release: production routes have no console errors or unhandled runtime errors', async ({
  page,
}, testInfo) => {
  test.setTimeout(120_000);
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(`runtime: ${error.message}`));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(`console: ${message.text()}`);
  });
  const routes = [
    '/',
    '/stories',
    '/games',
    '/music',
    '/learning',
    '/teacher',
    '/settings',
    '/help',
    ...stories.map((story) => `/stories/${story.id}`),
    ...[...activityGames, ...games].map((game) => `/games/${game.id}`),
  ];
  for (const route of routes) {
    await page.goto(route);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await expect(page.getByRole('heading', { level: 1 })).toBeFocused();
    await expect(
      page.getByRole('heading', { name: 'Ứng dụng đang gặp sự cố' }),
    ).toHaveCount(0);
    await expect(page.locator('html')).toHaveAttribute('lang', 'vi');
  }
  await testInfo.attach('console-runtime.json', {
    body: JSON.stringify({ routes, errors }, null, 2),
    contentType: 'application/json',
  });
  expect(errors).toEqual([]);
});

test('release: manifest, shortcuts and PNG icons are served by the production build', async ({
  page,
  request,
}) => {
  await page.goto('/');
  const manifestURL = await page
    .locator('link[rel="manifest"]')
    .getAttribute('href');
  expect(manifestURL).toBeTruthy();
  const response = await request.get(manifestURL!);
  expect(response.ok()).toBe(true);
  const manifest = await response.json();
  expect(manifest).toMatchObject({
    id: '/',
    lang: 'vi',
    dir: 'ltr',
    start_url: '/',
    scope: '/',
    display: 'standalone',
  });
  expect(manifest.shortcuts.map((item: { url: string }) => item.url)).toEqual([
    '/stories',
    '/games',
    '/help',
  ]);
  expect(manifest.icons).toEqual(
    expect.arrayContaining([
      expect.objectContaining({ sizes: '192x192', type: 'image/png' }),
      expect.objectContaining({
        sizes: '512x512',
        type: 'image/png',
        purpose: 'maskable',
      }),
    ]),
  );
  for (const icon of manifest.icons) {
    const iconResponse = await request.get(icon.src);
    expect(iconResponse.ok()).toBe(true);
    expect(iconResponse.headers()['content-type']).toContain('image/png');
    const bytes = await iconResponse.body();
    expect(bytes.subarray(0, 8).toString('hex')).toBe('89504e470d0a1a0a');
    expect(`${bytes.readUInt32BE(16)}x${bytes.readUInt32BE(20)}`).toBe(
      icon.sizes,
    );
    expect(
      await page.evaluate(async (src: string) => {
        const image = new Image();
        image.src = src;
        await image.decode();
        return image.naturalWidth > 0;
      }, icon.src),
    ).toBe(true);
  }
});

test('release: network loss is announced and offline settings remain reachable by keyboard', async ({
  page,
  context,
}, testInfo) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toBeFocused();
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
    if (!navigator.serviceWorker.controller) {
      await new Promise<void>((resolve) =>
        navigator.serviceWorker.addEventListener(
          'controllerchange',
          () => resolve(),
          { once: true },
        ),
      );
    }
  });
  await context.setOffline(true);
  const network = page.getByRole('complementary', { name: 'Kết nối mạng' });
  await expect(network.getByRole('status')).toContainText('mất kết nối mạng');
  await network.screenshot({
    path: testInfo.outputPath('offline-notice.png'),
  });
  const link = network.getByRole('link', {
    name: 'Quản lý nội dung ngoại tuyến',
  });
  for (
    let step = 0;
    step < 100 &&
    !(await link.evaluate((node) => node === document.activeElement));
    step++
  ) {
    await page.keyboard.press('Tab');
  }
  await expect(link).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(
    page.getByRole('heading', { name: 'Cài đặt cho em' }),
  ).toBeFocused();
  await expect(
    page.getByRole('heading', { name: 'Nội dung ngoại tuyến' }),
  ).toBeVisible();
  await page.reload();
  await expect(network.getByRole('status')).toContainText('mất kết nối mạng');
  await context.setOffline(false);
  await expect(network.getByRole('status')).toBeEmpty();
  await expect(link).toHaveCount(0);
});
