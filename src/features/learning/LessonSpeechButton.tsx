import { useSyncExternalStore } from 'react';
import { AccessibleButton } from '@/design-system';
import { voiceGuidance } from '@/engines/audio/VoiceGuidance';
import { preferencesStore } from '@/stores/preferencesStore';
import type { LessonSpeech } from '@/types/lesson';
import { learningRecording } from '@/content/learning/recordings';

/** Content narration is explicitly requested, independent of automatic UI guidance. */
export function LessonSpeechButton({
  speech,
  id,
  label,
}: {
  speech: LessonSpeech;
  id: string;
  label: string;
}) {
  const state = useSyncExternalStore(
    voiceGuidance.subscribe,
    voiceGuidance.getState,
    voiceGuidance.getState,
  );
  const active = state.message?.id === id;
  const recording = learningRecording(speech.text);
  const audioSrc =
    speech.audioSrc ??
    (recording ? `/audio/learning/${recording.file}` : undefined);
  const busy =
    active && (state.status === 'loading' || state.status === 'speaking');
  return (
    <div className="lesson-speech">
      <AccessibleButton
        variant="secondary"
        onClick={() => {
          if (busy) {
            voiceGuidance.stop();
            return;
          }
          const { preferences } = preferencesStore.getState();
          voiceGuidance.configure({
            enabled: true,
            rate: preferences.guidanceRate,
            volume: preferences.guidanceVolume,
            // Keep a consistent narrator; a failed MP3 must not switch to a robotic device voice.
            ttsEnabled: false,
          });
          void voiceGuidance.speak({
            id,
            ...speech,
            ...(audioSrc ? { audioSrc } : {}),
          });
        }}
      >
        {busy ? `Dừng: ${label}` : label}
      </AccessibleButton>
      <p role="status" aria-label={`Trạng thái: ${label}`}>
        {active && (state.status === 'error' || state.status === 'unavailable')
          ? 'Chưa phát được lời đọc. Em có thể thử nghe lại hoặc dùng trình đọc màn hình để nghe phần chữ.'
          : ''}
      </p>
    </div>
  );
}
