# PA3 Section 5 — Review thiết kế dữ liệu

Ngày review: **12/11/2026**.

## Phạm vi và kết luận

Đã đọc section 5 trong [main.pdf](../../pa/PA3/src_latex/main.pdf), kiểm tra source LaTeX, sơ đồ, đặc tả và SQL tham chiếu; đối chiếu các quy tắc privacy và Claim trong PA2; chạy lại bộ kiểm tra SQL.

**Section 5 đáp ứng các nội dung chính của checklist thiết kế dữ liệu. Tuy nhiên, cần hoàn thiện phần ghi nhận thay đổi yêu cầu ở section 8 và cách cung cấp evidence khi nộp riêng PDF trước khi chốt tài liệu.**

Đây là đánh giá thiết kế và SQL tham chiếu, chưa phải nghiệm thu ứng dụng hoặc môi trường production.

## Kết quả theo checklist

| Yêu cầu | Đánh giá | Bằng chứng |
| --- | --- | --- |
| 5.1 ERD: tables, keys, relationships and cardinalities | **Đạt.** Ba sơ đồ đọc được, bao phủ 17 bảng nghiệp vụ; thể hiện PK/FK/UQ và cardinality. Ma trận quan hệ bổ sung đủ 27 FK, tính tùy chọn phía bảng con và chính sách xóa. `auth.users` là bảng do Supabase quản lý ngoài 17 bảng nghiệp vụ. | [ERD LaTeX][erd], [ma trận quan hệ][relationships], [DBML][dbml] |
| 5.2 Table specifications: columns, types, PK/FK/NOT NULL/UNIQUE/CHECK | **Đạt.** Đặc tả 126 cột có kiểu dữ liệu, ràng buộc và default khi áp dụng. Phân biệt CHECK cùng dòng với trigger/routine cho quy tắc liên bảng và deferred constraint trigger kiểm tra tại COMMIT. | [Table specifications][specs], [schema.sql][schema], [rules.sql][rules] |
| Normalisation: at least 3NF or justified exceptions | **Đạt ở mức tài liệu thiết kế.** Có functional dependencies và khóa ứng viên; giải thích các ngoại lệ Notification/Report, search vector và bản đồng bộ Auth, kèm cơ chế kiểm soát nhất quán. Không chỉ dựa vào UUID để khẳng định 3NF. | [Normalisation review][normalisation], ca T32 trong [kết quả kiểm tra][results] |
| Indexes for frequently queried fields, with rationale | **Đạt.** Liệt kê 25 index bổ sung, cột/predicate và truy vấn mục tiêu; phân biệt với index có sẵn từ PK/UNIQUE và nêu chi phí ghi. Không suy diễn rằng có index đồng nghĩa đạt NFR hiệu năng. | [Index specifications][indexes] |
| Check data design against PA2 privacy and claim business rules | **Đạt ở mức thiết kế và SQL tham chiếu.** Có ma trận đối chiếu và các ca kiểm tra privacy/Claim. Các quyết định cụ thể hóa hoặc khác mô tả PA2 cần được ghi nhận đầy đủ ở section 8. | [Ma trận PA2/OOD và evidence][evidence], [PA2 business rules][br], [PA2 NFR][nfr], [UC-07][uc07], [UC-08][uc08] |
| Commit diagrams/specifications and link evidence | **Đạt trong repo.** Commit `33d39e8` (`feat(pa3): complete data design and SQL verification`) chứa sơ đồ, đặc tả, SQL, script kiểm tra, kết quả và PDF. Các liên kết evidence tương đối trong PDF có đích tồn tại trong checkout hiện tại; cần lưu ý cách đóng gói khi nộp. | [Evidence][evidence], [README tái chạy][readme], [kết quả kiểm tra][results] |

Việc tổ chức **5.3.1 Normalisation** và **5.3.2 Indexes** dưới **5.3 Normalisation and Indexes** vẫn bao phủ đủ hai dòng cùng đánh số “5.3” trong checklist được cung cấp.

## Các điểm cần hoàn thiện

### 1. Ghi nhận thay đổi và làm rõ yêu cầu ở section 8

**Mức độ: cần hoàn thiện trước khi chốt tính nhất quán với PA2.**

[Section 8][changes] hiện vẫn là template với bảng trống. Trong khi đó, section 5 đã ghi rõ các quyết định hiện tại của PA3:

- Bài đăng bắt buộc **ít nhất một ảnh**, tối đa năm ảnh. Thiết kế này bám quyết định ở section 4.1/4.2; cần ghi nhận và thống nhất với các mô tả ảnh tùy chọn trong tài liệu đầu vào.
- Khi đủ **ba người báo cáo khác nhau**, bài chuyển `REPORTED` và bị ẩn khỏi truy vấn công khai. PA2 BR-03 yêu cầu chuyển vào hàng đợi; hành vi tự động ẩn là chi tiết được chọn ở PA3.
- Các mô tả PA2 về tiền kiểm trong Acceptance Criteria và hậu kiểm trong use case chưa tự động được giải quyết chỉ bằng việc chọn một cách triển khai ở PA3.

Cần bổ sung vào section 8: nội dung thay đổi/làm rõ, lý do, các FR/BR/UC hoặc Acceptance Criteria bị ảnh hưởng và phần thiết kế liên quan. Nếu còn chờ nhóm xác nhận, ghi rõ trạng thái đó; không trình bày như một thay đổi PA2 đã được duyệt.

Nguồn trực tiếp: đoạn cuối phần đối chiếu privacy/Claim trong [normalisation review][normalisation] đã nêu yêu cầu ghi nhận ở section 8.

### 2. Bảo đảm evidence truy cập được khi nộp riêng PDF

**Mức độ: cần xử lý theo hình thức nộp tài liệu.**

Các liên kết evidence trong PDF hiện dùng dạng `run:../../../docs/design/database/...`. Đã kiểm tra các đích này tồn tại khi PDF nằm đúng vị trí trong repo. Tuy nhiên, người nhận chỉ có một file PDF sẽ không có các artifact đi kèm; khả năng mở liên kết còn phụ thuộc trình đọc PDF.

Khi nộp, nên bổ sung liên kết repository tại commit cụ thể hoặc đóng gói kèm source/evidence và giữ đúng cấu trúc thư mục. Không coi đường dẫn tương đối trong checkout là bằng chứng rằng người chấm có thể mở evidence từ một PDF độc lập.

## Đối chiếu privacy và Claim

Các điểm quan trọng đã được thể hiện trong thiết kế và kiểm tra SQL:

- **BR-01:** chỉ tài khoản đã xác minh và đang ACTIVE được tạo Post/gửi Claim; chặn người chưa xác minh hoặc bị khóa.
- **BR-02/NFR-02:** thông tin liên hệ được tách khỏi dữ liệu công khai; projection không chứa liên hệ, câu trả lời hoặc proof key. Role browser không có quyền truy cập trực tiếp schema/routine liên quan.
- **UC-07:** Claim tham chiếu Post chung, hỗ trợ cả LOST và FOUND. FOUND bắt buộc câu trả lời xác minh; LOST cần mô tả hoặc ảnh. Chặn tự Claim.
- **UC-07 E2:** mỗi cặp Post/User chỉ có tối đa một Claim PENDING; có thể gửi lại sau REJECTED nếu Post còn ACTIVE.
- **UC-08:** mỗi Post tối đa một Claim ACCEPTED. Chấp nhận Claim, resolve Post, từ chối các Claim PENDING khác và tạo notification nằm trong cùng transaction.
- **Quyền đọc liên hệ:** chỉ đúng hai bên của Claim ACCEPTED được đọc liên hệ đối phương theo điều kiện trạng thái; Admin không có quyền đọc riêng chỉ vì vai trò Admin. Chủ bài được đọc liên hệ của chính bài mình.
- **UC-06:** tự đánh dấu Post RESOLVED không tự cấp quyền đọc liên hệ cho người khác; câu hỏi xác minh không được đổi khi có Claim PENDING.
- **Lịch sử:** xóa mềm và FK RESTRICT giữ lịch sử Claim/Report/audit.

Các actor/viewer UUID trong routine là đầu vào từ backend tin cậy, **không tự xác thực người dùng**. API phải lấy identity từ thông tin xác thực đã kiểm tra và thực hiện phân quyền endpoint như hợp đồng thiết kế đã nêu.

## Kiểm tra đã thực hiện và giới hạn

Đã chạy lại từ repository root:

```powershell
npm.cmd --prefix docs/design/database test
```

Kết quả: **32 passed, 0 failed** trên PGlite 0.5.16 với cơ sở dữ liệu in-memory mới. Kết quả lần chạy lại khớp artifact [verification-results.json][results] đã có trong repo.

Đã kiểm tra trực quan ba ERD trong PDF và kiểm tra các liên kết file của section 5 có đích tồn tại.

Phép kiểm tra này chưa bao phủ HTTP API, Supabase Auth, SMTP, Storage ACL/nội dung file thực tế, TLS/HTTPS, nhiều kết nối cạnh tranh hoặc benchmark NFR. Vì vậy, chưa có cơ sở khẳng định ứng dụng triển khai đã thỏa mãn toàn bộ privacy/NFR chỉ từ kết quả SQL này.

## Trạng thái thay đổi của lần review

Lần review này không sửa thiết kế, source LaTeX, SQL hoặc PDF và không tạo commit mới. File Markdown này ghi lại kết quả review; commit `33d39e8` là commit thiết kế đã tồn tại trước lần review.

[erd]: ../../pa/PA3/src_latex/sections/05-data-design/05.1-erd.tex
[relationships]: ../../pa/PA3/src_latex/sections/05-data-design/05.1-relationships.tex
[dbml]: database/erd.dbml
[specs]: ../../pa/PA3/src_latex/sections/05-data-design/05.2-table-specifications.tex
[schema]: database/schema.sql
[rules]: database/rules.sql
[normalisation]: ../../pa/PA3/src_latex/sections/05-data-design/05.3-normalisation-review.tex
[indexes]: ../../pa/PA3/src_latex/sections/05-data-design/05.3-indexes.tex
[evidence]: database/evidence.md
[results]: database/verification-results.json
[readme]: database/README.md
[br]: ../../pa/PA2/src_latex/sections/05-requirements/5.3-domain-requirements-and-business-rules.tex
[nfr]: ../../pa/PA2/src_latex/sections/05-requirements/5.2-non-functional-requirements.tex
[uc07]: ../../pa/PA2/src_latex/sections/07-use-case-specifications/7.7-use-case-uc-07.tex
[uc08]: ../../pa/PA2/src_latex/sections/07-use-case-specifications/7.8-use-case-uc-08.tex
[changes]: ../../pa/PA3/src_latex/sections/08-changes-to-requirements-since-pa2/08-changes-to-requirements-since-pa2.tex
