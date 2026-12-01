import { useState } from 'react';
import { contentPackages } from '@/lib/offline/packages';
import { useContentPackage } from '@/hooks/useContentPackage';
import type { ContentPackage } from '@/lib/offline/types';
import {
  MAX_OFFLINE_AUDIO_BYTES,
  MAX_OFFLINE_AUDIO_ENTRIES,
} from '@/lib/storage/audioRepository';

const megabytes = (bytes: number) => `${(bytes / 1024 / 1024).toFixed(1)} MB`;
function PackageDownload({ pack }: { pack: ContentPackage }) {
  const state = useContentPackage(pack);
  return (
    <div className="story-download">
      <h3>{pack.title}</h3>
      <p>
        Dung lượng dự kiến: {megabytes(pack.bytes)} · {pack.resources.length}{' '}
        tệp · Phiên bản {pack.version}
      </p>
      <p role="status" aria-label={`Trạng thái gói ${pack.id}`}>
        {state.status === 'checking'
          ? 'Đang kiểm tra bản lưu…'
          : state.status === 'ready'
            ? 'Đã kiểm tra đủ dữ liệu và âm thanh. Gói sẵn sàng ngoại tuyến.'
            : state.status === 'downloading'
              ? `Đang tải ${state.completed}/${state.total} tệp (${megabytes(state.bytes)}/${megabytes(pack.bytes)})…`
              : state.status === 'guest'
                ? 'Chế độ khách không lưu gói ngoại tuyến.'
                : state.status === 'error'
                  ? state.error
                  : state.status === 'cancelled'
                    ? 'Đã dừng tải. Có thể tiếp tục từ các tệp đã lưu đủ.'
                    : state.status === 'shell-missing'
                      ? 'Đã lưu nội dung. Giao diện chưa đầy đủ; cần kết nối mạng và tải lại ứng dụng.'
                      : state.previousVersion
                        ? 'Có bản mới. Bản cũ được giữ khi cập nhật thất bại.'
                        : 'Chưa lưu đủ gói, hoặc bản lưu đã bị thu hồi. Cần tải để dùng ngoại tuyến.'}
      </p>
      {state.status === 'downloading' && (
        <progress
          aria-label={`Tiến độ gói ${pack.id}`}
          value={state.bytes}
          max={pack.bytes}
        />
      )}
      <button
        className="button secondary"
        disabled={state.status === 'guest' || state.status === 'checking'}
        onClick={state.status === 'downloading' ? state.cancel : state.start}
      >
        {state.status === 'downloading'
          ? 'Dừng tải gói'
          : state.status === 'ready'
            ? 'Kiểm tra lại gói'
            : 'Tải hoặc tiếp tục tải gói'}
      </button>
    </div>
  );
}

export function OfflineSettings() {
  const [selected, setSelected] = useState(contentPackages[0]!.id);
  const [storage, setStorage] = useState('');
  const pack = contentPackages.find((item) => item.id === selected)!;
  return (
    <section className="settings-panel" aria-labelledby="offline-title">
      <h2 id="offline-title">Nội dung ngoại tuyến</h2>
      <p>
        Chọn từng gói để tải. Chỉ báo sẵn sàng sau khi kiểm tra đủ tệp và giao
        diện. Trình duyệt có thể thu hồi bản lưu; ứng dụng kiểm tra lại khi mở
        và quay về trang.
      </p>
      <p>
        Bộ nhớ nội dung giới hạn {megabytes(MAX_OFFLINE_AUDIO_BYTES)} hoặc{' '}
        {MAX_OFFLINE_AUDIO_ENTRIES} tệp. Khi đầy, em có thể giải phóng bản tải
        trong phần Dữ liệu trên thiết bị.
      </p>
      <label htmlFor="offline-package">Gói nội dung</label>
      <select
        id="offline-package"
        value={selected}
        onChange={(e) => setSelected(e.target.value)}
      >
        {contentPackages.map((p) => (
          <option key={p.id} value={p.id}>
            {p.title} ({megabytes(p.bytes)})
          </option>
        ))}
      </select>
      <PackageDownload key={pack.id} pack={pack} />
      <button
        className="button secondary"
        onClick={() => {
          void (async () => {
            try {
              const retained = await navigator.storage?.persist?.();
              const estimate = await navigator.storage?.estimate?.();
              setStorage(
                `${retained ? 'Trình duyệt đã cho phép ưu tiên giữ dữ liệu.' : 'Trình duyệt chưa cho phép ưu tiên giữ dữ liệu.'}${estimate?.quota !== undefined ? ` Dung lượng trống ước tính: ${megabytes(Math.max(0, estimate.quota - (estimate.usage ?? 0)))}.` : ' Không lấy được ước tính dung lượng.'}`,
              );
            } catch {
              setStorage(
                'Không truy cập được thông tin dung lượng. Hãy kiểm tra quyền lưu trữ của trình duyệt.',
              );
            }
          })();
        }}
      >
        Kiểm tra dung lượng và yêu cầu giữ dữ liệu
      </button>
      <p role="status">{storage}</p>
    </section>
  );
}
