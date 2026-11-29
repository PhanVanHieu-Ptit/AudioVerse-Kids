import Ajv from 'ajv';
import schema from '../../content/learning/lesson.schema.json' with { type: 'json' };
import { reviewChecks, type Lesson } from '../../types/lesson.ts';
import { lessonNarrationFingerprint } from '../../content/learning/recordings.ts';

const shape = new Ajv({ allErrors: true, strict: true }).compile<Lesson>(
  schema,
);

export function validateLesson(value: unknown): {
  lesson: Lesson | null;
  errors: string[];
} {
  if (!shape(value))
    return {
      lesson: null,
      errors: (shape.errors ?? []).map(
        (error) => `${error.instancePath}: ${error.message}`,
      ),
    };
  const errors: string[] = [];
  function unique(ids: string[], context: string) {
    if (new Set(ids).size !== ids.length)
      errors.push(`${context}: ID bị trùng.`);
  }
  unique(
    value.sections.map((section) => section.id),
    'Phần học',
  );
  unique(
    value.questions.map((question) => question.id),
    'Câu hỏi',
  );
  for (const question of value.questions) {
    unique(
      question.options.map((option) => option.id),
      question.id,
    );
    if (
      !question.options.some((option) => option.id === question.correctOptionId)
    )
      errors.push(`${question.id}: đáp án không tồn tại.`);
  }
  for (const section of value.sections) {
    const example = section.example;
    if (example) {
      const recording = [
        'cat',
        'dog',
        'cow',
        'duck',
        'rooster',
        'bird',
        'frog',
        'bee',
      ].includes(example.soundId);
      if (recording !== (example.kind === 'recording'))
        errors.push(
          `${section.id}: cần ghi đúng loại bản thu hoặc âm tổng hợp.`,
        );
    }
  }
  if (value.review.status === 'approved') {
    if (value.review.revision !== value.revision)
      errors.push('Phiếu duyệt không khớp phiên bản bài học.');
    if (!value.review.reviewer.trim())
      errors.push('Thiếu người phụ trách duyệt.');
    if (
      !/^\d{4}-\d{2}-\d{2}T/.test(value.review.reviewedAt) ||
      !Number.isFinite(Date.parse(value.review.reviewedAt))
    )
      errors.push('Thiếu thời điểm duyệt hợp lệ.');
    if (!/^[a-f0-9]{64}$/.test(value.review.contentHash))
      errors.push('Thiếu dấu vân tay nội dung đã duyệt.');
    if (!reviewChecks.every((check) => value.review.checks[check]))
      errors.push('Chưa hoàn tất tất cả mục rà soát.');
  }
  return { lesson: errors.length ? null : value, errors };
}

export function parseLessons(value: unknown): Lesson[] {
  if (!Array.isArray(value)) throw new Error('Danh sách bài học phải là mảng.');
  const lessons = value.map((item: unknown) => {
    const result = validateLesson(item);
    if (!result.lesson) throw new Error(result.errors.join('\n'));
    return result.lesson;
  });
  if (new Set(lessons.map((lesson) => lesson.id)).size !== lessons.length)
    throw new Error('ID bài học bị trùng.');
  return lessons;
}

export function isPublished(lesson: Lesson) {
  return (
    lesson.review.status === 'approved' &&
    validateLesson(lesson).lesson !== null
  );
}

export function lessonContent(lesson: Lesson) {
  const content: Partial<Lesson> = { ...lesson };
  delete content.review;
  return JSON.stringify({
    ...content,
    narration: lessonNarrationFingerprint(lesson),
  });
}
