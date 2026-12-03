import { Link } from 'react-router-dom';
import { stories, storyLevels } from '@/content/stories';
import { storySafetyNotes } from '@/content/storySafety';

export function TeacherSafetyGuidance() {
  return (
    <section className="lesson-panel" aria-labelledby="teacher-safety-title">
      <h2 id="teacher-safety-title">Cấu hình và an toàn khi đồng hành</h2>
      <p>
        Cùng trẻ chọn cấp độ, âm lượng và cách điều khiển. Không cần nhập tuổi,
        tên thật hoặc thông tin sức khỏe. Với thiết bị dùng chung, chọn chế độ
        khách trước khi bàn giao; xóa dữ liệu đã lưu khi không còn cần dùng.
      </p>
      <Link className="button secondary" to="/settings">
        Mở cấu hình và quản lý dữ liệu
      </Link>
      <p>
        Danh sách bài đã chọn giúp tổ chức buổi học, không khóa các trang khác.
        Khu giáo viên chưa có kiểm soát truy cập riêng. Phiếu rà soát không tự
        phát hành nội dung.
      </p>
      <h3>Chọn truyện theo mức thoải mái</h3>
      <ul>
        {storyLevels.map((level) => (
          <li key={level.id}>
            Cấp {level.id} · {level.suggestedAges} (tham khảo):{' '}
            {level.description}
          </li>
        ))}
      </ul>
      <p>
        Nhóm tuổi mô tả độ phức tạp ngôn ngữ, không bảo đảm phù hợp với mọi trẻ.
        Hãy nghe trước mọi nhánh, trao đổi với trẻ và cho phép đổi nội dung hoặc
        nghỉ. Các lưu ý dưới đây chưa thay thế phê duyệt của người phụ trách cho
        lớp học cụ thể.
      </p>
      <ul>
        {stories
          .filter((story) => storySafetyNotes[story.id])
          .map((story) => (
            <li key={story.id}>
              <Link to={`/stories/${story.id}`}>{story.title}</Link>:{' '}
              {storySafetyNotes[story.id]}
            </li>
          ))}
      </ul>
    </section>
  );
}
