# Issue #91 · Đối chiếu quyền Admin trong TC-01

**Kết luận ngày 14/12/2026.** Cần BA và Designer thống nhất việc hiển thị email định danh trên màn hình kiểm duyệt. Quyền xem liên hệ riêng vẫn theo quy tắc Claim. Chức năng khóa tài khoản có sẵn trong hàng đợi. Chưa có đặc tả cho thao tác xóa tài khoản.

Đối chiếu [phản ánh của Tester](https://github.com/YongQi241/LOSTANDFOUND/issues/80#issuecomment-7676828529) trong [#91](https://github.com/YongQi241/LOSTANDFOUND/issues/91) với tài liệu và mã nguồn trên [main tại d8c7026](https://github.com/YongQi241/LOSTANDFOUND/tree/d8c7026133e7946432a96264ebea5b3cfc59fee9). Phần TC-01 giữ nguyên quyền truy cập của Admin.

## 1. Email định danh và thông tin liên hệ

| Dữ liệu | Đặc tả và hiện trạng | Đề nghị xử lý |
| --- | --- | --- |
| Email trường dùng để đăng ký | [PA3, SCR-12, mục 3](../../pa/PA3/src_latex/sections/06-user-interface-and-user-experience-design/06-user-interface-and-user-experience-design.tex#L195-L210) ghi “email chủ bài”. [PA3, ModerationService.readCase](../../pa/PA3/src_latex/sections/04-object-oriented-design/04.3-class-specifications.tex#L142-L143) loại thông tin liên hệ cá nhân khỏi kết quả kiểm duyệt. [API hiện tại](../../src/backend/services/moderation.js#L16-L24) chỉ trả ID và họ tên chủ bài. Giao diện hiển thị họ tên. | **Cần xác nhận.** SCR-12 chưa phân biệt email định danh với email liên hệ. Giữ nguyên dữ liệu hiện có trong khi chờ quyết định. |
| Số điện thoại hoặc email mà chủ bài nhập khi đăng | [Quy tắc BA số 3](PA4-BA-functional-rules-handoff.md#L27-L35) và [PA4, R6 và R8](../../pa/PA4/src_latex/sections/05-traceability.tex#L171-L181) quy định Admin không có quyền mặc định xem liên hệ giữa hai bên. | **Đúng yêu cầu** khi Admin không tham gia Claim bị từ chối truy cập liên hệ. Không mở rộng quyền này để hiển thị email định danh. |

**Câu hỏi cho BA và Designer:** Khi Admin xem chi tiết một bài bị báo cáo, chỉ cần họ tên và ID hay cần thêm email trường của chủ bài? Nếu cần email, đề nghị xác định có che một phần địa chỉ hay không và cập nhật đồng bộ SCR-12, đặc tả API và tiêu chí nghiệm thu.

## 2. Xóa và khóa tài khoản

- **Xóa tài khoản.** [FR-07](../../pa/PA2/src_latex/sections/05-requirements/5.1-functional-requirements.tex#L34-L36) quy định xóa nội dung vi phạm và khóa tài khoản. [AC-F05-01 và AC-F05-03](../../pa/PA2/src_latex/sections/05-requirements/5.4-acceptance-criteria.tex#L63-L65) nhắc đến quản lý tài khoản và mô tả thao tác khóa. [UC-10](../../pa/PA2/src_latex/sections/07-use-case-specifications/7.10-use-case-uc-10.tex#L14-L18) quy định giữ bài, gỡ bài và khóa tài khoản. Chưa có tiêu chí xóa tài khoản người dùng. Nếu cần bổ sung, đề nghị BA xác định phạm vi và cách xử lý bài đăng, Claim và lịch sử kiểm duyệt.
- **Khóa tài khoản.** Admin có thể chọn [Khóa tài khoản chủ bài](../../src/frontend/src/pages/Admin.tsx#L20-L26) trong chi tiết kiểm duyệt. Thao tác yêu cầu lý do và xác nhận. Hệ thống từ chối khóa một Admin khác. [Quy tắc BA số 4](PA4-BA-functional-rules-handoff.md#L36-L43) đặt ngưỡng vào hàng đợi là ba người báo cáo khác nhau.

## 3. Cách kiểm tra lại quyền khóa

Trong bản PA4 của repo, [TC-F01 bước 7](../../pa/PA4/src_latex/sections/04-test-cases.tex#L121-L132) kiểm tra liên kết xác minh và lỗi SMTP. Ca tương ứng với khóa tài khoản là [TC-F07 bước 5](../../pa/PA4/src_latex/sections/04-test-cases.tex#L292-L300). Nếu bộ test PA5 dùng mã khác, đề nghị Tester ghi kèm tên ca khi báo kết quả.

1. Dùng bài thử của Student và ba tài khoản khác nhau báo cáo bài đó. Giữ một phiên đăng nhập của chủ bài.
2. Đăng nhập Admin, chọn **Quản trị → Kiểm duyệt → bài bị báo cáo → Khóa tài khoản chủ bài**.
3. Để trống lý do và xác nhận. Hệ thống phải yêu cầu nhập lý do. Sau đó nhập lý do và xác nhận lại trên tài khoản thử nghiệm.
4. Kiểm tra phiên cũ của chủ bài mất quyền truy cập. Đối chiếu trạng thái tài khoản, bài đang mở, Claim đang chờ và nhật ký theo TC-F07.

**Bằng chứng local.** [Ca Chromium](../../src/frontend/e2e/frontend.spec.ts#L143-L154) đã kiểm tra nút khóa, lý do bắt buộc và phiên cũ bị từ chối. [Ca API](../../tests/integration/api.test.js#L241-L247) đã kiểm tra hiệu lực khóa và việc từ chối khóa Admin. Các ca này đạt trên dữ liệu giả lập PGlite. Chưa xác nhận lại thao tác khóa trên bản public. Nếu lỗi còn xảy ra, đề nghị ghi phiên bản triển khai, số người báo cáo, vai trò chủ bài và mã HTTP, đồng thời che dữ liệu cá nhân.
