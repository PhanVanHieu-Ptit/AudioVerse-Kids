import { useRegisterSW } from 'virtual:pwa-register/react';
import { useEffect, useState } from 'react';
import { verifyShell } from '@/lib/offline/shell';

export function PwaStatus() {
  const [shell, setShell] = useState<'checking' | 'ready' | 'missing'>(
    'checking',
  );
  const [error, setError] = useState('');
  const {
    offlineReady: [offlineReady, setOfflineReady],
    needRefresh: [needRefresh],
    updateServiceWorker,
  } = useRegisterSW({
    onRegisterError: () =>
      setError(
        'Chưa cài được bộ nhớ ngoại tuyến. Hãy kiểm tra kết nối và quyền lưu trữ rồi tải lại ứng dụng.',
      ),
  });
  useEffect(() => {
    let active = true;
    const check = async () => {
      if (!navigator.serviceWorker?.controller) return;
      setShell('checking');
      const ready = await verifyShell();
      if (active) setShell(ready ? 'ready' : 'missing');
    };
    void check();
    navigator.serviceWorker?.addEventListener('controllerchange', check);
    window.addEventListener('focus', check);
    return () => {
      active = false;
      navigator.serviceWorker?.removeEventListener('controllerchange', check);
      window.removeEventListener('focus', check);
    };
  }, [offlineReady]);
  if (!offlineReady && !needRefresh && !error && shell !== 'missing')
    return null;

  return (
    <aside className="pwa-notice" aria-label="Thông báo ứng dụng">
      <p role="status">
        {error ||
          (shell === 'missing'
            ? 'Bộ nhớ giao diện chưa đầy đủ hoặc đã bị thu hồi. Cần kết nối mạng và tải lại ứng dụng trước khi dùng ngoại tuyến.'
            : needRefresh
              ? 'Có phiên bản mới. Em có thể cập nhật khi sẵn sàng.'
              : shell === 'ready'
                ? 'Giao diện đã sẵn sàng để mở khi không có mạng. Nội dung âm thanh cần tải và kiểm tra theo từng gói trong Cài đặt.'
                : 'Đang kiểm tra bộ nhớ giao diện…')}
      </p>
      {shell === 'missing' && (
        <button
          className="button secondary"
          onClick={() => {
            setShell('checking');
            void verifyShell(true).then((ready) => {
              setShell(ready ? 'ready' : 'missing');
              if (ready) {
                setError('');
                setOfflineReady(true);
                window.dispatchEvent(new Event('audioverse:shell-repaired'));
              }
            });
          }}
        >
          Khôi phục giao diện ngoại tuyến
        </button>
      )}
      {needRefresh ? (
        <button
          className="button"
          onClick={() => {
            void updateServiceWorker(true).catch(() =>
              setError(
                'Cập nhật chưa thành công. Bản ứng dụng hiện tại được giữ lại. Hãy thử khi có mạng.',
              ),
            );
          }}
        >
          Cập nhật ứng dụng
        </button>
      ) : (
        <button
          className="button secondary"
          onClick={() => setOfflineReady(false)}
        >
          Đã hiểu
        </button>
      )}
    </aside>
  );
}
