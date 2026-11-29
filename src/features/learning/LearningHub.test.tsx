import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import LearningPage from './LearningPage';
import LessonPage from './LessonPage';
import TeacherPage from '@/features/teacher/TeacherPage';
import { activityStore } from '@/stores/activityStore';

// Approved content exists only in this isolated test module, never in the catalog on disk.
vi.mock('@/content/learning', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/content/learning')>();
  const fixtures = actual.lessons.map((lesson) =>
    ['dem-den-ba', 'loi-chao'].includes(lesson.id)
      ? {
          ...lesson,
          review: {
            ...lesson.review,
            status: 'approved' as const,
            reviewer: 'Automated fixture only',
            reviewedAt: '2026-01-01T00:00:00.000Z',
            contentHash: '0'.repeat(64),
            checks: {
              accuracy: true,
              clarity: true,
              accessibility: true,
              audio: true,
              safety: true,
            },
          },
        }
      : lesson,
  );
  return {
    ...actual,
    lessons: fixtures,
    publishedLessons: fixtures.filter(
      (lesson) => lesson.review.status === 'approved',
    ),
  };
});

beforeEach(async () => {
  await activityStore.getState().initialize();
  activityStore.setState({
    records: {},
    status: 'ready',
    saveStatus: 'idle',
    activePath: null,
  });
});

function open(path: string) {
  const router = createMemoryRouter(
    [
      { path: '/learning', element: <LearningPage /> },
      { path: '/learning/:lessonId', element: <LessonPage /> },
      { path: '/teacher', element: <TeacherPage /> },
    ],
    { initialEntries: [path] },
  );
  render(<RouterProvider router={router} />);
  return router;
}

describe('Learning Hub selection with reviewed content fixtures', () => {
  it('shows only reviewed lessons, restores URL choices and opens an actual learner session', async () => {
    const user = userEvent.setup();
    const router = open('/learning?topic=math&level=1');
    expect(
      screen.getByRole('combobox', { name: 'Chủ đề yêu thích' }),
    ).toHaveValue('math');
    expect(
      screen.getByRole('status', { name: 'Kết quả tìm bài học' }),
    ).toHaveTextContent('Có 1 bài');
    expect(
      screen.queryByRole('link', { name: /Học bài: Mèo/ }),
    ).not.toBeInTheDocument();
    await user.click(
      screen.getByRole('link', { name: 'Học bài: Cùng đếm đến ba' }),
    );
    expect(router.state.location.pathname).toBe('/learning/dem-den-ba');
    expect(
      screen.getByRole('heading', { level: 1, name: 'Cùng đếm đến ba' }),
    ).toHaveFocus();
    expect(
      screen.getByRole('button', { name: 'Bắt đầu bài học' }),
    ).toBeVisible();
  });

  it('selects approved lessons across filters and opens only the chosen list', async () => {
    const user = userEvent.setup();
    const router = open('/teacher?topic=math');
    await user.click(
      screen.getByRole('checkbox', { name: 'Chọn bài: Cùng đếm đến ba' }),
    );
    expect(
      screen.getByRole('checkbox', { name: /Chọn bài: Gộp nhóm/ }),
    ).toBeDisabled();
    await user.selectOptions(
      screen.getByRole('combobox', { name: 'Chủ đề yêu thích' }),
      'language',
    );
    await user.click(
      screen.getByRole('checkbox', { name: 'Chọn bài: Một lời chào ấm áp' }),
    );
    expect(
      screen.getByRole('status', { name: 'Kết quả chọn nội dung' }),
    ).toHaveTextContent('Đã chọn 2 bài');
    await user.click(
      screen.getByRole('link', { name: 'Mở danh sách đã chọn cho trẻ' }),
    );
    expect(router.state.location.search).toContain(
      'lessons=dem-den-ba%2Cloi-chao',
    );
    expect(screen.getAllByRole('link', { name: /^Học bài:/ })).toHaveLength(2);
    await user.selectOptions(
      screen.getByRole('combobox', { name: 'Cấp độ tự chọn' }),
      '3',
    );
    expect(
      screen.getByRole('heading', { name: 'Chưa tìm thấy bài học phù hợp' }),
    ).toBeVisible();
    await user.click(
      screen.getByRole('button', { name: 'Xem tất cả bài học' }),
    );
    expect(router.state.location.search).toBe('');
    expect(screen.getAllByRole('link', { name: /^Học bài:/ })).toHaveLength(2);
  });
});
