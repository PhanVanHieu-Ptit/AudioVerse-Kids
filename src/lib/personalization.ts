import type { Preferences } from '@/types/preferences';

/** Explicit preferences reorder suggestions without hiding content or changing difficulty. */
export function personalizeContent<T extends { level: number }>(
  items: readonly T[],
  preferences: Preferences,
  topics: (item: T) => readonly string[],
  explicitLevel = false,
  explicitTopic = false,
): T[] {
  const score = (item: T) =>
    (!explicitLevel && preferences.contentLevel === item.level ? 2 : 0) +
    (!explicitTopic &&
    topics(item).some((topic) =>
      preferences.favoriteTopics.includes(
        topic as Preferences['favoriteTopics'][number],
      ),
    )
      ? 1
      : 0);
  return [...items].sort((a, b) => score(b) - score(a));
}
