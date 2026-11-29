import { useSearchParams } from 'react-router-dom';
import { FormField } from '@/design-system';
import { lessonLevels, lessonTopics } from '@/content/learning';

export function LessonFilters() {
  const [params, setParams] = useSearchParams();
  function update(key: string, value: string) {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    setParams(next, { replace: true });
  }
  return (
    <div className="lesson-filters">
      <FormField label="Chủ đề yêu thích">
        {(control) => (
          <select
            {...control}
            value={params.get('topic') ?? ''}
            onChange={(event) => update('topic', event.target.value)}
          >
            <option value="">Tất cả chủ đề</option>
            {lessonTopics.map((topic) => (
              <option key={topic.id} value={topic.id}>
                {topic.label}
              </option>
            ))}
          </select>
        )}
      </FormField>
      <FormField label="Cấp độ tự chọn">
        {(control) => (
          <select
            {...control}
            value={params.get('level') ?? ''}
            onChange={(event) => update('level', event.target.value)}
          >
            <option value="">Tất cả cấp độ</option>
            {lessonLevels.map((level) => (
              <option key={level.id} value={level.id}>
                {level.label}
              </option>
            ))}
          </select>
        )}
      </FormField>
    </div>
  );
}
