# PA5 · Kiểm thử lại tìm kiếm TC-NF-02

**Đạt trên local ngày 21/12/2026.** P95 của `GET /posts` đạt 291,31 ms
với 100 người dùng ảo, thấp hơn ngưỡng 2.000 ms. Backend chạy trên máy
Developer và dùng PostgreSQL cùng Storage của Supabase. Chưa đo trên Render.

| Chỉ số | [Lần đo của Tester](https://github.com/YongQi241/LOSTANDFOUND/blob/075911d2987f8212ebabbaeb3a5a51265e087c9c/docs/test/evidence/TC-NF-02/result.md) | Lần đo sau sửa |
| --- | ---: | ---: |
| Số yêu cầu | 10.781 | 26.137 |
| Yêu cầu mỗi giây | 35,55 | 86,89 |
| Trung bình | 1.790 ms | 132,45 ms |
| P90 | 2.100 ms | 217,30 ms |
| P95 ≤ 2.000 ms | 2.370 ms | 291,31 ms |
| Chậm nhất | 5.580 ms | 1.533,73 ms |
| Lỗi HTTP < 1% | 0% | 0% |
| Tỷ lệ kiểm tra đạt > 99% | 100% | 100% |

## Cách chạy và phạm vi kết quả

- Dùng [kịch bản k6 của Tester](https://github.com/YongQi241/LOSTANDFOUND/blob/075911d2987f8212ebabbaeb3a5a51265e087c9c/docs/test/nfr/k6-heavy-query.js) tại `075911d` với k6 v2.4.0 và Node v24.18.1. Chạy 10 lượt làm nóng trước khi đo từ 22:25:11 đến 22:30:12 giờ Việt Nam. Duy trì 100 người dùng ảo trong 5 phút, mỗi người nghỉ 1 giây giữa hai lượt.
- Đặt `HEAVY_URL` theo [dòng dữ liệu đầu tiên của bảng so sánh](https://github.com/YongQi241/LOSTANDFOUND/blob/075911d2987f8212ebabbaeb3a5a51265e087c9c/docs/test/evidence/TC-NF-02/query-comparison.csv), thay cổng bằng cổng API local. Truy vấn dùng `q=bút`, `post_type=FOUND`, cùng cơ sở và danh mục, từ 23/09 đến 21/12/2026, trang 1, tối đa 20 bài.
- Cả 130.685 kiểm tra của k6 đều đạt. Khi đối chiếu tại backend, mỗi lượt trả về cùng 5 bài theo đúng thứ tự ban đầu. Mỗi bài có URL ảnh bìa còn hạn theo `expires_at`. Phép đo kết thúc khi nhận phản hồi API, chưa tính tải ảnh và hiển thị trên trình duyệt.
- Hai lần đo dùng cùng kịch bản. Máy chạy, mạng và tải Supabase tại từng thời điểm có thể khác nhau.

## Backend đã thay đổi gì

Các lượt tìm công khai trùng bộ lọc và phân trang cùng chờ một truy vấn đang
chạy. Khi truy vấn xong, lần tìm tiếp theo đọc lại database. Backend chỉ
dùng lại link ảnh bìa khi bài vẫn xuất hiện trong kết quả hiện tại và link
còn hạn trên 30 giây. Giới hạn kết nối API mặc định tăng từ 4 lên 8.

Trong 26.137 lượt đo, backend thực hiện 957 truy vấn tìm kiếm và 9 lần ký
link ảnh theo lô. Khi lấy mẫu mỗi 50 ms, nhóm kết nối API dùng tối đa một
kết nối và không ghi nhận lượt chờ kết nối. Với truy vấn lặp này, việc
dùng chung truy vấn đang chạy giúp giảm số lần truy cập database.

## Kiểm tra bổ sung khi chỉ nhập tên

Mỗi đợt gửi 100 yêu cầu đồng thời tới `/posts?page=1&limit=20&q=…`.
Đo từ lúc gọi API đến khi đọc xong JSON. Các đợt ngắn này cho phép kết quả
rỗng và dùng [20 từ khóa của Tester](https://github.com/YongQi241/LOSTANDFOUND/blob/075911d2987f8212ebabbaeb3a5a51265e087c9c/docs/test/nfr/k6-search.js) ở phần tìm nhiều từ khóa.

| Trường hợp | P95 từng đợt | Số truy vấn SQL mỗi đợt |
| --- | ---: | ---: |
| 100 lượt cùng tìm “bút” | 636,03 ms | 3 |
| Đợt đầu với 20 từ khóa, đo ở hai lần khởi động API | 1.994,67 và 1.545,64 ms | 20 |
| Ba đợt tiếp theo, cách nhau 1 giây | 312,21 / 300,61 / 310,22 ms | 20 |

Cả 600 phản hồi đều hợp lệ. Đợt đầu với nhiều từ khóa còn sát ngưỡng
2 giây, lượt chậm nhất kéo dài 2.044,70 ms. Các đợt này chỉ kiểm tra tìm theo
tên. TC-NF-02 dùng một truy vấn cố định trong cả 5 phút.

Kiểm thử hồi quy đạt 224/224 test unit và tích hợp, 18/18 ca TC-DEV và
7/7 ca Playwright chọn lọc trên Chromium. Build và lint đều đạt.
