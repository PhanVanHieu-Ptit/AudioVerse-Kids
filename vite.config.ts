import { fileURLToPath, URL } from 'node:url';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';
import {
  securityHeaders,
  securityHeadersPlugin,
} from './scripts/security-headers';

export default defineConfig({
  preview: { headers: securityHeaders },
  server: {
    // Vite development needs its own script/HMR policy. Keep capture blocked.
    headers: {
      'Permissions-Policy': securityHeaders['Permissions-Policy'],
      'Referrer-Policy': securityHeaders['Referrer-Policy'],
      'X-Content-Type-Options': securityHeaders['X-Content-Type-Options'],
      'X-Frame-Options': securityHeaders['X-Frame-Options'],
    },
  },
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  plugins: [
    react(),
    securityHeadersPlugin(),
    VitePWA({
      strategies: 'injectManifest',
      srcDir: 'src/pwa',
      filename: 'sw.js',
      registerType: 'prompt',
      includeAssets: ['favicon.svg', 'icons/*.png'],
      manifest: {
        id: '/',
        name: 'AudioVerse Kids – Thế Giới Âm Thanh',
        short_name: 'AudioVerse Kids',
        description: 'Không gian khám phá âm thanh dành cho trẻ em.',
        lang: 'vi',
        dir: 'ltr',
        categories: ['education', 'entertainment'],
        start_url: '/',
        scope: '/',
        display: 'standalone',
        theme_color: '#302658',
        background_color: '#f7f8fc',
        shortcuts: [
          { name: 'Thư viện truyện', url: '/stories' },
          { name: 'Trò chơi', url: '/games' },
          { name: 'Trợ giúp bàn phím', url: '/help' },
        ],
        icons: [
          { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          {
            src: '/icons/icon-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any',
          },
          {
            src: '/icons/maskable-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
      },
      injectManifest: {
        manifestTransforms: [
          async (entries) => ({
            manifest: await Promise.all(
              entries.map(async (entry) => ({
                ...entry,
                integrity: `sha256-${createHash('sha256')
                  .update(
                    await readFile(
                      new URL(`./dist/${entry.url}`, import.meta.url),
                    ),
                  )
                  .digest('base64')}`,
              })),
            ),
            warnings: [],
          }),
        ],
        // Keep essential offline accessibility guidance. Content recordings and
        // game questions belong to explicit, verified packages.
        globPatterns: [
          '**/*.{js,css,html,svg,png,woff2,webmanifest}',
          'audio/guidance/{app-help.v1,audio-error.v1,settings.v1}.mp3',
          'audio/guidance/music-*.v2.mp3',
        ],
        globIgnores: ['audio/stories/**', 'content/**'],
      },
      devOptions: { enabled: false },
    }),
  ],
});
