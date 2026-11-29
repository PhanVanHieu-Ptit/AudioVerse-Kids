import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { lessons } from '@/content/learning';
import { activityStore } from '@/stores/activityStore';
import { activityRepository } from '@/lib/storage/activityRepository';
import { voiceGuidance } from '@/engines/audio/VoiceGuidance';
import { preferencesStore } from '@/stores/preferencesStore';
import { createReviewReport } from '@/lib/learning/reviewLesson';
import { LearningPlayer } from './LearningPlayer';
import type { Lesson } from '@/types/lesson';

let lesson: Lesson;
beforeEach(async () => {
  await activityStore.getState().initialize();
  await preferencesStore.getState().initialize();
  activityStore.setState({
    records: {},
    status: 'ready',
    saveStatus: 'idle',
    activePath: null,
  });
  const original = structuredClone(
    lessons.find((item) => item.id === 'loi-chao')!,
  );
  const report = await createReviewReport(original, {
    status: 'approved',
    reviewer: 'Test fixture only',
    notes: 'Not a real review.',
    checks: {
      accuracy: true,
      clarity: true,
      accessibility: true,
      audio: true,
      safety: true,
    },
  });
  lesson = { ...original, review: report.review };
});
afterEach(async () => {
  await activityStore.getState().flush();
});
function mount(preview = false, content = lesson) {
  return render(
    <MemoryRouter initialEntries={[`/learning/${content.id}`]}>
      <LearningPlayer lesson={content} preview={preview} />
    </MemoryRouter>,
  );
}

describe('LearningPlayer', () => {
  it('plays only on request, supports wrong feedback, correct answers, completion, pause, resume and replay', async () => {
    const user = userEvent.setup();
    const speak = vi.spyOn(voiceGuidance, 'speak').mockResolvedValue(undefined);
    const view = mount();
    expect(speak).not.toHaveBeenCalled();
    await user.click(screen.getByRole('button', { name: 'Bắt đầu bài học' }));
    expect(
      screen.getByRole('heading', { name: 'Giới thiệu bài học' }),
    ).toHaveFocus();
    await user.click(screen.getByRole('button', { name: 'Nghe giới thiệu' }));
    expect(speak).toHaveBeenCalledWith(
      expect.objectContaining({
        text: lesson.introduction.text,
        audioSrc: expect.stringMatching(/^\/audio\/learning\/.*\.mp3$/),
      }),
    );
    await user.click(screen.getByRole('button', { name: 'Phần tiếp theo' }));
    await user.click(screen.getByRole('button', { name: 'Phần tiếp theo' }));
    const wrong = screen.getByRole('button', {
      name: 'Tạm biệt!',
    });
    await user.click(wrong);
    expect(wrong).toHaveFocus();
    expect(
      screen.getByRole('status', { name: 'Phản hồi bài học' }),
    ).toHaveTextContent('Chưa đúng');
    expect(
      screen.getByRole('button', { name: 'Phần tiếp theo' }),
    ).toBeDisabled();
    await user.click(screen.getByRole('button', { name: 'Tạm dừng bài học' }));
    expect(activityStore.getState().activePath).toBeNull();
    await act(() => activityStore.getState().flush());
    view.unmount();
    mount();
    await user.click(screen.getByRole('button', { name: 'Tiếp tục bài học' }));
    expect(
      screen.getByRole('status', { name: 'Phản hồi bài học' }),
    ).toHaveTextContent('Chưa đúng');
    await user.click(screen.getByRole('button', { name: 'Chào bạn!' }));
    expect(screen.getByRole('button', { name: 'Chào bạn!' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    await user.click(screen.getByRole('button', { name: 'Phần tiếp theo' }));
    expect(
      screen.getByRole('heading', { name: 'Câu hỏi 2 trên 2' }),
    ).toHaveFocus();
    await user.click(screen.getByRole('button', { name: 'Mình cảm ơn bạn.' }));
    await user.click(
      screen.getByRole('button', { name: 'Hoàn thành bài học' }),
    );
    expect(
      screen.getByRole('heading', { name: 'Em đã hoàn thành bài học!' }),
    ).toHaveFocus();
    await waitFor(() =>
      expect(
        activityStore.getState().records[`lesson:${lesson.id}`]?.completed,
      ).toBe(true),
    );
    expect(activityStore.getState().activePath).toBeNull();
    await user.click(screen.getByRole('button', { name: 'Học lại từ đầu' }));
    expect(
      screen.getByRole('heading', { name: 'Giới thiệu bài học' }),
    ).toHaveFocus();
    await waitFor(() =>
      expect(
        activityStore.getState().records[`lesson:${lesson.id}`]?.lesson
          ?.answers,
      ).toEqual({}),
    );
  });

  it('does not save teacher preview progress and rejects unreviewed lessons in the learner player', async () => {
    const user = userEvent.setup();
    const save = vi.spyOn(activityRepository, 'save');
    const view = mount(true, lessons[0]!);
    await user.click(screen.getByRole('button', { name: 'Bắt đầu bài học' }));
    await user.click(screen.getByRole('button', { name: 'Phần tiếp theo' }));
    expect(save).not.toHaveBeenCalled();
    expect(activityStore.getState().activePath).toBeNull();
    view.unmount();
    mount(false, lessons[0]!);
    expect(screen.getByRole('alert')).toHaveTextContent('chưa được duyệt');
    expect(
      screen.queryByRole('button', { name: 'Bắt đầu bài học' }),
    ).not.toBeInTheDocument();
  });
});
