import { createHash } from 'node:crypto';
import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import { activityGames } from '../src/content/activityGames.ts';
import { games } from '../src/content/games.ts';
import { gameVoiceMessages } from '../src/content/gameVoiceMessages.ts';
import { musicVoiceMessages } from '../src/content/musicVoiceMessages.ts';
import { voiceMessages } from '../src/content/voiceMessages.ts';
import { lessonSpeechCues } from '../src/lib/learning/speechCues.ts';
import type { Lesson } from '../src/types/lesson.ts';
import { storyRecordingDefinitions } from '../src/lib/stories/recordings.ts';
import type { Story } from '../src/types/story.ts';
import type {
  ContentPackage,
  PackageResource,
} from '../src/lib/offline/types.ts';

const hash = (bytes: string | Buffer) =>
  createHash('sha256').update(bytes).digest('hex');
const root = new URL('../public/', import.meta.url);
const readJSON = async (path: string) =>
  JSON.parse(await readFile(new URL(path, import.meta.url), 'utf8'));
await mkdir(new URL('content/', root), { recursive: true });
async function resource(src: string, id = src): Promise<PackageResource> {
  const bytes = await readFile(new URL(src.slice(1), root));
  return { id, src, bytes: bytes.length, sha256: hash(bytes) };
}
async function data(name: string, value: unknown) {
  const body = JSON.stringify(value);
  const src = `/content/${name}.${hash(body).slice(0, 16)}.json`;
  await writeFile(new URL(src.slice(1), root), body);
  return resource(src);
}
function pack(
  id: string,
  title: string,
  resources: PackageResource[],
): ContentPackage {
  return {
    id,
    title,
    version: hash(JSON.stringify(resources)).slice(0, 16),
    bytes: resources.reduce((n, r) => n + r.bytes, 0),
    resources,
  };
}

function requireReferencedAudio(resources: PackageResource[], value: unknown) {
  if (
    typeof value === 'string' &&
    /^\/audio\/.+\.(mp3|wav|ogg|m4a)$/.test(value)
  ) {
    if (!resources.some((item) => item.src === value))
      throw new Error(`Missing mandatory audio: ${value}`);
  } else if (value && typeof value === 'object') {
    for (const child of Object.values(value))
      requireReferencedAudio(resources, child);
  }
}
const stories: Story[] = await readJSON('../src/content/stories/stories.json');
const recordings = await readJSON('../public/audio/stories/manifest.json');
const packages: ContentPackage[] = [];
for (const story of stories) {
  const resources = [await data(story.id, story)];
  // Derive required audio from the story, never from just the available files.
  for (const definition of storyRecordingDefinitions(story)) {
    const entry = recordings.assets.find(
      (a: { id: string }) => a.id === definition.id,
    );
    if (!entry || entry.status !== 'ready')
      throw new Error(`Missing mandatory recording: ${definition.id}`);
    const item = await resource(`/audio/stories/${entry.file}`, definition.id);
    if (item.bytes !== entry.bytes || item.sha256 !== entry.audioSha256)
      throw new Error(`Invalid audio: ${definition.id}`);
    resources.push(item);
  }
  packages.push(pack(`story-${story.id}`, story.title, resources));
}
const gameResources = [await data('games', { activityGames, games })];
// Include all local guidance and animal assets used by the game flows.
for (const directory of ['guidance', 'animals']) {
  for (const file of (
    await readdir(new URL(`audio/${directory}/`, root))
  ).sort()) {
    if (file.endsWith('.mp3'))
      gameResources.push(await resource(`/audio/${directory}/${file}`));
  }
}
requireReferencedAudio(gameResources, {
  activityGames,
  games,
  gameVoiceMessages,
  musicVoiceMessages,
  voiceMessages,
});
packages.unshift(
  pack('games', 'Trò chơi và hướng dẫn âm thanh', gameResources),
);
const lessons: Lesson[] = await readJSON(
  '../src/content/learning/lessons.json',
);
const learningResources = [await data('learning', lessons)];
for (const file of (await readdir(new URL('audio/learning/', root))).sort()) {
  if (file.endsWith('.mp3'))
    learningResources.push(await resource(`/audio/learning/${file}`));
}
const learningManifest = await readJSON(
  '../public/audio/learning/manifest.json',
);
for (const speech of lessons.flatMap(lessonSpeechCues)) {
  const asset = learningManifest.assets.find(
    (item: { transcript: string }) => item.transcript === speech.text,
  );
  const item =
    asset &&
    learningResources.find(
      (item) => item.src === `/audio/learning/${asset.file}`,
    );
  if (!item || item.sha256 !== asset.audioSha256 || item.bytes !== asset.bytes)
    throw new Error(`Missing or invalid lesson audio: ${speech.text}`);
}
packages.push(pack('learning', 'Bài học và âm thanh', learningResources));
await mkdir(new URL('../src/content/offline/', import.meta.url), {
  recursive: true,
});
await writeFile(
  new URL('../src/content/offline/packages.json', import.meta.url),
  `${JSON.stringify(packages, null, 2)}\n`,
);
console.log(
  `Built ${packages.length} versioned offline packages with SHA-256 integrity.`,
);
