# PA3 OOD — Các điểm mâu thuẫn và yêu cầu làm rõ

Ngày tổng hợp: **12/11/2026**  
Trạng thái: **Chờ nhóm review và chốt**

Tài liệu này đối chiếu PA3 section 4.1 với PA2, PA3 section 2, section 6 và các ADR, nhằm thống nhất đầu vào trước khi hoàn thiện **4.2–4.6 (Class Diagram, Class Specifications, Sequence Diagrams, State Machines, Design Principles and Patterns)** và section 5.

Các phương án dưới đây là **đề xuất để thảo luận**, chưa phải quyết định của nhóm. Những quyết định đã ghi Accepted trong ADR được dẫn lại để kiểm tra tính nhất quán; tài liệu này không tự thay đổi ADR hay baseline PA2.

## Tổng hợp

| ID | Nội dung | Loại vấn đề | Cần chốt |
| --- | --- | --- | --- |
| OOD-01 | Claim chỉ thuộc FoundPost hay cả hai loại Post? | Mâu thuẫn nghiệp vụ | Phạm vi Claim và người có quyền duyệt |
| OOD-02 | Điều kiện bằng chứng khi gửi Claim | Mô tả chưa thống nhất | Trường bắt buộc theo từng loại bài |
| OOD-03 | Số ảnh của bài đăng | Mâu thuẫn bội số | Ảnh bắt buộc hay tùy chọn; số lượng tối đa |
| OOD-04 | Tiền kiểm, hậu kiểm và tự động ẩn bài | Mâu thuẫn giữa các phần; có hành vi chưa rõ | Khi nào vào hàng đợi, khi nào bị ẩn |
| OOD-05 | Vòng đời Post | Trạng thái chưa đủ định nghĩa | Trạng thái, sự kiện chuyển và quyền hiển thị |
| OOD-06 | Nguồn và quyền truy cập liên hệ | Thiếu ánh xạ giữa domain, UI và ADR | Liên hệ hai bên lấy từ đâu và được đọc khi nào |
| OOD-07 | Trường đại học và cơ sở | Thiếu chi tiết mô hình | Có tách University và Campus không? |
| OOD-08 | Xác minh và khóa tài khoản | Thiếu chi tiết mô hình | Phân biệt xác minh, khóa đăng nhập và khóa bởi Admin |
| OOD-09 | BR-04 và thuộc tính mở rộng | Thiếu truy vết yêu cầu | Căn cứ của quy tắc và phạm vi thuộc tính |

## OOD-01 — Phạm vi Claim và người duyệt

**Nguồn đối chiếu:** [PA3 §4.1 — Domain Model][ood], [PA3 §2 — Design Overview][overview], [PA2 UC-07][uc07], [PA2 UC-08][uc08].

- **4.1 hiện tại:** chỉ có quan hệ `FoundPost (1) — (0..*) Claim`; mô tả Claim là yêu cầu người mất gửi đến người nhặt. Section 2 cũng mô tả người nhặt là người duyệt.
- **UC-07:** cho gửi Claim đến cả bài Nhặt đồ và bài Mất đồ; UC-08 xác định **chủ bài** là người duyệt, có thể là người nhặt hoặc người mất.

| Loại bài | Người đăng | Người gửi Claim | Người duyệt theo UC-08 |
| --- | --- | --- | --- |
| Nhặt đồ | Người nhặt | Người mất | Chủ bài — người nhặt |
| Mất đồ | Người mất | Người nhặt | Chủ bài — người mất |

**Ví dụ phần đang thiếu trong 4.1:** A đăng “Mất ví tại Linh Trung”; B thấy bài và gửi “Mình đã nhặt được” kèm ảnh. UC-07 A3 cho phép, nhưng quan hệ chỉ nối FoundPost–Claim không biểu diễn được trường hợp này.

**Cần chốt:** giữ cả hai chiều theo UC-07/UC-08 hay thu hẹp Claim về bài Nhặt đồ? Nếu thu hẹp, cần ghi nhận thay đổi yêu cầu và cập nhật các màn hình tương ứng.

**Đề xuất:** giữ hai chiều; đổi quan hệ thành `Post (1) — (0..*) Claim`, mỗi Claim có đúng một người gửi; quyền duyệt thuộc chủ bài.

**Phần bị ảnh hưởng:** section 2, 4.1–4.5, section 5; SCR-05, SCR-08, SCR-09; truy vết FR-05/FR-06.

## OOD-02 — Câu trả lời xác minh và ảnh có thay thế nhau không?

**Nguồn đối chiếu:** [PA3 §4.1 — mô tả Claim][ood], [PA2 UC-07 — main flow, A3 và E3][uc07], [PA3 §6 — SCR-08/SCR-09][ui].

4.1 ghi người gửi phải trả lời câu hỏi xác minh **hoặc** cung cấp ảnh. Cách viết này có thể được hiểu rằng ảnh luôn thay thế được câu trả lời.

Theo UC-07, quy tắc thực tế phân theo loại bài:

| Bài nhận Claim | Dữ liệu bắt buộc | Dữ liệu tùy chọn |
| --- | --- | --- |
| Nhặt đồ | Câu trả lời câu hỏi xác minh | Ảnh bằng chứng |
| Mất đồ | Ít nhất một trong hai: mô tả nơi nhặt hoặc ảnh vật phẩm | Có thể cung cấp cả hai; không yêu cầu câu trả lời xác minh |

**Cần chốt:** xác nhận hai bộ điều kiện trên; tránh dùng một điều kiện “câu trả lời hoặc ảnh” cho mọi Claim.

**Đề xuất:** áp dụng đúng UC-07; thể hiện nhánh kiểm tra theo loại bài trong Class Specifications và sequence gửi Claim.

**Phần bị ảnh hưởng:** 4.1–4.4, section 5, SCR-08 và test case kiểm tra dữ liệu Claim.

## OOD-03 — Bài đăng có bắt buộc ảnh không?

**Nguồn đối chiếu:** [PA3 §4.1 — ItemMedia và bảng bội số][ood], [PA2 UC-05 — E2][uc05], [PA3 §6 — SCR-06, control 8][ui].

- **4.1:** `Post–ItemMedia` có bội số `1 : 1..*`, nghĩa là mỗi bài bắt buộc ít nhất một ảnh; mô hình chưa nêu giới hạn trên.
- **Section 6:** ảnh không bắt buộc, tối đa 5 ảnh JPG/PNG, mỗi ảnh không quá 5 MB. UC-05 cũng quy định giới hạn định dạng, dung lượng và số lượng.

**Cần chốt:** bài không có ảnh có được tạo không? Số lượng tối đa có giữ là 5 không?

**Đề xuất:** mỗi Post có `0..5` ItemMedia; cập nhật đồng thời hình Domain Model và bảng mô tả. Giới hạn này dành cho **ảnh bài đăng**; số ảnh bằng chứng của Claim cần được đặc tả riêng nếu hỗ trợ nhiều ảnh.

**Phần bị ảnh hưởng:** 4.1–4.4, section 5, SCR-05/SCR-06 và kiểm thử upload.

## OOD-04 — Cơ chế kiểm duyệt và thời điểm ẩn bài

**Nguồn đối chiếu:** [PA2 Acceptance Criteria — AC-F02-01, AC-F05-02 và giả định cuối mục][ac], [PA2 BR-03][rules], [PA2 UC-05][uc05], [PA2 UC-09][uc09], [PA2 UC-10][uc10], [PA3 §2][overview], [PA3 §4.1][ood], [PA3 §6 — phần đầu và SCR-12][ui].

Có hai vấn đề riêng cần phân biệt:

1. **Bài mới có cần duyệt trước không?** Acceptance Criteria PA2 còn mô tả gửi bài cho Admin xét duyệt và giả định duyệt trước khi công khai. Trong khi UC-05 và section 6 cho lưu bài Đang mở, hiển thị ngay.
2. **Đủ ngưỡng báo cáo có tự động ẩn không?** Section 2 và 4.1 ghi đủ ba báo cáo thì tự động ẩn và chuyển `REPORTED`. BR-03/UC-09 yêu cầu đưa vào hàng đợi; UC-10 mô tả Admin quyết định giữ/gỡ. Section 6 xác nhận hậu kiểm, nhưng chưa nói rõ bài đã đủ ngưỡng có tiếp tục công khai trong lúc chờ hay không. Chỉ riêng khái niệm “hậu kiểm” chưa đủ kết luận điều này.

**Cần chốt:** bài mới hiển thị ngay hay chờ duyệt? Khi đủ ba **người dùng khác nhau** báo cáo, bài còn công khai không? Sau khi Admin giữ bài, báo cáo cũ có tiếp tục tính vào ngưỡng đưa lại vào hàng đợi không?

**Đề xuất để thảo luận:** đăng công khai ngay; đủ ba người báo cáo thì vào hàng đợi; chỉ ẩn do kiểm duyệt khi Admin gỡ. Các báo cáo đã được xử lý không tự làm bài quay lại hàng đợi; vẫn giữ lịch sử và quy tắc mỗi người chỉ báo cáo một bài một lần.

**Phần bị ảnh hưởng:** Acceptance Criteria PA2; PA3 section 2, 4.1–4.5, section 5, SCR-04/SCR-12; section 7–8 và kế hoạch kiểm thử.

## OOD-05 — Định nghĩa trạng thái Post

**Nguồn đối chiếu:** [PA3 §4.1 — thuộc tính Post.status][ood], [PA2 UC-06][uc06], [PA2 UC-08][uc08], [PA2 UC-10][uc10], [PA3 §6 — SCR-07/SCR-09/SCR-12][ui].

4.1 liệt kê `ACTIVE`, `PENDING_VERIFICATION`, `RESOLVED`, `CLOSED`, `REPORTED`, nhưng chưa giải thích đầy đủ:

- `PENDING_VERIFICATION` là xác minh điều gì và ai thực hiện? Nếu dùng để chờ Admin duyệt bài mới thì lệch với thiết kế đăng ngay của section 6.
- `CLOSED` khác `RESOLVED` thế nào? UC-06 đã tìm được/đã trả đồ đều chuyển sang Đã giải quyết.
- Admin gỡ bài được biểu diễn ra sao? Chủ bài xóa bài dùng trạng thái hay dấu xóa mềm?
- `REPORTED` là vòng đời bài hay trạng thái kiểm duyệt? Có thể báo cáo một bài đã giải quyết mà vẫn giữ thông tin đã giải quyết không?

**Cần chốt:** danh sách trạng thái chính thức; sự kiện, vai trò và điều kiện của mỗi phép chuyển; quy tắc ẩn/hiện đi kèm.

**Đề xuất:** tách vòng đời bài khỏi tình trạng chờ kiểm duyệt. Không thêm trạng thái nếu chưa có luồng tạo ra/xử lý nó. Khi khóa tài khoản, ẩn bài đang mở theo trạng thái chủ bài, không tự đổi trạng thái bài — phù hợp SCR-12.

**Phần bị ảnh hưởng:** 4.1–4.5, section 5 và các màn hình hiển thị/truy vấn trạng thái.

## OOD-06 — Nguồn liên hệ và quyền đọc của hai bên

**Nguồn đối chiếu:** [PA3 §4.1 — BR-02][ood], [PA2 UC-08][uc08], [PA3 §6 — SCR-06/SCR-09][ui], [ADR-005 — Accepted][contact-adr].

- 4.1 đặt liên hệ cá nhân ở User và chủ yếu mô tả mở liên hệ cho Claimant.
- SCR-06 có ô liên hệ bắt buộc khi đăng bài; UC-08 yêu cầu mở liên hệ **cho cả hai bên** khi chấp nhận Claim.
- ADR-005 đã quyết định lưu liên hệ bài đăng riêng, quan hệ 1–1 với bài; API danh sách/chi tiết không trả liên hệ. Việc đọc đi qua endpoint riêng và kiểm tra quyền.

Đặt liên hệ ở User trong mô hình khái niệm không tự nó mâu thuẫn với việc tách bảng ở mức cài đặt. Điểm thiếu là cách ánh xạ và nguồn dữ liệu cho từng bên.

**Cần làm rõ:** liên hệ chủ bài lấy từ dữ liệu nhập khi đăng bài; còn liên hệ Claimant lấy từ hồ sơ, email đã xác minh hay ô nhập khi gửi Claim? Nguồn này chưa được chỉ rõ trong các form đã đối chiếu. Liên hệ có được thay đổi sau khi Claim được chấp nhận không?

**Đề xuất:** giữ quyết định ADR-005; bổ sung đối tượng liên hệ và ContactAccessService ở mức thiết kế. Chốt nguồn liên hệ Claimant trước khi đặc tả method và schema. Chủ bài được xem liên hệ của chính bài mình; chủ bài chỉ được xem liên hệ Claimant sau khi chấp nhận Claim tương ứng.

**Phần bị ảnh hưởng:** section 2, 4.1–4.4, section 5, SCR-06/SCR-08/SCR-09 và kiểm thử BR-02/NFR-02.

## OOD-07 — University và Campus

**Nguồn đối chiếu:** [PA3 §4.1 — University và quan hệ với Post][ood], [PA2 UC-12][uc12], [PA2 UC-13][uc13], [PA3 §6 — bộ lọc cơ sở và form đăng bài][ui].

4.1 chỉ có University gắn trực tiếp với Post. Trong khi UC-12/UC-13 phân biệt trường, danh sách cơ sở và tên miền email; giao diện chọn cơ sở cụ thể.

**Cần chốt:** một trường có nhiều cơ sở không? Mỗi Post gắn với đúng một cơ sở hay chỉ với trường? Tên miền được quản lý ở cấp nào?

**Đề xuất:** `University (1) — (0..*) Campus`; mỗi Post thuộc một Campus. Tên miền email được quản lý ở cấp University; số lượng tên miền cần thống nhất trước khi thiết kế dữ liệu. Đây là bổ sung chi tiết thiết kế, chưa phải bằng chứng rằng mọi phần của mô hình khái niệm hiện tại đều sai.

**Phần bị ảnh hưởng:** 4.1–4.3, section 5; tìm kiếm, tạo bài và duyệt trường.

## OOD-08 — Xác minh email và các loại khóa tài khoản

**Nguồn đối chiếu:** [PA3 §4.1 — User][ood], [PA2 UC-01][uc01], [PA2 UC-02][uc02], [PA2 UC-10][uc10], [ADR-003 — Accepted][auth-adr].

4.1 chỉ liệt kê User.status là `ACTIVE/BANNED`, trong khi UC-01 lưu tài khoản chưa xác minh. UC-02 còn có khóa đăng nhập 15 phút sau năm lần sai; UC-10 có khóa tài khoản bởi Admin và kết thúc phiên.

**Cần chốt:** biểu diễn tài khoản chưa xác minh thế nào? Phân biệt khóa đăng nhập tạm thời với khóa bởi Admin ra sao? `GUEST` là vai trò lưu trong tài khoản hay chỉ ngữ cảnh truy cập không đăng nhập?

**Đề xuất:** biểu diễn riêng xác minh email, trạng thái tài khoản và thời hạn khóa đăng nhập. Guest là ngữ cảnh chưa đăng nhập, không cần tạo tài khoản Guest trong CSDL. Việc xác thực vẫn theo ADR-003, không tự bổ sung cơ chế lưu mật khẩu riêng.

**Phần bị ảnh hưởng:** 4.1–4.5, section 5 và middleware kiểm tra quyền/trạng thái tài khoản.

## OOD-09 — BR-04 và thuộc tính chưa có truy vết rõ

**Nguồn đối chiếu:** [PA2 Business Rules][rules], [PA3 §2][overview], [PA3 §4.1][ood], [PA2 Functional Requirements][fr], [PA3 §6 — các form][ui].

- Section 2 có BR-04; 4.1 nói bốn quy tắc được kế thừa từ PA2. Tuy nhiên bảng Business Rules PA2 chỉ khai báo BR-01 đến BR-03. Nghiệp vụ duyệt Claim có căn cứ ở FR-05/FR-06 và UC-08, nhưng mã BR-04 chưa được khai báo trong baseline đó.
- `rewardAmount`, `privateIdentifier`, `storageLocation`, `studentId` xuất hiện trong domain model nhưng chưa có luồng nhập/cập nhật tương ứng rõ trong những form đã đối chiếu. Không thể từ đó kết luận chúng đã bị loại khỏi phạm vi; cần chỉ ra yêu cầu hoặc quyết định hỗ trợ chúng.

**Cần chốt:** BR-04 là quy tắc bổ sung tại PA3 hay chỉ là lỗi dẫn mã? Các thuộc tính trên có thuộc phạm vi triển khai không; nếu có thì nhập ở đâu, bắt buộc hay tùy chọn, ai được xem?

**Đề xuất:** dùng FR-05/FR-06/UC-08 để truy vết luồng Claim. Nếu chính thức thêm BR-04, ghi nhận ở section 8 và cập nhật section 7. Chỉ đưa thuộc tính mở rộng vào đặc tả cài đặt khi đã có căn cứ và quy tắc xử lý.

**Phần bị ảnh hưởng:** section 2, 4.1–4.3, section 5–8 và phạm vi PA5.

## Cách ghi nhận kết quả review

Ưu tiên chốt OOD-01 đến OOD-06 trước vì chúng quyết định quan hệ lớp, điều kiện xử lý và state machine. Khi đã chốt, cần sửa đồng thời hình, bảng mô tả và văn bản liên quan; chỉ ghi chú ở đầu 4.2 sẽ chưa loại bỏ mâu thuẫn trong 4.1.

Team có thể phản hồi theo bảng dưới đây. Để trống khi chưa quyết định; các đề xuất ở trên không được coi là đã duyệt.

| ID | Quyết định của nhóm | Người xác nhận / ngày | File hoặc mục cần cập nhật |
| --- | --- | --- | --- |
| OOD-01 | | | |
| OOD-02 | | | |
| OOD-03 | | | |
| OOD-04 | | | |
| OOD-05 | | | |
| OOD-06 | | | |
| OOD-07 | | | |
| OOD-08 | | | |
| OOD-09 | | | |

Các lớp service, repository và adapter dự kiến thêm trong 4.2 là phần cụ thể hóa thiết kế cài đặt. Việc chúng chưa xuất hiện trong Domain Model 4.1 không phải là mâu thuẫn nghiệp vụ.

[ood]: ../../pa/PA3/src_latex/sections/04-object-oriented-design/04-object-oriented-design.tex
[overview]: ../../pa/PA3/src_latex/sections/02-design-overview/02-design-overview.tex
[ui]: ../../pa/PA3/src_latex/sections/06-user-interface-and-user-experience-design/06-user-interface-and-user-experience-design.tex
[fr]: ../../pa/PA2/src_latex/sections/05-requirements/5.1-functional-requirements.tex
[rules]: ../../pa/PA2/src_latex/sections/05-requirements/5.3-domain-requirements-and-business-rules.tex
[ac]: ../../pa/PA2/src_latex/sections/05-requirements/5.4-acceptance-criteria.tex
[uc01]: ../../pa/PA2/src_latex/sections/07-use-case-specifications/7.1-use-case-uc-01.tex
[uc02]: ../../pa/PA2/src_latex/sections/07-use-case-specifications/7.2-use-case-uc-02.tex
[uc05]: ../../pa/PA2/src_latex/sections/07-use-case-specifications/7.5-use-case-uc-05.tex
[uc06]: ../../pa/PA2/src_latex/sections/07-use-case-specifications/7.6-use-case-uc-06.tex
[uc07]: ../../pa/PA2/src_latex/sections/07-use-case-specifications/7.7-use-case-uc-07.tex
[uc08]: ../../pa/PA2/src_latex/sections/07-use-case-specifications/7.8-use-case-uc-08.tex
[uc09]: ../../pa/PA2/src_latex/sections/07-use-case-specifications/7.9-use-case-uc-09.tex
[uc10]: ../../pa/PA2/src_latex/sections/07-use-case-specifications/7.10-use-case-uc-10.tex
[uc12]: ../../pa/PA2/src_latex/sections/07-use-case-specifications/7.12-use-case-uc-12.tex
[uc13]: ../../pa/PA2/src_latex/sections/07-use-case-specifications/7.13-use-case-uc-13.tex
[contact-adr]: adr/ADR-005-contact-info-isolation.md
[auth-adr]: adr/ADR-003-auth-supabase-via-api.md
