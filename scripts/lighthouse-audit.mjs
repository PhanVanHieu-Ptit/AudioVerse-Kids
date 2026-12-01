import process from 'node:process';
import console from 'node:console';
import { mkdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';
import { preview } from 'vite';

// Optional audit tooling only; never add Lighthouse to the browser application.
// Third argument may point at an already installed lighthouse/core/index.js.
const label = process.argv[2] ?? 'after';
const outDir = resolve(process.argv[3] ?? 'dist');
const moduleURL = process.argv[4]
  ? pathToFileURL(resolve(process.argv[4]))
  : import.meta.resolve('lighthouse');
const require = createRequire(moduleURL);
const { default: lighthouse } = await import(moduleURL.href ?? moduleURL);
const { default: desktopConfig } = await import(
  pathToFileURL(require.resolve('lighthouse/core/config/desktop-config.js'))
);
const { launch } = await import(
  pathToFileURL(require.resolve('chrome-launcher'))
);
const version = require('lighthouse/package.json').version;
const directory = resolve('.cache/performance');
await mkdir(directory, { recursive: true });
await mkdir(resolve('docs/performance', label), { recursive: true });
const server = await preview({
  build: { outDir },
  preview: { host: '127.0.0.1', port: 4189, strictPort: true },
});
let chrome;
const reports = [];
try {
  for (const profile of ['mobile', 'desktop']) {
    for (const route of ['/', '/stories']) {
      // Each audit gets a new Chrome profile: previous IndexedDB/SW state cannot leak in.
      chrome = await launch({
        chromeFlags: ['--headless', '--no-sandbox', '--disable-dev-shm-usage'],
      });
      const result = await lighthouse(
        `http://127.0.0.1:4189${route}`,
        {
          port: chrome.port,
          onlyCategories: ['performance'],
          output: ['json', 'html'],
          logLevel: 'error',
        },
        profile === 'desktop' ? desktopConfig : undefined,
      );
      if (!result) throw new Error('Lighthouse did not return a report');
      const name = `${label}-${profile}-${route === '/' ? 'home' : 'stories'}`;
      await writeFile(
        resolve(directory, `${name}.lighthouse.json`),
        result.report[0],
      );
      await writeFile(
        resolve(directory, `${name}.lighthouse.html`),
        result.report[1],
      );
      const { lhr } = result;
      if (lhr.configSettings.formFactor !== profile)
        throw new Error(
          `Unexpected Lighthouse form factor: ${lhr.configSettings.formFactor}`,
        );
      reports.push({
        profile,
        route,
        lighthouseVersion: version,
        fetchTime: lhr.fetchTime,
        userAgent: lhr.userAgent,
        configSettings: lhr.configSettings,
        score: lhr.categories.performance.score,
        metrics: Object.fromEntries(
          [
            'first-contentful-paint',
            'largest-contentful-paint',
            'speed-index',
            'total-blocking-time',
            'cumulative-layout-shift',
          ].map((id) => [
            id,
            {
              value: lhr.audits[id].numericValue,
              unit: lhr.audits[id].numericUnit,
            },
          ]),
        ),
        warnings: lhr.runWarnings,
        runtimeError: lhr.runtimeError,
        report: `.cache/performance/${name}.lighthouse.html`,
      });
      console.log(`${name}: ${lhr.categories.performance.score}`);
      await chrome.kill();
      chrome = undefined;
    }
  }
  await writeFile(
    resolve('docs/performance', label, 'lighthouse.json'),
    `${JSON.stringify({ methodology: 'One Lighthouse navigation per route/profile, default simulated throttling, cold storage reset; single-run scores are noisy and are not real-device results.', reports }, null, 2)}\n`,
  );
} finally {
  await chrome?.kill();
  await new Promise((resolve) => server.httpServer.close(resolve));
}
