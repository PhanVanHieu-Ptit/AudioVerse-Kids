import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { lessons, reviewLabels } from '@/content/learning';
import { LessonReviewForm } from './LessonReviewForm';

describe('teacher review', () => {
  it('requires explicit checks and attribution; exporting does not approve the source and editing invalidates the report', async () => {
    const user = userEvent.setup();
    const lesson = lessons[0]!;
    render(<LessonReviewForm lesson={lesson} />);
    const submit = screen.getByRole('button', { name: 'Tạo phiếu rà soát' });
    expect(submit).toBeDisabled();
    await user.type(
      screen.getByRole('textbox', { name: 'Người phụ trách rà soát' }),
      'Test fixture only',
    );
    expect(submit).toBeDisabled();
    for (const label of Object.values(reviewLabels))
      await user.click(screen.getByRole('checkbox', { name: label }));
    await user.click(submit);
    const report = await screen.findByRole('textbox', {
      name: 'Nội dung phiếu JSON',
    });
    expect(JSON.parse((report as HTMLTextAreaElement).value)).toMatchObject({
      lessonId: lesson.id,
      revision: lesson.revision,
      review: { status: 'approved', reviewer: 'Test fixture only' },
    });
    expect(
      screen.getByRole('link', { name: 'Tải phiếu rà soát' }),
    ).toHaveAttribute('download', `${lesson.id}.review.json`);
    expect(lesson.review.status).toBe('pending');
    await user.type(
      screen.getByRole('textbox', { name: 'Ghi chú rà soát' }),
      'Thay đổi ghi chú',
    );
    expect(
      screen.queryByRole('textbox', { name: 'Nội dung phiếu JSON' }),
    ).not.toBeInTheDocument();
  });
});
