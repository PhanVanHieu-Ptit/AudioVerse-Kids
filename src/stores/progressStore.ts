import { activityStore, createActivityStore } from './activityStore';
import { activityKey } from '@/types/activity';
import type { Lesson, LessonProgress } from '@/types/lesson';
import { restoreLessonProgress } from '@/engines/learning/QuizEngine';

/** Share IndexedDB, serialized writes, retry and the navigation guard with other activities. */
export class ProgressStore {
  constructor(
    readonly storage: ReturnType<typeof createActivityStore> = activityStore,
  ) {}

  initialize() {
    return this.storage.getState().initialize();
  }

  get(lesson: Lesson) {
    return restoreLessonProgress(
      lesson,
      this.storage.getState().records[activityKey('lesson', lesson.id)]?.lesson,
    );
  }

  save(lesson: Lesson, progress: LessonProgress) {
    const snapshot = restoreLessonProgress(lesson, progress);
    return this.storage.getState().save({
      kind: 'lesson',
      id: lesson.id,
      position: snapshot.position,
      completed: snapshot.completed,
      lesson: snapshot,
    });
  }
}

export const progressStore = new ProgressStore();
