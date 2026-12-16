# Issue #79 — triển khai Vercel / Render / Supabase

Trạng thái 2026-12-12: đã có frontend và API public; kiểm tra HTTPS, readiness,
CORS và kết nối từ trình duyệt đạt. Đăng nhập và quản lý bài có ảnh đã được kiểm
thử. [Bằng chứng public và phần còn lại](public-verification.md).

## 1. Kết nối tài khoản và tạo API

1. Đăng nhập https://dashboard.render.com bằng GitHub; cấp quyền cho riêng repo
   `YongQi241/LOSTANDFOUND` khi Render hỏi quyền truy cập.
2. Chọn **New → Web Service**, chọn repo. Dùng nhánh đã chứa backend/frontend
   được nhóm review. Root Directory để trống; runtime Node; build command
   `npm ci --include=dev && npm run build`; start command `npm start`.
3. Chọn Free nếu dùng môi trường demo; không tự nâng cấp trả phí. Free có thể
   ngủ khi không hoạt động, nên chờ khởi động trước khi quay video/kiểm thử.
4. Trong Environment, điền các biến bên dưới. Đặt Health Check Path `/ready`.
   Render cấp `PORT`; không cần ép cổng 3000.
5. Deploy và lưu URL `https://<service>.onrender.com`. Chờ `/ready` trả 200.

`render.yaml` cung cấp cấu hình tương đương nếu dùng **New → Blueprint** sau
khi file này đã được đẩy lên GitHub. Không tự chạy migration trong start/build.

| Render variable | Giá trị / nguồn |
| --- | --- |
| `NODE_VERSION` | `24` |
| `NODE_ENV` | `production` |
| `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SECRET_KEY` | Giá trị của đúng project Supabase trong `.env` local |
| `DATABASE_URL`, `AUTH_DATABASE_URL`, `CATALOG_DATABASE_URL` | Ba URL runtime đã provision, giữ nguyên mật khẩu/encoding |
| `PGSSLROOTCERT` | `db/certs/supabase-root-2021.crt` (đường dẫn Linux tương đối, không dùng đường dẫn Windows) |
| `CORS_ORIGIN` | URL production Vercel chính xác, không có dấu `/` cuối; cập nhật sau bước 2 |
| `AUTH_REDIRECT_URL` | `https://<api>.onrender.com/auth/confirm`; cập nhật theo URL thật |
| `ENABLE_NOTIFICATIONS` | `true`; frontend vẫn không có màn hình thông báo |
| `MAIL_TRANSPORT`, `BREVO_API_KEY`, `BREVO_SENDER_EMAIL` | Đặt `MAIL_TRANSPORT=brevo`, nhập API key gửi email và địa chỉ sender đã xác minh trong Brevo |

Không đưa `MIGRATION_DATABASE_URL` vào runtime hosting. Không đưa toàn bộ `.env`
lên Vercel. Trước khi có URL frontend, CORS chỉ là cấu hình tạm, chưa nghiệm thu.

## 2. Tạo frontend

1. Đăng nhập https://vercel.com/new bằng GitHub, cấp quyền repo và Import.
2. Framework **Vite**; Root Directory **`src/frontend`**; Node.js **24.x**.
   Install `npm ci`; Build `npm run build`; Output Directory `dist`.
3. Environment: đặt duy nhất `VITE_API_BASE_URL=https://<api>.onrender.com`
   cho production. API không có tiền tố `/api`. Biến VITE được công khai trong
   bundle nên không chứa Supabase secret, DB URL hoặc mật khẩu.
4. Deploy, lưu URL production ổn định `https://<project>.vercel.app`.
5. Đổi `CORS_ORIGIN` trên Render thành URL này và redeploy API. Nếu thay API
   URL, phải rebuild frontend. Không dùng URL preview ngẫu nhiên làm origin chính.
6. Mở trực tiếp `/login` và refresh để xác minh SPA rewrite hiện có hoạt động.

## 3. Supabase và hai loại email

Dùng đúng project dev đã được setup. Trước khi migration, xác nhận project/host,
sao lưu dữ liệu cần giữ; chạy `npm run db:migrate` bằng operator local. Migration
có checksum và lịch sử; không sửa file migration đã áp dụng, không reset DB.
Sau đó `npm run verify:live` xác minh ba identity hạn chế. Buckets ảnh phải private;
`npm run storage:setup` là lệnh setup đã có. Không seed lại dữ liệu thật để demo.

- **Email xác minh:** Supabase Dashboard → Authentication: bật email/password,
  Confirm email, hạn token 86400 giây; cấu hình custom SMTP và sender đã xác minh.
  Site URL = HTTPS API origin; redirect allowlist gồm API `/auth/confirm`.
  Template Confirm signup dùng
  `<a href="{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}">Confirm email</a>`.
  Callback hiện trả JSON; xác minh xong quay lại frontend đăng nhập. Đây là hành vi
  API hiện có, không phải trang HTML thành công.
- **Email quyết định trường:** Render Free chặn SMTP 25/465/587. Đặt
  `MAIL_TRANSPORT=brevo`, `BREVO_API_KEY` (tạo ở Brevo **Settings → SMTP & API →
  API Keys & MCP**, có quyền gửi transactional email) và `BREVO_SENDER_EMAIL`
  (địa chỉ đã xác minh trong Brevo) trên Render. Có thể đặt thêm
  `BREVO_SENDER_NAME`; mặc định là `LostAndFound`. Deploy phiên bản backend có
  adapter HTTPS, tạo đề nghị test với hộp thư do nhóm kiểm soát, xét duyệt và
  kiểm tra Brevo Logs cùng hộp thư. Brevo chấp nhận yêu cầu gửi chưa đủ để xác
  nhận thư đã tới. Email xác minh tài khoản tiếp tục dùng cấu hình Supabase.
  [Giới hạn Render](https://render.com/docs/free) ·
  [Brevo Transactional API](https://developers.brevo.com/reference/send-transac-email).
- Nếu gửi quyết định lỗi, quyết định vẫn lưu; task retry qua API admin hoặc
  `npm run integration:retry`. Retry cần chạy chủ động, chưa có lịch worker.
- Giữ UC-01/13 Partial cho tới khi nhận được email trong hộp thư thật.

## 4. Tài khoản giảng viên và kiểm thử public

Chuẩn bị ít nhất hai tài khoản STUDENT khác nhau để kiểm thử chủ bài/claimant,
một ADMIN; dùng hộp thư trường thuộc domain đã duyệt do nhóm kiểm soát. Đăng ký
và xác minh bình thường; chỉ operator nâng role ADMIN theo README. Không tạo
tài khoản dùng email bịa hoặc đánh dấu verified để thay thế kiểm thử email.
Mật khẩu ngẫu nhiên và danh sách thông tin đăng nhập chỉ trao qua kênh riêng
được người dùng chỉ định; không đưa vào issue, PDF, screenshot hoặc Git.

Trước bàn giao Tester: kiểm tra HTTPS `/health`, `/ready`, catalog và CORS;
frontend gọi đúng API, login/logout, upload ảnh/signed URL, LOST 0 ảnh / FOUND
1 ảnh, Claim accept/contact đúng quyền, báo cáo/kiểm duyệt, và email thật.
Kiểm tra giới hạn rate-limit sau reverse proxy trong môi trường thật trước nghiệm
thu đăng nhập; không bật `trust proxy=true` tùy tiện. Dùng dữ liệu tổng hợp có
nhãn demo, không chạy các test reset CSDL lên project Supabase.

Ghi SHA chính xác của cả hai deployment, URL, thời điểm, kết quả từng workflow
và lỗi còn lại. Nếu khác SHA, chưa gọi đó là cùng release candidate. Chỉ tạo tag
khi nhóm chốt version. Bàn giao bằng chứng cho Tester (#80) trước system test và
Designer trước video (#81); chưa có xác nhận của hai vai trò ở bước chuẩn bị này.

## Checklist hiện tại

- [x] Đối chiếu topology: React/Vercel → Express/Render → Supabase; browser chỉ gọi API.
- [x] Chuẩn bị cấu hình hosting và hướng dẫn env/CORS/TLS/email không chứa bí mật.
- [x] Tạo project, deploy và ghi URL public; người dùng/Leader đã tạo hosting.
- [x] Đối chiếu dự án Storage từ ảnh live, checksum migration, quyền runtime và đăng nhập thật.
- [ ] Xác minh email, kết nối frontend/API và workflows public.
- [ ] Tạo tài khoản giảng viên, trao thông tin qua kênh riêng.
- [x] Viết PA5 4.1 bằng URL và bằng chứng hiện có, ghi rõ phần còn chờ.
- [ ] Ghi release candidate SHA và bàn giao Tester/Designer.

Tham khảo chính thức: [Render Blueprint](https://render.com/docs/blueprint-spec),
[health checks](https://render.com/docs/health-checks),
[Vite trên Vercel](https://vercel.com/docs/frameworks/frontend/vite).
