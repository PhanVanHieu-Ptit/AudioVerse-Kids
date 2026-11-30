import { useState } from 'react';
import { useStore } from 'zustand';
import { installState } from '@/lib/offline/install';

export function PwaInstall() {
  const install = useStore(installState, (state) => state.event);
  const installed = useStore(installState, (state) => state.installed);
  const [message, setMessage] = useState('');
  return (
    <section className="settings-panel" aria-labelledby="install-title">
      <h2 id="install-title">Cài đặt AudioVerse Kids</h2>
      {installed ? (
        <p>Ứng dụng đang mở ở chế độ đã cài đặt.</p>
      ) : (
        <>
          <p>
            Nếu trình duyệt hỗ trợ, chọn Cài đặt ứng dụng trong menu. Trên
            iPhone hoặc iPad, mở bằng Safari, chọn Chia sẻ rồi Thêm vào Màn hình
            chính nếu có. Tên và vị trí lệnh có thể khác giữa các trình duyệt.
          </p>
          {install && (
            <button
              className="button"
              onClick={() => {
                void (async () => {
                  try {
                    await install.prompt();
                    const choice = await install.userChoice;
                    setMessage(
                      choice.outcome === 'accepted'
                        ? 'Đã chấp nhận yêu cầu cài đặt.'
                        : 'Đã đóng lời mời cài đặt. Có thể thử lại qua menu trình duyệt.',
                    );
                  } catch {
                    setMessage(
                      'Chưa mở được lời mời cài đặt. Hãy thử qua menu trình duyệt.',
                    );
                  } finally {
                    installState.setState({ event: null });
                  }
                })();
              }}
            >
              Cài đặt ứng dụng
            </button>
          )}
          <p>
            Cài ứng dụng không tự tải mọi nội dung. Chọn và tải đủ gói bên dưới
            trước khi tắt mạng.
          </p>
        </>
      )}
      <p role="status">{message}</p>
    </section>
  );
}
