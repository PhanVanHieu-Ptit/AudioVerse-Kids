import { useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useStore } from 'zustand';
import { AccessibleButton, EmptyState, PageHeader } from '@/design-system';
import { sections } from '@/content/sections';
import { publishedLessons, lessonTopics } from '@/content/learning';
import { activityStore } from '@/stores/activityStore';
import { progressStore } from '@/stores/progressStore';
import { LessonFilters } from './LessonFilters';
import { filterLessons } from '@/lib/learning/filterLessons';
import { usePreferences } from '@/hooks/usePreferences';
import { personalizeContent } from '@/lib/personalization';
import './learning.css';

export default function LearningPage() {
  const [params, setParams] = useSearchParams();
  const preferences = usePreferences((state) => state.preferences);
  const records = useStore(activityStore, (state) => state.records);
  useEffect(() => {
    void progressStore.initialize();
  }, []);
  const visible = personalizeContent(
    filterLessons(publishedLessons, params),
    preferences,
    (lesson) => [
      lesson.topic === 'daily-living' ? 'life-skills' : lesson.topic,
    ],
    params.has('level'),
    params.has('topic'),
  );
  return (
    <>
      <PageHeader
        title={sections.learning.title}
        description={sections.learning.description}
        eyebrow="Learning Hub"
      />
      <div className="learning-hub">
        <section className="lesson-panel" aria-label="Chọn cách học">
          <h2>Hôm nay em muốn khám phá điều gì?</h2>
          <p>
            Em tự chọn chủ đề và cấp độ theo sở thích. Không tự suy đoán năng
            lực từ tuổi, tình trạng thị lực hoặc kết quả trả lời.
          </p>
          <LessonFilters />
          {(preferences.contentLevel ||
            preferences.favoriteTopics.length > 0) && (
            <p>
              Bài học hợp lựa chọn trong cài đặt được gợi ý trước. Các bộ lọc ở
              đây luôn được ưu tiên.
            </p>
          )}
          <AccessibleButton variant="secondary" onClick={() => setParams({})}>
            Xem tất cả bài học
          </AccessibleButton>
        </section>
        <p role="status" aria-label="Kết quả tìm bài học">
          Có {visible.length} bài học đã duyệt phù hợp lựa chọn.
        </p>
        {visible.length ? (
          <div className="lesson-grid">
            {visible.map((lesson) => {
              const stored = records[`lesson:${lesson.id}`];
              const progress = progressStore.get(lesson);
              const hasProgress =
                stored?.lesson?.lessonRevision === lesson.revision;
              return (
                <article className="lesson-panel" key={lesson.id}>
                  <p className="eyebrow">
                    {
                      lessonTopics.find((topic) => topic.id === lesson.topic)
                        ?.label
                    }{' '}
                    · Cấp {lesson.level}
                  </p>
                  <h2>{lesson.title}</h2>
                  <p>{lesson.summary}</p>
                  <p>
                    {hasProgress
                      ? progress.completed
                        ? 'Đã hoàn thành · Có thể học lại'
                        : `Đã đi qua ${progress.position} phần`
                      : 'Sẵn sàng khám phá'}
                  </p>
                  <Link
                    className="button"
                    to={`/learning/${lesson.id}${params.size ? `?${params}` : ''}`}
                  >
                    {hasProgress ? 'Mở lại' : 'Học bài'}: {lesson.title}
                  </Link>
                </article>
              );
            })}
          </div>
        ) : (
          <EmptyState
            headingLevel={2}
            icon="learning"
            title={
              publishedLessons.length
                ? 'Chưa tìm thấy bài học phù hợp'
                : 'Bài học đang được chuẩn bị'
            }
            description={
              publishedLessons.length
                ? 'Em có thể chọn chủ đề, cấp độ khác hoặc xem tất cả bài học.'
                : 'Bài học sẽ có ở đây sau khi người phụ trách kiểm tra kiến thức, lời đọc và khả năng tiếp cận.'
            }
          />
        )}
        <Link className="text-link" to="/teacher">
          Khu vực giáo viên và người phụ trách nội dung
        </Link>
      </div>
    </>
  );
}
