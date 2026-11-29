import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { AccessibleButton, FormField } from '@/design-system';
import { lessons, lessonTopics, reviewStatusLabels } from '@/content/learning';
import { isPublished } from '@/lib/learning/validateLesson';
import { LessonFilters } from '@/features/learning/LessonFilters';
import { filterLessons } from '@/lib/learning/filterLessons';
import type { Lesson } from '@/types/lesson';
import '@/features/learning/learning.css';

export function TeacherContentSelector() {
  const [params] = useSearchParams();
  const [status, setStatus] = useState('all');
  const [selected, setSelected] = useState<string[]>([]);
  const visible = filterLessons(lessons, params).filter(
    (lesson) => status === 'all' || lesson.review.status === status,
  );
  const plan = selected.filter((id) =>
    lessons.some((lesson) => lesson.id === id && isPublished(lesson)),
  );
  function toggle(lesson: Lesson) {
    if (!isPublished(lesson)) return;
    setSelected((current) =>
      current.includes(lesson.id)
        ? current.filter((id) => id !== lesson.id)
        : [...current, lesson.id],
    );
  }
  return (
    <div className="learning-hub">
      <section className="lesson-panel" aria-label="Teacher Content Selector">
        <h2>Chọn nội dung đồng hành</h2>
        <p>
          Trao đổi với trẻ để chọn chủ đề và cấp độ mong muốn. Cấp độ mô tả hoạt
          động trong bài; không phải đánh giá năng lực hay phân nhóm theo tuổi
          hoặc thị lực.
        </p>
        <LessonFilters />
        <FormField label="Trạng thái nội dung">
          {(control) => (
            <select
              {...control}
              value={status}
              onChange={(event) => setStatus(event.target.value)}
            >
              <option value="all">Tất cả trạng thái</option>
              {Object.entries(reviewStatusLabels).map(([id, label]) => (
                <option key={id} value={id}>
                  {label}
                </option>
              ))}
            </select>
          )}
        </FormField>
        <p role="status" aria-label="Kết quả chọn nội dung">
          Có {visible.length} bài phù hợp. Đã chọn {plan.length} bài đã duyệt,
          kể cả ngoài bộ lọc hiện tại.
        </p>
        <div className="lesson-actions">
          {plan.length > 0 && (
            <Link
              className="button"
              to={`/learning?${new URLSearchParams({ lessons: plan.join(',') })}`}
            >
              Mở danh sách đã chọn cho trẻ
            </Link>
          )}
          <AccessibleButton
            variant="secondary"
            disabled={!selected.length}
            onClick={() => setSelected([])}
          >
            Bỏ chọn tất cả
          </AccessibleButton>
        </div>
      </section>
      <section className="lesson-panel" aria-label="Quy trình rà soát">
        <h2>Rà soát trước khi bàn giao</h2>
        <p>
          Mở từng bài để nghe thử và kiểm tra kiến thức, độ rõ ràng, khả năng
          tiếp cận, âm thanh và an toàn. Phiếu rà soát gắn với đúng phiên bản và
          nội dung bài học.
        </p>
        <p>
          Xuất phiếu không tự phát hành bài. Người phụ trách cần đưa phiếu vào
          mã nguồn và chạy kiểm tra nội dung trước khi bàn giao. Các bản mẫu
          hiện chưa có phê duyệt của con người.
        </p>
      </section>
      {visible.length === 0 && (
        <p>
          Không có nội dung phù hợp. Hãy thay đổi chủ đề, cấp độ hoặc trạng
          thái.
        </p>
      )}
      <div className="lesson-grid">
        {visible.map((lesson) => (
          <article className="lesson-panel" key={lesson.id}>
            <p className="eyebrow">
              {lessonTopics.find((topic) => topic.id === lesson.topic)?.label} ·
              Cấp {lesson.level}
            </p>
            <h2>{lesson.title}</h2>
            <p>{lesson.summary}</p>
            <p>
              {reviewStatusLabels[lesson.review.status]} · Phiên bản{' '}
              {lesson.revision}
            </p>
            <label className="teacher-check">
              <input
                type="checkbox"
                checked={plan.includes(lesson.id)}
                disabled={!isPublished(lesson)}
                onChange={() => toggle(lesson)}
              />
              <span>
                Chọn bài: {lesson.title}
                {!isPublished(lesson) ? ' · Cần duyệt trước' : ''}
              </span>
            </label>
            <Link
              className="button secondary"
              to={`/teacher/learning/${lesson.id}`}
            >
              Xem trước và rà soát: {lesson.title}
            </Link>
          </article>
        ))}
      </div>
    </div>
  );
}
