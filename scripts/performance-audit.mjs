/* global document, window, PerformanceObserver, performance, navigator, caches, URL */
import process from 'node:process';
import console from 'node:console';
import { readFile, readdir, mkdir, writeFile } from 'node:fs/promises';
import { resolve, dirname, relative } from 'node:path';
import { gzipSync } from 'node:zlib';
import { platform, arch, cpus } from 'node:os';
import { execFileSync } from 'node:child_process';
import { chromium } from '@playwright/test';
import { preview } from 'vite';

const label = process.argv[2] ?? 'after';
const outDir = resolve(process.argv[3] ?? 'dist');
const output = resolve('docs/performance', label);
await mkdir(output, { recursive: true });
const html = await readFile(resolve(outDir, 'index.html'), 'utf8');
const entry = html.match(/type="module"[^>]*src="([^"]+)"/)?.[1];
if (!entry) throw new Error('Missing production entry');
const visited = new Set();
async function staticImports(file) {
  if (visited.has(file)) return;
  visited.add(file);
  const code = await readFile(file, 'utf8');
  for (const match of code.matchAll(/(?:from\s*|import\s*)["'](\.[^"']+)["']/g))
    await staticImports(resolve(dirname(file), match[1]));
}
await staticImports(resolve(outDir, entry.replace(/^\//, '')));
const chunks = [];
for (const file of await readdir(resolve(outDir, 'assets'))) {
  if (!file.endsWith('.js')) continue;
  const path = resolve(outDir, 'assets', file);
  const bytes = await readFile(path);
  chunks.push({
    file,
    bytes: bytes.length,
    gzipBytes: gzipSync(bytes).length,
    initial: visited.has(path),
  });
}
const server = await preview({
  build: { outDir },
  preview: { host: '127.0.0.1', port: 4187, strictPort: true },
});
let browser;
const report = {
  label,
  capturedAt: new Date().toISOString(),
  revision: execFileSync('git', ['rev-parse', 'HEAD'], {
    encoding: 'utf8',
  }).trim(),
  environment: {
    node: process.version,
    platform: platform(),
    arch: arch(),
    cpu: cpus()[0]?.model,
  },
  methodology:
    'Production Vite preview over loopback, uncompressed HTTP; fresh context per navigation with normal service-worker installation; 3 runs per route/profile; 1 second observation after loaded route; CDP CPU throttling; no network throttling. Heap is a snapshot, not a leak test. LCP is observed until sample end. CLS uses maximum session window. Timing is local synthetic data, not real-device data.',
  bundle: {
    initialBytes: chunks
      .filter((c) => c.initial)
      .reduce((n, c) => n + c.bytes, 0),
    initialGzipBytes: chunks
      .filter((c) => c.initial)
      .reduce((n, c) => n + c.gzipBytes, 0),
    chunks,
  },
  samples: [],
};
try {
  browser = await chromium.launch();
  report.environment.browser = browser.version();
  const profiles = [
    { name: 'desktop', viewport: { width: 1440, height: 900 }, cpuRate: 1 },
    { name: 'laptop', viewport: { width: 1366, height: 768 }, cpuRate: 1 },
    {
      name: 'phone',
      viewport: { width: 390, height: 844 },
      isMobile: true,
      hasTouch: true,
      cpuRate: 4,
    },
    {
      name: 'tablet',
      viewport: { width: 768, height: 1024 },
      hasTouch: true,
      cpuRate: 4,
    },
    {
      name: 'low-end-phone',
      viewport: { width: 360, height: 800 },
      isMobile: true,
      hasTouch: true,
      cpuRate: 6,
    },
  ];
  for (const profile of profiles) {
    for (const route of [
      '/',
      '/stories',
      '/games/am-cao-am-tram',
      '/learning',
      '/music',
    ]) {
      for (let run = 1; run <= 3; run++) {
        const { name, cpuRate, ...options } = profile;
        const context = await browser.newContext({
          ...options,
          serviceWorkers: 'allow',
        });
        const page = await context.newPage();
        const errors = [];
        page.on('pageerror', (error) => errors.push(error.message));
        const cdp = await context.newCDPSession(page);
        await cdp.send('Emulation.setCPUThrottlingRate', { rate: cpuRate });
        await cdp.send('Performance.enable');
        await page.addInitScript(() => {
          window.__audit = { longTasks: [], shifts: [], lcpMs: null };
          new PerformanceObserver((list) => {
            window.__audit.longTasks.push(
              ...list
                .getEntries()
                .map((e) => ({ startTime: e.startTime, duration: e.duration })),
            );
          }).observe({ type: 'longtask', buffered: true });
          new PerformanceObserver((list) => {
            window.__audit.shifts.push(
              ...list
                .getEntries()
                .filter((e) => !e.hadRecentInput)
                .map((e) => ({ startTime: e.startTime, value: e.value })),
            );
          }).observe({ type: 'layout-shift', buffered: true });
          new PerformanceObserver((list) => {
            window.__audit.lcpMs = list.getEntries().at(-1)?.startTime ?? null;
          }).observe({ type: 'largest-contentful-paint', buffered: true });
        });
        const trace =
          name === 'low-end-phone' && route === '/stories' && run === 1;
        if (trace)
          await cdp.send('Tracing.start', {
            categories: 'devtools.timeline,v8,blink.user_timing,loading',
            transferMode: 'ReturnAsStream',
          });
        await page.goto(`http://127.0.0.1:4187${route}`);
        await page.locator('h1').waitFor();
        await page.locator('.loading-indicator').waitFor({ state: 'hidden' });
        const routeReadyMs = await page.evaluate(() => performance.now());
        await page.waitForTimeout(1000);
        const sample = await page.evaluate(() => {
          const { longTasks, shifts, lcpMs } = window.__audit;
          let cls = 0,
            session = 0,
            first = 0,
            previous = 0;
          for (const shift of shifts) {
            if (
              shift.startTime - previous > 1000 ||
              shift.startTime - first > 5000
            ) {
              session = 0;
              first = shift.startTime;
            }
            previous = shift.startTime;
            session += shift.value;
            cls = Math.max(cls, session);
          }
          const resources = performance.getEntriesByType('resource');
          return {
            lcpMs,
            cls,
            longTasks,
            blockingMs: longTasks.reduce(
              (n, e) => n + Math.max(0, e.duration - 50),
              0,
            ),
            jsBytes: resources
              .filter((e) => new URL(e.name).pathname.endsWith('.js'))
              .reduce((n, e) => n + e.decodedBodySize, 0),
            audioRequests: resources.filter((e) =>
              /\.(mp3|ogg|wav|m4a)(\?|$)/.test(e.name),
            ).length,
            horizontalOverflow:
              document.documentElement.scrollWidth > window.innerWidth,
            observationMs: performance.now(),
          };
        });
        const metrics = Object.fromEntries(
          (await cdp.send('Performance.getMetrics')).metrics.map((m) => [
            m.name,
            m.value,
          ]),
        );
        report.samples.push({
          profile: name,
          cpuRate,
          route,
          run,
          routeReadyMs,
          ...sample,
          heapBytes: metrics.JSHeapUsedSize,
          listeners: metrics.JSEventListeners,
          nodes: metrics.Nodes,
          taskDurationSeconds: metrics.TaskDuration,
          errors,
        });
        if (trace) {
          const finished = new Promise((resolve) =>
            cdp.once('Tracing.tracingComplete', resolve),
          );
          await cdp.send('Tracing.end');
          const { stream } = await finished;
          let content = '';
          for (;;) {
            const part = await cdp.send('IO.read', { handle: stream });
            content += part.data;
            if (part.eof) break;
          }
          await cdp.send('IO.close', { handle: stream });
          const traceFile = resolve(
            '.cache/performance',
            `${label}-stories-trace.json`,
          );
          await writeFile(traceFile, content);
          report.trace = relative(process.cwd(), traceFile);
        }
        await context.close();
      }
    }
    console.log(`${label}: ${profile.name} complete`);
  }
  const context = await browser.newContext();
  const page = await context.newPage();
  await page.goto('http://127.0.0.1:4187/');
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
    if (!navigator.serviceWorker.controller)
      await new Promise((resolve) =>
        navigator.serviceWorker.addEventListener('controllerchange', resolve, {
          once: true,
        }),
      );
  });
  report.precache = await page.evaluate(async () => {
    const result = { entries: 0, bytes: 0, audioEntries: 0, audioBytes: 0 };
    for (const name of await caches.keys()) {
      const cache = await caches.open(name);
      for (const request of await cache.keys()) {
        const response = await cache.match(request);
        const bytes = (await response.arrayBuffer()).byteLength;
        result.entries++;
        result.bytes += bytes;
        if (/\.(mp3|ogg|wav|m4a)(\?|$)/.test(request.url)) {
          result.audioEntries++;
          result.audioBytes += bytes;
        }
      }
    }
    return result;
  });
  await context.close();
  await writeFile(
    resolve(output, 'metrics.json'),
    `${JSON.stringify(report, null, 2)}\n`,
  );
  console.log(
    JSON.stringify({
      bundle: report.bundle.initialBytes,
      precache: report.precache,
      samples: report.samples.length,
    }),
  );
} finally {
  await browser?.close();
  await new Promise((resolve) => server.httpServer.close(resolve));
}
