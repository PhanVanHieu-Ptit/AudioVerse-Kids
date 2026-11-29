import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import manifest from '../public/audio/learning/manifest.json';
import profile from '../scripts/local-tts/learning-profile.json';
import { lessons } from '../src/content/learning';
import { learningRecording } from '../src/content/learning/recordings';
import { lessonSpeechCues } from '../src/lib/learning/speechCues';

const hash = (data: string | Uint8Array) =>
  createHash('sha256').update(data).digest('hex');

describe('Learning Hub prepared narration', () => {
  it('covers introductions, content, activities, choices, feedback, explanations and completion without stale words', () => {
    expect(manifest.profile).toEqual(profile);
    expect(manifest.profile.voice).toBe('Thanh Bình');
    expect(manifest.listeningReview).toBe('pending');
    const texts = new Set(
      lessons.flatMap(lessonSpeechCues).map((speech) => speech.text),
    );
    expect(new Set(manifest.assets.map((asset) => asset.transcript))).toEqual(
      texts,
    );
    expect(manifest.assets).toHaveLength(texts.size);
    for (const text of texts)
      expect(learningRecording(text)?.transcript).toBe(text);
    expect(
      learningRecording('Nội dung đã thay đổi nhưng chưa tạo lại lời đọc.'),
    ).toBeUndefined();
  });

  it('ships every matching audio file and retains documented voice, natural tempo and sentence pauses', () => {
    for (const asset of manifest.assets) {
      const file = readFileSync(resolve('public/audio/learning', asset.file));
      expect(asset.file).toMatch(
        /^learning-[a-f0-9]{20}\.[a-f0-9]{16}\.v1\.mp3$/,
      );
      expect(file.length).toBe(asset.bytes);
      expect(hash(file)).toBe(asset.audioSha256);
      expect(hash(asset.transcript)).toBe(asset.transcriptSha256);
      expect(asset.durationSeconds).toBeGreaterThan(0.5);
      expect(asset.rms).toBeGreaterThan(0.001);
      expect(asset.peak).toBeLessThan(0.95);
      const turns = (
        asset.transcript.match(/[^.!?]+[.!?]+|[^.!?]+$/gu) ?? []
      ).map((text, index, sentences) => ({
        cueId: `${asset.id}:${index}`,
        text: text.trim(),
        voice: profile.voice,
        tempo: 1,
        pauseMs:
          index === sentences.length - 1
            ? profile.endingPauseMs
            : profile.sentencePauseMs,
      }));
      expect(asset.profileHash).toBe(
        hash(JSON.stringify({ profile, text: asset.transcript, turns })),
      );
    }
  });
});
