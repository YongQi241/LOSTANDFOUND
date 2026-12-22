# PA5 · Kết quả kiểm thử TC-DEV

**DEV-20261218-03 · 18/18 ca đạt · 142/142 bước đạt · 0 Fail · 0 Blocked · 0 Not Run**

Developer phụ trách 18 ca từ kiểm tra đầu vào, phân quyền, trạng thái bài và Claim đến giao dịch đồng thời, hoàn tác, báo cáo và khóa tài khoản. Đây là bằng chứng chạy local để Tester đối chiếu với [checklist PA5](https://github.com/YongQi241/LOSTANDFOUND/blob/40b2582b69f91d341f3038a2b64e61c73a295884/docs/test/PA5-Test-Checklist.md#developer) và [nhật ký PA5](https://github.com/YongQi241/LOSTANDFOUND/blob/40b2582b69f91d341f3038a2b64e61c73a295884/docs/test/PA5-Test-Execution.md). Năm ca 04, 09, 13, 14 và 15 đến từ [PA4 mục 4.2](https://github.com/YongQi241/LOSTANDFOUND/blob/40b2582b69f91d341f3038a2b64e61c73a295884/pa/PA4/src_latex/sections/04.2-technical-test-specifications.tex). Checklist đánh dấu 13 ca còn lại là đề xuất.

## Kết quả sau khi sửa

| Ca | Bản trước · DEV-20261218-01 | Kiểm tra lại · DEV-20261218-03 |
| --- | --- | --- |
| [TC-DEV-09](#tc-dev-09) · 02, 06 | PATCH trả 404 cho cả hai tài khoản. | `PATCH /posts/:id` trả 403 cho người khác và 200 cho chủ bài. Chỉ tiêu đề thay đổi. Bài vẫn ACTIVE, Claim vẫn PENDING. Ảnh, liên hệ và thông báo được giữ nguyên. |
| [TC-DEV-15](#tc-dev-15) · 08, 10 | Hàng đợi Admin trong đặc tả trả 404. | `GET /admin/queue` và `GET /admin/moderation` cùng trả 200. Một mục duy nhất hiển thị lần lượt 3 và 4 người báo cáo. Chủ bài nhận đúng một thông báo. |
| [TC-DEV-13](#tc-dev-13), [TC-DEV-14](#tc-dev-14) | Hành vi Accept đạt trên `/decision`. Đường dẫn `/accept` của PA4 trả 404. | Kiểm tra trực tiếp `POST /claims/:id/accept` khi có lỗi trước COMMIT, lỗi ghi thông báo và hai thao tác đồng thời. Rollback giữ dữ liệu ban đầu. Khi xử lý đồng thời, một yêu cầu trả 200 và một yêu cầu trả 409. |

Xem [tài liệu API](api.md) để đối chiếu quyền truy cập và dữ liệu gửi lên. Lượt 01 đạt 16/18 ca. Lượt 02 sau khi sửa đạt 18/18 ca. Lượt 03 xác minh mã đã commit và tách riêng những bài kiểm thử nằm ngoài PR.

**Đối chiếu mục 3.2 của PA5** — [TC-DEV-12](#tc-dev-12) kiểm tra kết quả sau khi chấp nhận Claim và quyền xem liên hệ. [TC-DEV-13](#tc-dev-13) kiểm tra hai lỗi riêng, một lỗi xảy ra sau cập nhật và trước COMMIT, một lỗi xảy ra khi ghi thông báo. Xem [test tích hợp](../../tests/integration/api.test.js) và [kịch bản kiểm tra giao dịch](../../tests/pa5/tc-dev.test.js).

## Phiên chạy

- **Người chạy** — Codex chạy tự động cho Developer ngia280206 vào ngày 18/12/2026. Lượt TC-DEV từ 22:00:45 đến 22:00:56 giờ Việt Nam.
- **Phiên bản** — [Commit 6b6649f](https://github.com/YongQi241/LOSTANDFOUND/commit/6b6649f8c3defd47db23cb3ee02ab7f651fd0417). Đã chạy từ bản trích xuất riêng của commit này. Kết quả dưới đây thuộc lần chạy local.
- **Môi trường** — Windows build 26300, Node v24.18.1, PostgreSQL 19.0, Jest 30.5.2 và Supertest gọi trực tiếp ứng dụng Express. Mỗi ca nạp lại migration, seed và tài khoản mẫu. Cơ sở dữ liệu tạm chỉ nhận kết nối từ máy chạy test và đã được dọn sau khi chạy. Dùng kết nối riêng để đọc dữ liệu sau giao dịch.
- **Phạm vi** — Dùng PostgreSQL thật cho TC-DEV, mô phỏng Supabase Auth, Storage và gửi email. Tắt giới hạn tần suất cho test. Kiểm tra FR-09 qua dữ liệu thông báo trong ứng dụng. Hai lỗi 500 trong TC-DEV-13 do bộ test chủ động tạo trước COMMIT và khi ghi thông báo. Chưa triển khai hoặc kiểm tra bản sửa trên production.
- **Đối chiếu bổ sung** — Build và lint đạt. Bộ test backend đạt 218/218, gồm 171 unit và 47 integration. Độ bao phủ của các service đạt 98.96% câu lệnh và 99.26% nhánh. Lượt 02 trước đó có thêm một test dữ liệu hiệu năng chỉ có trên máy. Tám ca Chromium ở lượt 02 chạy trên cùng mã ứng dụng và đều đạt, gồm [form đăng ký](../../src/frontend/e2e/frontend.spec.ts#L133-L144), đăng và sửa bài, xử lý Claim, phân quyền và kiểm duyệt. FE tại `http://127.0.0.1:4173`, API dùng PGlite tại `http://127.0.0.1:3101`. Không cộng các lượt bổ sung vào 18 ca.
- **Tệp đối chiếu** — [Script Jest](../../tests/pa5/tc-dev.test.js), [cấu hình](../../tests/pa5/tc-dev.config.js), [script chạy local](../../tests/pa5/run-local.ps1), [kết quả từng bước và độ bao phủ](pa5-tc-dev.json), [trích đoạn log](../../artifacts/tc-dev-run.txt). Mã bài và PID trong báo cáo thuộc dữ liệu thử.

## Kết quả theo ca

| Mã | Nội dung | Ưu tiên | Bước đạt | Kết quả |
| --- | --- | --- | ---: | --- |
| [TC-DEV-01](#tc-dev-01) | Email và tên đăng ký | High | 7/7 | Pass |
| [TC-DEV-02](#tc-dev-02) | Biên mật khẩu | High | 6/6 | Pass |
| [TC-DEV-03](#tc-dev-03) | Dữ liệu bài đăng | High | 10/10 | Pass |
| [TC-DEV-04](#tc-dev-04) | LOST và FOUND không ảnh | High | 10/10 | Pass |
| [TC-DEV-05](#tc-dev-05) | Giới hạn số ảnh, kích thước và định dạng | High | 10/10 | Pass |
| [TC-DEV-06](#tc-dev-06) | Định dạng liên hệ và thời gian | High | 8/8 | Pass |
| [TC-DEV-07](#tc-dev-07) | Biên ngày của API tìm kiếm | Medium | 9/9 | Pass |
| [TC-DEV-08](#tc-dev-08) | Quyền tạo bài | High | 6/6 | Pass |
| [TC-DEV-09](#tc-dev-09) | Sửa và xóa bài của người khác | High | 7/7 | Pass |
| [TC-DEV-10](#tc-dev-10) | Tự Claim, trùng Claim và gửi lại | High | 6/6 | Pass |
| [TC-DEV-11](#tc-dev-11) | Hai lượt gửi Claim đồng thời | High | 6/6 | Pass |
| [TC-DEV-12](#tc-dev-12) | Tính nhất quán khi Accept | High | 7/7 | Pass |
| [TC-DEV-13](#tc-dev-13) | Rollback trước COMMIT | High | 10/10 | Pass |
| [TC-DEV-14](#tc-dev-14) | Hai quyết định Accept đồng thời | High | 8/8 | Pass |
| [TC-DEV-15](#tc-dev-15) | Báo cáo thứ ba, báo cáo trùng và người thứ tư | High | 11/11 | Pass |
| [TC-DEV-16](#tc-dev-16) | Giới hạn trên bài không ACTIVE | High | 8/8 | Pass |
| [TC-DEV-17](#tc-dev-17) | Khóa câu hỏi xác minh khi chờ Claim | High | 5/5 | Pass |
| [TC-DEV-18](#tc-dev-18) | Khóa Student có phiên chưa hết hạn | High | 8/8 | Pass |

## Chạy lại trên Windows

Dùng Node 24, PostgreSQL 19, các gói npm của backend và frontend cùng Chromium của Playwright. Chạy từ thư mục gốc. Script PowerShell tự tạo cụm PostgreSQL tạm và chỉ reset schema trong cụm này. Không cần điền thông tin Supabase. Lưu lại JSON của lượt cũ trước khi chạy lại vì Jest ghi đè `artifacts/tc-dev.json`.

```powershell
powershell.exe -NoProfile -File tests/pa5/run-local.ps1 -WithRegression
npm.cmd --prefix src/frontend run test -- --grep "registration, resend and verification|LOST zero-image publication|FOUND requires an image|moderation KEEP|owner accepts Claim|owner rejects Claim|student cannot enter admin|admin reviews a real reported case" --reporter=list --trace off
```

Nếu PostgreSQL ở vị trí khác, thêm `-PgBin` với đường dẫn thư mục bin vào lệnh đầu. Có thể đổi cổng tạm bằng `-Port`. Jest trả mã 1 khi còn ca Fail. Xem từng bước ở khóa `cases` trong JSON và đối chiếu bước 05 của TC-DEV-02 với log Playwright.

## Kết quả từng bước

### TC-DEV-01

**Email và tên đăng ký**

| Bước | Thao tác và mong đợi | Thực tế | Kết quả |
| --- | --- | --- | --- |
| 01 | Chuẩn bị trường có miền đã duyệt, email mới và tài khoản có sẵn. | Một miền hợp lệ, 9 hồ sơ ban đầu. | Pass |
| 02 | Gửi tên hợp lệ và email mới đúng miền → tạo đúng một tài khoản chờ xác minh. | 201, chờ xác minh, tăng Auth/hồ sơ/liên hệ 1/1/1 | Pass |
| 03 | Gửi tên trống → bị từ chối. | 422 VALIDATION_ERROR | Pass |
| 04 | Gửi tên chỉ có khoảng trắng → bị từ chối. | 422 VALIDATION_ERROR | Pass |
| 05 | Dùng miền ngoài danh sách đã duyệt → bị từ chối. | 422 SCHOOL_DOMAIN_NOT_APPROVED | Pass |
| 06 | Dùng email đã đăng ký → không tạo trùng. | 409 ALREADY_EXISTS | Pass |
| 07 | Đối chiếu số tài khoản sau từng trường hợp sai → không tăng. | Bước 3 tăng 0/0/0<br>Bước 4 tăng 0/0/0<br>Bước 5 tăng 0/0/0<br>Bước 6 tăng 0/0/0 | Pass |

### TC-DEV-02

**Biên mật khẩu**

| Bước | Thao tác và mong đợi | Thực tế | Kết quả |
| --- | --- | --- | --- |
| 01 | Dùng email mới riêng cho mỗi lượt, giữ các điều kiện mật khẩu khác hợp lệ. | 4 địa chỉ mới khác nhau. | Pass |
| 02 | Thử mật khẩu 7 ký tự, xác nhận khớp → bị từ chối. | 7 ký tự → 422 VALIDATION_ERROR | Pass |
| 03 | Thử 8 ký tự, xác nhận khớp → chấp nhận. | 8 ký tự → 201 | Pass |
| 04 | Thử 9 ký tự, xác nhận khớp → chấp nhận. | 9 ký tự → 201 | Pass |
| 05 | Thử mật khẩu hợp lệ nhưng xác nhận khác → bị chặn tại form. | Xác nhận khác → 422 VALIDATION_ERROR<br>Chromium hiển thị “Mật khẩu xác nhận không khớp.” trên form. | Pass |
| 06 | Đối chiếu dữ liệu → chỉ lượt hợp lệ tạo tài khoản. Không lưu mật khẩu vào bằng chứng. | Lượt 1 không tạo<br>Lượt 2 có hồ sơ<br>Lượt 3 có hồ sơ<br>Lượt 4 không tạo<br>Tăng 2/2/2 | Pass |

### TC-DEV-03

**Dữ liệu bài đăng**

| Bước | Thao tác và mong đợi | Thực tế | Kết quả |
| --- | --- | --- | --- |
| 01 | Gửi bài FOUND đầy đủ, một ảnh hợp lệ → tạo được bài đối chứng. | 201, bài/ảnh/liên hệ/tệp 1/1/1/1 | Pass |
| 02 | Thử loại ngoài LOST/FOUND → từ chối. | post_type → 422 VALIDATION_ERROR | Pass |
| 03 | Bỏ từng trường bắt buộc, mỗi lần một trường → báo đúng lỗi. | post_type → 422 VALIDATION_ERROR<br>title → 422 VALIDATION_ERROR<br>campus_id → 422 VALIDATION_ERROR<br>category_id → 422 VALIDATION_ERROR<br>incident_at → 422 VALIDATION_ERROR<br>contact → 422 VALIDATION_ERROR | Pass |
| 04 | Thử tiêu đề trống → từ chối. | title → 422 VALIDATION_ERROR | Pass |
| 05 | Thử tiêu đề dài hơn 200 ký tự → từ chối. | title → 422 VALIDATION_ERROR | Pass |
| 06 | Dùng cơ sở không tồn tại → từ chối. | campus_id → 422 RULE_VIOLATION | Pass |
| 07 | Dùng danh mục không tồn tại → từ chối. | category_id → 422 RULE_VIOLATION | Pass |
| 08 | Dùng danh mục bị ẩn → từ chối. | category_id → 422 RULE_VIOLATION | Pass |
| 09 | Bỏ câu hỏi xác minh của FOUND → từ chối. | verification_question → 422 FOUND_FIELDS | Pass |
| 10 | Đối chiếu sau các lượt lỗi → không sinh Post, ảnh hay liên hệ thừa. | 2/post_type = 1/1/1/1<br>3/post_type = 1/1/1/1<br>3/title = 1/1/1/1<br>3/campus_id = 1/1/1/1<br>3/category_id = 1/1/1/1<br>3/incident_at = 1/1/1/1<br>3/contact = 1/1/1/1<br>4/title = 1/1/1/1<br>5/title = 1/1/1/1<br>6/campus_id = 1/1/1/1<br>7/category_id = 1/1/1/1<br>8/category_id = 1/1/1/1<br>9/verification_question = 1/1/1/1 | Pass |

### TC-DEV-04

**LOST và FOUND không ảnh**

| Bước | Thao tác và mong đợi | Thực tế | Kết quả |
| --- | --- | --- | --- |
| 01 | Chuẩn bị chủ ACTIVE đã xác minh, cơ sở và danh mục hợp lệ, thời điểm hôm qua, liên hệ thử và hai tiêu đề riêng. | Chủ đủ quyền, cơ sở và danh mục hoạt động, sự việc hôm qua. | Pass |
| 02 | POST /posts với A là LOST không ảnh, không câu hỏi → thành công, ghi ID. | 201 · A b30b18fb-903b-4bb1-bfe3-d121ba728f4c | Pass |
| 03 | POST /posts với B là FOUND có câu hỏi nhưng 0 ảnh → lỗi ở trường ảnh. | 422 IMAGE_COUNT | Pass |
| 04 | Đọc DB bằng kết nối độc lập → A có một bài ACTIVE đúng chủ, 0 ảnh, một liên hệ đúng. | A ACTIVE, đúng chủ và liên hệ, không ảnh. | Pass |
| 05 | Tìm B trong DB → không sinh bài, ảnh hay liên hệ. | Bài/ảnh/liên hệ/tệp 1/0/1/0 | Pass |
| 06 | GET /posts theo tiêu đề → chỉ A xuất hiện. | Kết quả A/B 1/0 | Pass |
| 07 | GET /me/posts bằng chủ bài → có A, chưa có B. | Bài của tôi có 1 bài. | Pass |
| 08 | Gửi lại B với một JPG hợp lệ dưới 5 MB → thành công. | 201 · B cf94f417-2958-4f92-a180-ab52dcc368ce | Pass |
| 09 | Đọc sau commit → một FOUND ACTIVE, một ảnh và một liên hệ. | B ACTIVE, 1 JPG, đúng chủ và liên hệ. | Pass |
| 10 | Soát phản hồi tạo bài và danh sách → không lộ liên hệ. Dọn dữ liệu. | Đã kiểm tra 7 phản hồi, tách dữ liệu cho ca kế tiếp. | Pass |

### TC-DEV-05

**Giới hạn số ảnh, kích thước và định dạng**

| Bước | Thao tác và mong đợi | Thực tế | Kết quả |
| --- | --- | --- | --- |
| 01 | Dùng cùng bộ trường bài hợp lệ, chỉ thay đổi ảnh. | Ba JPEG giải mã giống nhau, chỉ khác số byte. | Pass |
| 02 | Thử một JPG thật → lưu được. | JPG → 201, lưu 1 ảnh | Pass |
| 03 | Thử một PNG thật → lưu được. | PNG → 201, lưu 1 ảnh | Pass |
| 04 | Thử 5 ảnh hợp lệ → lưu đủ 5. | 5 ảnh → 201, lưu 5 ảnh | Pass |
| 05 | Thử 6 ảnh → từ chối. | 6 ảnh → 422 TOO_MANY_IMAGES, lưu 0 ảnh | Pass |
| 06 | Thử ảnh ngay dưới 5 MB → chấp nhận. | 5242879 byte → 201, lưu 1 ảnh | Pass |
| 07 | Thử ảnh đúng 5 MB → chấp nhận. | 5242880 byte → 201, lưu 1 ảnh | Pass |
| 08 | Thử ảnh ngay trên 5 MB → từ chối. | 5242881 byte → 413 IMAGE_TOO_LARGE, lưu 0 ảnh | Pass |
| 09 | Thử file có đuôi JPG nhưng nội dung không phải ảnh hợp lệ → từ chối. | JPG giả → 422 IMAGE_FORMAT, lưu 0 ảnh | Pass |
| 10 | Đối chiếu sau mỗi lượt lỗi → không lưu bài hoặc ảnh thừa sau dọn dẹp. | 6 ảnh giữ nguyên<br>5242881 byte giữ nguyên<br>JPG giả giữ nguyên | Pass |

### TC-DEV-06

**Định dạng liên hệ và thời gian**

| Bước | Thao tác và mong đợi | Thực tế | Kết quả |
| --- | --- | --- | --- |
| 01 | Chốt thời gian máy chủ T trong bộ kiểm thử. | T = 2026-12-18T15:00:45.881Z | Pass |
| 02 | Gửi số điện thoại hợp lệ → được chấp nhận. | PHONE → 201 | Pass |
| 03 | Chỉ gửi số sai định dạng → bị từ chối. | PHONE → 422 VALIDATION_ERROR | Pass |
| 04 | Gửi email liên hệ hợp lệ → được chấp nhận. | EMAIL → 201 | Pass |
| 05 | Chỉ gửi email sai định dạng → bị từ chối. | EMAIL → 422 VALIDATION_ERROR | Pass |
| 06 | Gửi thời gian sự việc T − 1 giây → hợp lệ. | T -1s → 201 | Pass |
| 07 | Gửi đúng T → không bị xem là tương lai. | T 0s → 201 | Pass |
| 08 | Gửi T + 1 giây với đồng hồ thử cố định → bị từ chối. | T +1s → 422 FUTURE_INCIDENT | Pass |

### TC-DEV-07

**Biên ngày của API tìm kiếm**

| Bước | Thao tác và mong đợi | Thực tế | Kết quả |
| --- | --- | --- | --- |
| 01 | Dựng dữ liệu UTC+7 như F03, thêm bài được tạo sau ngày sự việc. | 6 mốc quanh 10–11/10/2026, UTC+7. | Pass |
| 02 | Gọi GET /posts lọc một ngày → bao gồm thời điểm đầu ngày. | Mốc #1 có | Pass |
| 03 | Đối chiếu giây cuối ngày kết thúc → được tính. | Mốc #2 có | Pass |
| 04 | Đối chiếu thời điểm ngay trước ngày bắt đầu → bị loại. | Mốc #0 bị loại | Pass |
| 05 | Đối chiếu 00:00 ngày kế tiếp → bị loại. | Mốc #3 bị loại | Pass |
| 06 | Lọc khoảng nhiều ngày → gồm cả ngày đầu và cuối. | Mốc được trả 1,2,3,4 | Pass |
| 07 | Đối chiếu bài đăng muộn → lọc theo incident_at. | Có 2 bài tạo sau ngày sự việc. | Pass |
| 08 | Thử ngày không hợp lệ → trả lỗi. | 422 VALIDATION_ERROR | Pass |
| 09 | Thử khoảng đảo ngày → trả lỗi. | 422 REVERSED_DATE_RANGE | Pass |

### TC-DEV-08

**Quyền tạo bài**

| Bước | Thao tác và mong đợi | Thực tế | Kết quả |
| --- | --- | --- | --- |
| 01 | Chuẩn bị dữ liệu bài hợp lệ và ghi số bài ban đầu. | Bài/ảnh/liên hệ/tệp ban đầu 0/0/0/0 | Pass |
| 02 | Guest gửi POST /posts → bị chặn. | 401 TOKEN_REQUIRED | Pass |
| 03 | Student chưa xác minh thử tạo bài → bị chặn. | 403 EMAIL_NOT_VERIFIED | Pass |
| 04 | Student bị khóa thử tạo bài → bị chặn. | 403 ACCOUNT_BANNED | Pass |
| 05 | Kiểm tra không có bài, liên hệ hoặc ảnh mới từ ba lượt trên. | guest 0/0/0/0<br>unverified 0/0/0/0<br>banned 0/0/0/0 | Pass |
| 06 | Dùng Student ACTIVE đã xác minh làm đối chứng → tạo được bài. | 201 | Pass |

### TC-DEV-09

**Sửa và xóa bài của người khác**

| Bước | Thao tác và mong đợi | Thực tế | Kết quả |
| --- | --- | --- | --- |
| 01 | Tạo FOUND ACTIVE của A, Claim PENDING của C, Student B không liên quan. Ghi trạng thái bài, ảnh, liên hệ, Claim và thông báo nếu bật. | FOUND ACTIVE, 1 PENDING, ảnh và liên hệ. Băm trạng thái d9870644fe5f | Pass |
| 02 | B gửi PATCH /posts/:id chỉ đổi tiêu đề → 403. | PATCH của B → 403 OWNER_REQUIRED (yêu cầu 403) | Pass |
| 03 | Đọc lại dữ liệu → bài ACTIVE, tiêu đề cũ, chủ, ảnh, liên hệ, Claim PENDING và thông báo nếu có đều giữ nguyên. | Sau PATCH giữ nguyên<br>Đối chứng PUT của B → 403 OWNER_REQUIRED, dữ liệu giữ nguyên | Pass |
| 04 | B gửi DELETE /posts/:id → 403. | DELETE của B → 403 FORBIDDEN | Pass |
| 05 | Đọc lại lần nữa → không thay đổi dữ liệu. | Sau DELETE giữ nguyên | Pass |
| 06 | A sửa tiêu đề cùng bài → lưu đúng tiêu đề mới, vẫn ACTIVE và Claim PENDING. | PATCH của A → 200, giữ nguyên dữ liệu khác ✓<br>Đối chứng PUT của A → 200, ACTIVE/PENDING | Pass |
| 07 | Che dữ liệu riêng trong minh chứng và khôi phục bài thử. | Khôi phục tiêu đề gốc. Chỉ ghi kết quả so sánh. | Pass |

### TC-DEV-10

**Tự Claim, trùng Claim và gửi lại**

| Bước | Thao tác và mong đợi | Thực tế | Kết quả |
| --- | --- | --- | --- |
| 01 | Chuẩn bị bài ACTIVE của A và Student B đủ điều kiện. | Bài mới ACTIVE. | Pass |
| 02 | A tự gửi Claim → không được phép. | 422 RULE_VIOLATION | Pass |
| 03 | B gửi hợp lệ → một PENDING. | 201, 1 PENDING. | Pass |
| 04 | B gửi lại cùng bài → bị từ chối, chỉ một PENDING. | 409 ALREADY_EXISTS, 1 Claim. | Pass |
| 05 | A từ chối Claim → trạng thái REJECTED, bài vẫn ACTIVE. | 200, REJECTED/ACTIVE. | Pass |
| 06 | B gửi mới → tạo PENDING khác ID, lịch sử REJECTED còn nguyên. | 201, ID khác, trạng thái PENDING/REJECTED | Pass |

### TC-DEV-11

**Hai lượt gửi Claim đồng thời**

| Bước | Thao tác và mong đợi | Thực tế | Kết quả |
| --- | --- | --- | --- |
| 01 | Dùng DB test có hai kết nối, bài ACTIVE và cùng một Student chưa có Claim. | Bài ACTIVE chưa có Claim. | Pass |
| 02 | Đồng bộ hai lần gửi Claim hợp lệ cho cùng bài và cùng người. | Hai transaction cùng tài khoản, giữ tại điểm đồng bộ trước ghi. | Pass |
| 03 | Xác minh hai request thực sự chồng lấn. | PID 51184/25300, số transaction cùng mở 2 | Pass |
| 04 | Đối chiếu hai phản hồi → chỉ một lượt tạo thành công. | 201 và 409 ALREADY_EXISTS | Pass |
| 05 | Đọc DB độc lập → đúng một Claim PENDING cho cặp Student/Post. | 1 Claim PENDING | Pass |
| 06 | Gỡ đồng bộ và khôi phục dữ liệu. | Đã gỡ điểm đồng bộ, tạo CSDL mẫu mới cho ca sau. | Pass |

### TC-DEV-12

**Tính nhất quán khi Accept**

| Bước | Thao tác và mong đợi | Thực tế | Kết quả |
| --- | --- | --- | --- |
| 01 | Chuẩn bị bài ACTIVE có ít nhất hai Claim PENDING của hai tài khoản khác nhau. | ACTIVE/PENDING/PENDING | Pass |
| 02 | Chủ bài Accept A → thành công. | 200 | Pass |
| 03 | Đọc sau commit bằng kết nối khác → bài RESOLVED. | RESOLVED/ACCEPTED/REJECTED | Pass |
| 04 | Kiểm tra A là Claim ACCEPTED duy nhất. | A là Claim được nhận duy nhất. | Pass |
| 05 | Kiểm tra toàn bộ PENDING còn lại chuyển REJECTED. | B bị từ chối, hết PENDING. | Pass |
| 06 | Đối chiếu quyền liên hệ → chỉ các bên hợp lệ truy cập được liên hệ đối phương. | owner claims → 200<br>claimant posts → 200<br>owner claims → 403<br>second posts → 403<br>reporter1 posts → 403<br>admin posts → 403<br>guest posts → 401 | Pass |
| 07 | Nếu bật FR-09, đối chiếu từng thông báo quyết định, không gửi trùng. | FR-09 có 2 quyết định, đối chiếu theo người nhận và Claim. | Pass |

### TC-DEV-13

**Rollback trước COMMIT**

| Bước | Thao tác và mong đợi | Thực tế | Kết quả |
| --- | --- | --- | --- |
| 01 | Chỉ thực hiện ở local với Developer. Tạo FOUND ACTIVE có C-A và C-B PENDING. Lưu trạng thái, mốc quyết định và thông báo nếu có. | ACTIVE/PENDING/PENDING, băm b9977a62aad3 | Pass |
| 02 | Dùng điểm thử của transaction để mô phỏng lỗi DB sau cập nhật Post/Claim thật, trước COMMIT trên cùng kết nối, độc lập FR-09. | PID ghi/đọc 49860/10148, SQLSTATE 22012 | Pass |
| 03 | Chủ bài Accept C-A → xác nhận điểm thử được gọi đúng lúc. | Trước COMMIT ở kết nối ghi RESOLVED, nhận/từ chối 1/1. Kết nối đọc ACTIVE/PENDING/PENDING | Pass |
| 04 | Đối chiếu lỗi có kiểm soát → không lộ stack trace, SQL hay liên hệ. | 500 INTERNAL_ERROR, kiểm tra nội dung lỗi đã ẩn chi tiết. | Pass |
| 05 | Sau khi request kết thúc, đọc qua kết nối khác → Post vẫn ACTIVE. | ACTIVE/PENDING/PENDING | Pass |
| 06 | Đối chiếu C-A và C-B → cả hai vẫn PENDING, mốc quyết định không đổi. | Băm sau rollback b9977a62aad3, quyết định 0 | Pass |
| 07 | C-A thử đọc liên hệ chủ → 403. | 403 FORBIDDEN | Pass |
| 08 | Gỡ điểm gây lỗi rồi thử Accept C-A lại → C-A ACCEPTED, C-B REJECTED, Post RESOLVED. | Thử lại 200 RESOLVED/ACCEPTED/REJECTED | Pass |
| 09 | Nếu ghi thông báo trong cùng transaction, dùng dữ liệu riêng thử lỗi ở bước đó → rollback không lưu thông báo, retry không tạo trùng. | Lỗi ở thông báo 500 INTERNAL_ERROR, ACTIVE/PENDING/PENDING, quyết định 0<br>Thử lại 200, quyết định 2 | Pass |
| 10 | Luôn gỡ điểm thử kể cả khi thất bại. Lưu đối chiếu trước/sau và đặt lại dữ liệu. | Đã gỡ cả hai điểm chèn lỗi. | Pass |

### TC-DEV-14

**Hai quyết định Accept đồng thời**

| Bước | Thao tác và mong đợi | Thực tế | Kết quả |
| --- | --- | --- | --- |
| 01 | Chuẩn bị FOUND ACTIVE có A và B PENDING, hai kết nối PostgreSQL, trạng thái và số thông báo nếu bật. | ACTIVE/PENDING/PENDING, 0 thông báo quyết định. | Pass |
| 02 | Chủ bài gửi đồng thời Accept A và B. Đồng bộ trước khi lấy khóa trong bộ test local. | Hai lượt vào transaction trước khi lấy khóa. | Pass |
| 03 | Xác nhận hai kết nối riêng và hai thao tác chồng lấn. | PID 51248/78296, số transaction cùng mở 2 | Pass |
| 04 | Chờ cả hai kết thúc → đúng một thành công và một 409. | A/B → 200/409 STATE_CONFLICT | Pass |
| 05 | Đọc DB độc lập → bài RESOLVED, Claim thành công là ACCEPTED duy nhất, Claim kia REJECTED, không còn PENDING. | RESOLVED/ACCEPTED/REJECTED | Pass |
| 06 | Nếu FR-09 bật, kiểm tra đúng hai thông báo mới, mỗi Claimant nhận một quyết định. | Số quyết định 2, kiểm tra người nhận và trạng thái. | Pass |
| 07 | Gửi lại Accept cho Claim thua → 409, không đổi trạng thái hoặc số thông báo. | Thử lại lượt thua → 409 STATE_CONFLICT, dữ liệu giữ nguyên | Pass |
| 08 | Gỡ điểm đồng bộ và khôi phục dữ liệu. | Đã gỡ điểm đồng bộ. Tách dữ liệu cho ca sau. | Pass |

### TC-DEV-15

**Báo cáo thứ ba, báo cáo trùng và người thứ tư**

| Bước | Thao tác và mong đợi | Thực tế | Kết quả |
| --- | --- | --- | --- |
| 01 | Chuẩn bị bài ACTIVE không có báo cáo, bốn Student đã xác minh khác chủ và Admin. Chưa xử lý hàng đợi trong lúc thử. | 4 người báo cáo, 0 lượt, 0 thông báo. | Pass |
| 02 | R1 báo SPAM → một người PENDING, bài ACTIVE. | 201, PENDING/người 1/1, ACTIVE, trước đó — | Pass |
| 03 | R2 báo SPAM → hai người PENDING, bài ACTIVE. | 201, PENDING/người 2/2, ACTIVE, trước đó — | Pass |
| 04 | R1 báo lại → bị từ chối, vẫn hai người và bài còn tìm được. | 409 ALREADY_EXISTS, PENDING/người 2/2, ACTIVE, trước đó —<br>Còn tìm thấy bài. | Pass |
| 05 | R3 báo SPAM → ba người PENDING, bài REPORTED, previous_status = ACTIVE. | 201, PENDING/người 3/3, REPORTED, trước đó ACTIVE | Pass |
| 06 | Nếu FR-09 bật, chủ bài nhận đúng một POST_REPORTED. | POST_REPORTED cho chủ 1 | Pass |
| 07 | Tìm tiêu đề qua GET /posts → không thấy bài. | Kết quả công khai 0 | Pass |
| 08 | Admin mở GET /admin/queue → một mục đúng ID với ba người báo cáo. | /admin/queue → 200, số mục 1, người báo cáo 3<br>/admin/moderation → 200, số mục 1, người báo cáo 3 | Pass |
| 09 | R4 gửi báo cáo → đối chiếu số người PENDING và xác nhận trạng thái vẫn REPORTED, previous_status vẫn ACTIVE. | 201, PENDING/người 4/4, REPORTED, trước đó ACTIVE | Pass |
| 10 | Kiểm tra hàng đợi vẫn một mục và không có thông báo ngưỡng trùng nếu FR-09 bật. | /admin/queue → 200, số mục 1, người báo cáo 4<br>/admin/moderation → 200, số mục 1, người báo cáo 4<br>POST_REPORTED cho chủ sau R4 1 | Pass |
| 11 | Lưu các mốc đếm, tạo lại dữ liệu trước lần chạy tiếp. | Đã ghi từng mốc. Mỗi lượt chạy khởi tạo mẫu mới. | Pass |

### TC-DEV-16

**Giới hạn trên bài không ACTIVE**

| Bước | Thao tác và mong đợi | Thực tế | Kết quả |
| --- | --- | --- | --- |
| 01 | Chuẩn bị bản độc lập cho từng trạng thái, chủ bài và Student khác đã xác minh. | RESOLVED/REPORTED/CLOSED | Pass |
| 02 | Chủ thử sửa RESOLVED → bị chặn. | RESOLVED PUT → 409 POST_NOT_ACTIVE | Pass |
| 03 | Student khác gửi Claim cho RESOLVED → bị chặn. | RESOLVED Claim → 409 POST_NOT_ACTIVE | Pass |
| 04 | Chủ thử sửa REPORTED → bị chặn. | REPORTED PUT → 409 POST_NOT_ACTIVE | Pass |
| 05 | Student khác gửi Claim cho REPORTED → bị chặn. | REPORTED Claim → 404 NOT_FOUND | Pass |
| 06 | Chủ thử sửa CLOSED → bị chặn. | CLOSED PUT → 409 POST_NOT_ACTIVE | Pass |
| 07 | Student khác gửi Claim cho CLOSED → bị chặn. | CLOSED Claim → 404 NOT_FOUND | Pass |
| 08 | Đọc lại từng bài và danh sách Claim → dữ liệu cũ nguyên vẹn, không sinh Claim mới. | RESOLVED giữ nguyên<br>REPORTED giữ nguyên<br>CLOSED giữ nguyên | Pass |

### TC-DEV-17

**Khóa câu hỏi xác minh khi chờ Claim**

| Bước | Thao tác và mong đợi | Thực tế | Kết quả |
| --- | --- | --- | --- |
| 01 | Tạo FOUND ACTIVE chưa có Claim. Chủ bài sửa câu hỏi → xác nhận sửa được. | 200 | Pass |
| 02 | Student khác gửi Claim hợp lệ → PENDING. | 201 PENDING | Pass |
| 03 | Chủ bài thử thay câu hỏi → bị từ chối. | 422 RULE_VIOLATION | Pass |
| 04 | Đọc lại → câu hỏi, bằng chứng và trạng thái Claim giữ nguyên. | Bài, ảnh, liên hệ và Claim giữ nguyên | Pass |
| 05 | Chủ bài chỉ sửa tiêu đề → lưu được, câu hỏi không đổi. | 200, giữ câu hỏi và dữ liệu Claim. | Pass |

### TC-DEV-18

**Khóa Student có phiên chưa hết hạn**

| Bước | Thao tác và mong đợi | Thực tế | Kết quả |
| --- | --- | --- | --- |
| 01 | Chuẩn bị Student có phiên còn hiệu lực và nhiều Claim PENDING đã gửi. | Phiên còn hạn, 2 PENDING. | Pass |
| 02 | Dùng phiên gọi API bảo vệ trước khi khóa → được phép. | 200 | Pass |
| 03 | Admin khóa Student thử kèm lý do hợp lệ. | 200 | Pass |
| 04 | Dùng lại phiên cũ trước khi hết hạn → bị chặn. | 403 ACCOUNT_BANNED, cùng phiên còn hạn. | Pass |
| 05 | Thử gửi Claim mới → không tạo Claim. | 403 ACCOUNT_BANNED | Pass |
| 06 | Đọc DB độc lập → mọi Claim PENDING đã gửi bởi người bị khóa đều CANCELLED. | CANCELLED/CANCELLED | Pass |
| 07 | Đối chiếu Claim của Student khác trên bài độc lập → không đổi. | Bài và Claim độc lập giữ nguyên | Pass |
| 08 | Khôi phục tài khoản thử và thu hồi phiên. | Khôi phục hồ sơ thử, phiên hoạt động 0, token cũ → 401 INVALID_SESSION | Pass |
