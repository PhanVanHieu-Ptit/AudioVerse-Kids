import { useState } from 'react';
import { AccessibleButton } from '@/components/atoms/AccessibleButton';
import {
  MAX_MUSIC_STEPS,
  type MusicStep,
} from '@/engines/music/InstrumentLibrary';
import { rhythmPatterns, rhythmSteps } from '@/engines/music/musicGames';

export function RhythmExplorer({
  tempo,
  remaining,
  onPlay,
  onAdd,
}: {
  tempo: number;
  remaining: number;
  onPlay: (steps: MusicStep[]) => void;
  onAdd: (steps: MusicStep[]) => void;
}) {
  const [index, setIndex] = useState(0);
  const pattern = rhythmPatterns[index]!;
  const steps = rhythmSteps(index);

  return (
    <section className="music-panel" aria-labelledby="music-rhythm-title">
      <h2 id="music-rhythm-title">Khám phá nhịp điệu</h2>
      <p>
        Nghe tiếng trống và khoảng nghỉ ở tốc độ {tempo} phách mỗi phút. Em có
        thể thêm một nhịp vào bản nhạc rồi sửa từng bước theo ý thích.
      </p>
      <div className="music-step-fields">
        <label>
          Mẫu nhịp để khám phá
          <select
            value={index}
            aria-describedby="music-rhythm-description"
            onChange={(event) => setIndex(Number(event.target.value))}
          >
            {rhythmPatterns.map((item, i) => (
              <option key={item.id} value={i}>
                Nhịp {i + 1}: {item.description}
              </option>
            ))}
          </select>
        </label>
      </div>
      <p id="music-rhythm-description">{pattern.description}</p>
      <div className="music-actions">
        <AccessibleButton onClick={() => onPlay(steps)}>
          Nghe mẫu nhịp đang chọn
        </AccessibleButton>
        <AccessibleButton
          variant="secondary"
          disabled={steps.length > remaining}
          aria-describedby="music-rhythm-capacity"
          onClick={() => onAdd(steps)}
        >
          Thêm nhịp vào bản nhạc
        </AccessibleButton>
      </div>
      <p id="music-rhythm-capacity">
        Mẫu cần {steps.length} bước. Bản nhạc còn chỗ cho {remaining} trên{' '}
        {MAX_MUSIC_STEPS} bước.
      </p>
    </section>
  );
}
