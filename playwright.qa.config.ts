import { defineConfig } from '@playwright/test';
import base from './playwright.config';

export default defineConfig({
  ...base,
  testMatch: 'qa-critical.spec.ts',
  outputDir: 'artifacts/qa/critical-results',
  reporter: [
    ['list'],
    ['json', { outputFile: 'artifacts/qa/critical-results.json' }],
    ['html', { open: 'never', outputFolder: 'artifacts/qa/critical-report' }],
  ],
  use: { ...base.use, baseURL: 'http://127.0.0.1:4175' },
  webServer: {
    ...base.webServer,
    command: 'npm run preview -- --host 127.0.0.1 --port 4175 --strictPort',
    url: 'http://127.0.0.1:4175',
  },
});
