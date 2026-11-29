import { Link, useLocation, useParams } from 'react-router-dom';
import { EmptyState, PageHeader } from '@/design-system';
import { publishedLessons } from '@/content/learning';
import { LearningPlayer } from './LearningPlayer';

export default function LessonPage() {
  const { lessonId } = useParams();
  const { search } = useLocation();
  const lesson = publishedLessons.find((item) => item.id === lessonId);
  return (
    <>
      <PageHeader
        title={lesson?.title ?? 'Học điều hay'}
        description={
          lesson?.summary ?? 'Chọn một bài học đã được rà soát để bắt đầu.'
        }
      />
      {lesson ? (
        <LearningPlayer lesson={lesson} />
      ) : (
        <EmptyState
          headingLevel={2}
          icon="learning"
          title="Bài học chưa sẵn sàng"
          description="Bài học này chưa được duyệt hoặc không tồn tại. Em có thể trở lại thư viện."
        />
      )}
      <Link className="text-link" to={`/learning${search}`}>
        Về thư viện bài học
      </Link>
    </>
  );
}
