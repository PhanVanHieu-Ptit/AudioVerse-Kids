/* global self, btoa, URL */
import { clientsClaim, cacheNames } from 'workbox-core';
import {
  precacheAndRoute,
  createHandlerBoundToURL,
  getCacheKeyForURL,
  addPlugins,
  cleanupOutdatedCaches,
} from 'workbox-precaching';
import { NavigationRoute, registerRoute } from 'workbox-routing';
import { RangeRequestsPlugin } from 'workbox-range-requests';

const entries = self.__WB_MANIFEST;
// Vite appends icons/manifest a second time after manifest transforms. Keep the
// integrity-bearing entry for every URL; no required URL may escape the audit.
const required = new Map();
for (const entry of entries) {
  const url = typeof entry === 'string' ? entry : entry.url;
  if (!required.has(url) || entry.integrity) required.set(url, entry);
}
addPlugins([new RangeRequestsPlugin()]);
precacheAndRoute(entries);
cleanupOutdatedCaches();
registerRoute(
  new NavigationRoute(createHandlerBoundToURL('/index.html'), {
    denylist: [/^\/audio\//, /^\/content\//, /\.[^/]+$/],
  }),
);
clientsClaim();

// Serve the verified JSON snapshots saved by the package downloader. The application
// also bundles these data with its versioned shell, so existing routes need no network.
registerRoute(
  ({ url }) =>
    url.origin === self.location.origin && url.pathname.startsWith('/content/'),
  async ({ request, url }) => {
    try {
      const expected = url.pathname.match(/\.([a-f0-9]{16})\.json$/)?.[1];
      if (expected) {
        const db = await new Promise((resolve, reject) => {
          const open = self.indexedDB.open('audioverse-kids');
          open.onupgradeneeded = () => open.transaction.abort();
          open.onsuccess = () => resolve(open.result);
          open.onerror = () => reject(open.error);
        });
        let records = [];
        try {
          if (db.objectStoreNames.contains('audioAssets')) {
            const prefix = `asset:${url.pathname}:`;
            records = await new Promise((resolve, reject) => {
              const read = db
                .transaction('audioAssets')
                .objectStore('audioAssets')
                .getAll(self.IDBKeyRange.bound(prefix, `${prefix}\uffff`));
              read.onsuccess = () => resolve(read.result);
              read.onerror = () => reject(read.error);
            });
          }
        } finally {
          db.close();
        }
        for (const record of records) {
          if (
            record.src !== url.pathname ||
            !(record.blob instanceof self.Blob)
          )
            continue;
          const digest = await self.crypto.subtle.digest(
            'SHA-256',
            await record.blob.arrayBuffer(),
          );
          const actual = Array.from(new Uint8Array(digest), (byte) =>
            byte.toString(16).padStart(2, '0'),
          ).join('');
          if (actual.startsWith(expected))
            return new self.Response(record.blob, {
              headers: { 'Content-Type': 'application/json' },
            });
        }
      }
    } catch {
      /* Denied or evicted storage falls back to the network. */
    }
    return self.fetch(request);
  },
);
// Updates stay waiting until explicitly accepted. Failed installs never activate/clean caches.
self.addEventListener('message', (event) => {
  if (event.data?.type === 'SKIP_WAITING') void self.skipWaiting();
  if (event.data?.type === 'VERIFY_SHELL') {
    event.waitUntil(
      (async () => {
        let ready = entries.length > 0;
        try {
          const cache = await self.caches.open(cacheNames.precache);
          for (const entry of required.values()) {
            const key = getCacheKeyForURL(
              typeof entry === 'string' ? entry : entry.url,
            );
            let response = key && (await cache.match(key));
            const valid = async (response) => {
              if (!response?.ok) return false;
              const bytes = await response.clone().arrayBuffer();
              if (!bytes.byteLength) return false;
              const expected = typeof entry === 'object' && entry.integrity;
              if (!expected) return false;
              const digest = await self.crypto.subtle.digest('SHA-256', bytes);
              const actual = btoa(
                String.fromCharCode(...new Uint8Array(digest)),
              );
              return expected === `sha256-${actual}`;
            };
            let verified = await valid(response);
            if (!verified && event.data.repair && key) {
              const url = typeof entry === 'string' ? entry : entry.url;
              response = await self.fetch(new URL(url, self.location.href), {
                cache: 'reload',
                integrity: entry.integrity,
              });
              verified = await valid(response);
              if (verified) await cache.put(key, response.clone());
            }
            if (!verified) {
              ready = false;
              break;
            }
          }
        } catch {
          ready = false;
        }
        event.ports[0]?.postMessage({ ready });
      })(),
    );
  }
});
