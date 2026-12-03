import { useEffect, useRef, useState } from 'react';
import { useStore } from 'zustand';
import { AccessibleButton } from '@/components/atoms/AccessibleButton';
import { usePreferences } from '@/hooks/usePreferences';
import { preferencesStore } from '@/stores/preferencesStore';
import { activityStore } from '@/stores/activityStore';
import { storageSession } from '@/lib/storage/storageSession';
import {
  changeStorageMode,
  deleteAllPersonalizationData,
} from '@/lib/storage/personalization';

export function DataSettings() {
  const { mode, busy } = useStore(storageSession);
  const records = useStore(activityStore, (state) => state.records);
  const progressStatus = useStore(activityStore, (state) => state.status);
  const resetDefaults = usePreferences((state) => state.resetDefaults);
  const [confirmation, setConfirmation] = useState<'reset' | 'delete' | null>(
    null,
  );
  const [message, setMessage] = useState('');
  const [failed, setFailed] = useState(false);
  const [working, setWorking] = useState(false);
  const cancelButton = useRef<HTMLButtonElement>(null);
  const trigger = useRef<HTMLButtonElement | null>(null);
  useEffect(() => {
    if (confirmation) cancelButton.current?.focus();
    else trigger.current?.focus();
  }, [confirmation]);
  async function perform(
    action: () => Promise<void>,
    success: string,
    error = 'Chưa xóa được toàn bộ dữ liệu. Em đang ở chế độ khách; hãy thử xóa lại.',
  ) {
    setWorking(true);
    setMessage('');
    setFailed(false);
    try {
      await action();
      setMessage(success);
      setConfirmation(null);
    } catch {
      setFailed(true);
      setMessage(error);
    } finally {
      setWorking(false);
    }
  }
  return (
    <section className="settings-panel" aria-labelledby="data-title">
      <h2 id="data-title">Dữ liệu trên thiết bị</h2>
      <fieldset disabled={busy || working} className="settings-topics">
        <legend>Cách sử dụng</legend>
        <label>
          <input
            type="radio"
            name="storage-mode"
            checked={mode === 'local'}
            onChange={() =>
              void perform(
                () => changeStorageMode('local'),
                'Đã mở lại dữ liệu trên thiết bị.',
              )
            }
          />
          Lưu trên thiết bị
        </label>
        <label>
          <input
            type="radio"
            name="storage-mode"
            checked={mode === 'guest'}
            onChange={() =>
              void perform(
                () => changeStorageMode('guest'),
                'Đã vào chế độ khách. Cài đặt và tiến độ trước đó vẫn được giữ trên thiết bị.',
              )
            }
          />
          Chế độ khách · Không lưu
        </label>
        <p>
          Chế độ khách bắt đầu với cấu hình mặc định và tiến độ trống, chỉ giữ
          thay đổi trong bộ nhớ của phiên này. Rời chế độ khách sẽ bỏ thay đổi
          của phiên khách và mở lại dữ liệu đã lưu. Tải lại trang vẫn giữ chế độ
          khách trong thẻ này, nhưng bỏ cài đặt và tiến độ của phiên khách. Trên
          thiết bị dùng chung, hãy chọn chế độ khách trước khi bàn giao.
        </p>
      </fieldset>
      <p>
        {progressStatus === 'loading'
          ? 'Đang đọc tiến độ…'
          : `Có ${Object.keys(records).length} hoạt động đã bắt đầu; ${Object.values(records).filter((record) => record.completed).length} hoạt động đã hoàn thành${mode === 'guest' ? ' trong phiên khách' : ' trên thiết bị'}.`}
      </p>
      <p>
        Tiến độ học, đọc truyện và chơi chỉ phục vụ việc tiếp tục hoạt động của
        em. Không có bảng xếp hạng so sánh các em với nhau. Dữ liệu đã lưu có
        thể được người khác dùng cùng hồ sơ trình duyệt mở lại; đây không phải
        kho dữ liệu có mật khẩu.
      </p>
      <div className="settings-actions">
        <AccessibleButton
          variant="secondary"
          disabled={busy || working}
          onClick={(event) => {
            trigger.current = event.currentTarget;
            setConfirmation('reset');
            setMessage('');
          }}
        >
          Đặt lại cấu hình mặc định
        </AccessibleButton>
        <AccessibleButton
          variant="danger"
          disabled={busy || working}
          onClick={(event) => {
            trigger.current = event.currentTarget;
            setConfirmation('delete');
            setMessage('');
          }}
        >
          Xóa toàn bộ dữ liệu
        </AccessibleButton>
      </div>
      {confirmation && (
        <fieldset className="settings-confirmation" disabled={busy || working}>
          <legend>
            {confirmation === 'delete'
              ? 'Xác nhận xóa dữ liệu'
              : 'Xác nhận đặt lại cấu hình'}
          </legend>
          <p>
            {confirmation === 'delete'
              ? 'Xóa cài đặt, mọi tiến độ, bản nhạc tự tạo và âm thanh đã tải trên thiết bị này, kể cả dữ liệu đã lưu trước khi vào chế độ khách. Không thể hoàn tác. Bộ nhớ đệm của ứng dụng để mở ngoại tuyến vẫn được giữ; có thể xóa trong cài đặt trang web của trình duyệt.'
              : 'Đưa các lựa chọn về mặc định. Tiến độ, bản nhạc và âm thanh đã tải được giữ nguyên.'}
          </p>
          <div className="settings-actions">
            <AccessibleButton
              ref={cancelButton}
              variant="secondary"
              onClick={() => setConfirmation(null)}
            >
              Hủy
            </AccessibleButton>
            <AccessibleButton
              variant={confirmation === 'delete' ? 'danger' : 'primary'}
              onClick={() => {
                if (confirmation === 'delete')
                  void perform(
                    deleteAllPersonalizationData,
                    'Đã xóa toàn bộ dữ liệu và khôi phục cấu hình mặc định.',
                  );
                else
                  void perform(
                    async () => {
                      await resetDefaults();
                      if (preferencesStore.getState().saveStatus === 'error')
                        throw new Error('Reset not saved');
                    },
                    mode === 'guest'
                      ? 'Đã đặt lại cấu hình trong phiên khách.'
                      : 'Đã đặt lại cấu hình mặc định. Tiến độ được giữ nguyên.',
                    'Cấu hình đã đặt lại trong phiên này nhưng chưa lưu được trên thiết bị. Em có thể thử lại.',
                  );
              }}
            >
              {confirmation === 'delete'
                ? 'Xác nhận xóa toàn bộ'
                : 'Xác nhận đặt lại'}
            </AccessibleButton>
          </div>
        </fieldset>
      )}
      <p role={failed ? 'alert' : 'status'} aria-atomic="true">
        {working || busy ? 'Đang xử lý dữ liệu…' : message}
      </p>
    </section>
  );
}
