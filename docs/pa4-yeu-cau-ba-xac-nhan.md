# PA4 · Tiến độ phần Developer và các điểm chờ BA chốt

**Cập nhật ngày 01/12/2026**

**Phụ trách:** Nguyễn Gia (ngia280206)

**Phạm vi:** Mục 2.2, 2.5, 3.1 và đóng góp kỹ thuật vào 4.1–4.2.

## Các mục đã làm

| Mục | Nội dung đã thực hiện | Trạng thái |
|---|---|---|
| 2.2 — Test Levels | Bốn cấp Unit, Integration, System và Acceptance; đối tượng, cách thực hiện, công cụ và vai trò phụ trách. | Hoàn thành |
| 2.5 — Test Environment and Test Data | Môi trường local/staging, CSDL, thiết bị, tài khoản, dữ liệu giả lập và cách tái lập. | Hoàn thành |
| 3.1 — Equivalence Partitions and Boundary Values | Phân vùng/giá trị biên cho trường bắt buộc, email, liên hệ, ảnh, ngày và số người báo cáo. Đã áp dụng quy tắc ảnh của BA theo loại bài. | Còn biên ngày chờ BA |
| 4.1 — List of Test Cases | 18 ca TC-DEV-01 đến TC-DEV-18, có yêu cầu/use case, kỹ thuật, ưu tiên và khả năng tự động hóa. Đã cập nhật TC-DEV-04/05 theo BA. | Còn phần biên ngày của TC-DEV-07 chờ BA |
| 4.2 — Test Case Specifications | Năm đặc tả TC-DEV-04, 09, 13, 14, 15 có điều kiện trước, dữ liệu, bước thực hiện, kết quả mong đợi và điều kiện sau. | Đã soạn đủ theo các quy tắc được bàn giao |

Các file nguồn đã được tách riêng và nạp vào báo cáo. Quy tắc được đối chiếu với PA2/PA3 và bản bàn giao BA. AI Usage Log và minh chứng commit đã được cập nhật. Kết quả thực thi các ca thuộc PA5.

[Mục 2.2](../pa/PA4/src_latex/sections/02.2-test-levels.tex) · [Mục 2.5](../pa/PA4/src_latex/sections/02.5-test-environment-and-data.tex) · [Mục 3.1](../pa/PA4/src_latex/sections/03.1-equivalence-partitions-and-boundary-values.tex) · [Mục 4.1](../pa/PA4/src_latex/sections/04.1-technical-test-entries.tex) · [Mục 4.2](../pa/PA4/src_latex/sections/04.2-technical-test-specifications.tex)

## Điểm BA đã có quyết định

BA quy định **LOST được có 0–5 ảnh, FOUND bắt buộc 1–5 ảnh**. Ảnh phải là JPG/PNG, tối đa 5 MB mỗi ảnh. Quy tắc này đã được áp dụng vào bảng 3.1, TC-DEV-04 và TC-DEV-05. TC-DEV-04 đã có kết quả mong đợi cho cả hai loại bài và bước đối chứng FOUND với một ảnh hợp lệ.

Nguồn là mục 2 của bản bàn giao BA, commit 6ec3b26 đã merge qua 8b293c6. [Bản bàn giao BA](test/PA4-BA-functional-rules-handoff.md)

## Điểm còn chờ BA/P4-02 chốt

Bản bàn giao chưa làm rõ quy tắc bộ lọc ngày. Đề nghị BA xác nhận:

- Khoảng ngày lọc theo thời gian mất/nhặt đồ hay thời gian đăng bài?
- Có lấy toàn bộ ngày bắt đầu và ngày kết thúc không? Khi chọn cùng một ngày, kết quả gồm những thời điểm nào?
- Các ngày được hiểu theo múi giờ nào?

**Phần chịu ảnh hưởng:** dòng biên ngày ở 3.1 và TC-DEV-07 ở 4.1. UC-03 đã quy định ngày bắt đầu sau ngày kết thúc bị từ chối. [UC-03](../pa/PA2/src_latex/sections/07-use-case-specifications/7.3-use-case-uc-03.tex)

## Việc tiếp theo

Khi BA trả lời phần ngày, Developer cập nhật phân vùng, giá trị biên và tiêu chí tương ứng của TC-DEV-07, ghi nguồn xác nhận rồi rà lại checklist.

Khi triển khai PA5, người phụ trách cần đồng bộ validation và SQL với quy tắc ảnh BA, đặc biệt trường hợp LOST không ảnh, trước khi chạy các ca nghiệm thu. [Theo dõi quy tắc và chênh lệch triển khai](pa4-quyet-dinh-anh-bai-dang.md) · [Checklist](Checklist.md)
