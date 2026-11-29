import type { Lesson } from '@/types/lesson';

export function filterLessons(lessons: Lesson[], params: URLSearchParams) {
  const selected = params.get('lessons')?.split(',');
  return lessons.filter(
    (lesson) =>
      (!params.get('topic') || lesson.topic === params.get('topic')) &&
      (!params.get('level') || String(lesson.level) === params.get('level')) &&
      (!selected || selected.includes(lesson.id)),
  );
}
