import manifest from '../../../public/audio/learning/manifest.json' with { type: 'json' };
import type { Lesson } from '../../types/lesson.ts';
import { lessonSpeechCues } from '../../lib/learning/speechCues.ts';

export interface LearningRecording {
  transcript: string;
  file: string;
  audioSha256: string;
}

const recordings = new Map<string, LearningRecording>(
  (manifest.assets as LearningRecording[]).map((asset) => [
    asset.transcript,
    asset,
  ]),
);

/** Exact transcript matching prevents edited lessons playing the old spoken words. */
export function learningRecording(text: string) {
  return recordings.get(text);
}

/** A changed voice or audio file invalidates a previously exported human review. */
export function lessonNarrationFingerprint(lesson: Lesson) {
  return lessonSpeechCues(lesson).map((speech) => {
    const recording = learningRecording(speech.text);
    return recording
      ? {
          text: speech.text,
          file: recording.file,
          audioSha256: recording.audioSha256,
        }
      : { text: speech.text, file: null, audioSha256: null };
  });
}
