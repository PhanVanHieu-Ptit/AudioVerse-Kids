import { AccessibleButton } from '@/design-system';
import { useStore } from 'zustand';
import { audioManager, audioStore } from '@/engines/audio/AudioManager';
import type { StoryRecording } from '@/content/storyAudio';

export function StoryClipButton({
  recording,
  label,
}: {
  recording: StoryRecording | undefined;
  label: string;
}) {
  const status = useStore(audioStore, ({ channels: { narration } }) =>
    recording &&
    recording.resource.id === narration.resource?.id &&
    recording.resource.src === narration.resource.src
      ? narration.status
      : 'idle',
  );
  const busy = status === 'playing';
  const loading = status === 'loading';
  return (
    <div className="story-clip">
      <AccessibleButton
        variant="secondary"
        disabled={!recording}
        loading={loading}
        loadingLabel="Đang tải lời đọc…"
        onClick={() => {
          if (!recording) return;
          if (busy) audioManager.stop();
          else void audioManager.interrupt(recording.resource);
        }}
      >
        {busy ? 'Dừng lời đọc' : label}
      </AccessibleButton>
      <p role="status" aria-label={`Trạng thái: ${label}`}>
        {status === 'error'
          ? 'Chưa phát được lời đọc. Em có thể thử lại hoặc đọc bằng chữ.'
          : ''}
      </p>
    </div>
  );
}
