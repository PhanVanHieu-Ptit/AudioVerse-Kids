import { expect, test } from '@playwright/test';

test('production headers block capture, external connections and injected scripts', async ({
  page,
}) => {
  const response = await page.goto('/');
  expect(response?.headers()['permissions-policy']).toContain('microphone=()');
  expect(response?.headers()['permissions-policy']).toContain('camera=()');
  expect(response?.headers()['referrer-policy']).toBe('no-referrer');
  const csp = response?.headers()['content-security-policy'] ?? '';
  expect(csp).toContain("frame-ancestors 'none'");
  expect(csp).not.toContain('unsafe-eval');
  const result = await page.evaluate(async () => {
    const script = document.createElement('script');
    script.textContent = 'window.__injectedPrivacyProbe = true';
    document.head.append(script);
    let externalBlocked = false;
    try {
      await fetch('https://example.invalid/privacy-probe');
    } catch {
      externalBlocked = true;
    }
    let captureError = '';
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      stream.getTracks().forEach((track) => track.stop());
    } catch (error) {
      captureError = error instanceof DOMException ? error.name : 'unknown';
    }
    return {
      injected: Reflect.get(window, '__injectedPrivacyProbe') === true,
      externalBlocked,
      captureError,
      microphoneAllowed: (
        document as Document & {
          featurePolicy: { allowsFeature: (feature: string) => boolean };
        }
      ).featurePolicy.allowsFeature('microphone'),
    };
  });
  expect(result.injected).toBe(false);
  expect(result.externalBlocked).toBe(true);
  expect(result.microphoneAllowed).toBe(false);
  // Headless builds without media capture return NotSupportedError before
  // permission evaluation. The effective policy must still explicitly deny it.
  expect(['NotAllowedError', 'NotSupportedError']).toContain(
    result.captureError,
  );
});

test('child routes and teacher review work under CSP without capture or third-party requests', async ({
  page,
  baseURL,
}) => {
  const errors: string[] = [];
  const external: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('request', (request) => {
    if (new URL(request.url()).origin !== new URL(baseURL!).origin)
      external.push(request.url());
  });
  await page.addInitScript(() => {
    Reflect.set(window, '__captureCalls', 0);
    navigator.mediaDevices.getUserMedia = () => {
      Reflect.set(
        window,
        '__captureCalls',
        Number(Reflect.get(window, '__captureCalls')) + 1,
      );
      return Promise.reject(
        new DOMException('Unexpected capture', 'NotAllowedError'),
      );
    };
    document.addEventListener('securitypolicyviolation', (event) => {
      throw new Error(`Unexpected CSP violation: ${event.violatedDirective}`);
    });
  });
  for (const path of [
    '/',
    '/games',
    '/music',
    '/stories',
    '/stories/co-be-quang-khan-do',
    '/learning',
    '/settings',
    '/teacher',
  ]) {
    await page.goto(path);
    await expect(page.locator('main h1')).toBeVisible();
    expect(
      await page.evaluate(() => Reflect.get(window, '__captureCalls')),
    ).toBe(0);
    const links = await page
      .locator('main a[href]')
      .evaluateAll((elements) =>
        elements
          .map((element) => (element as HTMLAnchorElement).href)
          .filter((href) => new URL(href).origin !== location.origin),
      );
    expect(links).toEqual([]);
  }
  await expect(
    page.getByRole('heading', { name: 'Cấu hình và an toàn khi đồng hành' }),
  ).toBeVisible();
  await page.goto('/learning/tieng-meo-va-cho');
  await expect(
    page.getByRole('heading', { name: 'Bài học chưa sẵn sàng' }),
  ).toBeVisible();
  await page.goto('/teacher/learning/tieng-meo-va-cho');
  await page
    .getByLabel('Người phụ trách rà soát', { exact: true })
    .fill('review-test');
  await page.getByRole('radio', { name: 'Yêu cầu chỉnh sửa' }).check();
  await page
    .getByLabel('Ghi chú rà soát', { exact: true })
    .fill('Cần nghe thử trước khi duyệt.');
  await page.getByRole('button', { name: 'Tạo phiếu rà soát' }).click();
  await expect(
    page.getByLabel('Nội dung phiếu JSON', { exact: true }),
  ).toContainText('changes-requested');
  expect(errors).toEqual([]);
  expect(external).toEqual([]);
});
