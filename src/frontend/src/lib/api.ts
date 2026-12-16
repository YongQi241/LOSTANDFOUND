import type { Session } from './types';
const base = (import.meta.env.VITE_API_BASE_URL || '/api').replace(/\/$/, '');
const key = 'us-recovery.session';
function storedSession(): Session | null {
  try {
    const value = JSON.parse(sessionStorage.getItem(key) || 'null');
    return value && typeof value.access_token === 'string' && typeof value.refresh_token === 'string' ? value : null;
  } catch { return null; }
}
let currentSession = storedSession();
const listeners = new Set<() => void>();
export const getSession = () => currentSession;
let accountWarning = '';
export const getAccountWarning = () => accountWarning;
export function saveSession(session: Session | null, warning = '') {
  accountWarning = warning;
  currentSession = session;
  try { if (session) sessionStorage.setItem(key, JSON.stringify(session)); else sessionStorage.removeItem(key); } catch { /* Memory session still works if browser storage is unavailable. */ }
  listeners.forEach(listener => listener());
}
export const subscribeSession = (listener: () => void) => { listeners.add(listener); return () => { listeners.delete(listener); }; };
// Only show messages written for the interface. Native fetch errors may be in English.
export class UserFacingError extends Error {}
export class ApiError extends UserFacingError {
  constructor(public status: number, public code: string, message: string) { super(message); }
}
const messages: Record<string, string> = {
  INVALID_CREDENTIALS: 'Địa chỉ thư điện tử hoặc mật khẩu không đúng.', EMAIL_NOT_VERIFIED: 'Tài khoản chưa xác minh. Hãy mở thư xác minh trước khi đăng nhập.',
  ACCOUNT_BANNED: 'Tài khoản đã bị khóa. Vui lòng liên hệ quản trị viên.', LOGIN_LOCKED: 'Bạn đã đăng nhập sai nhiều lần. Vui lòng thử lại sau 15 phút.',
  ALREADY_EXISTS: 'Thông tin này đã tồn tại hoặc bạn đã gửi yêu cầu. Vui lòng kiểm tra lại.',
  SCHOOL_DOMAIN_NOT_APPROVED: 'Vui lòng dùng địa chỉ thư điện tử do trường đại học tham gia hệ thống cấp.',
  DOMAIN_ALREADY_APPROVED: 'Trường này đã có trong hệ thống.', VALIDATION_ERROR: 'Thông tin chưa hợp lệ. Vui lòng kiểm tra các ô nhập.',
  RULE_VIOLATION: 'Thao tác chưa đáp ứng điều kiện. Kiểm tra trạng thái bài, câu hỏi xác minh và dữ liệu nhập.',
  FORBIDDEN: 'Bạn không có quyền thực hiện thao tác này.', OWNER_REQUIRED: 'Chỉ chủ bài mới thực hiện được thao tác này.',
  POST_NOT_ACTIVE: 'Bài đăng đã thay đổi trạng thái. Vui lòng tải lại.', STATE_CONFLICT: 'Dữ liệu đã thay đổi hoặc thao tác đã được xử lý. Vui lòng tải lại.',
  NOT_FOUND: 'Nội dung không còn tồn tại hoặc bạn không có quyền xem.', IMAGE_TOO_LARGE: 'Mỗi ảnh tối đa 5 MB.',
  IMAGE_COUNT: 'Bài nhặt được cần 1–5 ảnh; bài mất đồ cho phép 0–5 ảnh.', IMAGE_FORMAT: 'Chỉ chấp nhận ảnh JPG hoặc PNG.',
  CLAIM_EVIDENCE_REQUIRED: 'Hãy bổ sung câu trả lời, mô tả hoặc ảnh bằng chứng.',
  AUTH_UNAVAILABLE: 'Dịch vụ đăng nhập tạm thời chưa sẵn sàng. Vui lòng thử lại.',
  AUTH_REGISTRATION_FAILED: 'Chưa thể tạo tài khoản. Vui lòng thử lại sau.', EMAIL_UNAVAILABLE: 'Chưa gửi được thư xác minh. Vui lòng thử lại sau.',
  INVALID_VERIFICATION_LINK: 'Liên kết xác minh đã hết hạn hoặc không hợp lệ.', REVERSED_DATE_RANGE: 'Từ ngày phải trước hoặc bằng đến ngày.',
  FUTURE_INCIDENT: 'Thời gian mất hoặc nhặt đồ không được ở tương lai.',
  SCHOOL_IDENTITY_CHANGED: 'Địa chỉ thư điện tử của tài khoản đã thay đổi. Vui lòng liên hệ quản trị viên.',
};
function failure(status: number, code: string) {
  return new ApiError(status, code, messages[code] || (status === 401 ? 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.' : status === 429 ? 'Bạn thao tác quá nhanh. Vui lòng thử lại sau.' : status >= 500 ? 'Dịch vụ đang bận. Vui lòng thử lại sau.' : 'Chưa thể thực hiện thao tác. Vui lòng thử lại.'));
}
function sessionFailure(status: number, code: string) {
  const error = failure(status, code);
  if (code === 'ACCOUNT_BANNED' || code === 'EMAIL_NOT_VERIFIED') saveSession(null, error.message);
  else if (status === 401 || code === 'ACCOUNT_INELIGIBLE') saveSession(null);
  return error;
}

let refreshing: Promise<void> | null = null;
async function refreshSession() {
  const session = currentSession;
  if (!session) throw failure(401, 'INVALID_SESSION');
  if (!refreshing) refreshing = (async () => {
    const response = await fetch(base + '/auth/refresh', { method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refresh_token: session.refresh_token }), credentials: 'omit' });
    const body = await response.json().catch(() => ({}));
    if (session !== currentSession) throw failure(401, 'INVALID_SESSION');
    if (!response.ok) throw sessionFailure(response.status, body.error?.code || 'INVALID_SESSION');
    saveSession(body.data);
  })().finally(() => { refreshing = null; });
  return refreshing;
}
export async function api<T>(path: string, options: { method?: string; body?: unknown; signal?: AbortSignal; anonymous?: boolean } = {}, retry = true): Promise<T> {
  const session = currentSession;
  const headers = new Headers();
  if (currentSession && !options.anonymous) headers.set('Authorization', 'Bearer ' + currentSession.access_token);
  let body: BodyInit | undefined;
  if (options.body instanceof FormData) body = options.body;
  else if (options.body !== undefined) { headers.set('Content-Type', 'application/json'); body = JSON.stringify(options.body); }
  let response: Response;
  try { response = await fetch(base + path, { method: options.method || 'GET', body, headers, signal: options.signal, credentials: 'omit' }); }
  catch (error) { if (error instanceof DOMException && error.name === 'AbortError') throw error; throw new ApiError(0, 'NETWORK_ERROR', 'Không kết nối được máy chủ. Kiểm tra kết nối và thử lại.'); }
  if (response.status === 401 && session && session === currentSession && !options.anonymous && retry && path !== '/auth/refresh' && path !== '/auth/logout') {
    await refreshSession(); return api<T>(path, options, false);
  }
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    if (session && session === currentSession && !options.anonymous) throw sessionFailure(response.status, payload.error?.code || 'REQUEST_FAILED');
    throw failure(response.status, payload.error?.code || 'REQUEST_FAILED');
  }
  return payload.data;
}
export const errorMessage = (error: unknown) => error instanceof UserFacingError ? error.message : 'Đã xảy ra lỗi. Vui lòng thử lại.';
