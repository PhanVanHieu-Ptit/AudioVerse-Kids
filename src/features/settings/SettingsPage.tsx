import { PageHeading } from '@/components/molecules/PageHeading';
import { LoadingState } from '@/components/molecules/LoadingState';
import { displayOptions } from '@/content/settings';
import { usePreferences } from '@/hooks/usePreferences';
import { FormField } from '@/components/molecules/FormField';
import { VoiceSettings } from './VoiceSettings';
import { PersonalizationSettings } from './PersonalizationSettings';
import { DataSettings } from './DataSettings';
import { OfflineSettings } from './OfflineSettings';
import { PwaInstall } from './PwaInstall';
import { useStore } from 'zustand';
import { storageSession } from '@/lib/storage/storageSession';

export default function SettingsPage() {
  const { preferences, status, saveStatus, updatePreference } =
    usePreferences();
  const busy = useStore(storageSession, (state) => state.busy);
  return (
    <>
      <PageHeading
        title="Cài đặt cho em"
        description="Chọn nội dung, âm thanh và cách điều khiển phù hợp với em. Không cần tài khoản."
      />
      <fieldset className="settings-fields" disabled={busy}>
        <legend className="sr-only">Cá nhân hóa trải nghiệm</legend>
        {status === 'loading' ? (
          <LoadingState />
        ) : (
          <section className="settings-panel" aria-labelledby="display-title">
            <h2 id="display-title">Hiển thị và chuyển động</h2>
            <p>
              Các lựa chọn được áp dụng ngay. Chọn cách lưu trong phần Dữ liệu
              trên thiết bị.
            </p>
            <FormField label="Giao diện">
              {(control) => (
                <select
                  {...control}
                  value={preferences.theme}
                  onChange={(event) => {
                    void updatePreference(
                      'theme',
                      event.target.value === 'dark' ? 'dark' : 'light',
                    );
                  }}
                >
                  <option value="light">Sáng</option>
                  <option value="dark">Tối</option>
                </select>
              )}
            </FormField>
            <div className="settings-options">
              {displayOptions.map((option) => (
                <label className="setting-option" key={option.key}>
                  <span>
                    <strong>{option.title}</strong>
                    <span id={`${option.key}-description`}>
                      {option.description}
                    </span>
                  </span>
                  <input
                    type="checkbox"
                    role="switch"
                    aria-label={option.title}
                    aria-describedby={`${option.key}-description`}
                    checked={preferences[option.key]}
                    onChange={(event) => {
                      void updatePreference(option.key, event.target.checked);
                    }}
                  />
                </label>
              ))}
            </div>
            <p role="status" className="save-status">
              {status === 'guest'
                ? 'Chế độ khách: cài đặt chỉ giữ trong phiên này.'
                : status === 'memory'
                  ? 'Không thể lưu trên thiết bị. Em vẫn dùng được cài đặt trong phiên này.'
                  : saveStatus === 'saving'
                    ? 'Đang lưu cài đặt…'
                    : saveStatus === 'saved'
                      ? 'Đã lưu cài đặt trên thiết bị.'
                      : 'Em có thể thay đổi bất cứ lúc nào.'}
            </p>
          </section>
        )}
        {status !== 'loading' && (
          <>
            <PersonalizationSettings />
            <VoiceSettings />
          </>
        )}
      </fieldset>
      <DataSettings />
      <PwaInstall />
      <OfflineSettings />
      <aside className="privacy-panel">
        <h2>Không gian riêng của em</h2>
        <p>
          Không cần tài khoản, không có quảng cáo hay mua hàng trong ứng dụng.
          Ứng dụng không yêu cầu tên thật hoặc ngày sinh, không bật microphone
          và không ghi âm giọng nói của em. Chọn lưu trên thiết bị hoặc chế độ
          khách ở bên trên; em có thể xóa dữ liệu đã lưu bất cứ lúc nào.
        </p>
        <p>
          Ứng dụng không gửi tiến độ và bản nhạc của em đến máy chủ. Khi tải
          trang hoặc âm thanh, máy chủ cung cấp tệp vẫn nhận thông tin kết nối
          như địa chỉ IP. Đừng ghi thông tin riêng vào tên bản nhạc hoặc ô tìm
          kiếm.
        </p>
        <p>
          Ứng dụng tôn trọng cài đặt giảm chuyển động của thiết bị, ngay cả khi
          em chưa bật lựa chọn bên trên.
        </p>
      </aside>
    </>
  );
}
