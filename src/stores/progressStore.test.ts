import { describe, expect, it, vi } from 'vitest';
import { lessons } from '@/content/learning';
import { createActivityStore } from './activityStore';
import { ProgressStore } from './progressStore';
import { activityRepository } from '@/lib/storage/activityRepository';
import { createLessonProgress } from '@/engines/learning/QuizEngine';

describe('ProgressStore', () => {
  it('round-trips lesson progress through IndexedDB without overwriting a story with the same ID', async () => {
    const lesson = lessons[0]!;
    const storage = createActivityStore(activityRepository);
    const store = new ProgressStore(storage);
    const snapshot = { ...createLessonProgress(lesson), position: 1 };
    await store.save(lesson, snapshot);
    await storage
      .getState()
      .save({ kind: 'story', id: lesson.id, position: 2, completed: false });
    const restored = new ProgressStore(createActivityStore(activityRepository));
    await restored.initialize();
    expect(restored.get(lesson)).toEqual(snapshot);
    expect(
      restored.storage.getState().records[`story:${lesson.id}`]?.position,
    ).toBe(2);
    expect(restored.get({ ...lesson, revision: 2 })).toEqual(
      createLessonProgress({ ...lesson, revision: 2 }),
    );
  });

  it('keeps progress in memory and supports retry after storage failure', async () => {
    const repository = {
      loadAll: vi.fn().mockRejectedValue(new Error('denied')),
      save: vi.fn().mockRejectedValue(new Error('quota')),
    };
    const store = new ProgressStore(createActivityStore(repository));
    const lesson = lessons[1]!;
    const snapshot = { ...createLessonProgress(lesson), position: 1 };
    await store.save(lesson, snapshot);
    expect(store.get(lesson)).toEqual(snapshot);
    expect(store.storage.getState().saveStatus).toBe('error');
    repository.save.mockResolvedValue(undefined);
    await store.storage.getState().retry();
    expect(store.storage.getState().saveStatus).toBe('saved');
  });
});
