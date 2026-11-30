import { AccessibleButton } from '@/design-system';
import { useStoryDownload } from '@/hooks/useStoryDownload';

export function StoryDownload({ storyId }: { storyId: string }) {
  const download = useStoryDownload(storyId);
  return (
    <section className="story-download" aria-label="Nghe truyện ngoại tuyến">
      <p>
        Để nghe cả truyện khi không có mạng, tải dữ liệu truyện cùng tất cả các
        nhánh và phản hồi về thiết bị (
        {(download.bytes / 1024 / 1024).toFixed(1)} MB).
      </p>
      <p role="status" aria-label="Trạng thái tải truyện">
        {download.status === 'guest'
          ? 'Chế độ khách không lưu bản tải ngoại tuyến. Em vẫn có thể nghe trực tuyến hoặc đọc bằng chữ.'
          : download.status === 'checking'
            ? 'Đang kiểm tra bản lưu trên thiết bị…'
            : download.status === 'downloading'
              ? `Đang tải ${download.completed} trên ${download.total} tệp…`
              : download.status === 'ready'
                ? 'Đã lưu đủ âm thanh truyện trên thiết bị. Em có thể nghe ngoại tuyến; trình duyệt có thể thu hồi dung lượng khi cần.'
                : download.status === 'error'
                  ? `Chưa tải đủ truyện. ${download.error}`
                  : download.status === 'shell-missing'
                    ? 'Đã lưu nội dung nhưng giao diện chưa đầy đủ. Kết nối mạng và tải lại ứng dụng trước khi dùng ngoại tuyến.'
                    : download.status === 'cancelled'
                      ? 'Đã hủy lượt tải. Các tệp tải xong được giữ lại; em có thể tiếp tục tải sau.'
                      : 'Chưa lưu đủ âm thanh truyện để nghe ngoại tuyến.'}
      </p>
      {download.status === 'downloading' && (
        <progress
          aria-label="Tiến độ tải truyện"
          value={download.completed}
          max={download.total}
        />
      )}
      {download.previousVersion && (
        <p>Có phiên bản nội dung mới. Bản cũ được giữ trong lúc cập nhật.</p>
      )}
      <AccessibleButton
        variant="secondary"
        disabled={
          download.status === 'guest' ||
          download.status === 'checking' ||
          download.total === 0
        }
        onClick={
          download.status === 'downloading' ? download.cancel : download.start
        }
      >
        {download.status === 'downloading'
          ? 'Hủy tải truyện'
          : download.status === 'ready'
            ? 'Kiểm tra bản lưu'
            : download.status === 'error'
              ? 'Thử tải truyện lại'
              : 'Tải truyện để nghe ngoại tuyến'}
      </AccessibleButton>
    </section>
  );
}
