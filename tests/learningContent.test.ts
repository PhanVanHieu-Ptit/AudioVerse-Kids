import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { lessons, publishedLessons, lessonTopics } from '@/content/learning';
import {
  isPublished,
  lessonContent,
  parseLessons,
  validateLesson,
} from '@/lib/learning/validateLesson';
import { createReviewReport } from '@/lib/learning/reviewLesson';
import { filterLessons } from '@/lib/learning/filterLessons';
import type { Lesson } from '@/types/lesson';

function candidate(): Lesson {
  return structuredClone(lessons[0]!);
}

describe('lesson content and release review', () => {
  it('covers seven topics, offers explicit levels and keeps all unreviewed samples out of the child library', () => {
    expect(new Set(lessons.map((lesson) => lesson.topic))).toEqual(
      new Set(lessonTopics.map((topic) => topic.id)),
    );
    expect(new Set(lessons.map((lesson) => lesson.level))).toEqual(
      new Set([1, 2, 3]),
    );
    expect(publishedLessons).toEqual([]);
    expect(parseLessons(lessons)).toHaveLength(9);
  });

  it('rejects missing fields, unknown media, duplicate IDs and missing answer references', () => {
    expect(
      validateLesson({ ...candidate(), introduction: undefined }).lesson,
    ).toBeNull();
    const missingAnswer = candidate();
    missingAnswer.questions[0]!.correctOptionId = 'missing';
    expect(validateLesson(missingAnswer).errors.join()).toContain('đáp án');
    const duplicate = candidate();
    duplicate.sections.push(duplicate.sections[0]!);
    expect(validateLesson(duplicate).lesson).toBeNull();
    const sound = candidate();
    sound.sections[0]!.example!.kind = 'synthesized';
    expect(validateLesson(sound).lesson).toBeNull();
    expect(() => parseLessons([candidate(), candidate()])).toThrow('trùng');
  });

  it('requires human attribution, every checklist item, a version match and an exact content hash in reports', async () => {
    const lesson = candidate();
    const checks = {
      accuracy: true,
      clarity: true,
      accessibility: true,
      audio: true,
      safety: true,
    };
    await expect(
      createReviewReport(lesson, {
        status: 'approved',
        reviewer: '',
        notes: '',
        checks,
      }),
    ).rejects.toThrow('người phụ trách');
    await expect(
      createReviewReport(lesson, {
        status: 'approved',
        reviewer: 'Test fixture only',
        notes: '',
        checks: { ...checks, audio: false },
      }),
    ).rejects.toThrow('rà soát');
    const report = await createReviewReport(lesson, {
      status: 'approved',
      reviewer: 'Test fixture only',
      notes: 'Automated fixture, not a real content approval.',
      checks,
    });
    expect(report.review.contentHash).toBe(
      createHash('sha256').update(lessonContent(lesson)).digest('hex'),
    );
    expect(isPublished({ ...lesson, review: report.review })).toBe(true);
    expect(
      isPublished({
        ...lesson,
        revision: lesson.revision + 1,
        review: report.review,
      }),
    ).toBe(false);
    const changed = { ...lesson, summary: 'Nội dung đã sửa' };
    expect(report.review.contentHash).not.toBe(
      createHash('sha256').update(lessonContent(changed)).digest('hex'),
    );
  });

  it('allows a request for changes before all checks pass, with a responsible reviewer and notes', async () => {
    const lesson = candidate();
    await expect(
      createReviewReport(lesson, {
        ...lesson.review,
        status: 'changes-requested',
        reviewer: 'Test fixture only',
        notes: '',
      }),
    ).rejects.toThrow('cần chỉnh sửa');
    const report = await createReviewReport(lesson, {
      ...lesson.review,
      status: 'changes-requested',
      reviewer: 'Test fixture only',
      notes: 'Cần nghe lại lời đọc.',
    });
    expect(isPublished({ ...lesson, review: report.review })).toBe(false);
  });

  it('uses only explicitly selected topics, levels and lesson IDs', () => {
    expect(
      filterLessons(lessons, new URLSearchParams('topic=math&level=2')).map(
        (lesson) => lesson.id,
      ),
    ).toEqual(['cong-trong-pham-vi-nam']);
    expect(
      filterLessons(
        lessons,
        new URLSearchParams('lessons=loi-chao,dem-den-ba'),
      ),
    ).toHaveLength(2);
    expect(
      filterLessons(lessons, new URLSearchParams('topic=unknown')),
    ).toEqual([]);
    expect(
      filterLessons(lessons, new URLSearchParams('age=5&vision=blind')),
    ).toEqual(lessons);
  });
});
