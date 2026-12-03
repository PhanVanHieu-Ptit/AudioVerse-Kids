import console from 'node:console';
import process from 'node:process';
import { createHash } from 'node:crypto';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, relative, resolve, sep } from 'node:path';
import { fileURLToPath, URL } from 'node:url';

// Read only the shipped files. Never regenerate or change a listening approval.
const root = fileURLToPath(new URL('../', import.meta.url));
const publicDir = resolve(root, 'public');
const run = promisify(execFile);
const hash = (bytes) => createHash('sha256').update(bytes).digest('hex');
const readJSON = async (path) =>
  JSON.parse(await readFile(resolve(root, path), 'utf8'));
const failures = [];
const expected = new Map();
const groups = [
  ['guidance', 'manifest.json'],
  ['stories', 'manifest.json'],
  ['learning', 'manifest.json'],
  ['animals', 'sources.json'],
];
const catalog = {};
for (const [group, name] of groups) {
  const manifest = await readJSON(`public/audio/${group}/${name}`);
  catalog[group] = {
    assets: manifest.assets.length,
    listeningReview: manifest.listeningReview ?? 'not-recorded',
  };
  for (const asset of manifest.assets) {
    const path = resolve(publicDir, 'audio', group, asset.file);
    if (!path.startsWith(`${resolve(publicDir, 'audio', group)}${sep}`)) {
      failures.push(`Unsafe audio path in ${group}: ${asset.file}`);
      continue;
    }
    if (expected.has(path))
      failures.push(`Duplicate audio path: ${asset.file}`);
    expected.set(path, { group, asset });
    try {
      const bytes = await readFile(path);
      if (bytes.length !== asset.bytes) throw new Error('byte length mismatch');
      if (hash(bytes) !== (asset.audioSha256 ?? asset.sha256))
        throw new Error('SHA-256 mismatch');
      if (asset.transcript !== undefined) {
        if (hash(asset.transcript) !== asset.transcriptSha256)
          throw new Error('transcript SHA-256 mismatch');
        if (asset.transcript.includes('\uFFFD'))
          throw new Error('invalid Vietnamese text encoding');
      }
    } catch (error) {
      failures.push(`${relative(root, path)}: ${error.message}`);
    }
  }
}

async function findAudio(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const nested = await Promise.all(
    entries.map((entry) => {
      const path = resolve(directory, entry.name);
      return entry.isDirectory()
        ? findAudio(path)
        : /\.(mp3|wav|ogg|m4a)$/i.test(entry.name)
          ? [path]
          : [];
    }),
  );
  return nested.flat();
}

// ffmpeg decodes every frame; this is not a claim about human listening quality.
await run('ffmpeg', ['-version']);
const files = (await findAudio(resolve(publicDir, 'audio'))).sort();
const inventory = new Array(files.length);
let next = 0;
await Promise.all(
  Array.from({ length: 4 }, async () => {
    while (next < files.length) {
      const index = next++;
      const path = files[index];
      const bytes = await readFile(path);
      const entry = expected.get(path);
      const item = {
        path: relative(publicDir, path).split(sep).join('/'),
        bytes: bytes.length,
        sha256: hash(bytes),
        catalog: entry?.group ?? 'not-in-current-catalog',
        decoded: false,
      };
      try {
        const { stderr } = await run(
          'ffmpeg',
          [
            '-hide_banner',
            '-nostdin',
            '-v',
            'info',
            '-xerror',
            '-err_detect',
            'explode',
            '-i',
            path,
            '-map',
            '0:a:0',
            '-af',
            'volumedetect',
            '-f',
            'null',
            '-',
          ],
          { maxBuffer: 1024 * 1024, timeout: 60_000 },
        );
        const mean = stderr.match(/mean_volume:\s*(-?[\d.]+|\+?-?inf) dB/);
        const peak = stderr.match(/max_volume:\s*(-?[\d.]+|\+?-?inf) dB/);
        if (!mean || !peak || !Number.isFinite(Number(mean[1])))
          throw new Error('no measurable audio signal');
        item.meanVolumeDb = Number(mean[1]);
        item.peakVolumeDb = Number(peak[1]);
        if (item.meanVolumeDb < -60)
          throw new Error('mean signal below -60 dB');
        item.decoded = true;
      } catch (error) {
        item.error = error.message;
        failures.push(`${item.path}: decode failed`);
      }
      inventory[index] = item;
    }
  }),
);

const packages = await readJSON('src/content/offline/packages.json');
const packageList = Array.isArray(packages) ? packages : packages.packages;
let resources = 0;
for (const pack of packageList) {
  let bytes = 0;
  for (const resource of pack.resources) {
    const path = resolve(publicDir, resource.src.replace(/^\//, ''));
    if (!path.startsWith(`${publicDir}${sep}`)) {
      failures.push(`Unsafe package path: ${resource.src}`);
      continue;
    }
    try {
      const data = await readFile(path);
      if (data.length !== resource.bytes || hash(data) !== resource.sha256)
        throw new Error('size/hash mismatch');
      bytes += data.length;
      resources++;
    } catch (error) {
      failures.push(`Package ${pack.id}: ${resource.src}: ${error.message}`);
    }
  }
  if (bytes !== pack.bytes)
    failures.push(`Package ${pack.id}: total size mismatch`);
}

const summary = {
  auditedAt: new Date().toISOString(),
  version: (await readJSON('package.json')).version,
  status: failures.length ? 'FAIL' : 'TECHNICAL_PASS_LISTENING_PENDING',
  catalogs: catalog,
  currentCatalogAssets: expected.size,
  shippedAudioFiles: files.length,
  decodedAudioFiles: inventory.filter((item) => item.decoded).length,
  filesOutsideCurrentCatalog: inventory.filter(
    (item) => item.catalog === 'not-in-current-catalog',
  ).length,
  totalAudioBytes: inventory.reduce((sum, item) => sum + item.bytes, 0),
  offlinePackages: packageList.length,
  verifiedPackageResourceEntries: resources,
  inventorySha256: hash(JSON.stringify(inventory)),
  humanListening: 'NOT_RUN',
  failures,
};
for (const [path, value] of [
  ['artifacts/release-1.0/audio-audit.json', { summary, inventory }],
  ['docs/release/evidence/audio-summary.json', summary],
]) {
  await mkdir(dirname(resolve(root, path)), { recursive: true });
  await writeFile(resolve(root, path), `${JSON.stringify(value, null, 2)}\n`);
}
console.log(JSON.stringify(summary, null, 2));
if (failures.length) process.exitCode = 1;
