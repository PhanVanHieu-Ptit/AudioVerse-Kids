import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Locator, type Page } from '@playwright/test';
import { activityGames } from '../src/content/activityGames';

declare global {
  interface Window {
    qaMedia: HTMLMediaElement[];
  }
}

async function observeMedia(page: Page) {
  await page.addInitScript(() => {
    window.qaMedia = [];
    Object.defineProperty(window, 'speechSynthesis', { value: undefined });
    const play = HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play = function () {
      if (!window.qaMedia.includes(this)) window.qaMedia.push(this);
      return play.call(this);
    };
  });
}

async function tabTo(page: Page, target: Locator) {
  for (let i = 0; i < 100; i++) {
    if (await target.evaluate((node) => node === document.activeElement))
      return;
    await page.keyboard.press('Tab');
  }
  await expect(target).toBeFocused();
}

async function playing(page: Page, rate = 1) {
  await expect
    .poll(() =>
      page.evaluate((expectedRate) => {
        const active = window.qaMedia.filter((audio) => !audio.paused);
        return (
          active.length === 1 &&
          active[0]!.currentTime > 0 &&
          active[0]!.playbackRate === expectedRate
        );
      }, rate),
    )
    .toBe(true);
}

test('QA-K01: keyboard journey from home to a spoken question and answer (screen-reader proxy)', async ({
  page,
}) => {
  await observeMedia(page);
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toBeFocused();
  await tabTo(page, page.getByRole('link', { name: 'Trò chơi', exact: true }));
  await page.keyboard.press('Enter');
  await tabTo(
    page,
    page.getByRole('link', { name: 'Mở trò chơi: Đố vui kiến thức' }),
  );
  await page.keyboard.press('Enter');
  await tabTo(
    page,
    page.getByRole('button', { name: 'Bật hướng dẫn giọng nói' }),
  );
  await page.keyboard.press('Enter');
  await tabTo(page, page.getByRole('button', { name: 'Bắt đầu trò chơi' }));
  await page.keyboard.press('Enter');
  await expect(
    page.getByRole('heading', { name: 'Thử thách 1 trên 8 · Cấp độ 1' }),
  ).toBeFocused();
  await tabTo(page, page.getByRole('button', { name: 'Nghe câu hỏi' }));
  await page.keyboard.press('Enter');
  await playing(page);
  await page.keyboard.press('Enter');
  await tabTo(page, page.getByRole('button', { name: 'Tai', exact: true }));
  await page.keyboard.press('Space');
  await expect(
    page.getByRole('status', { name: 'Thông báo hoạt động' }),
  ).toContainText('Đúng rồi!');
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
});

test('QA-A01: repeat a real question five times without overlap or progress changes', async ({
  page,
}) => {
  await observeMedia(page);
  await page.goto('/games/do-vui-kien-thuc');
  await page.getByRole('button', { name: 'Bật hướng dẫn giọng nói' }).click();
  await page.getByRole('button', { name: 'Bắt đầu trò chơi' }).click();
  for (let i = 0; i < 5; i++) {
    await page.getByRole('button', { name: 'Nghe câu hỏi' }).click();
    await playing(page);
    // Several controls can stop the shared guidance. Activate the question's control.
    await page
      .locator('.game-player')
      .getByRole('button', { name: 'Dừng hướng dẫn', exact: true })
      .click();
    expect(
      await page.evaluate(() => window.qaMedia.every((audio) => audio.paused)),
    ).toBe(true);
  }
  await expect(
    page.getByRole('progressbar', { name: 'Tiến độ cấp độ' }),
  ).toHaveAttribute('value', '0');
  await expect(
    page.getByRole('heading', { name: 'Thử thách 1 trên 8 · Cấp độ 1' }),
  ).toBeVisible();
  await expect(page.getByRole('alert')).toHaveCount(0);
});

test('QA-N01: switch through all eight games twice; guidance stops on start and exit', async ({
  page,
}) => {
  test.setTimeout(90_000);
  await observeMedia(page);
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('/games');
  for (let cycle = 0; cycle < 2; cycle++) {
    for (const game of activityGames) {
      await page
        .getByRole('link', { name: `Mở trò chơi: ${game.title}` })
        .click();
      await expect(
        page.getByRole('heading', { level: 1, name: game.title }),
      ).toBeFocused();
      const enable = page.getByRole('button', {
        name: 'Bật hướng dẫn giọng nói',
      });
      if (await enable.isVisible()) await enable.click();
      await page
        .getByRole('button', { name: 'Nghe hướng dẫn', exact: true })
        .click();
      await playing(page);
      await page
        .getByRole('button', {
          name: cycle ? 'Tiếp tục trò chơi' : 'Bắt đầu trò chơi',
        })
        .click();
      expect(
        await page.evaluate(() =>
          window.qaMedia.every((audio) => audio.paused),
        ),
      ).toBe(true);
      await page.getByRole('link', { name: 'Về danh sách trò chơi' }).click();
      await page
        .getByRole('dialog')
        .getByRole('button', { name: 'Lưu và tạm rời' })
        .click();
      await expect(
        page.getByRole('heading', { level: 1, name: 'Trò chơi' }),
      ).toBeFocused();
      expect(
        await page.evaluate(() =>
          window.qaMedia.every((audio) => audio.paused),
        ),
      ).toBe(true);
    }
  }
  expect(errors).toEqual([]);
});

test('QA-P01: close an active tab after checkpoint and restore partial input in a new tab', async ({
  page,
  context,
}) => {
  await page.goto('/games/nho-chuoi-am-thanh');
  await page.getByRole('button', { name: 'Bắt đầu trò chơi' }).click();
  await page.getByRole('button', { name: 'Đô', exact: true }).click();
  await expect(
    page.getByText('Đã lưu tiến độ trên thiết bị.', { exact: true }),
  ).toBeVisible();
  await page.close();
  const reopened = await context.newPage();
  await reopened.goto('/games/nho-chuoi-am-thanh');
  await reopened.getByRole('button', { name: 'Tiếp tục trò chơi' }).click();
  await expect(reopened.getByText('Chuỗi của em: Đô (1/2)')).toBeVisible();
  await reopened.getByRole('button', { name: 'Mi', exact: true }).click();
  await reopened.getByRole('button', { name: 'Kiểm tra chuỗi' }).click();
  await expect(reopened.getByText(/Đúng rồi!/)).toBeVisible();
});

test('QA-A02: saved guidance speed reaches real media at slow, normal and fast rates', async ({
  page,
}) => {
  await observeMedia(page);
  await page.goto('/settings');
  await page.getByRole('switch', { name: 'Bật hướng dẫn giọng nói' }).check();
  for (const rate of [0.8, 1, 1.2]) {
    await page
      .getByRole('combobox', { name: 'Tốc độ hướng dẫn' })
      .selectOption(String(rate));
    await page
      .getByRole('button', { name: 'Nghe hướng dẫn', exact: true })
      .click();
    await playing(page, rate);
    await page
      .getByRole('button', { name: 'Dừng hướng dẫn', exact: true })
      .click();
  }
  await expect(page.locator('.save-status')).toHaveText(
    'Đã lưu cài đặt trên thiết bị.',
  );
  await page.reload();
  await expect(
    page.getByRole('combobox', { name: 'Tốc độ hướng dẫn' }),
  ).toHaveValue('1.2');
});

test.describe('uncached recording failure injection', () => {
  test.use({ serviceWorkers: 'block' });

  for (const failure of ['missing', 'offline'] as const) {
    test(`QA-E01-${failure}: real animal recording fails honestly then retries in the same round`, async ({
      page,
      context,
    }) => {
      await page.goto('/games/doan-tieng-dong-vat');
      await page.getByRole('button', { name: 'Bắt đầu trò chơi' }).click();
      let requests = 0;
      if (failure === 'missing') {
        await page.route('**/audio/animals/**', (route) => {
          requests++;
          return route.fulfill({ status: 404, body: 'Missing for QA' });
        });
      } else await context.setOffline(true);
      await page
        .getByRole('button', { name: 'Nghe âm thanh', exact: true })
        .click();
      await expect(page.getByRole('alert')).toContainText(
        'Chưa phát được âm thanh',
      );
      await page.getByText('Mô tả thử thách bằng chữ', { exact: true }).click();
      await expect(
        page.locator('.game-player details[open] p'),
      ).not.toBeEmpty();
      if (failure === 'missing') {
        expect(requests).toBeGreaterThan(0);
        await page.unroute('**/audio/animals/**');
      } else await context.setOffline(false);
      await page
        .getByRole('button', { name: 'Nghe âm thanh', exact: true })
        .click();
      await expect(
        page.getByRole('button', { name: 'Dừng âm thanh', exact: true }),
      ).toBeVisible();
      await expect(page.getByRole('alert')).toHaveCount(0);
      await expect(
        page.getByRole('heading', { name: 'Thử thách 1 trên 8 · Cấp độ 1' }),
      ).toBeVisible();
    });
  }
});
