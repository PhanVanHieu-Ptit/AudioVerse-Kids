import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { format } from 'prettier';
import {
  lessonContent,
  parseLessons,
  validateLesson,
} from '../src/lib/learning/validateLesson.ts';

const file = process.argv[2];
if (!file)
  throw new Error(
    'Dùng npm run learning:review -- /đường/dẫn/bài.review.json sau khi người phụ trách đã rà soát.',
  );
const report: unknown = JSON.parse(await readFile(file, 'utf8'));
if (
  !report ||
  typeof report !== 'object' ||
  !('lessonId' in report) ||
  !('revision' in report) ||
  !('review' in report)
)
  throw new Error('Phiếu rà soát không hợp lệ.');
const source = new URL('../src/content/learning/lessons.json', import.meta.url);
const lessons = parseLessons(JSON.parse(await readFile(source, 'utf8')));
const lesson = lessons.find((item) => item.id === report.lessonId);
if (!lesson || lesson.revision !== report.revision)
  throw new Error('Phiếu không khớp bài học và phiên bản hiện tại.');
const result = validateLesson({ ...lesson, review: report.review });
if (
  !result.lesson ||
  !['approved', 'changes-requested'].includes(result.lesson.review.status)
)
  throw new Error(result.errors.join('\n') || 'Phiếu cần kết luận rà soát.');
if (
  result.lesson.review.contentHash !==
  createHash('sha256').update(lessonContent(lesson)).digest('hex')
)
  throw new Error('Nội dung đã thay đổi kể từ khi tạo phiếu. Cần rà soát lại.');
if (
  !result.lesson.review.reviewer.trim() ||
  !Number.isFinite(Date.parse(result.lesson.review.reviewedAt))
)
  throw new Error('Phiếu thiếu người phụ trách hoặc thời điểm rà soát.');
const updated = lessons.map((item) =>
  item.id === lesson.id ? result.lesson : item,
);
await writeFile(
  source,
  await format(JSON.stringify(updated), { parser: 'json', tabWidth: 2 }),
);
console.log(
  `Đã nhập phiếu cho ${lesson.id}. Kiểm tra diff và chạy npm run learning:validate trước khi bàn giao.`,
);
