import { lessonContent, validateLesson } from './validateLesson';
import type { Lesson } from '@/types/lesson';

export async function createReviewReport(
  lesson: Lesson,
  review: Omit<Lesson['review'], 'contentHash' | 'revision' | 'reviewedAt'>,
) {
  const digest = await crypto.subtle.digest(
    'SHA-256',
    new TextEncoder().encode(lessonContent(lesson)),
  );
  const contentHash = Array.from(new Uint8Array(digest), (byte) =>
    byte.toString(16).padStart(2, '0'),
  ).join('');
  const decision: Lesson['review'] = {
    ...review,
    revision: lesson.revision,
    reviewedAt: new Date().toISOString(),
    contentHash,
  };
  if (!review.reviewer.trim())
    throw new Error('Hãy ghi người phụ trách rà soát.');
  if (review.status === 'changes-requested' && !review.notes.trim())
    throw new Error('Hãy ghi nội dung cần chỉnh sửa.');
  const result = validateLesson({ ...lesson, review: decision });
  if (!result.lesson) throw new Error(result.errors.join(' '));
  return { lessonId: lesson.id, revision: lesson.revision, review: decision };
}
