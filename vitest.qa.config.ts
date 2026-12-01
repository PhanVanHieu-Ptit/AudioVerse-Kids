import { defineConfig, mergeConfig } from 'vitest/config';
import base from './vitest.config';

// Full application coverage, including files never imported by a test.
export default mergeConfig(
  base,
  defineConfig({
    test: {
      maxWorkers: 2,
      coverage: {
        include: ['src/**/*.{ts,tsx}'],
        exclude: ['src/**/*.test.{ts,tsx}', 'src/test/**', 'src/**/*.d.ts'],
        reportsDirectory: 'artifacts/qa/coverage',
        reporter: ['text', 'json-summary', 'html'],
        reportOnFailure: true,
      },
    },
  }),
);
