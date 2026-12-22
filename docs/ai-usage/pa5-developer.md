# PA5 · Nhật ký sử dụng AI của Developer

**Nguyễn Gia · 24127357 · `ngia280206`**

OpenAI Codex · Cập nhật ngày 22/12/2026

Các lần sử dụng AI dưới đây phục vụ [mục 7 của báo cáo PA5](../../pa/PA5/src_latex/sections/07-ai-usage-log.tex) theo [phân công #82](https://github.com/YongQi241/LOSTANDFOUND/issues/82). Codex hỗ trợ phân tích yêu cầu, viết mã, chạy kiểm thử và soạn tài liệu.

| # | Thành viên | Công cụ | Công việc và mục đích | Cách kiểm chứng và điều chỉnh |
| --- | --- | --- | --- | --- |
| 1 | Nguyễn Gia | Codex | [Backend #76][be] · Đối chiếu quy tắc BA, viết migration PostgreSQL, API Express, tích hợp Supabase và cấu hình CI. | Điều chỉnh cách xác định email từ Supabase Auth và phân quyền các kết nối database. [Lần kiểm tra backend](../backend/verification.md) đạt 161 test đơn vị và 38 test tích hợp, SQL và đồng thời trên PostgreSQL 16. |
| 2 | Nguyễn Gia | Codex | [FR-09](../backend/fr09-decision.md) · Sau khi Developer xác nhận sử dụng thông báo, bổ sung hộp thư, số chưa đọc và thao tác đánh dấu đã đọc. | [Test tích hợp](../../tests/integration/notifications.test.js) xác nhận chỉ người nhận được đánh dấu đã đọc và thao tác lặp lại giữ nguyên thời điểm đọc. Bổ sung test để xác minh giao dịch hoàn tác khi ghi thông báo thất bại. |
| 3 | Nguyễn Gia | Codex | [Frontend #77][fe] · Dùng thiết kế PA3 và hợp đồng API để triển khai các màn hình React/Vite, tích hợp API và viết test trình duyệt. | Sửa cách tạo dữ liệu giả lập Auth trong bộ test để giữ nguyên quyền hạn của ứng dụng. [Lần kiểm tra frontend](../frontend/verification.md) đạt 31 ca Chromium, build và lint đều đạt. |
| 4 | Nguyễn Gia | Codex | [Triển khai #79][deploy] · Hướng dẫn cấu hình Vercel, Render, Supabase, phân tích lỗi build và khởi động, kiểm tra kết nối giữa các dịch vụ. | **Đã triển khai công khai.** Sau khi chỉnh lệnh build và biến môi trường, trang chủ trên Vercel gọi đúng API Render. `/health` và `/ready` trả 200, truy vấn Supabase thành công và CORS cho phép đúng tên miền frontend. |
| 5 | Nguyễn Gia | Codex | [Kiểm tra bản online][online] · Kiểm thử đăng nhập, đăng và sửa bài có ảnh, xử lý Claim và kiểm tra quyền Admin bằng tài khoản thật. | Đối chiếu giao diện với HTTP. Hai bên nhận 403 khi xem liên hệ trước khi duyệt Claim và 200 sau khi duyệt. Hàng đợi kiểm duyệt trả 200 cho Admin và 403 cho sinh viên. |
| 6 | Nguyễn Gia | Codex | [Email #79][mail] · Phân tích lỗi chuyển hướng xác minh về localhost và lỗi gửi thư. Bổ sung Brevo qua HTTPS cho email quyết định trường trên Render. | Kiểm tra adapter khi Brevo nhận hoặc từ chối yêu cầu. Developer đã nhận thư thử trong hộp thư. Cần thử lại liên kết xác minh đăng ký bằng tài khoản mới sau khi đổi cấu hình. |
| 7 | Nguyễn Gia | Codex | [Sửa bài #91, TC-02][edit] · Tìm nguyên nhân trường liên hệ bị trống khi chủ bài mở biểu mẫu chỉnh sửa. | Thêm API lấy dữ liệu sửa bài dành riêng cho chủ bài. [Test trình duyệt][edit-test] kiểm tra giá trị liên hệ trước và sau khi sửa, chặn lưu khi tải lỗi và cho phép thử lại. |
| 8 | Nguyễn Gia | Codex | [Quản lý tài khoản #91, TC-01][admin] · Theo yêu cầu được làm rõ, bổ sung tìm và khóa sinh viên, thu hồi phiên và xử lý Claim đang chờ. | Giữ lịch sử các quyết định đã hoàn tất, kiểm tra quyền đọc liên hệ và thông báo hủy Claim. Bản sửa đạt 169 test đơn vị, 45 test tích hợp và 40 ca Chromium trên local. |
| 9 | Nguyễn Gia | Codex | [Trang chủ][home] và [Việt hóa][vi] · Giảm số lần gọi API, lấy ảnh bìa theo lô và dịch tên danh mục, bộ lọc, thông báo trên giao diện. | Với 11 bài và 4 ảnh trên local, số yêu cầu API giảm từ 15 xuống 3. Giữ ID gốc khi lọc và tên lưu trong database khi ẩn danh mục. Kiểm tra lại trên Chromium và ở chiều rộng 360 px. |
| 10 | Nguyễn Gia | Codex | [TC-DEV #99][dev] · Viết và chạy các ca kiểm thử API theo PA4, gồm phân quyền, giao dịch đồng thời và hoàn tác. | Lần đầu đạt 16/18 ca. Sửa các đường dẫn cập nhật bài, chấp nhận Claim và hàng đợi Admin. [Lần chạy xác nhận](../backend/pa5-tc-dev.md) đạt 18/18 ca với 142/142 bước trên PostgreSQL tạm. |
| 11 | Nguyễn Gia | Codex | [Dữ liệu tìm kiếm](../test/PA5-Test-Checklist.md) · Viết script tạo bộ 1.000 bài mẫu để thử tìm kiếm trong 90 ngày với 20 từ khóa. | Test trên PGlite đạt với 900 bài công khai, 100 bài ẩn, 500 ảnh và 250 bài ở mỗi cơ sở. Script từ chối dọn lô đã bị sửa. Script và test hiện chỉ có trên máy Developer. |
| 12 | Nguyễn Gia | Codex | [TC-NF-02][perf] · Phân tích thời gian chờ khi tìm kiếm. Cho các lượt tìm giống nhau dùng chung truy vấn đang chạy và tái sử dụng link ảnh bìa còn hạn. | Chạy lại k6 với 100 người dùng ảo trong 5 phút. P95 của truy vấn cố định “bút” là 291,31 ms trên 26.137 lượt, lỗi HTTP 0%. [Lần đo của Tester][before] là 2,37 giây. [Lần đo sau sửa](../backend/pa5-nf02-retest.md) dùng API local kết nối Supabase. |
| 13 | Nguyễn Gia | Codex | [Tài liệu PA5][report] · Soạn phần kỹ thuật về cấu trúc mã, kiểm thử, môi trường triển khai và tổng hợp nhật ký AI. | Đối chiếu báo cáo với PR, kết quả test và biên bản triển khai. Tách số liệu theo từng phiên chạy, phân biệt kiểm thử local với kiểm tra online và ghi rõ phần xác minh email còn thiếu. |

## Phạm vi kiểm chứng

- **Bản online đã triển khai** gồm [frontend trên Vercel](https://lostandfound-henna-six.vercel.app) và [API trên Render](https://lostandfound-45jc.onrender.com/health) kết nối Supabase. [Biên bản triển khai][online] ghi nhận kết quả kiểm tra của phiên bản tại thời điểm đó.
- **Kết quả hiệu năng** phụ thuộc vào kịch bản và môi trường đo. Với 20 từ khóa khác nhau, P95 ở đợt đầu có lúc đạt 1.994,67 ms. Kết quả 291,31 ms áp dụng cho truy vấn cố định của TC-NF-02.
- **Phân công triển khai** · Leader kết nối repo với Vercel. Developer cấu hình Render, Supabase và Brevo, kiểm tra tích hợp và xác nhận thư trong hộp thư. Codex hỗ trợ đọc log, sửa mã và chạy kiểm thử tự động.

[be]: https://github.com/YongQi241/LOSTANDFOUND/pull/87
[fe]: https://github.com/YongQi241/LOSTANDFOUND/pull/88
[deploy]: https://github.com/YongQi241/LOSTANDFOUND/pull/90
[online]: ../deployment/public-verification.md
[mail]: https://github.com/YongQi241/LOSTANDFOUND/commit/73645d2f9dfc0b603e05c70a6f42f4ac9c381fd4
[edit]: https://github.com/YongQi241/LOSTANDFOUND/pull/92
[edit-test]: https://github.com/YongQi241/LOSTANDFOUND/blob/36b1851b63dbbb1c150ee6407b8a97f3804e2b74/src/frontend/e2e/frontend.spec.ts#L165-L171
[admin]: https://github.com/YongQi241/LOSTANDFOUND/pull/97
[home]: https://github.com/YongQi241/LOSTANDFOUND/pull/93
[vi]: https://github.com/YongQi241/LOSTANDFOUND/pull/94
[dev]: https://github.com/YongQi241/LOSTANDFOUND/pull/101
[perf]: https://github.com/YongQi241/LOSTANDFOUND/pull/103
[before]: ../test/evidence/TC-NF-02/result.md
[report]: ../../pa/PA5/src_latex/sections/
