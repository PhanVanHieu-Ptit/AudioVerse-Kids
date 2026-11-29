import { AccessibleButton } from '@/design-system';
import { animalSounds, memorySounds, rhythmBeat } from '@/content/gameSounds';
import { useGameAudio } from '@/hooks/useGameAudio';
import type { LessonExample } from '@/types/lesson';

export function LessonExamplePlayer({ example }: { example: LessonExample }) {
  const audio = useGameAudio();
  const sound = [...animalSounds, ...memorySounds, rhythmBeat].find(
    (item) => item.id === example.soundId,
  );
  return (
    <div className="lesson-example">
      <h3>Ví dụ âm thanh</h3>
      <p>{example.description}</p>
      <p>
        {example.kind === 'recording'
          ? 'Bản thu thực tế'
          : 'Âm thanh tổng hợp để minh họa'}
      </p>
      <div className="lesson-actions">
        <AccessibleButton
          variant="secondary"
          disabled={!sound}
          onClick={() => {
            if (sound) void audio.play(sound);
          }}
        >
          Nghe ví dụ
        </AccessibleButton>
        <AccessibleButton variant="secondary" onClick={audio.stop}>
          Dừng ví dụ
        </AccessibleButton>
      </div>
      <p role="status">
        {audio.status === 'error'
          ? 'Chưa phát được ví dụ. Em có thể thử lại hoặc dùng phần mô tả.'
          : ''}
      </p>
    </div>
  );
}
