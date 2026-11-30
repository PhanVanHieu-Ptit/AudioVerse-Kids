import { describe, expect, it } from 'vitest';
import { personalizeContent } from './personalization';
import { defaultPreferences } from './storage/settingsSchema';

describe('explicit content personalization', () => {
  const items = [
    { id: 'first', level: 1, topics: ['math'] },
    { id: 'second', level: 2, topics: ['nature'] },
    { id: 'third', level: 2, topics: ['math'] },
  ];
  it('keeps every item, preserves stable order and never changes difficulty', () => {
    const before = structuredClone(items);
    expect(
      personalizeContent(items, defaultPreferences, (item) => item.topics),
    ).toEqual(items);
    expect(
      personalizeContent(
        items,
        { ...defaultPreferences, contentLevel: 2, favoriteTopics: ['nature'] },
        (item) => item.topics,
      ).map((item) => item.id),
    ).toEqual(['second', 'third', 'first']);
    expect(items).toEqual(before);
  });
  it('prioritizes explicit page filters over saved preferences', () => {
    expect(
      personalizeContent(
        items,
        { ...defaultPreferences, contentLevel: 2, favoriteTopics: ['nature'] },
        (item) => item.topics,
        true,
        true,
      ),
    ).toEqual(items);
  });
});
