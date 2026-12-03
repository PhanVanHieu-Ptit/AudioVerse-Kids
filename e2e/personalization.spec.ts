import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

test('persists explicit settings across reload and isolates a guest session across navigation', async ({
  page,
}) => {
  await page.goto('/settings');
  const level = page.getByLabel('Cấp độ nội dung', { exact: true });
  await level.selectOption('2');
  await page
    .getByRole('checkbox', { name: 'Thiên nhiên', exact: true })
    .check();
  await page
    .getByLabel('Tốc độ đọc nội dung', { exact: true })
    .selectOption('0.75');
  const volume = page.getByLabel('Âm lượng nội dung', { exact: true });
  await volume.press('Home');
  for (let index = 0; index < 9; index++) await volume.press('ArrowRight');
  await page
    .getByLabel('Chế độ điều khiển', { exact: true })
    .selectOption('sequential');
  await page
    .getByRole('switch', { name: 'Tương phản cao', exact: true })
    .check();
  await page
    .getByRole('switch', { name: 'Giảm chuyển động', exact: true })
    .check();
  await expect(
    page.getByText('Đã lưu cài đặt trên thiết bị.', { exact: true }),
  ).toBeVisible();
  await page.reload();
  await expect(level).toHaveValue('2');
  await expect(
    page.getByRole('checkbox', { name: 'Thiên nhiên', exact: true }),
  ).toBeChecked();
  await expect(
    page.getByLabel('Tốc độ đọc nội dung', { exact: true }),
  ).toHaveValue('0.75');
  await expect(
    page.getByLabel('Âm lượng nội dung', { exact: true }),
  ).toHaveValue('45');
  await expect(page.locator('html')).toHaveAttribute(
    'data-control-mode',
    'sequential',
  );
  await expect(page.locator('html')).toHaveAttribute(
    'data-high-contrast',
    'true',
  );
  await page
    .getByRole('radio', { name: 'Chế độ khách · Không lưu', exact: true })
    .check();
  await expect(level).toHaveValue('');
  await level.selectOption('3');
  await page
    .getByRole('navigation', { name: 'Điều hướng chính' })
    .getByRole('link', { name: 'Khu vườn âm nhạc' })
    .click();
  await expect(
    page.getByRole('heading', { name: 'Khu vườn âm nhạc', exact: true }),
  ).toBeVisible();
  await page
    .getByRole('button', { name: 'Đô A, chơi nốt nhạc', exact: true })
    .click();
  await page.getByRole('button', { name: 'Lưu bản nhạc', exact: true }).click();
  await expect(
    page.getByRole('status', { name: 'Thông báo sáng tác' }),
  ).toContainText('trong phiên khách');
  await expect(
    page.getByRole('heading', {
      name: 'Bản nhạc trong phiên khách',
      exact: true,
    }),
  ).toBeVisible();
  await page
    .getByRole('navigation', { name: 'Điều hướng chính' })
    .getByRole('link', { name: 'Cài đặt', exact: true })
    .click();
  await expect(level).toHaveValue('3');
  await page.reload();
  await expect(
    page.getByRole('radio', { name: 'Chế độ khách · Không lưu', exact: true }),
  ).toBeChecked();
  await expect(level).toHaveValue('');
  await page
    .getByRole('radio', { name: 'Lưu trên thiết bị', exact: true })
    .check();
  await expect(level).toHaveValue('2');
  await page.reload();
  await expect(level).toHaveValue('2');
});

test('reset preserves progress; confirmed deletion removes all app data after reload', async ({
  page,
}) => {
  await page.goto('/settings');
  await page.getByLabel('Cấp độ nội dung', { exact: true }).selectOption('2');
  await expect(
    page.getByText('Đã lưu cài đặt trên thiết bị.', { exact: true }),
  ).toBeVisible();
  await page.evaluate(async () => {
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open('audioverse-kids');
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    const tx = db.transaction(
      ['activityProgress', 'compositions', 'audioAssets'],
      'readwrite',
    );
    tx.objectStore('activityProgress').put(
      {
        kind: 'story',
        id: 'test',
        position: 1,
        completed: false,
        updatedAt: 1,
      },
      'story:test',
    );
    tx.objectStore('compositions').put({ version: 1, songs: [] }, 'library');
    tx.objectStore('audioAssets').put(
      { src: '/test.mp3', blob: new Blob(['test']) },
      'test',
    );
    await new Promise<void>((resolve, reject) => {
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  });
  await page.reload();
  await expect(page.getByText(/Có 1 hoạt động đã bắt đầu/)).toBeVisible();
  await page
    .getByRole('button', { name: 'Đặt lại cấu hình mặc định', exact: true })
    .click();
  await page
    .getByRole('button', { name: 'Xác nhận đặt lại', exact: true })
    .click();
  await expect(
    page.getByText('Đã đặt lại cấu hình mặc định. Tiến độ được giữ nguyên.', {
      exact: true,
    }),
  ).toBeVisible();
  await expect(page.getByText(/Có 1 hoạt động đã bắt đầu/)).toBeVisible();
  await page
    .getByRole('button', { name: 'Xóa toàn bộ dữ liệu', exact: true })
    .click();
  await page.getByRole('button', { name: 'Hủy', exact: true }).click();
  await expect(page.getByText(/Có 1 hoạt động đã bắt đầu/)).toBeVisible();
  await page
    .getByRole('button', { name: 'Xóa toàn bộ dữ liệu', exact: true })
    .click();
  await page
    .getByRole('button', { name: 'Xác nhận xóa toàn bộ', exact: true })
    .click();
  await expect(
    page.getByText('Đã xóa toàn bộ dữ liệu và khôi phục cấu hình mặc định.', {
      exact: true,
    }),
  ).toBeVisible();
  await page.reload();
  await expect(page.getByLabel('Cấp độ nội dung', { exact: true })).toHaveValue(
    '',
  );
  await expect(page.getByText(/Có 0 hoạt động đã bắt đầu/)).toBeVisible();
  expect(
    await page.evaluate(async () => {
      const db = await new Promise<IDBDatabase>((resolve, reject) => {
        const request = indexedDB.open('audioverse-kids');
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
      });
      const tx = db.transaction(Array.from(db.objectStoreNames), 'readonly');
      const counts = await Promise.all(
        Array.from(db.objectStoreNames).map(
          (name) =>
            new Promise<number>((resolve, reject) => {
              const request = tx.objectStore(name).count();
              request.onsuccess = () => resolve(request.result);
              request.onerror = () => reject(request.error);
            }),
        ),
      );
      db.close();
      return counts;
    }),
  ).toEqual([0, 0, 0, 0]);
});

test('migrates legacy settings without identity and preserves explicit difficulty choices', async ({
  page,
}) => {
  await page.addInitScript(() => {
    const request = indexedDB.open('audioverse-kids', 3);
    request.onupgradeneeded = () => {
      for (const name of ['preferences', 'activityProgress', 'audioAssets'])
        request.result.createObjectStore(name);
    };
    request.onsuccess = () => {
      const db = request.result;
      const tx = db.transaction('preferences', 'readwrite');
      tx.objectStore('preferences').put(
        {
          theme: 'dark',
          largeText: true,
          guidanceRate: 0.8,
          realName: 'discard',
        },
        'display-v1',
      );
      tx.oncomplete = () => db.close();
    };
  });
  await page.goto('/settings');
  await expect(page.getByLabel('Giao diện', { exact: true })).toHaveValue(
    'dark',
  );
  await expect(
    page.getByRole('switch', { name: 'Chữ lớn hơn', exact: true }),
  ).toBeChecked();
  await expect(page.getByLabel('Cấp độ nội dung', { exact: true })).toHaveValue(
    '',
  );
  await page.getByLabel('Cấp độ nội dung', { exact: true }).selectOption('2');
  await page
    .getByRole('navigation', { name: 'Điều hướng chính' })
    .getByRole('link', { name: 'Trò chơi' })
    .click();
  // A new level-based activity takes only the explicit choice; no score-based adaptation.
  await page
    .getByRole('link', { name: 'Mở trò chơi: Đoán tiếng động vật' })
    .click();
  await expect(
    page.getByRole('heading', { name: 'Sẵn sàng khám phá cấp độ 2' }),
  ).toBeVisible();
});

test('settings remain accessible and fit 320px with enlarged text and confirmation controls', async ({
  page,
}) => {
  await page.goto('/settings');
  await page
    .getByRole('switch', { name: 'Tương phản cao', exact: true })
    .check();
  await page
    .getByRole('button', { name: 'Xóa toàn bộ dữ liệu', exact: true })
    .click();
  expect(
    (
      await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
        .analyze()
    ).violations,
  ).toEqual([]);
  await page.setViewportSize({ width: 320, height: 800 });
  await page.addStyleTag({ content: 'html { font-size: 200% !important; }' });
  const overflow = await page.evaluate(() =>
    Array.from(document.querySelectorAll('main *'))
      .filter((element) => {
        const rect = element.getBoundingClientRect();
        return rect.width > 0 && rect.right > window.innerWidth + 1;
      })
      .map((element) => ({
        tag: element.tagName,
        class: element.className,
        text: element.textContent?.slice(0, 70),
        right: element.getBoundingClientRect().right,
      })),
  );
  expect(overflow).toEqual([]);
  await expect(
    page.getByRole('button', { name: 'Xác nhận xóa toàn bộ', exact: true }),
  ).toBeVisible();
  await page.getByRole('button', { name: 'Hủy', exact: true }).focus();
  await page.keyboard.press('Enter');
  await expect(
    page.getByRole('button', { name: 'Xác nhận xóa toàn bộ', exact: true }),
  ).toHaveCount(0);
});
