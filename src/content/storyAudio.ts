import manifest from '../../public/audio/stories/manifest.json';
import { stories } from './stories';
import {
  storyRecordingDefinitions,
  type StoryRecordingDefinition,
} from '../lib/stories/recordings';
import type { AudioResource } from '../engines/audio/types';

export interface StoryAudioResource extends AudioResource {
  bytes: number;
  sha256: string;
  durationSeconds: number;
}

export interface StoryRecording {
  definition: StoryRecordingDefinition;
  resource: StoryAudioResource;
}

const assetsById = new Map(manifest.assets.map((asset) => [asset.id, asset]));
const recordingsByStory = new Map<string, StoryRecording[]>();
const MAX_STORY_RECORDING_GROUPS = 3;

export function storyRecordings(storyId: string): StoryRecording[] {
  const cached = recordingsByStory.get(storyId);
  if (cached) {
    recordingsByStory.delete(storyId);
    recordingsByStory.set(storyId, cached);
    return cached;
  }
  const story = stories.find((item) => item.id === storyId);
  if (!story) return [];
  // Build transcripts for the requested story, rather than every story at import.
  const recordings: StoryRecording[] = storyRecordingDefinitions(story).flatMap(
    (definition) => {
      const asset = assetsById.get(definition.id);
      if (
        !asset ||
        asset.status !== 'ready' ||
        asset.storyId !== definition.storyId ||
        !/^[a-z0-9-]+\/[a-z0-9.-]+\.mp3$/.test(asset.file)
      )
        return [];
      return [
        {
          definition,
          resource: {
            id: definition.id,
            src: `${import.meta.env?.BASE_URL ?? '/'}audio/stories/${asset.file}`,
            title: definition.title,
            transcript: definition.transcript,
            bytes: asset.bytes,
            sha256: asset.audioSha256,
            durationSeconds: asset.durationSeconds,
          },
        },
      ];
    },
  );
  if (recordingsByStory.size >= MAX_STORY_RECORDING_GROUPS)
    recordingsByStory.delete(recordingsByStory.keys().next().value!);
  recordingsByStory.set(storyId, recordings);
  return recordings;
}

export function sceneRecording(
  storyId: string,
  sceneId: string,
): StoryRecording | undefined {
  return storyRecordings(storyId).find(
    (item) =>
      item.definition.storyId === storyId &&
      item.definition.sceneId === sceneId &&
      item.definition.kind === 'scene',
  );
}

export function questionRecording(
  storyId: string,
  sceneId: string,
  questionId: string,
  optionId: string | null = null,
): StoryRecording | undefined {
  return storyRecordings(storyId).find(
    (item) =>
      item.definition.storyId === storyId &&
      item.definition.sceneId === sceneId &&
      item.definition.questionId === questionId &&
      item.definition.optionId === optionId &&
      item.definition.kind === (optionId === null ? 'question' : 'feedback'),
  );
}
