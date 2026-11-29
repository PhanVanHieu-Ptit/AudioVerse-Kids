import { createHash } from 'node:crypto';
import { readFile, stat } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import {
  lessonContent,
  parseLessons,
} from '../src/lib/learning/validateLesson.ts';
import type { LessonSpeech } from '../src/types/lesson.ts';
import { lessonSpeechCues } from '../src/lib/learning/speechCues.ts';
import { learningRecording } from '../src/content/learning/recordings.ts';

const raw: unknown = JSON.parse(
  await readFile(
    new URL('../src/content/learning/lessons.json', import.meta.url),
    'utf8',
  ),
);
const lessons = parseLessons(raw);
for (const lesson of lessons) {
  if (
    lesson.review.status === 'approved' &&
    lesson.review.contentHash !==
      createHash('sha256').update(lessonContent(lesson)).digest('hex')
  )
    throw new Error(
      `${lesson.id}: nội dung đã thay đổi sau khi duyệt. Cần rà soát lại.`,
    );
  const speech: LessonSpeech[] = lessonSpeechCues(lesson);
  for (const clip of speech) {
    const recording = learningRecording(clip.text);
    const src =
      clip.audioSrc ??
      (recording ? `/audio/learning/${recording.file}` : undefined);
    if (!src)
      throw new Error(
        `${lesson.id}: thiếu lời đọc khớp nội dung: ${clip.text}`,
      );
    if (src.includes('..')) throw new Error('Đường dẫn bản thu không hợp lệ.');
    const path = fileURLToPath(new URL(`../public${src}`, import.meta.url));
    if (!(await stat(path)).isFile()) throw new Error(`Thiếu bản thu: ${path}`);
    if (
      !clip.audioSrc &&
      recording &&
      createHash('sha256')
        .update(await readFile(path))
        .digest('hex') !== recording.audioSha256
    )
      throw new Error(`${lesson.id}: lời đọc sai checksum: ${src}`);
  }
  for (const section of lesson.sections) {
    if (section.example?.kind === 'recording')
      await stat(
        new URL(
          `../public/audio/animals/${section.example.soundId}.v1.mp3`,
          import.meta.url,
        ),
      );
  }
}
console.log(
  `Learning Hub: ${lessons.length} bài hợp lệ; ${lessons.filter((lesson) => lesson.review.status === 'approved').length} bài đã duyệt. Các bản chờ duyệt bị ẩn khỏi thư viện trẻ.`,
);
