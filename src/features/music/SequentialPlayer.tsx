import { useState } from 'react';
import { AccessibleButton } from '@/components/atoms/AccessibleButton';
import { musicNotes, type NoteId } from '@/engines/music/InstrumentLibrary';

/** Native controls preserve screen-reader navigation and switch scanning. */
export function SequentialPlayer({
  onPlay,
}: {
  onPlay: (note: NoteId) => void;
}) {
  const [index, setIndex] = useState(0);
  const note = musicNotes[index]!;

  return (
    <fieldset aria-describedby="music-sequential-help">
      <legend>Chơi nhạc tuần tự</legend>
      <p id="music-sequential-help">
        Dùng Nốt trước hoặc Nốt tiếp theo để chọn, rồi Phát nốt đang chọn. Danh
        sách quay vòng qua tám nốt. Tab đến nút và nhấn Enter hoặc dấu cách;
        không cần dùng phím chữ hay nhớ vị trí nốt.
      </p>
      <p
        id="music-sequential-note"
        role="status"
        aria-label="Nốt đang chọn"
        aria-atomic="true"
      >
        Nốt {index + 1} trên {musicNotes.length}: {note.label}.
      </p>
      <div className="music-actions">
        <AccessibleButton
          variant="secondary"
          onClick={() =>
            setIndex(
              (previous) =>
                (previous + musicNotes.length - 1) % musicNotes.length,
            )
          }
        >
          Nốt trước
        </AccessibleButton>
        <AccessibleButton
          aria-describedby="music-sequential-note"
          onClick={() => onPlay(note.id)}
        >
          Phát nốt đang chọn
        </AccessibleButton>
        <AccessibleButton
          variant="secondary"
          onClick={() =>
            setIndex((previous) => (previous + 1) % musicNotes.length)
          }
        >
          Nốt tiếp theo
        </AccessibleButton>
      </div>
    </fieldset>
  );
}
