import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { copyFile, mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { format } from 'prettier';
import { parseLessons } from '../src/lib/learning/validateLesson.ts';
import { lessonSpeechCues } from '../src/lib/learning/speechCues.ts';
import profile from './local-tts/learning-profile.json' with { type: 'json' };

const root = fileURLToPath(new URL('../', import.meta.url));
const staging = join(root, '.cache/local-tts/learning-render');
const output = join(root, 'public/audio/learning');
const sha256 = (value: string | Uint8Array) =>
  createHash('sha256').update(value).digest('hex');
const lessons = parseLessons(
  JSON.parse(
    await readFile(join(root, 'src/content/learning/lessons.json'), 'utf8'),
  ),
);
const texts = [
  ...new Set(lessons.flatMap(lessonSpeechCues).map((speech) => speech.text)),
];
const recordings = texts.map((text) => {
  const transcriptSha256 = sha256(text);
  const id = `learning-${transcriptSha256.slice(0, 20)}`;
  // Keep phrases together: do not chop a conversational sentence into individual words.
  const sentences = text.match(/[^.!?]+[.!?]+|[^.!?]+$/gu) ?? [];
  const turns = sentences.map((sentence, index) => ({
    cueId: `${id}:${index}`,
    text: sentence.trim(),
    voice: profile.voice,
    tempo: 1,
    pauseMs:
      index === sentences.length - 1
        ? profile.endingPauseMs
        : profile.sentencePauseMs,
  }));
  if (!turns.length) throw new Error(`Lời đọc trống: ${id}`);
  const profileHash = sha256(JSON.stringify({ profile, text, turns }));
  return {
    id,
    file: `${id}.${profileHash.slice(0, 16)}.v1.mp3`,
    text,
    transcriptSha256,
    profileHash,
    turns,
  };
});
await mkdir(staging, { recursive: true });
const planFile = join(staging, 'plan.json');
await writeFile(planFile, JSON.stringify({ profile, recordings }, null, 2));
if (process.argv.includes('--plan-only')) {
  console.log(
    `Kế hoạch ${recordings.length} lời đọc cho ${lessons.length} bài: ${planFile}`,
  );
  process.exit(0);
}
await new Promise<void>((resolve, reject) => {
  const child = spawn(
    join(root, '.cache/local-tts/venv/bin/python'),
    [join(root, 'scripts/local-tts/render-library.py'), planFile],
    { cwd: root, stdio: ['ignore', 'inherit', 'inherit'] },
  );
  child.on('error', reject);
  child.on('close', (code) =>
    code === 0
      ? resolve()
      : reject(new Error(`Tạo lời đọc thất bại (${code}); chưa đổi manifest.`)),
  );
});

interface RenderedRecording {
  id: string;
  profileHash: string;
  audioSha256: string;
  bytes: number;
  durationSeconds: number;
  rms: number;
  peak: number;
  timeline: {
    cueId: string;
    voice: string;
    startSeconds: number;
    durationSeconds: number;
    pauseMs: number;
  }[];
}
const report = JSON.parse(
  await readFile(join(staging, 'report.json'), 'utf8'),
) as RenderedRecording[];
if (
  !Array.isArray(report) ||
  report.length !== recordings.length ||
  new Set(report.map((item) => item.id)).size !== recordings.length
)
  throw new Error('Báo cáo thiếu hoặc trùng lời đọc; chưa đổi manifest.');
const assets = [];
// Validate the complete output before publishing any recordings.
for (const recording of recordings) {
  const result = report.find((item) => item.id === recording.id);
  const audio = await readFile(join(staging, 'files', recording.file));
  if (
    !result ||
    result.profileHash !== recording.profileHash ||
    result.bytes !== audio.length ||
    result.audioSha256 !== sha256(audio) ||
    audio.length < 1000 ||
    audio.length > 2 * 1024 * 1024 ||
    !Number.isFinite(result.durationSeconds) ||
    result.durationSeconds < 0.5 ||
    !Number.isFinite(result.rms) ||
    result.rms < 0.001 ||
    !Number.isFinite(result.peak) ||
    result.peak >= 0.95
  )
    throw new Error(
      `Lời đọc không hợp lệ: ${recording.id}; chưa đổi manifest.`,
    );
  assets.push({
    ...result,
    file: recording.file,
    transcript: recording.text,
    transcriptSha256: recording.transcriptSha256,
    voice: profile.voice,
    listeningReview: 'pending',
  });
}
await mkdir(output, { recursive: true });
for (const asset of assets) {
  const destination = join(output, asset.file);
  await copyFile(join(staging, 'files', asset.file), `${destination}.pending`);
  await rename(`${destination}.pending`, destination);
}
await writeFile(
  join(output, 'manifest.json.pending'),
  await format(
    JSON.stringify({
      schemaVersion: 1,
      kind: 'pre-generated-synthetic-speech',
      language: 'vi-VN',
      listeningReview: 'pending',
      networkConnectionsBlockedDuringGeneration: true,
      profile,
      assets,
    }),
    { parser: 'json' },
  ),
);
await rename(
  join(output, 'manifest.json.pending'),
  join(output, 'manifest.json'),
);
console.log(
  `Đã tạo ${assets.length} MP3 giọng ${profile.voice} cho ${lessons.length} bài; cần nghe rà soát.`,
);
