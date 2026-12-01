/* global navigator, document */
import process from 'node:process';
import console from 'node:console';
import { mkdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { chromium } from '@playwright/test';
import { preview } from 'vite';

const label = process.argv[2] ?? 'after';
const outDir = resolve(process.argv[3] ?? 'dist');
const tours = Number(process.argv[4] ?? 10);
if (!Number.isInteger(tours) || tours < 10)
  throw new Error('Use at least 10 tours');
const server = await preview({
  build: { outDir },
  preview: { host: '127.0.0.1', port: 4190, strictPort: true },
});
let browser;
let page;
const errors = [];
const report = {
  methodology: `One desktop Chromium context; normal service-worker installation completed and notice dismissed. ${tours} SPA tours: stories, games, music, learning, settings, home. Snapshot on the same home route after tours 1, 5, 10, 30 and the final tour, after explicitly collecting garbage. This diagnoses retained listeners/DOM/JS heap; it does not measure timing, native audio memory or prove absence of all leaks.`,
  label,
  samples: [],
};
try {
  browser = await chromium.launch();
  report.browser = browser.version();
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
  });
  page = await context.newPage();
  page.on('pageerror', (error) => errors.push(error.message));
  const cdp = await context.newCDPSession(page);
  await cdp.send('Performance.enable');
  await page.goto('http://127.0.0.1:4190/');
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await page.getByRole('button', { name: 'Đã hiểu', exact: true }).click();
  for (let tour = 1; tour <= tours; tour++) {
    for (const [route, title] of [
      ['/stories', 'Thư viện truyện'],
      ['/games', 'Trò chơi'],
      ['/music', 'Khu vườn âm nhạc'],
      ['/learning', 'Học điều hay'],
      ['/settings', 'Cài đặt cho em'],
      ['/', 'Chào em, cùng khám phá nhé!'],
    ]) {
      await page.locator(`.main-nav a[href="${route}"]`).click();
      console.log(`${label}: tour ${tour} ${route}`);
      await page
        .getByRole('heading', { level: 1, name: title, exact: true })
        .waitFor();
      await page.locator('.loading-indicator').waitFor({ state: 'hidden' });
    }
    if ([1, 5, 10, 30, tours].includes(tour)) {
      await page.waitForTimeout(100);
      await cdp.send('HeapProfiler.collectGarbage');
      const metrics = Object.fromEntries(
        (await cdp.send('Performance.getMetrics')).metrics.map((m) => [
          m.name,
          m.value,
        ]),
      );
      const counters = await cdp.send('Memory.getDOMCounters');
      const liveElements = await page.evaluate(
        () => document.querySelectorAll('*').length,
      );
      report.samples.push({
        tour,
        heapBytes: metrics.JSHeapUsedSize,
        ...counters,
        liveElements,
      });
    }
  }
  report.errors = errors;
  await mkdir(resolve('docs/performance', label), { recursive: true });
  await writeFile(
    resolve('docs/performance', label, 'memory-cycles.json'),
    `${JSON.stringify(report, null, 2)}\n`,
  );
  console.log(JSON.stringify(report));
} catch (error) {
  console.error(
    JSON.stringify({
      errors,
      url: page?.url(),
      text: await page?.locator('body').innerText(),
    }),
  );
  throw error;
} finally {
  await browser?.close();
  await new Promise((resolve) => server.httpServer.close(resolve));
}
