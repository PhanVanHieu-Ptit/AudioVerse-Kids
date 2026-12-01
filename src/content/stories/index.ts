import data from './stories.json';
import levels from './levels.json';
import collections from './collections.json';
import type { Story, StoryCollections } from '@/types/story';

/** Repository content is schema/graph validated by content:validate before build. */
export const stories = data as Story[];
export const storyLevels = levels;
export const storyCollections = collections as StoryCollections;

export function getStory(id: string) {
  return stories.find((story) => story.id === id);
}
