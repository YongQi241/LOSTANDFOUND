# PA5 · Checklist từng bước kiểm thử

**Oken283 · Issue #80**  
Bản chạy ______ · SHA ______ · Môi trường ______ · Ngày ______

- Sao chép file cho mỗi lần chạy. Đánh `[x]` khi đã thực hiện và đối chiếu, kể cả khi phát hiện lỗi. Ô trống là bước chưa làm. Ghi “Chặn” hoặc “N/A” kèm lý do cạnh bước nếu cần.
- Dấu → chỉ kết quả mong đợi. Ghi Pass/Fail, lỗi và bằng chứng trong `PA5-Test-Execution.md`. Không suy ra Pass từ số ô đã tích.
- **PA4 §4.2** là các ca đã có đặc tả, được tách nhỏ để thao tác. **Đề xuất** là các bước diễn giải từ mục tiêu §4.1, kế hoạch và ma trận §5. Đối chiếu với nhóm trước khi kết luận các tiêu chí bổ sung.
- Dùng dữ liệu thử riêng và khôi phục sau mỗi ca. Phối hợp Developer cho DB, lỗi giả lập và đồng thời. Chỉ đo tải trên staging được phép. Khi nhận kết quả từ người khác, tích sau khi đối chiếu bằng chứng đúng build.

[Danh sách và đặc tả PA4](https://github.com/YongQi241/LOSTANDFOUND/blob/main/pa/PA4/src_latex/sections/04-test-cases.tex) · [Đặc tả kỹ thuật](https://github.com/YongQi241/LOSTANDFOUND/blob/main/pa/PA4/src_latex/sections/04.2-technical-test-specifications.tex) · [Ma trận R1–R16](https://github.com/YongQi241/LOSTANDFOUND/blob/main/pa/PA4/src_latex/sections/05-traceability.tex)

## Phân công kiểm thử

| Nhóm | Phần việc của Oken283 | Số ca | Số bước |
|---|---|---:|---:|
| [Tester](#tester) | Tester trực tiếp | 13 | 289 |
| [Developer](#developer) | Nhận kết quả từ Developer | 18 | 142 |
| [Tester + Developer](#tester--developer) | Phối hợp với Developer | 3 | 41 |
| [Tester + Designer](#tester--designer) | Phối hợp với Designer | 4 | 95 |
| **Tổng** | | **38** | **567** |

## Tester

**Tester trực tiếp · 13 ca**

Oken283 chạy các luồng nghiệp vụ, đo tải trên staging, kiểm tra HTTPS và theo dõi uptime. Xác nhận phạm vi FR-09 trước khi chạy TC-F09.

- [TC-F01 · Đăng ký, xác minh và phiên đăng nhập](#tc-f01)
- [TC-F02 · Tạo và quản lý bài đăng](#tc-f02)
- [TC-F03 · Tìm kiếm, lọc và xem chi tiết](#tc-f03)
- [TC-F04 · Gửi Claim và bảo vệ bằng chứng](#tc-f04)
- [TC-F05 · Chấp nhận và từ chối Claim](#tc-f05)
- [TC-F06 · Ngưỡng báo cáo và chu kỳ sau KEEP](#tc-f06)
- [TC-F07 · Admin kiểm duyệt và khóa tài khoản](#tc-f07)
- [TC-F08 · Danh mục và yêu cầu thêm trường](#tc-f08)
- [TC-F09 · Thông báo trong ứng dụng](#tc-f09) · Đề xuất
- [TC-NF-01 · Tải tìm kiếm hỗn hợp](#tc-nf-01)
- [TC-NF-02 · Tải truy vấn nặng nhất](#tc-nf-02) · Đề xuất
- [TC-NF-06 · Chuyển HTTP sang HTTPS](#tc-nf-06)
- [TC-NF-10 · Uptime tuần 10–11](#tc-nf-10)

### TC-F01

**Đăng ký, xác minh và phiên đăng nhập** · High · PA4 §4.2

#### Đăng ký

- [x] 01 · Chuẩn bị hộp thư thử, miền đã duyệt, miền chờ duyệt và miền bị từ chối.
- [x] 02 · Dùng email mới thuộc miền đã duyệt → nhận liên kết xác minh.
- [x] 03 · Dùng lại email đã đăng ký → không tạo tài khoản thứ hai.
- [x] 04 · Dùng miền .edu.vn chưa được duyệt → bị từ chối.
- [x] 05 · Dùng miền ngoài .edu.vn → bị từ chối.
- [x] 06 · Thử miền có yêu cầu PENDING → bị chặn.
- [ ] 07 · Sau khi Admin duyệt miền đó, dùng email mới → đăng ký được.
- [ ] 08 · Dùng miền đã bị từ chối → bị chặn.

#### Xác minh

- [x] 09 · Đăng nhập trước xác minh → bị chặn.
- [x] 10 · Thử đăng bài khi chưa xác minh → không tạo bài.
- [x] 11 · Thử gửi Claim khi chưa xác minh → không tạo Claim.
- [x] 12 · Mở liên kết hợp lệ → tài khoản được xác minh.
- [x] 13 · Mở lại liên kết đã dùng → bị từ chối.
- [x] 14 · Dùng liên kết sai trên tài khoản thử khác → không xác minh.
- [x] 15 · Dùng liên kết quá 24 giờ → hết hiệu lực.
- [x] 16 · Yêu cầu gửi lại liên kết → không tạo thêm tài khoản.
- [x] 17 · Mở liên kết cũ sau khi gửi lại → không còn hiệu lực.
- [x] 18 · Mở liên kết mới → xác minh được.
- [x] 19 · Cùng Developer mô phỏng SMTP lỗi khi đăng ký ở local → tài khoản vẫn chờ xác minh.
- [ ] 20 · Lặp khi gửi lại thư → giữ tài khoản, không cấp quyền Student. Khôi phục SMTP.

#### Phiên và phân quyền

- [x] 21 · Đăng nhập Student đã xác minh → vào trang chủ và có phiên hợp lệ.
- [x] 22 · Đăng xuất → trở về Guest.
- [x] 23 · Dùng phiên cũ gọi API cần đăng nhập → bị từ chối.
- [x] 24 · Dùng email không tồn tại → nhận lỗi chung.
- [x] 25 · Dùng mật khẩu sai trên tài khoản khác → lỗi không tiết lộ trường nào sai.
- [ ] 26 · Đăng nhập tài khoản bị Admin khóa → bị chặn kèm lý do.
- [x] 27 · Dùng Student vào trang quản trị → bị chặn.
- [x] 28 · Đăng nhập Admin → mở được Dashboard.

#### Khóa tạm

- [x] 29 · Chọn tài khoản riêng có bộ đếm 0. Không đặt lại giữa các lần thử.
- [x] 30 · Nhập sai mật khẩu lần 1 → không tạo phiên.
- [x] 31 · Nhập sai lần 2 → không tạo phiên.
- [x] 32 · Nhập sai lần 3 → không tạo phiên.
- [x] 33 · Nhập sai lần 4 → chưa khóa tạm.
- [x] 34 · Nhập sai lần 5 → khóa 15 phút. Ghi mốc T.
- [x] 35 · Nhập đúng lúc T + 14 phút 59 giây → vẫn bị chặn.
- [x] 36 · Nhập đúng từ T + 15 phút → đăng nhập được.
- [x] 37 · Kết thúc phiên, khôi phục đồng hồ và dữ liệu thử.

[↑ Tester](#tester) · [Mục lục](#phân-công-kiểm-thử)

### TC-F02

**Tạo và quản lý bài đăng** · High · PA4 §4.2

#### Tạo bài

- [x] 01 · Đăng nhập Student đã xác minh. Chuẩn bị cơ sở, danh mục, thời gian quá khứ và liên hệ hợp lệ.
- [x] 02 · AT-01 · Tạo LOST không ảnh → ACTIVE, hiển thị công khai.
- [x] 03 · AT-02 · Tạo FOUND đủ câu hỏi và các trường khác nhưng thiếu ảnh → báo lỗi, không tạo bài.
- [x] 04 · Thêm một JPG hợp lệ vào FOUND và gửi lại → ACTIVE.
- [x] 05 · Tạo LOST với 5 ảnh → thành công.
- [x] 06 · Tạo FOUND với 5 ảnh → thành công.
- [x] 07 · Thử 6 ảnh → từ chối.
- [x] 08 · Thử PNG đúng 5 MB → chấp nhận.
- [x] 09 · Thử ảnh vượt 5 MB → từ chối.
- [x] 10 · Thử định dạng ngoài JPG/PNG → từ chối.
- [x] 11 · Lần lượt bỏ trống từng trường bắt buộc → báo lỗi tương ứng, không tạo bài.
- [x] 12 · Nhập thời gian tương lai → từ chối.

#### Sửa bài

- [x] 13 · Mở Bài đăng của tôi → thấy đúng các bài vừa tạo.
- [x] 14 · Sửa tiêu đề bài ACTIVE của mình và tải lại → giữ tiêu đề mới.
- [x] 15 · Đổi sang Student khác thử sửa bài → bị chặn.
- [x] 16 · Đổi câu hỏi xác minh của FOUND có Claim PENDING → không lưu thay đổi.

#### Tự hoàn tất

#### LOST · Tự hoàn tất

- [x] 17 · Chọn LOST ACTIVE có hai Claim PENDING, không có ACCEPTED.
- [x] 18 · Chủ bài bấm “Đã tìm được đồ” và xác nhận nếu được hỏi → RESOLVED.
- [x] 19 · Đọc từng Claim → tất cả PENDING thành REJECTED, không có ACCEPTED.
- [x] 20 · Thử sửa bài → bị chặn.
- [x] 21 · Thử gửi Claim mới → bị chặn.
- [x] 22 · Từng Claimant cũ mở giao diện → không hiện liên hệ đối phương.
- [x] 23 · Từng Claimant cũ gọi API liên hệ → bị từ chối.

#### FOUND · Tự hoàn tất

- [x] 24 · Chọn FOUND ACTIVE có hai Claim PENDING, không có ACCEPTED.
- [x] 25 · Chủ bài bấm “Đã trả đồ” và xác nhận nếu được hỏi → RESOLVED.
- [x] 26 · Đọc từng Claim → tất cả PENDING thành REJECTED, không có ACCEPTED.
- [x] 27 · Thử sửa bài → bị chặn.
- [x] 28 · Thử gửi Claim mới → bị chặn.
- [x] 29 · Từng Claimant cũ mở giao diện → không hiện liên hệ đối phương.
- [x] 30 · Từng Claimant cũ gọi API liên hệ → bị từ chối.

#### Xóa bài

- [x] 31 · Chọn bài ACTIVE riêng có Claim PENDING, xác nhận xóa → bài đóng hoặc bị xóa.
- [x] 32 · Tìm bài bằng Guest → không còn công khai.
- [x] 33 · Đọc Claim cũ → CANCELLED, không chuyển REJECTED.
- [ ] 34 · Nếu bật FR-09, đối chiếu thông báo với từng sự kiện.

[↑ Tester](#tester) · [Mục lục](#phân-công-kiểm-thử)

### TC-F03

**Tìm kiếm, lọc và xem chi tiết** · High · PA4 §4.2

- [x] 01 · Chuẩn bị bài khác nhau về loại, trường, cơ sở, danh mục, trạng thái và ngày sự việc.
- [x] 02 · Tìm từ khóa có kết quả → đúng bài mẫu.
- [x] 03 · Thêm bộ lọc cơ sở → chỉ còn bài đúng cơ sở.
- [x] 04 · Thêm danh mục → kết quả thỏa cả hai điều kiện.
- [x] 05 · Thêm loại LOST rồi đổi sang FOUND → đúng loại đã chọn.
- [x] 06 · Thêm khoảng ngày → tất cả điều kiện cùng đúng.

#### Biên ngày theo giờ Việt Nam

- [x] 07 · Xóa bộ lọc khác và đặt cả hai ngày là 10/11/2026.
- [x] 08 · Đối chiếu sự việc 09/11 lúc 23:59:59 → loại.
- [x] 09 · Đối chiếu 10/11 lúc 00:30 UTC+7 → có trong kết quả.
- [x] 10 · Đối chiếu 10/11 lúc 23:59:59 → có trong kết quả.
- [x] 11 · Đối chiếu 11/11 lúc 00:00 → loại.
- [x] 12 · Kiểm tra bài xảy ra 10/11 nhưng đăng 12/11 → vẫn hiện.
- [x] 13 · Đặt ngày bắt đầu sau ngày kết thúc → báo lỗi, không gửi truy vấn.
- [x] 14 · Chọn tiêu chí không khớp → trạng thái rỗng và có thể sửa bộ lọc.
- [x] 15 · Xóa bộ lọc → danh sách trở lại bình thường.

#### Chi tiết

- [x] 16 · Dùng Guest mở LOST và FOUND từ danh sách → đúng tiêu đề, ảnh, loại, danh mục, cơ sở, thời gian, mô tả và trạng thái.
- [x] 17 · Mở link trực tiếp bằng Guest → đúng bài, không lộ liên hệ trong dữ liệu trả về.
- [x] 18 · Guest thử gửi Claim → yêu cầu đăng nhập.
- [x] 19 · Guest thử báo cáo → yêu cầu đăng nhập.
- [x] 20 · Dùng Student khác mở hai loại bài từ danh sách và từ link → nút thao tác đúng quyền, liên hệ ẩn.
- [x] 21 · Dùng chủ bài kiểm tra sửa/xóa → chỉ khi ACTIVE.
- [x] 22 · Claimant ACCEPTED đủ điều kiện đọc liên hệ qua API riêng → được phép.
- [x] 23 · Mở link công khai bài REPORTED → không lộ nội dung.
- [x] 24 · Mở link bài CLOSED → không lộ nội dung.
- [x] 25 · Mở ID không tồn tại → có thông báo phù hợp.
- [x] 26 · Xóa trạng thái lọc và kết thúc phiên.

[↑ Tester](#tester) · [Mục lục](#phân-công-kiểm-thử)

### TC-F04

**Gửi Claim và bảo vệ bằng chứng** · High · PA4 §4.2

- [x] 01 · Dùng Student đã xác minh khác chủ bài. Dùng bài riêng cho từng biến thể hợp lệ.
- [x] 02 · FOUND · Gửi câu trả lời hợp lệ → Claim PENDING.
- [x] 03 · FOUND · Bỏ trống câu trả lời → từ chối.
- [x] 04 · LOST · Chỉ mô tả nơi nhặt → PENDING.
- [x] 05 · LOST · Chỉ đính kèm ảnh → PENDING.
- [x] 06 · LOST · Bỏ cả mô tả và ảnh → từ chối.
- [x] 07 · Mở form hợp lệ rồi bấm Hủy → không tạo Claim.
- [x] 08 · Chủ bài tự Claim → từ chối.
- [x] 09 · Gửi trùng khi có PENDING → chỉ còn một Claim đang chờ.
- [x] 10 · Gửi lại sau REJECTED trên bài ACTIVE → tạo PENDING mới, giữ lịch sử cũ.
- [x] 11 · Gửi Claim cho bài RESOLVED → bị từ chối.
- [x] 12 · Gửi Claim cho bài REPORTED → bị từ chối.
- [x] 13 · Gửi Claim cho bài CLOSED → bị từ chối.
- [x] 14 · Guest thử gửi → không tạo Claim.
- [ ] 15 · Student chưa xác minh thử gửi → bị chặn.
- [ ] 16 · Student bị khóa thử gửi → bị chặn.
- [x] 17 · Kiểm tra khi Claim còn PENDING → chưa mở liên hệ đối phương.
- [x] 18 · Mở bằng chứng với chủ bài → xem được.
- [x] 19 · Mở bằng chứng với chính người gửi → xem được.
- [x] 20 · Mở bằng chứng bằng Student khác → bị chặn.
- [x] 21 · Kiểm tra Guest → không lộ bằng chứng.
- [x] 22 · Kiểm tra Admin không liên quan → không tự có quyền xem.
- [x] 23 · Nếu bật FR-09, kiểm tra chỉ chủ bài nhận thông báo Claim mới.
- [x] 24 · Dọn Claim và ảnh thử sau khi lưu bằng chứng đã che dữ liệu.

[↑ Tester](#tester) · [Mục lục](#phân-công-kiểm-thử)

### TC-F05

**Chấp nhận và từ chối Claim** · High · PA4 §4.2

- [x] 01 · Chuẩn bị hai bài ACTIVE độc lập, mỗi bài có hai Claim PENDING từ B và C. Ghi trạng thái trước khi quyết định.
- [x] 02 · Chủ bài mở danh sách Claim → thấy đúng bằng chứng của mỗi Claim.
- [x] 03 · Student không phải chủ thử Accept → bị từ chối.
- [x] 04 · Student không phải chủ thử Reject → bị từ chối.
- [x] 05 · Admin không phải chủ thử Accept → bị từ chối.
- [x] 06 · Admin không phải chủ thử Reject → bị từ chối.
- [x] 07 · Chủ bài thử quyết định trên bài REPORTED riêng → dữ liệu giữ nguyên.
- [x] 08 · Thử quyết định Claim CANCELLED của tài khoản đã bị khóa → dữ liệu giữ nguyên.

#### AT-03 · Accept

- [x] 09 · Chủ bài chấp nhận B trên bài thứ nhất → B ACCEPTED.
- [x] 10 · Đọc lại bài → RESOLVED.
- [x] 11 · Đọc lại Claim C → REJECTED.
- [x] 12 · Kiểm tra phản hồi quyết định → không chứa liên hệ.
- [x] 13 · B đọc liên hệ chủ bài qua API riêng → thành công.
- [x] 14 · Chủ bài đọc liên hệ B qua API riêng → thành công.
- [x] 15 · Lặp quyết định B → 409, không tạo tác động mới.
- [x] 16 · Thử chấp nhận C → bị từ chối, không đổi trạng thái.

#### AT-04 · Reject

- [x] 17 · Chủ bài từ chối B trên bài thứ hai → B REJECTED.
- [x] 18 · Đọc bài thứ hai → vẫn ACTIVE.
- [x] 19 · Đọc Claim C → vẫn PENDING.
- [x] 20 · Thử xem liên hệ đối phương khi bị từ chối → không được phép.
- [x] 21 · Kiểm tra cả hai API liên hệ bằng Guest, Student ngoài cuộc và Admin theo TC-NF-04.
- [ ] 22 · Nếu bật FR-09, đối chiếu đúng người nhận, đúng quyết định, không trùng.
- [x] 23 · Khôi phục hai bài và phiên thử.

[↑ Tester](#tester) · [Mục lục](#phân-công-kiểm-thử)

### TC-F06

**Ngưỡng báo cáo và chu kỳ sau KEEP** · High · PA4 §4.2

- [ ] 01 · Chuẩn bị bốn Student hợp lệ R1–R4 khác chủ và ba người mới R5–R7. Dùng lý do SPAM.

#### Bài ban đầu ACTIVE

- [ ] 02 · R1 báo cáo → một người, bài vẫn ACTIVE.
- [ ] 03 · R1 báo lại → từ chối, số người vẫn là một.
- [ ] 04 · R2 báo cáo → hai người, bài vẫn công khai.
- [ ] 05 · R3 báo cáo → REPORTED, trạng thái trước đó lưu đúng ACTIVE.
- [ ] 06 · Tìm công khai → bài bị ẩn.
- [ ] 07 · Mở hàng đợi Admin → một mục cho bài.
- [ ] 08 · R4 gửi báo cáo → vẫn REPORTED, giữ trạng thái trước là ACTIVE, không nhân đôi mục trong hàng đợi.

#### Bài ban đầu RESOLVED

- [ ] 09 · R1 báo cáo → một người, bài vẫn RESOLVED.
- [ ] 10 · R1 báo lại → từ chối, số người vẫn là một.
- [ ] 11 · R2 báo cáo → hai người, bài vẫn công khai.
- [ ] 12 · R3 báo cáo → REPORTED, trạng thái trước đó lưu đúng RESOLVED.
- [ ] 13 · Tìm công khai → bài bị ẩn.
- [ ] 14 · Mở hàng đợi Admin → một mục cho bài.
- [ ] 15 · R4 gửi báo cáo → vẫn REPORTED, giữ trạng thái trước là RESOLVED, không nhân đôi mục trong hàng đợi.

#### Điều kiện từ chối trên bài riêng

- [ ] 16 · Guest thử báo cáo → không tăng số đếm.
- [ ] 17 · Student chưa xác minh thử báo cáo → không tăng số đếm.
- [ ] 18 · Student bị khóa thử báo cáo → không tăng số đếm.
- [ ] 19 · Chủ bài tự báo cáo → không tăng số đếm.
- [ ] 20 · Chọn OTHER thiếu ghi chú → báo lỗi.
- [ ] 21 · Chọn OTHER có ghi chú hợp lệ → lưu đúng một báo cáo.

#### Sau KEEP

- [ ] 22 · Admin KEEP → báo cáo cũ đã xử lý không tính vào ngưỡng mới.
- [ ] 23 · R1 thử báo lại → không tạo báo cáo thứ hai trên cùng bài.
- [ ] 24 · R5 báo cáo → một người đang chờ, bài vẫn công khai.
- [ ] 25 · R6 báo cáo → hai người đang chờ, bài vẫn công khai.
- [ ] 26 · R7 báo cáo → ba người mới, bài trở lại REPORTED.
- [ ] 27 · Khôi phục bài, báo cáo và thông báo thử nếu có.

[↑ Tester](#tester) · [Mục lục](#phân-công-kiểm-thử)

### TC-F07

**Admin kiểm duyệt và khóa tài khoản** · High · PA4 §4.2

- [x] 01 · Chuẩn bị ba bài REPORTED độc lập P-A trước ACTIVE, P-R trước RESOLVED có ACCEPTED và P-X có PENDING.
- [x] 02 · Student mở Dashboard → từ chối.
- [x] 03 · Student thử kiểm duyệt qua API → không đổi dữ liệu.
- [x] 04 · Admin đăng nhập và mở hàng đợi → thấy đúng báo cáo.
- [x] 05 · KEEP P-A → trở lại ACTIVE và hiện công khai nếu chủ hợp lệ.
- [x] 06 · Kiểm tra P-A ra khỏi hàng đợi, báo cáo đã xử lý.
- [x] 07 · KEEP P-R → trở lại RESOLVED, không chuyển ACTIVE.
- [x] 08 · Kiểm tra P-R ra khỏi hàng đợi, báo cáo đã xử lý và bài hiển thị nếu chủ hợp lệ.
- [x] 09 · Thử sửa P-R → bị từ chối.
- [x] 10 · Thử gửi Claim mới cho P-R → bị từ chối.
- [x] 11 · Đối chiếu liên hệ P-R → chỉ hai bên ACCEPTED đủ điều kiện được xem liên hệ đối phương.
- [x] 12 · REMOVE P-X với lý do trống → bị chặn.
- [x] 13 · REMOVE P-X kèm lý do → bài đóng và ẩn.
- [x] 14 · Đọc Claim P-X → CANCELLED.
- [x] 15 · Đối chiếu nhật ký quản trị → đúng bài và lý do.
- [ ] 16 · Thử khóa Student thiếu lý do → bị từ chối.
- [ ] 17 · Thử khóa Admin khác → bị từ chối.
- [ ] 18 · Khóa Student thử có lý do hợp lệ → thao tác được ghi nhận.
- [x] 19 · Thử phiên cũ → không truy cập được chức năng bảo vệ.
- [x] 20 · Tìm bài đang mở của người bị khóa → bài bị ẩn.
- [x] 21 · Đọc Claim PENDING do người đó gửi → CANCELLED.
- [ ] 22 · Nếu bật FR-09, đối chiếu người nhận và sự kiện.
- [x] 23 · Khôi phục tài khoản và dữ liệu kiểm thử.

[↑ Tester](#tester) · [Mục lục](#phân-công-kiểm-thử)

### TC-F08

**Danh mục và yêu cầu thêm trường** · High · PA4 §4.2

#### Danh mục

- [x] 01 · Admin tạo danh mục hợp lệ → thấy trong form đăng bài và bộ lọc.
- [x] 02 · Đổi tên danh mục → tên mới được lưu.
- [x] 03 · Thử tên trống → từ chối.
- [x] 04 · Thử tên trùng → từ chối.
- [x] 05 · Ghi ID và tên danh mục của bài cũ, sau đó ẩn danh mục.
- [x] 06 · Student mở form tạo bài → danh mục ẩn không còn xuất hiện.
- [x] 07 · Thử tạo bài qua API với ID danh mục ẩn → bị từ chối.
- [x] 08 · Mở bài cũ → vẫn đúng ID, tên danh mục và dữ liệu.
- [x] 09 · Admin hiện lại danh mục → chọn được trên form.
- [x] 10 · Student tạo bài bằng danh mục vừa hiện → thành công.
- [x] 11 · Lọc theo danh mục → tìm thấy bài.

#### UC-12 · Gửi từ trình duyệt chưa đăng nhập

- [x] 12 · Mở Đề nghị thêm trường ở chân trang. Chuẩn bị hai trường mới A và B với miền .edu.vn riêng.
- [x] 13 · Nhập tên trường A, miền, cơ sở, tên và email liên hệ hợp lệ. Gửi → nhận mã A, PENDING.
- [x] 14 · Gửi yêu cầu B độc lập → nhận mã B khác, PENDING.
- [x] 15 · Đối chiếu hai mã trong hàng đợi Admin → đủ hai yêu cầu, không dùng yêu cầu tạo sẵn.
- [x] 16 · Thử đăng ký với miền chưa duyệt → bị chặn.
- [x] 17 · Chỉ bỏ trống tên trường → báo lỗi, không lưu.
- [x] 18 · Chỉ bỏ trống miền email sinh viên → báo lỗi, không lưu.
- [x] 19 · Chỉ bỏ trống danh sách cơ sở → báo lỗi, không lưu.
- [x] 20 · Chỉ bỏ trống tên người liên hệ → báo lỗi, không lưu.
- [x] 21 · Chỉ bỏ trống email liên hệ → báo lỗi, không lưu.
- [x] 22 · Dùng miền example.com → từ chối.
- [x] 23 · Dùng trường đã tồn tại → từ chối.
- [x] 24 · Dùng miền đã có yêu cầu PENDING → từ chối.
- [x] 25 · Gửi lại nguyên yêu cầu A → không tạo trùng.
- [x] 26 · Điền form hợp lệ rồi Hủy → không lưu.
- [x] 27 · Kiểm tra số yêu cầu sau các lần thử lỗi → không phát sinh bản ghi sai.

#### UC-13 · Quyết định của Admin

- [x] 28 · Duyệt A → trạng thái được duyệt, có trường, miền và cơ sở tương ứng.
- [x] 29 · Thử đăng ký bằng miền A → được phép.
- [x] 30 · Kiểm tra thư kết quả của A trong hộp thư thử.
- [x] 31 · Từ chối B thiếu lý do → vẫn PENDING.
- [x] 32 · Từ chối B kèm lý do → REJECTED, không thêm trường hoặc miền.
- [x] 33 · Thử đăng ký bằng miền B → bị từ chối.
- [x] 34 · Kiểm tra thư của B → có lý do từ chối.
- [x] 35 · Trên dữ liệu riêng, duyệt yêu cầu có miền vừa được duyệt ở yêu cầu khác → không thêm trùng.
- [ ] 36 · Cùng Developer mô phỏng lỗi gửi thư ở local → quyết định vẫn được lưu.
- [ ] 37 · Khôi phục dịch vụ và gửi lại → xác nhận thư đến, không lặp quyết định.
- [ ] 38 · Kiểm tra hàng đợi trống → có thông báo phù hợp.
- [x] 39 · Student thử quản lý danh mục qua UI và API → bị chặn.
- [x] 40 · Student thử xét duyệt trường qua UI và API → bị chặn.
- [ ] 41 · Dọn trường và danh mục thử theo quy trình của nhóm. Email UC-13 độc lập FR-09.

[↑ Tester](#tester) · [Mục lục](#phân-công-kiểm-thử)

### TC-F09

**Thông báo trong ứng dụng** · Medium · Đề xuất

- [ ] 01 · Xác nhận FR-09 được bật trên build và ghi rõ phạm vi UI hoặc API có thể thử.
- [ ] 02 · Chụp số thông báo chưa đọc của chủ bài, B, C và một người ngoài cuộc.
- [ ] 03 · B gửi Claim → chỉ chủ bài nhận sự kiện mới tương ứng.
- [ ] 04 · Chủ bài Accept B → B nhận đúng sự kiện chấp nhận.
- [ ] 05 · Trên bài khác, Reject C → C nhận sự kiện từ chối.
- [ ] 06 · Đạt ngưỡng báo cáo → chủ bài nhận đúng một POST_REPORTED.
- [ ] 07 · Thêm báo cáo thứ tư → không lặp thông báo ngưỡng.
- [ ] 08 · Đối chiếu thông báo kiểm duyệt với danh sách sự kiện FR-09 đã chốt.
- [ ] 09 · Mở danh sách bằng người ngoài cuộc → không thấy thông báo của người khác.
- [ ] 10 · Đánh dấu một mục đã đọc → số chưa đọc giảm đúng một.
- [ ] 11 · Tải lại → trạng thái đã đọc được giữ.
- [ ] 12 · Đánh dấu lại cùng mục → không giảm lần hai.

[↑ Tester](#tester) · [Mục lục](#phân-công-kiểm-thử)

### TC-NF-01

**Tải tìm kiếm hỗn hợp** · High · PA4 §4.2

- [ ] 01 · Chốt staging riêng, giờ đo và SHA với nhóm. Kiểm tra index, vị trí máy chạy k6 và mạng.
- [ ] 02 · Kiểm tra khoảng 1.000 bài, 2 trường, 4 cơ sở, 6 danh mục, LOST/FOUND gần đều trong 90 ngày, khoảng 90% ACTIVE/RESOLVED.
- [ ] 03 · Chuẩn bị 20 từ khóa tiếng Việt có dấu.
- [ ] 04 · Kiểm tra tỷ trọng 30% bài mới, 30% từ khóa, 25% một đến hai bộ lọc, 15% từ khóa và bốn bộ lọc.
- [ ] 05 · Đo lần đầu GET /health khi API ngủ. Ghi thời gian khởi động riêng.
- [ ] 06 · Tìm thử 10 lần để làm nóng, không đưa vào P95.
- [ ] 07 · Kiểm tra GET /posts → tối đa 20 bài/trang.
- [ ] 08 · Chạy k6 trên staging đã thống nhất, tag search, 100 VU cố định trong 5 phút, nghỉ 1 giây mỗi lượt.
- [ ] 09 · Theo dõi CPU, RAM và lần khởi động lại trên Render trong lúc đo.
- [ ] 10 · Đọc tổng request, kiểm tra P95 ≤ 2.000 ms, kể cả đúng 2.000 ms.
- [ ] 11 · Kiểm tra tỷ lệ lỗi < 1%, phản hồi thành công 200 và tối đa 20 bài.
- [ ] 12 · Đối chiếu kết quả → không có REPORTED, CLOSED hoặc liên hệ riêng.
- [ ] 13 · Xác nhận dịch vụ không khởi động lại vì hết RAM và dữ liệu không đổi.
- [ ] 14 · Lưu summary k6, ảnh Metrics, cold start và SHA. Nếu không đạt, báo lỗi High kèm truy vấn chậm và đo lại sau sửa.

[↑ Tester](#tester) · [Mục lục](#phân-công-kiểm-thử)

### TC-NF-02

**Tải truy vấn nặng nhất** · Medium · Đề xuất

- [ ] 01 · Dùng cùng staging, dữ liệu, khoảng thời gian được phép và quy trình làm nóng như NF-01.
- [ ] 02 · So sánh các tổ hợp từ khóa, cơ sở, danh mục, ngày và loại để chọn truy vấn nặng nhất có kết quả.
- [ ] 03 · Ghi bộ tham số và đối chiếu dữ liệu trước khi đo.
- [ ] 04 · Chạy riêng truy vấn đó với 100 VU trong 5 phút, nghỉ 1 giây mỗi lượt.
- [ ] 05 · Đọc P95 riêng của truy vấn → ≤ 2.000 ms.
- [ ] 06 · Kiểm tra tỷ lệ lỗi < 1%, kết quả đúng bộ lọc và giới hạn trang.
- [ ] 07 · Lưu báo cáo riêng để tránh trộn với tải hỗn hợp.

[↑ Tester](#tester) · [Mục lục](#phân-công-kiểm-thử)

### TC-NF-06

**Chuyển HTTP sang HTTPS** · High · PA4 §4.2

- [x] 01 · Chuẩn bị URL staging. Với mỗi URL HTTP sau, dùng curl -sI và kiểm tra 301/302/307/308 cùng Location HTTPS giữ nguyên host và đường dẫn.
- [x] 02 · Kiểm tra trang chủ.
- [x] 03 · Kiểm tra link chi tiết bài.
- [x] 04 · Kiểm tra API /health.
- [x] 05 · Kiểm tra API /posts?page=1 và tham số trang.
- [x] 06 · Gọi HTTPS /health bằng curl không bỏ qua xác minh chứng chỉ → 200, không lỗi TLS.
- [x] 07 · Mở Chrome DevTools Network và đăng nhập bằng HTTPS → request đều dùng HTTPS.
- [x] 08 · Tìm kiếm và mở bài có ảnh → API, ảnh và file tĩnh đều HTTPS.
- [x] 09 · Kiểm tra Console → không có Mixed Content.
- [ ] 10 · Lặp trên bản triển khai chính thức trong phạm vi được phép. Lưu kết quả và lệnh tái sử dụng.

[↑ Tester](#tester) · [Mục lục](#phân-công-kiểm-thử)

### TC-NF-10

**Uptime tuần 10–11** · High · PA4 §4.2
M1 = lostandfound frontend - - M2 = lostandfound backend

- [x] 01 · Xác nhận với Developer endpoint nào thực sự kiểm tra DB. PA4 dùng /health. Nếu chỉ /ready kiểm tra DB, ghi chênh lệch và chốt cách đo trước khi kết luận.
- [x] 02 · Cấu hình M1 theo URL API đã chốt và M2 cho trang chủ HTTPS, mỗi 5 phút.
- [x] 03 · Kiểm tra cảnh báo gửi đến Developer và Tester. Thử monitor trước kỳ đo 2–3 ngày.
- [x] 04 · Ghi mốc bắt đầu 00:00 ngày đầu tuần 10 và múi giờ.
- [x] 05 · Giữ cả hai monitor hoạt động liên tục, kể cả bảo trì và deploy.
- [x] 06 · Với từng lần gián đoạn, ghi issue có giờ bắt đầu, thời lượng, nguyên nhân và xử lý.
- [x] 07 · Cuối tuần 10 xuất báo cáo tạm → ghi Pending nếu chưa đủ kỳ.
- [x] 08 · Cuối tuần 11 lúc 23:59 xuất báo cáo từng monitor, đối chiếu khoảng 4.032 lần kiểm tra mỗi monitor và các issue.
- [x] 09 · Đánh giá M1 riêng → uptime ≥ 99%.
- [ ] 10 · Đánh giá M2 riêng → uptime ≥ 99%.
- [ ] 11 · Chốt kết quả sau đủ 14 ngày và duy trì monitor đến hết demo.

[↑ Tester](#tester) · [Mục lục](#phân-công-kiểm-thử)


## Developer

**Nhận kết quả từ Developer · 18 ca**

ngia280206 chạy bộ kiểm thử kỹ thuật. Oken283 đối chiếu từng bước với script, kết quả CI và SHA tương ứng. Để trống bước chưa có bằng chứng và ghi rõ phần cần bổ sung.

- [TC-DEV-01 · Email và tên đăng ký](#tc-dev-01) · Đề xuất
- [TC-DEV-02 · Biên mật khẩu](#tc-dev-02) · Đề xuất
- [TC-DEV-03 · Dữ liệu bài đăng](#tc-dev-03) · Đề xuất
- [TC-DEV-04 · LOST và FOUND không ảnh](#tc-dev-04)
- [TC-DEV-05 · Giới hạn số ảnh, kích thước và định dạng](#tc-dev-05) · Đề xuất
- [TC-DEV-06 · Định dạng liên hệ và thời gian](#tc-dev-06) · Đề xuất
- [TC-DEV-07 · Biên ngày của API tìm kiếm](#tc-dev-07) · Đề xuất
- [TC-DEV-08 · Quyền tạo bài](#tc-dev-08) · Đề xuất
- [TC-DEV-09 · Sửa và xóa bài của người khác](#tc-dev-09)
- [TC-DEV-10 · Tự Claim, trùng Claim và gửi lại](#tc-dev-10) · Đề xuất
- [TC-DEV-11 · Hai lượt gửi Claim đồng thời](#tc-dev-11) · Đề xuất
- [TC-DEV-12 · Tính nhất quán khi Accept](#tc-dev-12) · Đề xuất
- [TC-DEV-13 · Rollback trước COMMIT](#tc-dev-13)
- [TC-DEV-14 · Hai quyết định Accept đồng thời](#tc-dev-14)
- [TC-DEV-15 · Báo cáo thứ ba, báo cáo trùng và người thứ tư](#tc-dev-15)
- [TC-DEV-16 · Giới hạn trên bài không ACTIVE](#tc-dev-16) · Đề xuất
- [TC-DEV-17 · Khóa câu hỏi xác minh khi chờ Claim](#tc-dev-17) · Đề xuất
- [TC-DEV-18 · Khóa Student có phiên chưa hết hạn](#tc-dev-18) · Đề xuất

### TC-DEV-01

**Email và tên đăng ký** · High · Đề xuất

- [ ] 01 · Chuẩn bị trường có miền đã duyệt, email mới và tài khoản có sẵn.
- [ ] 02 · Gửi tên hợp lệ và email mới đúng miền → tạo đúng một tài khoản chờ xác minh.
- [ ] 03 · Gửi tên trống → bị từ chối.
- [ ] 04 · Gửi tên chỉ có khoảng trắng → bị từ chối.
- [ ] 05 · Dùng miền ngoài danh sách đã duyệt → bị từ chối.
- [ ] 06 · Dùng email đã đăng ký → không tạo trùng.
- [ ] 07 · Đối chiếu số tài khoản sau từng trường hợp sai → không tăng.

[↑ Developer](#developer) · [Mục lục](#phân-công-kiểm-thử)

### TC-DEV-02

**Biên mật khẩu** · High · Đề xuất

- [ ] 01 · Dùng email mới riêng cho mỗi lượt, giữ các điều kiện mật khẩu khác hợp lệ.
- [ ] 02 · Thử mật khẩu 7 ký tự, xác nhận khớp → bị từ chối.
- [ ] 03 · Thử 8 ký tự, xác nhận khớp → chấp nhận.
- [ ] 04 · Thử 9 ký tự, xác nhận khớp → chấp nhận.
- [ ] 05 · Thử mật khẩu hợp lệ nhưng xác nhận khác → bị chặn tại form.
- [ ] 06 · Đối chiếu dữ liệu → chỉ lượt hợp lệ tạo tài khoản. Không lưu mật khẩu vào bằng chứng.

[↑ Developer](#developer) · [Mục lục](#phân-công-kiểm-thử)

### TC-DEV-03

**Dữ liệu bài đăng** · High · Đề xuất

- [ ] 01 · Gửi bài FOUND đầy đủ, một ảnh hợp lệ → tạo được bài đối chứng.
- [ ] 02 · Thử loại ngoài LOST/FOUND → từ chối.
- [ ] 03 · Bỏ từng trường bắt buộc, mỗi lần một trường → báo đúng lỗi.
- [ ] 04 · Thử tiêu đề trống → từ chối.
- [ ] 05 · Thử tiêu đề dài hơn 200 ký tự → từ chối.
- [ ] 06 · Dùng cơ sở không tồn tại → từ chối.
- [ ] 07 · Dùng danh mục không tồn tại → từ chối.
- [ ] 08 · Dùng danh mục bị ẩn → từ chối.
- [ ] 09 · Bỏ câu hỏi xác minh của FOUND → từ chối.
- [ ] 10 · Đối chiếu sau các lượt lỗi → không sinh Post, ảnh hay liên hệ thừa.

[↑ Developer](#developer) · [Mục lục](#phân-công-kiểm-thử)

### TC-DEV-04

**LOST và FOUND không ảnh** · High · PA4 §4.2

- [ ] 01 · Chuẩn bị chủ ACTIVE đã xác minh, cơ sở và danh mục hợp lệ, thời điểm hôm qua, liên hệ thử và hai tiêu đề riêng.
- [ ] 02 · POST /posts với A là LOST không ảnh, không câu hỏi → thành công, ghi ID.
- [ ] 03 · POST /posts với B là FOUND có câu hỏi nhưng 0 ảnh → lỗi ở trường ảnh.
- [ ] 04 · Đọc DB bằng kết nối độc lập → A có một bài ACTIVE đúng chủ, 0 ảnh, một liên hệ đúng.
- [ ] 05 · Tìm B trong DB → không sinh bài, ảnh hay liên hệ.
- [ ] 06 · GET /posts theo tiêu đề → chỉ A xuất hiện.
- [ ] 07 · GET /me/posts bằng chủ bài → có A, chưa có B.
- [ ] 08 · Gửi lại B với một JPG hợp lệ dưới 5 MB → thành công.
- [ ] 09 · Đọc sau commit → một FOUND ACTIVE, một ảnh và một liên hệ.
- [ ] 10 · Soát phản hồi tạo bài và danh sách → không lộ liên hệ. Dọn dữ liệu.

[↑ Developer](#developer) · [Mục lục](#phân-công-kiểm-thử)

### TC-DEV-05

**Giới hạn số ảnh, kích thước và định dạng** · High · Đề xuất

- [ ] 01 · Dùng cùng bộ trường bài hợp lệ, chỉ thay đổi ảnh.
- [ ] 02 · Thử một JPG thật → lưu được.
- [ ] 03 · Thử một PNG thật → lưu được.
- [ ] 04 · Thử 5 ảnh hợp lệ → lưu đủ 5.
- [ ] 05 · Thử 6 ảnh → từ chối.
- [ ] 06 · Thử ảnh ngay dưới 5 MB → chấp nhận.
- [ ] 07 · Thử ảnh đúng 5 MB → chấp nhận.
- [ ] 08 · Thử ảnh ngay trên 5 MB → từ chối.
- [ ] 09 · Thử file có đuôi JPG nhưng nội dung không phải ảnh hợp lệ → từ chối.
- [ ] 10 · Đối chiếu sau mỗi lượt lỗi → không lưu bài hoặc ảnh thừa sau dọn dẹp.

[↑ Developer](#developer) · [Mục lục](#phân-công-kiểm-thử)

### TC-DEV-06

**Định dạng liên hệ và thời gian** · High · Đề xuất

- [ ] 01 · Chốt thời gian máy chủ T trong bộ kiểm thử.
- [ ] 02 · Gửi số điện thoại hợp lệ → được chấp nhận.
- [ ] 03 · Chỉ gửi số sai định dạng → bị từ chối.
- [ ] 04 · Gửi email liên hệ hợp lệ → được chấp nhận.
- [ ] 05 · Chỉ gửi email sai định dạng → bị từ chối.
- [ ] 06 · Gửi thời gian sự việc T − 1 giây → hợp lệ.
- [ ] 07 · Gửi đúng T → không bị xem là tương lai.
- [ ] 08 · Gửi T + 1 giây với đồng hồ thử cố định → bị từ chối.

[↑ Developer](#developer) · [Mục lục](#phân-công-kiểm-thử)

### TC-DEV-07

**Biên ngày của API tìm kiếm** · Medium · Đề xuất

- [ ] 01 · Dựng dữ liệu UTC+7 như F03, thêm bài được tạo sau ngày sự việc.
- [ ] 02 · Gọi GET /posts lọc một ngày → bao gồm thời điểm đầu ngày.
- [ ] 03 · Đối chiếu giây cuối ngày kết thúc → được tính.
- [ ] 04 · Đối chiếu thời điểm ngay trước ngày bắt đầu → bị loại.
- [ ] 05 · Đối chiếu 00:00 ngày kế tiếp → bị loại.
- [ ] 06 · Lọc khoảng nhiều ngày → gồm cả ngày đầu và cuối.
- [ ] 07 · Đối chiếu bài đăng muộn → lọc theo incident_at.
- [ ] 08 · Thử ngày không hợp lệ → trả lỗi.
- [ ] 09 · Thử khoảng đảo ngày → trả lỗi.

[↑ Developer](#developer) · [Mục lục](#phân-công-kiểm-thử)

### TC-DEV-08

**Quyền tạo bài** · High · Đề xuất

- [ ] 01 · Chuẩn bị dữ liệu bài hợp lệ và ghi số bài ban đầu.
- [ ] 02 · Guest gửi POST /posts → bị chặn.
- [ ] 03 · Student chưa xác minh thử tạo bài → bị chặn.
- [ ] 04 · Student bị khóa thử tạo bài → bị chặn.
- [ ] 05 · Kiểm tra không có bài, liên hệ hoặc ảnh mới từ ba lượt trên.
- [ ] 06 · Dùng Student ACTIVE đã xác minh làm đối chứng → tạo được bài.

[↑ Developer](#developer) · [Mục lục](#phân-công-kiểm-thử)

### TC-DEV-09

**Sửa và xóa bài của người khác** · High · PA4 §4.2

- [ ] 01 · Tạo FOUND ACTIVE của A, Claim PENDING của C, Student B không liên quan. Ghi trạng thái bài, ảnh, liên hệ, Claim và thông báo nếu bật.
- [ ] 02 · B gửi PATCH /posts/:id chỉ đổi tiêu đề → 403.
- [ ] 03 · Đọc lại dữ liệu → bài ACTIVE, tiêu đề cũ, chủ, ảnh, liên hệ, Claim PENDING và thông báo nếu có đều giữ nguyên.
- [ ] 04 · B gửi DELETE /posts/:id → 403.
- [ ] 05 · Đọc lại lần nữa → không thay đổi dữ liệu.
- [ ] 06 · A sửa tiêu đề cùng bài → lưu đúng tiêu đề mới, vẫn ACTIVE và Claim PENDING.
- [ ] 07 · Che dữ liệu riêng trong minh chứng và khôi phục bài thử.

[↑ Developer](#developer) · [Mục lục](#phân-công-kiểm-thử)

### TC-DEV-10

**Tự Claim, trùng Claim và gửi lại** · High · Đề xuất

- [ ] 01 · Chuẩn bị bài ACTIVE của A và Student B đủ điều kiện.
- [ ] 02 · A tự gửi Claim → không được phép.
- [ ] 03 · B gửi hợp lệ → một PENDING.
- [ ] 04 · B gửi lại cùng bài → bị từ chối, chỉ một PENDING.
- [ ] 05 · A từ chối Claim → trạng thái REJECTED, bài vẫn ACTIVE.
- [ ] 06 · B gửi mới → tạo PENDING khác ID, lịch sử REJECTED còn nguyên.

[↑ Developer](#developer) · [Mục lục](#phân-công-kiểm-thử)

### TC-DEV-11

**Hai lượt gửi Claim đồng thời** · High · Đề xuất

- [ ] 01 · Dùng DB test có hai kết nối, bài ACTIVE và cùng một Student chưa có Claim.
- [ ] 02 · Đồng bộ hai lần gửi Claim hợp lệ cho cùng bài và cùng người.
- [ ] 03 · Xác minh hai request thực sự chồng lấn.
- [ ] 04 · Đối chiếu hai phản hồi → chỉ một lượt tạo thành công.
- [ ] 05 · Đọc DB độc lập → đúng một Claim PENDING cho cặp Student/Post.
- [ ] 06 · Gỡ đồng bộ và khôi phục dữ liệu.

[↑ Developer](#developer) · [Mục lục](#phân-công-kiểm-thử)

### TC-DEV-12

**Tính nhất quán khi Accept** · High · Đề xuất

- [ ] 01 · Chuẩn bị bài ACTIVE có ít nhất hai Claim PENDING của hai tài khoản khác nhau.
- [ ] 02 · Chủ bài Accept A → thành công.
- [ ] 03 · Đọc sau commit bằng kết nối khác → bài RESOLVED.
- [ ] 04 · Kiểm tra A là Claim ACCEPTED duy nhất.
- [ ] 05 · Kiểm tra toàn bộ PENDING còn lại chuyển REJECTED.
- [ ] 06 · Đối chiếu quyền liên hệ → chỉ các bên hợp lệ truy cập được liên hệ đối phương.
- [ ] 07 · Nếu bật FR-09, đối chiếu từng thông báo quyết định, không gửi trùng.

[↑ Developer](#developer) · [Mục lục](#phân-công-kiểm-thử)

### TC-DEV-13

**Rollback trước COMMIT** · High · PA4 §4.2

- [ ] 01 · Chỉ thực hiện ở local với Developer. Tạo FOUND ACTIVE có C-A và C-B PENDING. Lưu trạng thái, mốc quyết định và thông báo nếu có.
- [ ] 02 · Dùng điểm thử của transaction để mô phỏng lỗi DB sau cập nhật Post/Claim thật, trước COMMIT trên cùng kết nối, độc lập FR-09.
- [ ] 03 · Chủ bài Accept C-A → xác nhận điểm thử được gọi đúng lúc.
- [ ] 04 · Đối chiếu lỗi có kiểm soát → không lộ stack trace, SQL hay liên hệ.
- [ ] 05 · Sau khi request kết thúc, đọc qua kết nối khác → Post vẫn ACTIVE.
- [ ] 06 · Đối chiếu C-A và C-B → cả hai vẫn PENDING, mốc quyết định không đổi.
- [ ] 07 · C-A thử đọc liên hệ chủ → 403.
- [ ] 08 · Gỡ điểm gây lỗi rồi thử Accept C-A lại → C-A ACCEPTED, C-B REJECTED, Post RESOLVED.
- [ ] 09 · Nếu ghi thông báo trong cùng transaction, dùng dữ liệu riêng thử lỗi ở bước đó → rollback không lưu thông báo, retry không tạo trùng.
- [ ] 10 · Luôn gỡ điểm thử kể cả khi thất bại. Lưu đối chiếu trước/sau và đặt lại dữ liệu.

[↑ Developer](#developer) · [Mục lục](#phân-công-kiểm-thử)

### TC-DEV-14

**Hai quyết định Accept đồng thời** · High · PA4 §4.2

- [ ] 01 · Chuẩn bị FOUND ACTIVE có A và B PENDING, hai kết nối PostgreSQL, trạng thái và số thông báo nếu bật.
- [ ] 02 · Chủ bài gửi đồng thời Accept A và B. Đồng bộ trước khi lấy khóa trong bộ test local.
- [ ] 03 · Xác nhận hai kết nối riêng và hai thao tác chồng lấn.
- [ ] 04 · Chờ cả hai kết thúc → đúng một thành công và một 409.
- [ ] 05 · Đọc DB độc lập → bài RESOLVED, Claim thành công là ACCEPTED duy nhất, Claim kia REJECTED, không còn PENDING.
- [ ] 06 · Nếu FR-09 bật, kiểm tra đúng hai thông báo mới, mỗi Claimant nhận một quyết định.
- [ ] 07 · Gửi lại Accept cho Claim thua → 409, không đổi trạng thái hoặc số thông báo.
- [ ] 08 · Gỡ điểm đồng bộ và khôi phục dữ liệu.

[↑ Developer](#developer) · [Mục lục](#phân-công-kiểm-thử)

### TC-DEV-15

**Báo cáo thứ ba, báo cáo trùng và người thứ tư** · High · PA4 §4.2

- [ ] 01 · Chuẩn bị bài ACTIVE không có báo cáo, bốn Student đã xác minh khác chủ và Admin. Chưa xử lý hàng đợi trong lúc thử.
- [ ] 02 · R1 báo SPAM → một người PENDING, bài ACTIVE.
- [ ] 03 · R2 báo SPAM → hai người PENDING, bài ACTIVE.
- [ ] 04 · R1 báo lại → bị từ chối, vẫn hai người và bài còn tìm được.
- [ ] 05 · R3 báo SPAM → ba người PENDING, bài REPORTED, previous_status = ACTIVE.
- [ ] 06 · Nếu FR-09 bật, chủ bài nhận đúng một POST_REPORTED.
- [ ] 07 · Tìm tiêu đề qua GET /posts → không thấy bài.
- [ ] 08 · Admin mở GET /admin/queue → một mục đúng ID với ba người báo cáo.
- [ ] 09 · R4 gửi báo cáo → đối chiếu số người PENDING và xác nhận trạng thái vẫn REPORTED, previous_status vẫn ACTIVE.
- [ ] 10 · Kiểm tra hàng đợi vẫn một mục và không có thông báo ngưỡng trùng nếu FR-09 bật.
- [ ] 11 · Lưu các mốc đếm, tạo lại dữ liệu trước lần chạy tiếp.

[↑ Developer](#developer) · [Mục lục](#phân-công-kiểm-thử)

### TC-DEV-16

**Giới hạn trên bài không ACTIVE** · High · Đề xuất

- [ ] 01 · Chuẩn bị bản độc lập cho từng trạng thái, chủ bài và Student khác đã xác minh.
- [ ] 02 · Chủ thử sửa RESOLVED → bị chặn.
- [ ] 03 · Student khác gửi Claim cho RESOLVED → bị chặn.
- [ ] 04 · Chủ thử sửa REPORTED → bị chặn.
- [ ] 05 · Student khác gửi Claim cho REPORTED → bị chặn.
- [ ] 06 · Chủ thử sửa CLOSED → bị chặn.
- [ ] 07 · Student khác gửi Claim cho CLOSED → bị chặn.
- [ ] 08 · Đọc lại từng bài và danh sách Claim → dữ liệu cũ nguyên vẹn, không sinh Claim mới.

[↑ Developer](#developer) · [Mục lục](#phân-công-kiểm-thử)

### TC-DEV-17

**Khóa câu hỏi xác minh khi chờ Claim** · High · Đề xuất

- [ ] 01 · Tạo FOUND ACTIVE chưa có Claim. Chủ bài sửa câu hỏi → xác nhận sửa được.
- [ ] 02 · Student khác gửi Claim hợp lệ → PENDING.
- [ ] 03 · Chủ bài thử thay câu hỏi → bị từ chối.
- [ ] 04 · Đọc lại → câu hỏi, bằng chứng và trạng thái Claim giữ nguyên.
- [ ] 05 · Chủ bài chỉ sửa tiêu đề → lưu được, câu hỏi không đổi.

[↑ Developer](#developer) · [Mục lục](#phân-công-kiểm-thử)

### TC-DEV-18

**Khóa Student có phiên chưa hết hạn** · High · Đề xuất

- [ ] 01 · Chuẩn bị Student có phiên còn hiệu lực và nhiều Claim PENDING đã gửi.
- [ ] 02 · Dùng phiên gọi API bảo vệ trước khi khóa → được phép.
- [ ] 03 · Admin khóa Student thử kèm lý do hợp lệ.
- [ ] 04 · Dùng lại phiên cũ trước khi hết hạn → bị chặn.
- [ ] 05 · Thử gửi Claim mới → không tạo Claim.
- [ ] 06 · Đọc DB độc lập → mọi Claim PENDING đã gửi bởi người bị khóa đều CANCELLED.
- [ ] 07 · Đối chiếu Claim của Student khác trên bài độc lập → không đổi.
- [ ] 08 · Khôi phục tài khoản thử và thu hồi phiên.

[↑ Developer](#developer) · [Mục lục](#phân-công-kiểm-thử)


## Tester + Developer

**Phối hợp với Developer · 3 ca**

Developer chuẩn bị tài khoản, dữ liệu và báo cáo CI. Oken283 kiểm tra phản hồi API trên staging, đối chiếu quyền liên hệ R1–R16 và ghi nhận sai lệch.

- [TC-NF-03 · Ẩn liên hệ trong phản hồi thông thường](#tc-nf-03) · Đề xuất
- [TC-NF-04 · Quyền bị từ chối · R1–R10](#tc-nf-04)
- [TC-NF-05 · Cấp và thu hồi quyền liên hệ · R11–R16](#tc-nf-05) · Đề xuất

### TC-NF-03

**Ẩn liên hệ trong phản hồi thông thường** · High · Đề xuất

- [ ] 01 · Chuẩn bị bài và Claim có số điện thoại, nơi giữ đồ, email thử dễ nhận biết. Chỉ kiểm tra thông tin được bảo vệ.
- [ ] 02 · Với Guest, đọc danh sách và chi tiết công khai → không lộ liên hệ riêng.
- [ ] 03 · Với Student ngoài cuộc, đọc danh sách và chi tiết công khai → không lộ liên hệ riêng.
- [ ] 04 · Với chủ bài, đọc danh sách và chi tiết công khai → không lộ liên hệ riêng.
- [ ] 05 · Với Claimant PENDING, đọc danh sách và chi tiết công khai → không lộ liên hệ riêng.
- [ ] 06 · Với Claimant ACCEPTED, đọc danh sách và chi tiết công khai → không lộ liên hệ riêng.
- [ ] 07 · Với Admin, đọc danh sách và chi tiết công khai → không lộ liên hệ riêng.
- [ ] 08 · Chủ bài đọc danh sách bài cá nhân → không có trường liên hệ riêng trong DTO thông thường.
- [ ] 09 · Đọc danh sách Claim bằng chủ bài → không lộ liên hệ riêng.
- [ ] 10 · Đọc phản hồi Accept → không trả liên hệ trực tiếp.
- [ ] 11 · Đọc phản hồi Reject → không trả liên hệ trực tiếp.
- [ ] 12 · Kiểm tra cả trường lồng nhau và thông báo lỗi. Lưu bản đã che dữ liệu.

[↑ Tester + Developer](#tester--developer) · [Mục lục](#phân-công-kiểm-thử)

### TC-NF-04

**Quyền bị từ chối · R1–R10** · High · PA4 §4.2

- [ ] 01 · Chuẩn bị P1 FOUND ACTIVE có C-PEND, C-REJ và P2 RESOLVED có C-ACC. Dùng cùng chủ, ba Claimant khác nhau, Student ngoài cuộc và Admin.
- [ ] 02 · Xác nhận ID tồn tại. Dùng GET /posts/:id/contact cho Post và GET /claims/:id/contact cho Claim.
- [ ] 03 · R1 · Guest đọc P1 → 401.
- [ ] 04 · R2 · Student không có Claim đọc P1 → 403.
- [ ] 05 · R3 · Người gửi C-PEND đọc P1 → 403.
- [ ] 06 · R4 · Người gửi C-REJ đọc P1 → 403.
- [ ] 07 · R5 · Người chỉ được ACCEPTED trên P2 đọc P1 → 403.
- [ ] 08 · R6 · Admin không liên quan đọc P1 → 403.
- [ ] 09 · R7 · Guest đọc C-ACC → 401.
- [ ] 10 · R8a · Student ngoài cuộc đọc C-ACC → 403.
- [ ] 11 · R8b · Chính Claimant đọc C-ACC qua endpoint dành cho chủ bài → 403.
- [ ] 12 · R8c · Admin không liên quan đọc C-ACC → 403.
- [ ] 13 · R9 · Chủ bài đọc C-PEND → 403.
- [ ] 14 · R10 · Chủ bài đọc C-REJ → 403.
- [ ] 15 · Soát từng phản hồi → không có số điện thoại, nơi giữ đồ, email riêng hay stack trace.
- [ ] 16 · Chạy lại ma trận bằng Postman/Newman trên staging và đối chiếu với Jest/Supertest.
- [ ] 17 · Lưu báo cáo đã che dữ liệu và giữ bộ mẫu cho NF-05.

[↑ Tester + Developer](#tester--developer) · [Mục lục](#phân-công-kiểm-thử)

### TC-NF-05

**Cấp và thu hồi quyền liên hệ · R11–R16** · High · Đề xuất

- [ ] 01 · Dùng P1, P2 và các Claim của NF-04. Tạo bản dữ liệu độc lập cho mỗi phép đổi trạng thái.
- [ ] 02 · R11 · Chủ bài ACTIVE đọc liên hệ P1 → 200, chỉ liên hệ của chính bài.
- [ ] 03 · R12 · Người có C-ACC đọc liên hệ P2 khi cả hai tài khoản ACTIVE → 200, đúng chủ bài.
- [ ] 04 · R13 · Chủ P2 đọc C-ACC → 200, đúng email trường đã xác minh của Claimant.
- [ ] 05 · R14a · Khóa Claimant sau ACCEPTED → chủ còn hoạt động đọc liên hệ Claimant bị 403.
- [ ] 06 · R14b · Trên bản khác khóa chủ → Claimant còn hoạt động đọc liên hệ chủ bị 403.
- [ ] 07 · R14c · Thử phiên cũ của bên bị khóa → bị chặn.
- [ ] 08 · R15a · Tự hoàn tất LOST từ ACTIVE theo F02 → PENDING thành REJECTED, Claimant cũ đọc liên hệ bị 403.
- [ ] 09 · R15b · Lặp với FOUND → không sinh ACCEPTED, người ngoài đọc liên hệ bị 403.
- [ ] 10 · R16a · Chuyển P2 từ RESOLVED sang REPORTED → người có C-ACC đọc liên hệ chủ bị 403.
- [ ] 11 · R16b · Chủ P2 đọc liên hệ C-ACC khi REPORTED → 403.
- [ ] 12 · Kiểm tra phản hồi bị từ chối không lộ dữ liệu. Khôi phục tài khoản và bài.

[↑ Tester + Developer](#tester--developer) · [Mục lục](#phân-công-kiểm-thử)


## Tester + Designer

**Phối hợp với Designer · 4 ca**

anhta-0207 dẫn buổi usability và cung cấp bằng chứng giao diện. Oken283 bấm giờ, ghi nhận kết quả và cùng Designer kiểm tra các trình duyệt, thiết bị thật và thao tác bàn phím còn thiếu.

- [TC-NF-07 · Khả năng sử dụng · 5 sinh viên](#tc-nf-07)
- [TC-NF-08 · Giao diện và độ rộng màn hình](#tc-nf-08)
- [TC-NF-09 · Thiết bị di động thật](#tc-nf-09) · Đề xuất
- [TC-NF-11 · Bàn phím và focus](#tc-nf-11) · Đề xuất

### TC-NF-07

**Khả năng sử dụng · 5 sinh viên** · Medium · PA4 §4.2

- [ ] 01 · Mời 5 sinh viên ngoài nhóm, chưa dùng ứng dụng, chưa xem Figma. Xin đồng ý ghi hình trước khi ghi.
- [ ] 02 · Chuẩn bị Chrome 1366 px, tài khoản đã xác minh, trang chủ đã đăng nhập và ảnh vi-den.jpg dưới 5 MB trên Desktop.
- [ ] 03 · Thống nhất Designer dẫn buổi, Tester bấm giờ. Dùng tác vụ ví đen nhặt ở căng-tin Nguyễn Văn Cừ lúc 11:30 hôm nay, số thử 0900000123. Thực hiện sau mốc giờ đó.

#### Người tham gia S01

- [ ] 04 · Đọc nhiệm vụ, xác nhận đã hiểu, không hướng dẫn giao diện. Bấm giờ khi nói “Bắt đầu”.
- [ ] 05 · Ghi lỗi, câu hỏi và chỗ dừng lâu, không gợi ý.
- [ ] 06 · Dừng khi chi tiết bài mới hiện hoặc hết 5 phút. Ghi số giây.
- [ ] 07 · Kiểm tra FOUND, tiêu đề, danh mục, cơ sở, giờ không ở tương lai, ảnh, câu hỏi xác minh và liên hệ.
- [ ] 08 · Hỏi bước khó nhất, ô khó hiểu và điều muốn sửa. Lưu phiếu ẩn danh.

#### Người tham gia S02

- [ ] 09 · Đọc nhiệm vụ, xác nhận đã hiểu, không hướng dẫn giao diện. Bấm giờ khi nói “Bắt đầu”.
- [ ] 10 · Ghi lỗi, câu hỏi và chỗ dừng lâu, không gợi ý.
- [ ] 11 · Dừng khi chi tiết bài mới hiện hoặc hết 5 phút. Ghi số giây.
- [ ] 12 · Kiểm tra FOUND, tiêu đề, danh mục, cơ sở, giờ không ở tương lai, ảnh, câu hỏi xác minh và liên hệ.
- [ ] 13 · Hỏi bước khó nhất, ô khó hiểu và điều muốn sửa. Lưu phiếu ẩn danh.

#### Người tham gia S03

- [ ] 14 · Đọc nhiệm vụ, xác nhận đã hiểu, không hướng dẫn giao diện. Bấm giờ khi nói “Bắt đầu”.
- [ ] 15 · Ghi lỗi, câu hỏi và chỗ dừng lâu, không gợi ý.
- [ ] 16 · Dừng khi chi tiết bài mới hiện hoặc hết 5 phút. Ghi số giây.
- [ ] 17 · Kiểm tra FOUND, tiêu đề, danh mục, cơ sở, giờ không ở tương lai, ảnh, câu hỏi xác minh và liên hệ.
- [ ] 18 · Hỏi bước khó nhất, ô khó hiểu và điều muốn sửa. Lưu phiếu ẩn danh.

#### Người tham gia S04

- [ ] 19 · Đọc nhiệm vụ, xác nhận đã hiểu, không hướng dẫn giao diện. Bấm giờ khi nói “Bắt đầu”.
- [ ] 20 · Ghi lỗi, câu hỏi và chỗ dừng lâu, không gợi ý.
- [ ] 21 · Dừng khi chi tiết bài mới hiện hoặc hết 5 phút. Ghi số giây.
- [ ] 22 · Kiểm tra FOUND, tiêu đề, danh mục, cơ sở, giờ không ở tương lai, ảnh, câu hỏi xác minh và liên hệ.
- [ ] 23 · Hỏi bước khó nhất, ô khó hiểu và điều muốn sửa. Lưu phiếu ẩn danh.

#### Người tham gia S05

- [ ] 24 · Đọc nhiệm vụ, xác nhận đã hiểu, không hướng dẫn giao diện. Bấm giờ khi nói “Bắt đầu”.
- [ ] 25 · Ghi lỗi, câu hỏi và chỗ dừng lâu, không gợi ý.
- [ ] 26 · Dừng khi chi tiết bài mới hiện hoặc hết 5 phút. Ghi số giây.
- [ ] 27 · Kiểm tra FOUND, tiêu đề, danh mục, cơ sở, giờ không ở tương lai, ảnh, câu hỏi xác minh và liên hệ.
- [ ] 28 · Hỏi bước khó nhất, ô khó hiểu và điều muốn sửa. Lưu phiếu ẩn danh.
- [ ] 29 · Đếm lượt hợp lệ tự hoàn tất trong ≤ 180 giây → cần ít nhất 4/5. Có hướng dẫn hoặc sai dữ liệu thì không đạt.
- [ ] 30 · Ghi issue theo mã màn hình và control. Dọn bài thử, giữ phiếu ẩn danh và xóa video nội bộ sau khi nộp PA5.

[↑ Tester + Designer](#tester--designer) · [Mục lục](#phân-công-kiểm-thử)

### TC-NF-08

**Giao diện và độ rộng màn hình** · High · PA4 §4.2

- [ ] 01 · Chuẩn bị Student, Admin và bài 5 ảnh có tiêu đề dài 200 ký tự, mô tả có chuỗi dài không khoảng trắng.
- [ ] 02 · Kiểm tra SCR-01, 02a, 03, 04, 04b, 05, 06 cả khi có lỗi, 07, 08, 09, 09b, 10, 11 nếu áp dụng, 12, 13, 14, 15.

#### Playwright · Chromium

- [ ] 03 · 360 × 800 · Mở từng màn hình, chờ tải và chụp ảnh → scrollWidth ≤ innerWidth, chữ và nút không cắt hoặc chồng lấn.
- [ ] 04 · 768 × 1024 · Mở từng màn hình, chờ tải và chụp ảnh → scrollWidth ≤ innerWidth, chữ và nút không cắt hoặc chồng lấn.
- [ ] 05 · 1366 × 768 · Mở từng màn hình, chờ tải và chụp ảnh → scrollWidth ≤ innerWidth, chữ và nút không cắt hoặc chồng lấn.
- [ ] 06 · 1920 × 1080 · Mở từng màn hình, chờ tải và chụp ảnh → scrollWidth ≤ innerWidth, chữ và nút không cắt hoặc chồng lấn.

#### Playwright · Firefox

- [ ] 07 · 360 × 800 · Mở từng màn hình, chờ tải và chụp ảnh → scrollWidth ≤ innerWidth, chữ và nút không cắt hoặc chồng lấn.
- [ ] 08 · 768 × 1024 · Mở từng màn hình, chờ tải và chụp ảnh → scrollWidth ≤ innerWidth, chữ và nút không cắt hoặc chồng lấn.
- [ ] 09 · 1366 × 768 · Mở từng màn hình, chờ tải và chụp ảnh → scrollWidth ≤ innerWidth, chữ và nút không cắt hoặc chồng lấn.
- [ ] 10 · 1920 × 1080 · Mở từng màn hình, chờ tải và chụp ảnh → scrollWidth ≤ innerWidth, chữ và nút không cắt hoặc chồng lấn.

#### Playwright · WebKit

- [ ] 11 · 360 × 800 · Mở từng màn hình, chờ tải và chụp ảnh → scrollWidth ≤ innerWidth, chữ và nút không cắt hoặc chồng lấn.
- [ ] 12 · 768 × 1024 · Mở từng màn hình, chờ tải và chụp ảnh → scrollWidth ≤ innerWidth, chữ và nút không cắt hoặc chồng lấn.
- [ ] 13 · 1366 × 768 · Mở từng màn hình, chờ tải và chụp ảnh → scrollWidth ≤ innerWidth, chữ và nút không cắt hoặc chồng lấn.
- [ ] 14 · 1920 × 1080 · Mở từng màn hình, chờ tải và chụp ảnh → scrollWidth ≤ innerWidth, chữ và nút không cắt hoặc chồng lấn.
- [ ] 15 · So ảnh 360 px với SCR-04m, 05m, 06m → một cột, nút chính rộng hết khung.

#### Chrome thật · Lặp ở 360 và 1920 px khi có thiết bị phù hợp

- [ ] 16 · SCR-04 · Tìm kiếm và chọn bộ lọc.
- [ ] 17 · SCR-05 · Đổi ảnh.
- [ ] 18 · SCR-06 · Gửi thiếu dữ liệu → đọc được thông báo lỗi.
- [ ] 19 · SCR-08, SCR-10 và SCR-09b · Mở và đóng lần lượt từng popup.
- [ ] 20 · SCR-12 · Chọn một dòng hàng đợi.

#### Firefox thật · Lặp ở 360 và 1920 px khi có thiết bị phù hợp

- [ ] 21 · SCR-04 · Tìm kiếm và chọn bộ lọc.
- [ ] 22 · SCR-05 · Đổi ảnh.
- [ ] 23 · SCR-06 · Gửi thiếu dữ liệu → đọc được thông báo lỗi.
- [ ] 24 · SCR-08, SCR-10 và SCR-09b · Mở và đóng lần lượt từng popup.
- [ ] 25 · SCR-12 · Chọn một dòng hàng đợi.

#### Safari thật · Lặp ở 360 và 1920 px khi có thiết bị phù hợp

- [ ] 26 · SCR-04 · Tìm kiếm và chọn bộ lọc.
- [ ] 27 · SCR-05 · Đổi ảnh.
- [ ] 28 · SCR-06 · Gửi thiếu dữ liệu → đọc được thông báo lỗi.
- [ ] 29 · SCR-08, SCR-10 và SCR-09b · Mở và đóng lần lượt từng popup.
- [ ] 30 · SCR-12 · Chọn một dòng hàng đợi.
- [ ] 31 · Đo vùng chạm nút chính ở 360 px → ít nhất 44 × 44 px.
- [ ] 32 · Nếu có chuông FR-09, đo vùng chạm → ít nhất 44 × 44 px.
- [ ] 33 · Kiểm tra SCR-12 → bảng có thể cuộn trong khung, cả trang không cuộn ngang.
- [ ] 34 · Lưu ảnh hồi quy. Ghi lỗi kèm màn hình, trình duyệt và kích thước.

[↑ Tester + Designer](#tester--designer) · [Mục lục](#phân-công-kiểm-thử)

### TC-NF-09

**Thiết bị di động thật** · Medium · Đề xuất

#### Android · Chrome

- [ ] 01 · Ghi mẫu máy, phiên bản OS và trình duyệt. Mở ứng dụng trên máy thật.
- [ ] 02 · UC-03 · Tìm từ khóa, chọn bộ lọc và mở bài → xem được kết quả.
- [ ] 03 · UC-05 · Đăng nhập, điền FOUND và chọn ảnh từ máy → xem trước được.
- [ ] 04 · Gửi bài hợp lệ → mở được chi tiết bài mới.
- [ ] 05 · UC-07 · Đổi tài khoản, mở bài và gửi Claim hợp lệ → PENDING.
- [ ] 06 · Kiểm tra bàn phím, cuộn, vùng chạm và popup không cản thao tác. Lưu ảnh đã che dữ liệu.

#### iPhone · Safari

- [ ] 07 · Ghi mẫu máy, phiên bản OS và trình duyệt. Mở ứng dụng trên máy thật.
- [ ] 08 · UC-03 · Tìm từ khóa, chọn bộ lọc và mở bài → xem được kết quả.
- [ ] 09 · UC-05 · Đăng nhập, điền FOUND và chọn ảnh từ máy → xem trước được.
- [ ] 10 · Gửi bài hợp lệ → mở được chi tiết bài mới.
- [ ] 11 · UC-07 · Đổi tài khoản, mở bài và gửi Claim hợp lệ → PENDING.
- [ ] 12 · Kiểm tra bàn phím, cuộn, vùng chạm và popup không cản thao tác. Lưu ảnh đã che dữ liệu.
- [ ] 13 · Ghi rõ thiết bị nào chưa có để thử. Không dùng kết quả giả lập thay cho máy thật.

[↑ Tester + Designer](#tester--designer) · [Mục lục](#phân-công-kiểm-thử)

### TC-NF-11

**Bàn phím và focus** · Medium · Đề xuất

#### SCR-08

- [ ] 01 · Dùng Tab đến nút mở popup → thấy rõ focus.
- [ ] 02 · Mở bằng bàn phím → focus nằm trong popup.
- [ ] 03 · Nhấn Tab qua từng điều khiển → đúng thứ tự, không thoát popup.
- [ ] 04 · Nhấn Shift + Tab qua điều khiển đầu → quay vòng trong popup.
- [ ] 05 · Nhấn Esc → popup đóng, không gửi dữ liệu.
- [ ] 06 · Kiểm tra focus quay về nút đã mở popup.

#### SCR-09b

- [ ] 07 · Dùng Tab đến nút mở popup → thấy rõ focus.
- [ ] 08 · Mở bằng bàn phím → focus nằm trong popup.
- [ ] 09 · Nhấn Tab qua từng điều khiển → đúng thứ tự, không thoát popup.
- [ ] 10 · Nhấn Shift + Tab qua điều khiển đầu → quay vòng trong popup.
- [ ] 11 · Nhấn Esc → popup đóng, không gửi dữ liệu.
- [ ] 12 · Kiểm tra focus quay về nút đã mở popup.

#### SCR-10

- [ ] 13 · Dùng Tab đến nút mở popup → thấy rõ focus.
- [ ] 14 · Mở bằng bàn phím → focus nằm trong popup.
- [ ] 15 · Nhấn Tab qua từng điều khiển → đúng thứ tự, không thoát popup.
- [ ] 16 · Nhấn Shift + Tab qua điều khiển đầu → quay vòng trong popup.
- [ ] 17 · Nhấn Esc → popup đóng, không gửi dữ liệu.
- [ ] 18 · Kiểm tra focus quay về nút đã mở popup.

[↑ Tester + Designer](#tester--designer) · [Mục lục](#phân-công-kiểm-thử)

