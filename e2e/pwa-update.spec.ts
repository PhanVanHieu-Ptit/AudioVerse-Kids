import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, resolve, sep } from 'node:path';
import { test, expect } from '@playwright/test';

// Serve two SW revisions from a real origin: page routing cannot intercept SW installs.
test('failed SW install keeps active caches; successful update waits for acceptance and works offline', async ({
  page,
  context,
}) => {
  let revision = 'initial';
  const root = resolve('dist');
  const mime: Record<string, string> = {
    '.js': 'text/javascript',
    '.html': 'text/html',
    '.css': 'text/css',
    '.json': 'application/json',
    '.webmanifest': 'application/manifest+json',
    '.mp3': 'audio/mpeg',
    '.png': 'image/png',
    '.svg': 'image/svg+xml',
  };
  const server = createServer((request, response) => {
    void (async () => {
      const path = new URL(request.url!, 'http://localhost').pathname;
      response.setHeader('Cache-Control', 'no-store');
      if (path === '/sw.js') {
        let source = await readFile(resolve(root, 'sw.js'), 'utf8');
        source += `\n// test worker revision: ${revision}\n`;
        if (revision === 'broken')
          source +=
            "self.addEventListener('install', event => event.waitUntil(Promise.reject(new Error('simulated install failure'))));";
        response.setHeader('Content-Type', 'text/javascript');
        response.end(source);
        return;
      }
      const file = resolve(root, `.${extname(path) ? path : '/index.html'}`);
      if (!file.startsWith(`${root}${sep}`)) {
        response.writeHead(403).end();
        return;
      }
      response.setHeader(
        'Content-Type',
        mime[extname(file)] ?? 'application/octet-stream',
      );
      response.end(await readFile(file));
    })().catch(() => response.writeHead(404).end());
  });
  await new Promise<void>((ready) => server.listen(0, '127.0.0.1', ready));
  const address = server.address();
  if (!address || typeof address === 'string')
    throw new Error('Missing server address');
  try {
    await page.goto(`http://127.0.0.1:${address.port}/`);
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
    await expect(page.getByText(/Giao diện đã sẵn sàng/)).toBeVisible();
    const keys = await page.evaluate(async () => {
      const names = await caches.keys();
      return (
        await Promise.all(
          names.map(async (n) =>
            (await (await caches.open(n)).keys()).map((k) => k.url),
          ),
        )
      )
        .flat()
        .sort();
    });
    revision = 'broken';
    const failed = await page.evaluate(async () => {
      const registration = (await navigator.serviceWorker.getRegistration())!;
      const previous = registration.active;
      await registration.update();
      const worker = registration.installing;
      if (worker && worker.state !== 'redundant')
        await new Promise<void>((resolve) =>
          worker.addEventListener('statechange', () => {
            if (worker.state === 'redundant') resolve();
          }),
        );
      return registration.active === previous && registration.waiting === null;
    });
    expect(failed).toBe(true);
    expect(
      await page.evaluate(async () => {
        const names = await caches.keys();
        return (
          await Promise.all(
            names.map(async (n) =>
              (await (await caches.open(n)).keys()).map((k) => k.url),
            ),
          )
        )
          .flat()
          .sort();
      }),
    ).toEqual(keys);
    await context.setOffline(true);
    await page.goto(new URL('/games', page.url()).href);
    await expect(
      page.getByRole('heading', { name: 'Trò chơi', exact: true }),
    ).toBeVisible();
    await context.setOffline(false);
    revision = 'valid-update';
    await page.evaluate(async () => {
      await (await navigator.serviceWorker.getRegistration())!.update();
    });
    await expect(
      page.getByRole('button', { name: 'Cập nhật ứng dụng' }),
    ).toBeVisible();
    await Promise.all([
      page.waitForEvent('load'),
      page.getByRole('button', { name: 'Cập nhật ứng dụng' }).click(),
    ]);
    await expect
      .poll(() =>
        page.evaluate(
          async () =>
            (await navigator.serviceWorker.getRegistration())!.waiting ===
              null && navigator.serviceWorker.controller?.state === 'activated',
        ),
      )
      .toBe(true);
    await context.setOffline(true);
    await page.reload();
    await expect(
      page.getByRole('heading', { name: 'Trò chơi', exact: true }),
    ).toBeVisible();
  } finally {
    await context.setOffline(false);
    server.closeAllConnections();
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
});
