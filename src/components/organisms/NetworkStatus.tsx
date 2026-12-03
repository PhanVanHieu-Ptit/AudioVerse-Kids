import { useSyncExternalStore } from 'react';
import { Link } from 'react-router-dom';

function subscribe(onChange: () => void) {
  window.addEventListener('online', onChange);
  window.addEventListener('offline', onChange);
  return () => {
    window.removeEventListener('online', onChange);
    window.removeEventListener('offline', onChange);
  };
}

export function NetworkStatus() {
  const online = useSyncExternalStore(
    subscribe,
    () => navigator.onLine,
    () => true,
  );

  return (
    <aside
      aria-label="Kết nối mạng"
      className={online ? 'sr-only' : 'pwa-notice'}
    >
      <p role="status" aria-label="Trạng thái kết nối mạng" aria-atomic="true">
        {!online &&
          'Thiết bị đang báo mất kết nối mạng. Em có thể tiếp tục dùng nội dung đã tải đủ. Nội dung chưa tải cần có mạng để mở hoặc nghe.'}
      </p>
      {!online && (
        <Link className="text-link" to="/settings">
          Quản lý nội dung ngoại tuyến
        </Link>
      )}
    </aside>
  );
}
