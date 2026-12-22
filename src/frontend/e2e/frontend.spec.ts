import { test, expect, type Page, type APIRequestContext } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { mkdir } from 'node:fs/promises';
import { resolve } from 'node:path';

const backend = 'http://127.0.0.1:3101';
const card = '50000000-0000-4000-8000-000000000002';
const wallet = '50000000-0000-4000-8000-000000000001';
const reported = '50000000-0000-4000-8000-000000000005';
test.beforeEach(async ({ request }) => { const reset = await request.post(backend + '/__test/reset'); expect(reset.ok()).toBe(true); });
async function login(page: Page, user = 'owner', returnTo?: string) {
  await page.goto('/login' + (returnTo ? '?returnTo=' + encodeURIComponent(returnTo) : ''));
  await page.getByLabel('Thư điện tử của trường', { exact: true }).fill(user + '@student.hcmus.edu.vn');
  await page.getByLabel('Mật khẩu', { exact: true }).fill('FixturePass123!');
  await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Đăng xuất', exact: true })).toBeVisible();
}
async function noOverflow(page: Page) { expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true); }
async function accessible(page: Page) {
  await page.evaluate(() => document.fonts.ready);
  const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
  expect(results.violations.map(v => ({ id: v.id, impact: v.impact, elements: v.nodes.map(n => n.target) }))).toEqual([]);
}
async function png(request: APIRequestContext) { return (await request.get(backend + '/__test/image?key=post-images%2Ffixture%2Fcard.png')).body(); }
async function fillPost(page: Page, title: string) {
  await page.getByLabel('Tiêu đề', { exact: true }).fill(title);
  await page.getByLabel('Danh mục', { exact: true }).selectOption('10000000-0000-4000-8000-000000000003');
  await page.getByLabel('Cơ sở', { exact: true }).selectOption('10000000-0000-4000-8000-000000000002');
  await page.getByLabel(/^Thời gian (mất|nhặt) đồ$/).fill('2026-11-10T10:30');
  await page.getByLabel('Thông tin liên hệ', { exact: true }).fill('0901234567');
}
test('home loads previews with three public API responses and no per-card detail calls', async ({ page }) => {
  const calls: string[] = [];
  page.on('response', response => {
    const path = new URL(response.url()).pathname;
    if (path.startsWith('/api/') && response.ok()) calls.push(path);
  });
  await page.goto('/');
  await expect(page.locator('.post-card img')).toHaveCount(4);
  await expect(page.locator('.post-card img').first()).toHaveJSProperty('complete', true);
  await expect(page.getByLabel('Lọc theo cơ sở').locator('option').nth(1)).toBeAttached();
  await expect(page.getByLabel('Lọc theo danh mục').locator('option').nth(1)).toBeAttached();
  expect(calls.sort()).toEqual(['/api/campuses', '/api/categories', '/api/posts']);
  await page.getByRole('link', { name: /Thẻ sinh viên HCMUS/ }).click();
  await expect.poll(() => calls.filter(path => path === '/api/posts/' + card).length).toBe(1);
});
test('Vietnamese catalogue labels preserve IDs across filters, post details and forms', async ({ page }) => {
  const id = '10000000-0000-4000-8000-000000000003';
  const labels = ['Chìa khóa', 'Khác', 'Thẻ sinh viên', 'Thiết bị điện tử', 'Ví tiền'];
  await page.route('**/api/campuses', route => route.fulfill({ json: { data: [
    { campus_id: '10000000-0000-4000-8000-000000000002', name: 'Development campus' },
    { campus_id: 'main', name: 'Cơ sở chính' },
  ] } }));
  await page.goto('/');
  const filter = page.getByLabel('Lọc theo danh mục');
  await expect(filter.locator('option')).toHaveText(['Danh mục', ...labels]);
  await expect(page.getByLabel('Lọc theo cơ sở').locator('option')).toHaveText(['Cơ sở', 'Cơ sở chính', 'Cơ sở thử nghiệm']);
  await filter.selectOption({ label: 'Ví tiền' });
  await expect(page).toHaveURL(new RegExp('category_id=' + id));
  await page.getByRole('link', { name: /Ví da màu đen/ }).click();
  await expect(page.getByText('Ví tiền', { exact: true })).toBeVisible();
  await expect(page.getByText('Cơ sở thử nghiệm', { exact: true })).toBeVisible();
  await login(page, 'owner', '/posts/new');
  await expect(page.getByLabel('Danh mục', { exact: true }).locator('option')).toHaveText(['Chọn danh mục', ...labels]);
});
test('guest search, composed filters and empty state use the Express API', async ({ page }) => {
  await page.goto('/'); await expect(page.getByRole('link', { name: /Ví da màu đen/ })).toBeVisible();
  await page.getByLabel('Tìm đồ thất lạc').fill('Tai nghe'); await page.getByRole('button', { name: 'Tìm', exact: true }).click();
  await expect(page.getByRole('link', { name: /Tai nghe không dây/ })).toBeVisible();
  await expect(page.getByRole('link', { name: /Ví da màu đen/ })).toHaveCount(0);
  await page.getByRole('button', { name: 'Mất đồ', exact: true }).click(); await expect(page.getByRole('heading', { name: 'Chưa có bài nào khớp' })).toBeVisible();
  await page.getByRole('button', { name: 'Xóa bộ lọc', exact: true }).first().click();
  await expect(page.getByRole('link', { name: /Thẻ sinh viên HCMUS/ })).toBeVisible(); await accessible(page);
});
test('Vietnamese calendar and 24-hour picker work independently of browser language', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 840 });
  await page.goto('/');
  await page.getByText('Thời gian', { exact: true }).click();
  await page.getByLabel('Từ ngày', { exact: true }).fill('31/02/2026');
  await page.getByRole('button', { name: 'Áp dụng' }).click();
  await expect(page.getByRole('alert')).toContainText('Nhập ngày hợp lệ');
  await page.getByLabel('Từ ngày', { exact: true }).fill('10/11/2026');
  await page.getByRole('button', { name: 'Chọn từ ngày' }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog.getByRole('grid')).toHaveAccessibleName('Tháng 11 năm 2026');
  await expect(dialog.getByRole('button', { name: 'Tháng sau' })).toBeVisible();
  await expect(dialog.getByText('T2', { exact: true })).toBeVisible();
  await expect(dialog.getByRole('button', { name: /November|[A-Z][a-z]+day/ })).toHaveCount(0);
  await dialog.getByRole('button', { name: /11 tháng 11/ }).click();
  await expect(page.getByLabel('Từ ngày', { exact: true })).toHaveValue('11/11/2026');
  await login(page, 'owner', '/posts/new');
  await page.getByLabel('Thời gian mất đồ', { exact: true }).fill('10/11/2026 08:00');
  await page.getByRole('button', { name: 'Chọn thời gian mất đồ' }).click();
  await dialog.getByLabel('Giờ', { exact: true }).selectOption('17');
  await dialog.getByLabel('Phút', { exact: true }).selectOption('35');
  await dialog.getByRole('button', { name: 'Xác nhận' }).click();
  await expect(page.getByLabel('Thời gian mất đồ', { exact: true })).toHaveValue('10/11/2026 17:35');
  await noOverflow(page);
});
test('date range validates before applying and filters incident dates', async ({ page }) => {
  await page.goto('/'); await page.getByText('Thời gian', { exact: true }).click();
  await page.getByLabel('Từ ngày', { exact: true }).fill('2026-11-11'); await page.getByLabel('Đến ngày', { exact: true }).fill('2026-11-10');
  await page.getByRole('button', { name: 'Áp dụng' }).click(); await expect(page.getByRole('alert')).toContainText('Từ ngày phải trước');
  await page.getByLabel('Từ ngày', { exact: true }).fill('2026-11-10'); await page.getByRole('button', { name: 'Áp dụng' }).click();
  await expect(page.getByRole('link', { name: /Ví da màu đen/ })).toBeVisible(); expect(page.url()).toContain('start_date=2026-11-10');
});
test('loading and network-error states are visible and recoverable', async ({ page }) => {
  const pattern = /\/api\/posts(?:\?.*)?$/;
  let release!: () => void; const wait = new Promise<void>(resolve => { release = resolve; });
  await page.route(pattern, async route => { await wait; await route.fulfill({ status: 503, contentType: 'application/json', body: JSON.stringify({ error: { code: 'UNAVAILABLE' } }) }); });
  await page.goto('/'); await expect(page.getByRole('heading', { name: 'Đang tìm đồ…' })).toBeVisible(); release();
  await expect(page.getByRole('heading', { name: 'Chưa tải được bài đăng' })).toBeVisible();
  await page.unroute(pattern); await page.getByRole('button', { name: 'Thử lại' }).click(); await expect(page.getByRole('link', { name: /Ví da màu đen/ })).toBeVisible();
});
test('guest protected navigation returns to requested screen after real API login', async ({ page }) => {
  let profileCalls = 0;
  page.on('request', req => { if (new URL(req.url()).pathname === '/api/auth/me') profileCalls++; });
  await page.goto('/posts/new'); await expect(page).toHaveURL(/\/login\?returnTo=/);
  await page.getByLabel('Thư điện tử của trường', { exact: true }).fill('owner@student.hcmus.edu.vn'); await page.getByLabel('Mật khẩu', { exact: true }).fill('FixturePass123!');
  await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click(); await expect(page.getByRole('heading', { name: 'Đăng bài', exact: true })).toBeVisible();
  expect(profileCalls).toBe(1);
  await page.reload(); await expect(page.getByRole('heading', { name: 'Đăng bài', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Đăng xuất', exact: true }).click(); await expect(page.getByRole('link', { name: 'Đăng nhập', exact: true })).toBeVisible();
});
test('logout shows progress immediately and submits once on desktop and mobile', async ({ page }) => {
  await login(page, 'owner', '/my-posts');
  const pending = Promise.withResolvers<void>();
  let calls = 0;
  await page.route('**/api/auth/logout', async route => {
    calls++;
    await pending.promise;
    await route.continue();
  });
  try {
    await page.getByRole('button', { name: 'Đăng xuất', exact: true }).click();
    const busy = page.getByRole('button', { name: 'Đang đăng xuất' });
    await expect(busy).toBeDisabled();
    await expect(busy).toHaveAttribute('aria-busy', 'true');
    await expect(busy.locator('.spin')).toBeVisible();
    await expect(page.locator('.account-name')).toHaveText('Đang đăng xuất…');
    await page.setViewportSize({ width: 640, height: 800 });
    const label = page.locator('.account-name');
    await expect(label).toBeVisible();
    expect(await label.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
    await noOverflow(page);
    await page.setViewportSize({ width: 360, height: 800 });
    await expect(page.locator('.mobile-account-name')).toBeVisible();
    await expect(page.locator('.mobile-account-name')).toHaveText('Đang đăng xuất…');
    await noOverflow(page);
    await busy.evaluate(button => (button as HTMLButtonElement).click());
  } finally { pending.resolve(); }
  await expect(page.getByRole('link', { name: 'Đăng nhập', exact: true })).toBeVisible();
  await expect(page).toHaveURL('/');
  expect(calls).toBe(1);
  expect(await page.evaluate(() => sessionStorage.getItem('us-recovery.session'))).toBeNull();
});
test('logout with a dropped connection clears the local session and explains the failure', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  await login(page, 'owner', '/my-posts');
  await page.route('**/api/auth/logout', route => route.abort('connectionreset'));
  await page.getByRole('button', { name: 'Đăng xuất', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText('Đã đăng xuất trên trình duyệt này');
  await expect(page.getByRole('link', { name: 'Đăng nhập', exact: true })).toBeVisible();
  await expect(page).toHaveURL('/');
  expect(await page.evaluate(() => sessionStorage.getItem('us-recovery.session'))).toBeNull();
  expect(errors).toEqual([]);
});
test('client-side login validation focuses invalid field; credential error is meaningful', async ({ page }) => {
  await page.goto('/login'); await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click();
  await expect(page.getByLabel('Thư điện tử của trường', { exact: true })).toBeFocused();
  await expect(page.getByLabel('Thư điện tử của trường', { exact: true })).toHaveAttribute('aria-describedby', /email-error/);
  await page.getByLabel('Thư điện tử của trường', { exact: true }).fill('owner@student.hcmus.edu.vn'); await page.getByLabel('Mật khẩu', { exact: true }).fill('incorrect');
  await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click(); await expect(page.getByRole('alert').filter({ hasText: 'Địa chỉ thư điện tử hoặc mật khẩu không đúng' })).toBeVisible();
  await accessible(page);
});
test('registration, resend and verification screens use API and describe next steps', async ({ page }) => {
  await page.goto('/register'); await page.getByLabel('Họ tên', { exact: true }).fill('Sinh viên thử nghiệm');
  await page.getByLabel('Thư điện tử của trường', { exact: true }).fill('new-student@student.hcmus.edu.vn'); await page.getByLabel('Mật khẩu', { exact: true }).fill('FixturePass123!');
  await page.getByLabel('Xác nhận mật khẩu', { exact: true }).fill('wrong'); await page.getByRole('button', { name: 'Đăng ký', exact: true }).click();
  await expect(page.getByText('Mật khẩu xác nhận không khớp.')).toBeVisible();
  await page.getByLabel('Xác nhận mật khẩu', { exact: true }).fill('FixturePass123!'); await page.getByRole('button', { name: 'Đăng ký', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Kiểm tra hộp thư của bạn' })).toBeVisible();
  await page.getByRole('button', { name: 'Gửi lại thư xác minh' }).click(); await expect(page.getByRole('status')).toContainText('thư xác minh đã được gửi');
  await page.goto('/auth/confirm?token_hash=expired'); await expect(page.getByRole('heading', { name: 'Liên kết chưa hợp lệ' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Gửi lại thư xác minh' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Thử xác minh lại' })).toHaveCount(0);
  await page.goto('/auth/confirm?token_hash=valid-fixture-hash'); await expect(page.getByRole('heading', { name: 'Xác minh thành công' })).toBeVisible();
});
test('verification retries the same link after connection loss or a server error without sending another email', async ({ page }) => {
  const attempts: string[] = [];
  let resends = 0;
  const pending = Promise.withResolvers<void>();
  page.on('request', req => { if (new URL(req.url()).pathname === '/api/auth/resend') resends++; });
  await page.route('**/api/auth/confirm', async route => {
    attempts.push(route.request().postDataJSON().token_hash);
    if (attempts.length === 1) return route.abort('connectionreset');
    if (attempts.length === 2) return route.fulfill({ status: 503, json: { error: { code: 'UNAVAILABLE' } } });
    await pending.promise;
    await route.continue();
  });
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto('/auth/confirm?token_hash=valid-fixture-hash');
  const retry = page.getByRole('button', { name: 'Thử xác minh lại' });
  try {
    await expect(page.getByRole('heading', { name: 'Không kết nối được máy chủ' })).toBeVisible();
    await expect(page.getByText('Liên kết chưa hợp lệ')).toHaveCount(0);
    await expect(page.locator('#resend-email')).toHaveCount(0);
    await noOverflow(page);
    await accessible(page);
    await retry.click();
    await expect(page.getByRole('heading', { name: 'Chưa thể xác minh email' })).toBeVisible();
    await retry.click();
    await expect(page.getByRole('status')).toContainText('Đang xác minh');
    await expect(retry).toHaveCount(0);
  } finally { pending.resolve(); }
  await expect(page.getByRole('heading', { name: 'Xác minh thành công' })).toBeVisible();
  expect(attempts).toEqual(Array(3).fill('valid-fixture-hash'));
  expect(resends).toBe(0);
});
test('resend from login carries the unverified address and removes stale success on failure', async ({ page }) => {
  await page.goto('/login');
  await page.locator('#email').fill('unverified@student.hcmus.edu.vn');
  await page.locator('#password').fill('FixturePass123!');
  await page.getByRole('button', { name: 'Đăng nhập' }).click();
  await page.getByRole('link', { name: 'Gửi lại thư xác minh' }).click();
  await expect(page.locator('#resend-email')).toHaveValue('unverified@student.hcmus.edu.vn');
  const resend = page.getByRole('button', { name: 'Gửi lại thư xác minh' });
  await resend.click();
  await expect(page.getByRole('status')).toContainText('thư xác minh đã được gửi');
  await page.route('**/api/auth/resend', route => route.abort('connectionreset'));
  await resend.click();
  await expect(page.getByRole('alert')).toContainText('Không kết nối được máy chủ');
  await expect(page.getByText(/thư xác minh đã được gửi/)).toHaveCount(0);
});
test('LOST zero-image publication, validation and management are integrated', async ({ page }) => {
  await login(page, 'owner', '/posts/new'); await page.getByRole('button', { name: 'Đăng bài', exact: true }).click();
  await expect(page.getByText(/Còn .* ô cần sửa/)).toBeVisible(); await fillPost(page, 'Ví mới kiểm thử giao diện');
  await expect(page.getByLabel('Thời gian mất đồ', { exact: true })).toBeVisible();
  await page.getByLabel(/Đặc điểm nhận dạng kín/).fill('Lót vải xanh');
  await page.getByRole('button', { name: 'Đăng bài', exact: true }).click(); await expect(page.getByRole('heading', { name: 'Ví mới kiểm thử giao diện', exact: true })).toBeVisible();
  await expect(page.getByRole('status').filter({ hasText: 'Đã đăng bài thành công.' })).toBeVisible();
  await page.getByRole('link', { name: 'Sửa bài', exact: true }).click(); await page.getByLabel('Tiêu đề', { exact: true }).fill('Ví mới đã cập nhật');
  await expect(page.getByLabel('Thông tin liên hệ', { exact: true })).toHaveValue('0901234567');
  await expect(page.getByLabel(/Đặc điểm nhận dạng kín/)).toHaveValue('Lót vải xanh');
  await page.getByRole('button', { name: 'Lưu thay đổi' }).click();
  await expect(page.getByRole('heading', { name: 'Ví mới đã cập nhật' })).toBeVisible();
  await expect(page.getByText('Thời gian mất đồ', { exact: true })).toBeVisible();
  await page.getByRole('link', { name: 'Sửa bài', exact: true }).click();
  await expect(page.getByLabel('Thông tin liên hệ', { exact: true })).toHaveValue('0901234567');
  await expect(page.getByLabel(/Đặc điểm nhận dạng kín/)).toHaveValue('Lót vải xanh');
});
test('FOUND requires an image and question, accepts real PNG multipart', async ({ page, request }) => {
  await login(page, 'owner', '/posts/new'); await page.getByLabel('Tôi nhặt được', { exact: true }).check(); await fillPost(page, 'Nhặt được thẻ mới');
  await expect(page.getByLabel('Thời gian nhặt đồ', { exact: true })).toBeVisible();
  await page.getByLabel('Thông tin liên hệ', { exact: true }).fill('owner@example.com');
  await page.getByLabel(/Nơi giữ đồ/).fill('Phòng trực');
  await page.getByLabel('Câu hỏi xác minh', { exact: true }).fill('Dây đeo màu gì?');
  await page.getByRole('button', { name: 'Đăng bài', exact: true }).click(); await expect(page.getByText('Bài nhặt được cần ít nhất 1 ảnh.')).toBeVisible();
  await page.getByLabel('Chọn ảnh hoặc kéo thả vào đây', { exact: false }).setInputFiles({ name: 'item.png', mimeType: 'image/png', buffer: await png(request) });
  await page.getByRole('button', { name: 'Đăng bài', exact: true }).click(); await expect(page.getByRole('heading', { name: 'Nhặt được thẻ mới', exact: true })).toBeVisible();
  await expect(page.getByAltText('Nhặt được thẻ mới', { exact: true })).toBeVisible();
  await page.getByRole('link', { name: 'Sửa bài', exact: true }).click();
  await expect(page.getByAltText('Ảnh đã lưu 0', { exact: true }).or(page.getByAltText('Ảnh đã lưu 1', { exact: true }))).toBeVisible();
  await page.getByLabel('Tiêu đề', { exact: true }).fill('Thẻ mới giữ ảnh sau sửa');
  await expect(page.getByLabel('Thông tin liên hệ', { exact: true })).toHaveValue('owner@example.com');
  await expect(page.getByLabel(/Nơi giữ đồ/)).toHaveValue('Phòng trực');
  await page.getByRole('button', { name: 'Lưu thay đổi' }).click();
  await expect(page.getByRole('heading', { name: 'Thẻ mới giữ ảnh sau sửa', exact: true })).toBeVisible();
  await expect(page.getByText('Thời gian nhặt đồ', { exact: true })).toBeVisible();
  await expect(page.getByAltText('Thẻ mới giữ ảnh sau sửa', { exact: true })).toBeVisible();
});

test('owner self-resolves without contact and deletes to history with success feedback', async ({ page }) => {
  await login(page, 'owner', '/posts/' + card); await page.getByRole('button', { name: 'Đánh dấu đã giải quyết', exact: true }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Đánh dấu đã giải quyết', exact: true }).click();
  await expect(page.getByText('Đã giải quyết', { exact: true })).toBeVisible(); await expect(page.getByRole('button', { name: 'Xem liên hệ', exact: true })).toHaveCount(0);
  await page.goto('/posts/' + wallet); await page.getByRole('button', { name: 'Xóa bài', exact: true }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Xóa bài', exact: true }).click();
  await expect(page).toHaveURL(/\/my-posts$/); await expect(page.getByRole('status').filter({ hasText: 'Đã xóa bài đăng.' })).toBeVisible();
});

test('expired access token refreshes through API without losing the protected screen', async ({ page }) => {
  await login(page, 'owner', '/my-posts');
  await page.route('**/api/auth/me', async route => { await route.fulfill({ status: 401, contentType: 'application/json', body: JSON.stringify({ error: { code: 'INVALID_SESSION' } }) }); }, { times: 1 });
  const refreshed = page.waitForResponse(response => response.url().endsWith('/api/auth/refresh') && response.status() === 200);
  await page.reload(); await refreshed; await expect(page.getByRole('heading', { name: 'Bài đăng của tôi', exact: true })).toBeVisible();
});

test('moderation KEEP restores the public post', async ({ page }) => {
  await login(page, 'admin'); await page.getByRole('button', { name: 'Bài đăng cần kiểm duyệt', exact: true }).click();
  await page.getByRole('button', { name: 'Giữ bài', exact: true }).click(); await page.getByRole('dialog').getByRole('button', { name: 'Giữ bài', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Không có bài cần xử lý' })).toBeVisible();
  await page.goto('/posts/' + reported); await expect(page.getByRole('heading', { name: 'Bài đăng cần kiểm duyệt', exact: true })).toBeVisible();
});

test('TC-04 shows banned and unverified states at login', async ({ page }) => {
  for (const [user, message] of [['banned', 'Tài khoản đã bị khóa'], ['unverified', 'Tài khoản chưa xác minh']]) {
    await page.goto('/login?returnTo=/posts/' + card);
    await page.getByLabel('Thư điện tử của trường').fill(user + '@student.hcmus.edu.vn');
    await page.getByLabel('Mật khẩu', { exact: true }).fill('FixturePass123!');
    await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click();
    await expect(page.getByRole('alert')).toContainText(message);
    await expect(page.getByRole('button', { name: 'Đây là đồ của tôi' })).toHaveCount(0);
  }
});
test('admin can find and ban a student directly and the other party sees the cancellation', async ({ page }) => {
  await login(page, 'admin');
  await page.getByRole('link', { name: 'Tài khoản sinh viên' }).click();
  await expect(page.getByText('Chưa xác minh', { exact: true }).last()).toBeVisible();
  await expect(page.getByText('Đã khóa', { exact: true })).toBeVisible();
  await expect(page.getByText('admin@student.hcmus.edu.vn')).toHaveCount(0);
  await page.getByRole('searchbox').fill('claimant@student.hcmus.edu.vn');
  await page.getByRole('button', { name: 'Tìm', exact: true }).click();
  await expect(page.locator('.student-list li')).toHaveCount(1);
  await expect(page.locator('.student-list')).toContainText('Trần Minh');
  await page.getByRole('button', { name: 'Khóa tài khoản', exact: true }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('Lý do xử lý').fill('Kiểm thử quản lý tài khoản');
  await dialog.getByRole('button', { name: 'Khóa tài khoản' }).click();
  await expect(page.locator('.student-list')).toContainText('Đã khóa');
  await expect(page.locator('.student-list button')).toHaveCount(0);
  await login(page, 'owner', '/my-posts');
  await expect(page.locator('header .account-name')).toHaveText('Nguyễn An');
  const banner = page.getByRole('complementary', { name: 'Thông báo yêu cầu nhận đồ' });
  await expect(banner).toContainText('tài khoản người gửi bị khóa');
  await banner.getByRole('link').click();
  await expect(page.getByText('Tài khoản đã bị khóa', { exact: true })).toBeVisible();
  await banner.getByRole('button', { name: 'Đã đọc' }).click();
  await expect(banner).toHaveCount(0);
  await page.goto('/admin/users');
  await expect(page.getByText('Bạn không có quyền vào trang quản trị')).toBeVisible();
});
test('only admins see an unreported post owner’s school email and the private post contact stays hidden', async ({ page }) => {
  await login(page, 'admin', '/posts/' + wallet);
  await page.getByRole('button', { name: 'Xem thông tin chủ bài' }).click();
  await expect(page.locator('.admin-owner')).toContainText('owner@student.hcmus.edu.vn');
  await expect(page.locator('body')).not.toContainText('0901234567');
  await login(page, 'claimant', '/posts/' + wallet);
  await expect(page.getByRole('heading', { name: 'Ví da màu đen' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Xem thông tin chủ bài' })).toHaveCount(0);
  await expect(page.locator('body')).not.toContainText('owner@student.hcmus.edu.vn');
});
test('admin ban requires reason and invalidates the owner session at the API boundary', async ({ page, browser }) => {
  const ownerContext = await browser.newContext(); const owner = await ownerContext.newPage();
  try {
    await login(owner, 'owner', '/my-posts'); await login(page, 'admin'); await page.getByRole('button', { name: 'Bài đăng cần kiểm duyệt', exact: true }).click();
    await expect(page.locator('.admin-owner')).toContainText('owner@student.hcmus.edu.vn');
    await expect(page.locator('body')).not.toContainText('0901234567');
    await page.getByRole('button', { name: 'Khóa tài khoản chủ bài', exact: true }).click();
    await page.getByRole('dialog').getByRole('button', { name: 'Khóa tài khoản chủ bài', exact: true }).click();
    await expect(page.getByRole('dialog').getByRole('alert')).toContainText('Nhập lý do');
    await page.getByLabel('Lý do xử lý', { exact: true }).fill('Vi phạm nhiều lần trong dữ liệu kiểm thử');
    await page.getByRole('dialog').getByRole('button', { name: 'Khóa tài khoản chủ bài', exact: true }).click();
    await expect(page.getByText('Đã lưu quyết định kiểm duyệt.', { exact: true })).toBeVisible();
    await owner.reload(); await expect(owner).toHaveURL(/\/login\?returnTo=/);
    await expect(owner.getByRole('alert')).toContainText('Tài khoản đã bị khóa');
    await login(page, 'claimant', '/my-claims');
    await expect(page.getByRole('complementary', { name: 'Thông báo yêu cầu nhận đồ' })).toContainText('tài khoản chủ bài bị khóa');
    await expect(page.getByText('Đã hủy', { exact: true })).toBeVisible();
    await expect(page.getByRole('article').filter({ hasText: 'tài khoản chủ bài bị khóa' }).getByRole('link', { name: 'Xem bài đăng' })).toHaveCount(0);
  } finally { await ownerContext.close(); }
});
test('Claim modal traps focus, Escape restores trigger; sending blocks duplicates', async ({ page }) => {
  await login(page, 'claimant', '/posts/' + wallet);
  const trigger = page.getByRole('button', { name: 'Tôi đã nhặt được', exact: true }); await trigger.click();
  const dialog = page.getByRole('dialog'); await expect(dialog).toBeVisible(); await accessible(page);
  await page.keyboard.press('Shift+Tab'); expect(await page.evaluate(() => Boolean(document.activeElement?.closest('[role=dialog]')))).toBe(true);
  await page.keyboard.press('Escape'); await expect(trigger).toBeFocused();
  await trigger.click(); await page.getByLabel('Mô tả nơi nhặt được', { exact: true }).fill('Đã nhặt ở thư viện khu B');
  const reads: string[] = [];
  page.on('request', req => {
    const path = new URL(req.url()).pathname;
    if (req.method() === 'GET' && path.startsWith('/api/')) reads.push(path);
  });
  await dialog.getByRole('button', { name: 'Gửi yêu cầu', exact: true }).click(); await expect(page.getByText('Bạn đã gửi yêu cầu cho bài này.')).toBeVisible();
  expect(reads).toEqual(['/api/me/claims']);
});
test('edit details failure blocks saving until a retry restores the owner contact', async ({ page }) => {
  await page.route('**/api/me/posts/*/edit-details', route => route.fulfill({ status: 503, json: {} }), { times: 1 });
  await login(page, 'owner', '/posts/' + wallet + '/edit');
  await expect(page.getByRole('heading', { name: 'Chưa tải được thông tin để sửa bài' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Lưu thay đổi' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Thử lại' }).click();
  await expect(page.getByLabel('Thông tin liên hệ', { exact: true })).toHaveValue('0901234567');
});
test('FOUND Claim allows optional proof alongside a required answer and shows evidence per Claim', async ({ page, request }) => {
  await login(page, 'reporter1', '/posts/' + card);
  await page.getByRole('button', { name: 'Đây là đồ của tôi', exact: true }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog.getByText('Chưa chọn ảnh')).toBeVisible();
  await dialog.getByLabel(/Ảnh bằng chứng/).setInputFiles({ name: 'proof.png', mimeType: 'image/png', buffer: await png(request) });
  await expect(dialog.getByText('proof.png')).toBeVisible();
  await dialog.getByRole('button', { name: 'Gửi yêu cầu', exact: true }).click();
  await expect(dialog.getByText('Nhập câu trả lời xác minh.')).toBeVisible();
  await dialog.getByLabel('Dây đeo có màu gì?').fill('Dây đeo màu đỏ');
  await dialog.getByRole('button', { name: 'Gửi yêu cầu', exact: true }).click();
  await expect(page.getByText('Bạn đã gửi yêu cầu cho bài này.')).toBeVisible();
  await login(page, 'owner', '/posts/' + card + '/claims');
  const withImage = page.getByRole('article').filter({ hasText: 'Dây đeo màu đỏ' });
  const withoutImage = page.getByRole('article').filter({ hasText: 'Trần Minh' });
  await expect(withoutImage).toBeVisible();
  await expect(withoutImage.getByRole('button', { name: 'Xem ảnh bằng chứng' })).toHaveCount(0);
  await withImage.getByRole('button', { name: 'Xem ảnh bằng chứng' }).click();
  await expect(dialog.getByRole('img', { name: 'Bằng chứng người gửi cung cấp' })).toBeVisible();
});
test('owner accepts Claim and sees protected contact after confirmation', async ({ page }) => {
  await login(page, 'owner', '/posts/' + card + '/claims'); await expect(page.getByRole('heading', { name: 'Trần Minh', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Chấp nhận', exact: true }).click();
  await expect(page.getByRole('dialog')).toContainText('không thể hoàn tác');
  await page.getByRole('dialog').getByRole('button', { name: 'Chấp nhận', exact: true }).click(); await expect(page.getByText('Đã chấp nhận', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Xem liên hệ', exact: true }).click(); await expect(page.getByText('Thư điện tử: claimant@student.hcmus.edu.vn', { exact: true })).toBeVisible();
  await login(page, 'claimant', '/posts/' + card); await page.getByRole('button', { name: 'Xem liên hệ', exact: true }).click();
  await expect(page.getByText('Điện thoại: 0901234567', { exact: true })).toBeVisible();
});

test('missing signed image shows a fallback after one bounded refresh', async ({ page }) => {
  let details = 0;
  // React StrictMode may start and abort an initial request in development.
  // Count completed responses so that cancellation is not mistaken for a refresh.
  page.on('response', response => { if (response.status() === 200 && response.url().endsWith('/api/posts/' + card)) details++; });
  await page.route('**/__test/image?**', route => route.fulfill({ status: 404, body: '' }));
  await page.goto('/posts/' + card); await expect(page.getByText('Chưa tải được ảnh', { exact: true })).toBeVisible();
  await expect.poll(() => details).toBe(2);
});

test('school rejection keeps committed decision visible when result email fails', async ({ page, request }) => {
  const response = await request.post(backend + '/school-requests', { data: { university_name: 'Trường chờ bổ sung', email_domain: 'review-school.edu.vn', contact_name: 'Đại diện', contact_email: 'rep@example.com', campuses: [{ name: 'Cơ sở chính', address: 'Địa chỉ kiểm thử' }] } });
  expect(response.ok()).toBe(true);
  await login(page, 'admin', '/admin/school-requests'); await page.getByRole('button', { name: 'Trường chờ bổ sung', exact: true }).click();
  // Only inject the failed external-email outcome; the real API/SQL decision still runs.
  await page.route('**/api/admin/school-requests/*/decision', async route => {
    const result = await route.fetch(); expect(result.ok()).toBe(true); const body = await result.json(); body.data.email_status = 'FAILED'; await route.fulfill({ response: result, json: body });
  });
  await page.getByRole('button', { name: 'Từ chối yêu cầu', exact: true }).click();
  await page.getByLabel('Lý do xử lý', { exact: true }).fill('Cần xác nhận tên miền chính thức');
  await page.getByRole('dialog').getByRole('button', { name: 'Từ chối yêu cầu', exact: true }).click();
  await expect(page.getByRole('status')).toContainText('Chưa gửi được thư thông báo kết quả');
  await expect(page.getByRole('row').filter({ hasText: 'Trường chờ bổ sung' })).toContainText('Đã từ chối');
});
test('owner rejects Claim with optional reason and post remains open', async ({ page }) => {
  await login(page, 'owner', '/posts/' + card + '/claims'); await page.getByRole('button', { name: 'Từ chối', exact: true }).click();
  await page.getByLabel('Lý do (không bắt buộc)', { exact: true }).fill('Đặc điểm chưa khớp'); await page.getByRole('button', { name: 'Từ chối yêu cầu', exact: true }).click();
  await expect(page.getByText('Bị từ chối', { exact: true })).toBeVisible();
  await page.goto('/posts/' + card); await expect(page.getByRole('link', { name: 'Sửa bài', exact: true })).toBeVisible();
});
test('student cannot enter admin and contact never appears before acceptance', async ({ page }) => {
  await login(page, 'claimant', '/admin'); await expect(page.getByRole('heading', { name: 'Bạn không có quyền vào trang quản trị' })).toBeVisible();
  await page.goto('/posts/' + card); await expect(page.getByText(/Thông tin liên hệ đang ẩn/)).toBeVisible(); await expect(page.getByText('0901234567')).toHaveCount(0);
});
test('report OTHER validates details and reports through API', async ({ page }) => {
  await login(page, 'claimant', '/posts/' + wallet); await page.getByRole('button', { name: 'Báo cáo vi phạm', exact: true }).click();
  await page.getByLabel('Lý do báo cáo', { exact: true }).selectOption('OTHER'); await page.getByRole('button', { name: 'Gửi báo cáo', exact: true }).click();
  await expect(page.getByText('Nhập mô tả cho lý do khác.')).toBeVisible(); await page.getByLabel('Ghi chú', { exact: true }).fill('Nội dung cần xem xét');
  await page.getByRole('button', { name: 'Gửi báo cáo', exact: true }).click(); await expect(page.getByRole('status').filter({ hasText: 'Đã gửi báo cáo.' })).toBeVisible();
});
test('admin reviews a real reported case, validates removal reason and removes post', async ({ page }) => {
  await login(page, 'admin'); await page.getByRole('button', { name: 'Bài đăng cần kiểm duyệt', exact: true }).click(); await expect(page.getByText('Chủ bài: Nguyễn An')).toBeVisible();
  await expect(page.getByText('owner@student.hcmus.edu.vn', { exact: true })).toBeVisible();
  await expect(page.getByText('0901234567', { exact: true })).toHaveCount(0);
  await page.getByRole('button', { name: 'Gỡ bài', exact: true }).click(); await page.getByRole('dialog').getByRole('button', { name: 'Gỡ bài', exact: true }).click();
  await expect(page.getByText('Nhập lý do xử lý.')).toBeVisible(); await page.getByLabel('Lý do xử lý', { exact: true }).fill('Nội dung rác tổng hợp');
  await page.getByRole('dialog').getByRole('button', { name: 'Gỡ bài', exact: true }).click(); await expect(page.getByRole('heading', { name: 'Không có bài cần xử lý' })).toBeVisible();
  const result = await page.request.get('/api/posts/' + reported); expect(result.status()).toBe(404);
});
test('admin sees the Vietnamese category label and hiding it preserves the stored name', async ({ page }) => {
  await login(page, 'admin', '/admin/categories');
  const row = page.getByRole('row').filter({ hasText: 'Thiết bị điện tử' });
  await row.getByRole('button', { name: 'Sửa', exact: true }).click();
  await expect(page.getByLabel('Tên danh mục', { exact: true })).toHaveValue('Thiết bị điện tử');
  await page.keyboard.press('Escape');
  await row.getByRole('button', { name: 'Ẩn', exact: true }).click();
  const update = page.waitForRequest(req => req.method() === 'PUT' && req.url().includes('/admin/categories/'));
  await page.getByRole('dialog').getByRole('button', { name: 'Ẩn', exact: true }).click();
  expect((await update).postDataJSON()).toEqual({ name: 'Electronics', is_active: false });
  await expect(row).toContainText('Đã ẩn');
});
test('admin creates, edits and hides category; duplicate returns a clear error', async ({ page }) => {
  await login(page, 'admin', '/admin/categories'); await page.getByRole('button', { name: 'Thêm danh mục', exact: true }).click(); await page.getByLabel('Tên danh mục', { exact: true }).fill('Đồ dùng học tập');
  await page.getByRole('button', { name: 'Lưu danh mục', exact: true }).click(); const row = page.getByRole('row').filter({ hasText: 'Đồ dùng học tập' }); await expect(row).toBeVisible();
  await row.getByRole('button', { name: 'Sửa', exact: true }).click(); await page.getByLabel('Tên danh mục', { exact: true }).fill('Dụng cụ học tập'); await page.getByRole('button', { name: 'Lưu danh mục', exact: true }).click();
  const edited = page.getByRole('row').filter({ hasText: 'Dụng cụ học tập' }); await edited.getByRole('button', { name: 'Ẩn', exact: true }).click(); await page.getByRole('dialog').getByRole('button', { name: 'Ẩn', exact: true }).click(); await expect(edited).toContainText('Đã ẩn');
  await page.getByRole('button', { name: 'Thêm danh mục', exact: true }).click(); await page.getByLabel('Tên danh mục', { exact: true }).fill('Dụng cụ học tập'); await page.getByRole('button', { name: 'Lưu danh mục', exact: true }).click(); await expect(page.getByRole('dialog').getByRole('alert')).toBeVisible();
});
test('public school request and admin approval connect end to end', async ({ page }) => {
  await page.goto('/school-request'); await page.getByLabel('Tên trường', { exact: true }).fill('Trường đại học kiểm thử'); await page.getByLabel('Tên miền thư điện tử sinh viên', { exact: true }).fill('new-school.edu.vn');
  await page.getByLabel('Tên cơ sở', { exact: true }).fill('Cơ sở chính'); await page.getByLabel('Địa chỉ', { exact: true }).fill('Địa chỉ tổng hợp');
  await page.getByLabel('Họ tên người liên hệ', { exact: true }).fill('Đại diện kiểm thử'); await page.getByLabel('Thư điện tử liên hệ', { exact: true }).fill('rep@example.com');
  await page.getByRole('button', { name: 'Gửi đề nghị', exact: true }).click(); await expect(page.getByRole('heading', { name: 'Đã gửi đề nghị thêm trường' })).toBeVisible();
  await login(page, 'admin', '/admin/school-requests'); await page.getByRole('button', { name: 'Trường đại học kiểm thử', exact: true }).click(); await page.getByRole('button', { name: 'Duyệt yêu cầu', exact: true }).click();
  await page.getByLabel('Mã trường', { exact: true }).fill('UITEST'); await page.getByRole('button', { name: 'Xác nhận duyệt', exact: true }).click(); await expect(page.getByRole('row').filter({ hasText: 'Trường đại học kiểm thử' })).toContainText('Đã duyệt');
});
for (const width of [360, 768, 1366, 1920]) {
  test(`key guest, student and admin screens fit ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 980 });
    for (const route of ['/login', '/register', '/school-request', '/posts/' + card]) {
      await page.goto(route); await expect(page.locator('main h1')).toBeVisible(); await noOverflow(page);
    }
    await login(page, 'owner', '/posts/new'); await expect(page.getByLabel('Tiêu đề', { exact: true })).toBeVisible(); await noOverflow(page);
    for (const route of ['/my-posts', '/my-claims', '/posts/' + card + '/claims']) {
      await page.goto(route); await expect(page.locator('main h1')).toBeVisible(); await noOverflow(page);
    }
    await login(page, 'admin'); await expect(page.getByRole('button', { name: 'Bài đăng cần kiểm duyệt', exact: true })).toBeVisible(); await noOverflow(page);
    for (const route of ['/admin/users', '/admin/categories', '/admin/school-requests']) {
      await page.goto(route); await expect(page.locator('main h1')).toBeVisible(); await noOverflow(page);
    }
  });
  test(`PA3 home responsive ${width}px, no notification UI, accessible and screenshot`, async ({ page }) => {
    await page.setViewportSize({ width, height: 980 }); await page.goto('/'); await expect(page.getByRole('link', { name: /Ví da màu đen/ })).toBeVisible();
    await noOverflow(page); await accessible(page); await expect(page.getByRole('link', { name: /Thông báo/ })).toHaveCount(0);
    await mkdir(resolve('../../docs/frontend/evidence'), { recursive: true }); await page.screenshot({ path: resolve(`../../docs/frontend/evidence/home-${width}.png`), fullPage: true });
  });
}
test('mobile post form and desktop admin retain labels, focus and no horizontal overflow', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 900 }); await login(page, 'owner', '/posts/new'); await noOverflow(page); await accessible(page);
  await page.screenshot({ path: resolve('../../docs/frontend/evidence/post-form-360.png'), fullPage: true });
  await page.setViewportSize({ width: 1366, height: 900 }); await login(page, 'admin'); await expect(page.getByRole('button', { name: 'Bài đăng cần kiểm duyệt', exact: true })).toBeVisible(); await noOverflow(page); await accessible(page);
  await page.screenshot({ path: resolve('../../docs/frontend/evidence/admin-1366.png'), fullPage: true });
});
