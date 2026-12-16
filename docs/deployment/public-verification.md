# Kiểm tra deployment public — 12/12/2026

- Frontend: https://lostandfound-henna-six.vercel.app
- API: https://lostandfound-45jc.onrender.com

Đã kiểm tra bằng HTTP và Chromium/Playwright, chỉ đọc, không tạo tài khoản
hoặc thay đổi dữ liệu:

| Kiểm tra | Kết quả |
| --- | --- |
| HTTPS frontend | 200 |
| API `/health` | 200, `status: ok` |
| API `/ready` | 200, `status: ready`; truy vấn DB của readiness thành công |
| `/categories` với Origin frontend | 200; CORS trả đúng origin Vercel |
| OPTIONS `/auth/login`, POST với content-type/authorization | 204; origin Vercel được cho phép |
| Trang chủ trong Chromium | Gọi đúng API Render: posts/campuses/universities/categories đều 200; không ghi nhận pageerror |
| Mở trực tiếp `/login` | Render được ô email/password; SPA deep link hoạt động |

Các kết quả trên xác minh kết nối ban đầu, không thay thế nghiệm thu đầy đủ.
Kiểm tra Admin và giới hạn kiểm thử được ghi ở phần bên dưới. Tài khoản
giảng viên chưa được xác nhận bàn giao.
Render hiển thị commit `bd11a30adb15cb97d5582c5354fe84409e3a2862` trong ảnh deploy.
Bundle entry của Vercel trùng từng byte với production build từ commit này khi
đặt đúng HTTPS API base. Chưa có SHA từ dashboard Vercel hoặc tag đã duyệt.

Kiểm tra chỉ đọc trên Supabase đối chiếu thành công checksum cả năm migration
001–005 và xác nhận `post-images`, `claim-evidence` đều private. `verify:live`
xác nhận ba kết nối runtime có quyền hạn chế. URL ảnh có chữ ký từ Render dùng
đúng origin dự án Supabase đã kiểm tra. Không chạy lại migration hoặc seed.

## Kiểm thử tài khoản thật

- Dùng email trường do người dùng kiểm soát; thông tin đăng nhập chỉ đọc từ
  `TEST_EMAIL`/`TEST_PASSWORD` trong `.env` local, không ghi vào báo cáo.
- Đăng ký qua giao diện production bằng Chromium: API trả **201**,
  `verification_required: true`, `email_status: SENT`; giao diện chuyển tới
  `/verify-email` đúng luồng.
- Người dùng nhận thư và mở liên kết. Supabase xác minh được tài khoản, nhưng
  điều hướng về `localhost:3000` nên trang kết thúc không tải. Luồng xác minh
  trên production còn lỗi điều hướng và cần kiểm tra lại bằng thư mới sau khi
  cập nhật URL Configuration và template Confirm signup.
- Đăng nhập thật trên Vercel thành công. Login và `/auth/me` trả 200, hồ sơ là
  `STUDENT` và đã xác minh.
- Đăng bài kiểm thử kèm một ảnh PNG qua giao diện thành công. API trả 201,
  bài ở trạng thái `ACTIVE`. Trình duyệt khách mở chi tiết và tải ảnh được.
  Phản hồi chi tiết public không chứa email liên hệ kiểm thử.
- Đã ẩn bài kiểm thử qua API chủ bài. API trả 200, chi tiết public sau đó trả 404.

## Quản lý bài trên deployment public

Dùng lại tài khoản STUDENT đã xác minh theo yêu cầu. Lần này bỏ qua đăng ký
mới và chưa xác minh lại đường dẫn trong thư sau khi đổi cấu hình SMTP.

| Kiểm tra | Kết quả |
| --- | --- |
| Đăng nhập lại | 200 |
| Tạo bài test kèm một PNG | 201, `ACTIVE` |
| Sửa tiêu đề và giữ ảnh qua form | 200, tiêu đề cập nhật |
| Tải ảnh sau khi sửa | Chi tiết vẫn có một ảnh, URL ảnh trả 200 `image/png` |
| Tự đánh dấu đã giải quyết qua hộp thoại | 200, chi tiết công khai và lịch sử chủ bài đều ghi `RESOLVED` |
| Đăng xuất | 200 |

Bài mang nhãn `[PA5 TEST]` còn hiển thị với trạng thái đã giải quyết theo quy
tắc hiện tại. Thao tác xóa của chủ bài chỉ áp dụng cho bài đang mở.

## Claim trên deployment public

Hai tài khoản Student riêng biệt đã xác minh đăng nhập thành công. Tạo một bài
LOST có nhãn `[PA5 TEST]` và nội dung tổng hợp. Người nhặt gửi Claim trên web,
API trả 201 và Claim ở trạng thái `PENDING`. Trước khi chấp nhận, hai API đọc
liên hệ đều trả 403. Chủ bài chấp nhận qua hộp thoại trên web, API trả 200.
Bài chuyển `RESOLVED` và Claim chuyển `ACCEPTED`. Hai bên đọc được đúng liên hệ
qua API (200), khách chưa đăng nhập bị từ chối (401). Không lưu giá trị liên hệ
trong bằng chứng. Bài có nhãn kiểm thử vẫn hiển thị ở trạng thái đã giải quyết.

## Admin trên deployment public

- Tài khoản demo đã được người dùng nâng lên Admin. Đăng nhập qua giao diện
  thành công, `/auth/me` xác nhận `ADMIN`, trang quản trị mở được và API hàng đợi
  kiểm duyệt trả 200. Tài khoản Student gọi cùng API bị từ chối với 403.
- Tạo danh mục `[PA5 TEST]` qua API trả 201 và danh mục có trong catalogue
  công khai. Sau khi Admin ẩn, catalogue công khai không còn mục đó. Danh sách
  Admin vẫn ghi mục đã ẩn.
- Gửi đề nghị thêm trường tổng hợp qua API công khai trả 201 (`PENDING`).
  Admin từ chối thành công và đọc lại được `REJECTED`. API ghi `email_status:
  FAILED` khi dùng email thử nghiệm `example.com`, nên lần chạy này xác minh
  quyết định vẫn được lưu khi gửi thư lỗi. Chưa xác minh thư tới hộp thư thật.
- Đã thêm adapter Brevo HTTPS cho Render Free. Bộ kiểm thử adapter xác nhận
  yêu cầu gửi và cách xử lý khi Brevo từ chối. Cần cấu hình key/sender trên
  Render và thử một yêu cầu mới với hộp thư nhóm sau khi deploy.
- Hàng đợi hiện rỗng. Chưa kiểm tra giữ/gỡ bài được báo cáo trên bản public.

## Bàn giao

Tester (#80) có thể dùng URL public ở trên để chạy các ca hệ thống. Nhóm cần
chốt tài khoản demo riêng để bàn giao giảng viên. Designer (#81) có thể dùng bằng chứng đăng nhập và
quản lý bài để chuẩn bị demo. Khi nhóm xác nhận tài khoản giảng viên và kênh
bàn giao riêng, ghi lại trạng thái đã bàn giao mà không đưa mật khẩu vào repo.
