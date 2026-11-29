import { Link, useParams } from 'react-router-dom';
import { EmptyState, PageHeader } from '@/design-system';
import { lessons, reviewStatusLabels } from '@/content/learning';
import { LearningPlayer } from '@/features/learning/LearningPlayer';
import { LessonReviewForm } from './LessonReviewForm';

export default function LessonReviewPage() {
  const { lessonId } = useParams();
  const lesson = lessons.find((item) => item.id === lessonId);
  return (
    <>
      <PageHeader
        title={lesson ? `Rà soát: ${lesson.title}` : 'Rà soát bài học'}
        description="Khu vực xem trước và rà soát dành cho người phụ trách nội dung."
      />
      {lesson ? (
        <div className="learning-hub">
          <p>
            {reviewStatusLabels[lesson.review.status]} · Phiên bản{' '}
            {lesson.revision}
          </p>
          <LearningPlayer lesson={lesson} preview />
          <LessonReviewForm
            key={`${lesson.id}:${lesson.revision}`}
            lesson={lesson}
          />
        </div>
      ) : (
        <EmptyState
          headingLevel={2}
          title="Không tìm thấy bản bài học"
          description="Hãy trở lại danh sách nội dung để chọn bài khác."
        />
      )}
      <Link className="text-link" to="/teacher">
        Về khu vực giáo viên
      </Link>
    </>
  );
}
