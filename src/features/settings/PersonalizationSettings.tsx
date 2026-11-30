import { FormField } from '@/components/molecules/FormField';
import { usePreferences } from '@/hooks/usePreferences';
import { topicOptions } from '@/content/settings';
import { playbackRates } from '@/content/audioPlayer';
import type { ControlMode } from '@/types/preferences';

export function PersonalizationSettings() {
  const { preferences, updatePreference } = usePreferences();
  return (
    <>
      <section
        className="settings-panel"
        aria-labelledby="personalization-title"
      >
        <h2 id="personalization-title">Nội dung em muốn khám phá</h2>
        <p>Cấp độ do em chọn. Kết quả học và chơi không tự tăng độ khó.</p>
        <FormField
          label="Cấp độ nội dung"
          hint="Dùng để gợi ý truyện, bài học và cấp độ bắt đầu trò chơi mới. Em luôn có thể chọn lại."
        >
          {(control) => (
            <select
              {...control}
              value={preferences.contentLevel ?? ''}
              onChange={(event) => {
                const value = Number(event.target.value);
                void updatePreference(
                  'contentLevel',
                  value === 1 || value === 2 || value === 3 ? value : null,
                );
              }}
            >
              <option value="">Chưa chọn · Xem mọi cấp độ</option>
              <option value="1">Cấp 1 · Làm quen</option>
              <option value="2">Cấp 2 · Luyện tập</option>
              <option value="3">Cấp 3 · Vận dụng</option>
            </select>
          )}
        </FormField>
        <fieldset className="settings-topics">
          <legend>Chủ đề yêu thích</legend>
          <p>
            Chọn nhiều chủ đề để đưa nội dung phù hợp lên trước. Bỏ chọn tất cả
            để khám phá mọi chủ đề.
          </p>
          {topicOptions.map((topic) => (
            <label key={topic.id}>
              <input
                type="checkbox"
                checked={preferences.favoriteTopics.includes(topic.id)}
                onChange={(event) => {
                  void updatePreference(
                    'favoriteTopics',
                    event.target.checked
                      ? [...preferences.favoriteTopics, topic.id]
                      : preferences.favoriteTopics.filter(
                          (id) => id !== topic.id,
                        ),
                  );
                }}
              />
              {topic.label}
            </label>
          ))}
        </fieldset>
      </section>
      <section className="settings-panel" aria-labelledby="sound-title">
        <h2 id="sound-title">Âm thanh và điều khiển</h2>
        <FormField label="Tốc độ đọc nội dung">
          {(control) => (
            <select
              {...control}
              value={preferences.readingRate}
              onChange={(event) =>
                void updatePreference('readingRate', Number(event.target.value))
              }
            >
              {[...new Set([...playbackRates, preferences.readingRate])]
                .sort((a, b) => a - b)
                .map((rate) => (
                  <option key={rate} value={rate}>
                    {rate}×
                  </option>
                ))}
            </select>
          )}
        </FormField>
        <FormField
          label="Âm lượng nội dung"
          hint="0 để tắt tiếng nội dung. Hướng dẫn giọng nói có âm lượng riêng ở bên dưới."
        >
          {(control) => (
            <input
              {...control}
              type="range"
              min={0}
              max={100}
              step={5}
              value={Math.round(preferences.volume * 100)}
              aria-valuetext={`${Math.round(preferences.volume * 100)} phần trăm`}
              onChange={(event) =>
                void updatePreference(
                  'volume',
                  Number(event.target.value) / 100,
                )
              }
            />
          )}
        </FormField>
        <label className="setting-option">
          <span>
            <strong>Nhạc nền</strong>
            <span id="background-music-help">
              Cho phép nhạc nền khi hoạt động có nhạc. Bật lựa chọn này không tự
              phát âm thanh; tắt sẽ dừng nhạc nền đang phát.
            </span>
          </span>
          <input
            type="checkbox"
            role="switch"
            aria-label="Nhạc nền"
            aria-describedby="background-music-help"
            checked={preferences.backgroundMusic}
            onChange={(event) =>
              void updatePreference('backgroundMusic', event.target.checked)
            }
          />
        </label>
        <FormField
          label="Chế độ điều khiển"
          hint="Mọi chế độ đều hỗ trợ Tab, Enter và phím cách. Phím tắt chỉ có hiệu lực trong khu vực điều khiển tương ứng."
        >
          {(control) => (
            <select
              {...control}
              value={preferences.controlMode}
              onChange={(event) =>
                void updatePreference(
                  'controlMode',
                  event.target.value as ControlMode,
                )
              }
            >
              <option value="standard">Nút bấm và cảm ứng</option>
              <option value="keyboard">Bàn phím và phím tắt</option>
              <option value="sequential">Tuần tự · Chọn từng bước</option>
            </select>
          )}
        </FormField>
      </section>
    </>
  );
}
