import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

test('learner routes hide pending lessons, including direct links', async ({
  page,
}) => {
  await page.goto('/learning');
  await expect(
    page.getByRole('heading', { name: 'Học điều hay', level: 1 }),
  ).toBeFocused();
  await expect(
    page.getByRole('heading', { name: 'Bài học đang được chuẩn bị' }),
  ).toBeVisible();
  await page
    .getByRole('combobox', { name: 'Chủ đề yêu thích' })
    .selectOption('math');
  await page
    .getByRole('combobox', { name: 'Cấp độ tự chọn' })
    .selectOption('2');
  await expect(page).toHaveURL(/topic=math&level=2/);
  await page.reload();
  await expect(
    page.getByRole('combobox', { name: 'Cấp độ tự chọn' }),
  ).toHaveValue('2');
  await page.goto('/learning/loi-chao');
  await expect(
    page.getByRole('heading', { name: 'Bài học chưa sẵn sàng' }),
  ).toBeVisible();
  await expect(
    page.getByRole('button', { name: 'Bắt đầu bài học' }),
  ).toHaveCount(0);
});

test('teacher can filter and preview with a keyboard; review requires all checks and does not publish', async ({
  page,
}) => {
  await page.goto('/teacher?topic=language&level=1');
  await expect(
    page.getByRole('status', { name: 'Kết quả chọn nội dung' }),
  ).toContainText('Có 1 bài');
  await expect(
    page.getByRole('checkbox', { name: /Chọn bài: Một lời chào/ }),
  ).toBeDisabled();
  await page
    .getByRole('link', { name: 'Xem trước và rà soát: Một lời chào ấm áp' })
    .click();
  const start = page.getByRole('button', { name: 'Bắt đầu bài học' });
  await start.focus();
  await page.keyboard.press('Enter');
  await expect(
    page.getByRole('heading', { name: 'Giới thiệu bài học', exact: true }),
  ).toBeFocused();
  const next = page.getByRole('button', { name: 'Phần tiếp theo' });
  await next.focus();
  await page.keyboard.press('Enter');
  await next.focus();
  await page.keyboard.press('Space');
  const wrong = page.getByRole('button', { name: 'Tạm biệt!', exact: true });
  await wrong.focus();
  await page.keyboard.press('Space');
  await expect(wrong).toBeFocused();
  await expect(
    page.getByRole('status', { name: 'Phản hồi bài học' }),
  ).toContainText('Chưa đúng');
  await expect(next).toBeDisabled();
  await expect(
    page.getByRole('button', { name: 'Nghe giải thích' }),
  ).toBeVisible();
  await page.getByRole('button', { name: 'Chào bạn!', exact: true }).click();
  await next.click();
  await expect(
    page.getByRole('heading', { name: 'Câu hỏi 2 trên 2' }),
  ).toBeFocused();
  await page
    .getByRole('button', { name: 'Mình cảm ơn bạn.', exact: true })
    .click();
  await page.getByRole('button', { name: 'Hoàn thành bài học' }).click();
  await expect(
    page.getByRole('heading', { name: 'Em đã hoàn thành bài học!' }),
  ).toBeFocused();
  await page.getByRole('button', { name: 'Học lại từ đầu' }).click();
  await expect(
    page.getByRole('heading', { name: 'Giới thiệu bài học', exact: true }),
  ).toBeFocused();
  const form = page.getByRole('region', { name: 'Phiếu rà soát nội dung' });
  const submit = form.getByRole('button', { name: 'Tạo phiếu rà soát' });
  await expect(submit).toBeDisabled();
  await form
    .getByRole('textbox', { name: 'Người phụ trách rà soát' })
    .fill('Automated test fixture only');
  await expect(submit).toBeDisabled();
  for (const checkbox of await form.getByRole('checkbox').all())
    await checkbox.check();
  await submit.click();
  const report = form.getByRole('textbox', { name: 'Nội dung phiếu JSON' });
  await expect(report).toBeVisible();
  expect(JSON.parse(await report.inputValue())).toMatchObject({
    lessonId: 'loi-chao',
    review: { status: 'approved' },
  });
  expect(
    (
      await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
        .analyze()
    ).violations,
  ).toEqual([]);
  await page.goto('/learning/loi-chao');
  await expect(
    page.getByRole('heading', { name: 'Bài học chưa sẵn sàng' }),
  ).toBeVisible();
});

test('preview plays prepared narration without device TTS and real audio examples without autoplay', async ({
  page,
}) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, 'speechSynthesis', { value: undefined });
  });
  await page.goto('/teacher/learning/tieng-meo-va-cho');
  const speechRequests: string[] = [];
  page.on('request', (request) => {
    if (
      request.url().includes('/audio/learning/') &&
      request.url().endsWith('.mp3')
    )
      speechRequests.push(request.url());
  });
  await page.getByRole('button', { name: 'Bắt đầu bài học' }).click();
  expect(speechRequests).toEqual([]);
  const narration = page.waitForResponse(
    (result) =>
      result.url().includes('/audio/learning/') &&
      result.url().endsWith('.mp3'),
  );
  await page.getByRole('button', { name: 'Nghe giới thiệu' }).click();
  expect((await narration).ok()).toBe(true);
  await expect(
    page.getByRole('button', { name: 'Dừng: Nghe giới thiệu' }),
  ).toBeVisible();
  await page.getByRole('button', { name: 'Dừng: Nghe giới thiệu' }).click();
  await page.getByRole('button', { name: 'Phần tiếp theo' }).click();
  await expect(
    page.getByText('Bản thu thực tế', { exact: true }),
  ).toBeVisible();
  const response = page.waitForResponse((result) =>
    result.url().includes('/audio/animals/cat.v1.mp3'),
  );
  await page.getByRole('button', { name: 'Nghe ví dụ' }).click();
  expect((await response).ok()).toBe(true);
  await page.getByRole('button', { name: 'Dừng ví dụ' }).click();
  await page.setViewportSize({ width: 320, height: 740 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.evaluate(() => {
    document.documentElement.style.fontSize = '200%';
  });
  const overflow = await page.evaluate(() => ({
    width: innerWidth,
    scrollWidth: document.documentElement.scrollWidth,
    elements: [...document.querySelectorAll('body *')]
      .filter(
        (element) => element.getBoundingClientRect().right > innerWidth + 1,
      )
      .map((element) => ({
        tag: element.tagName,
        className: element.className,
        width: element.getBoundingClientRect().width,
        right: element.getBoundingClientRect().right,
      }))
      .slice(-20),
  }));
  expect(overflow.scrollWidth, JSON.stringify(overflow)).toBeLessThanOrEqual(
    overflow.width,
  );
  expect(
    (
      await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
        .analyze()
    ).violations,
  ).toEqual([]);
});

test('narration failures offer retry without changing to a device voice', async ({
  page,
}) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, 'speechSynthesis', {
      value: {
        getVoices: () => [{ lang: 'vi-VN', localService: true }],
        cancel: () => {},
        speak: () => {
          throw new Error('Device voice must not be used');
        },
      },
    });
  });
  await page.route('**/audio/learning/*.mp3', (route) => route.abort());
  await page.goto('/teacher/learning/loi-chao');
  await page.getByRole('button', { name: 'Bắt đầu bài học' }).click();
  await page.getByRole('button', { name: 'Nghe giới thiệu' }).click();
  await expect(
    page.getByRole('status', { name: 'Trạng thái: Nghe giới thiệu' }),
  ).toContainText('Chưa phát được lời đọc');
  await expect(
    page.getByRole('button', { name: 'Nghe giới thiệu', exact: true }),
  ).toBeVisible();
});
