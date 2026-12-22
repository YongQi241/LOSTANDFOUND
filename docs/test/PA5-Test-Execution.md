# PA5 · Nhật ký kiểm thử LOSTANDFOUND

**Tester** Oken283 · [Issue #80](https://github.com/YongQi241/LOSTANDFOUND/issues/80) · Nhánh đề xuất `pa5/test-execution-automation`

[PA4 kế hoạch](https://github.com/YongQi241/LOSTANDFOUND/blob/main/pa/PA4/src_latex/sections/02-test-plan.tex) · [Đặc tả F và NF](https://github.com/YongQi241/LOSTANDFOUND/blob/main/pa/PA4/src_latex/sections/04-test-cases.tex) · [Đặc tả DEV](https://github.com/YongQi241/LOSTANDFOUND/blob/main/pa/PA4/src_latex/sections/04.2-technical-test-specifications.tex) · [Truy vết](https://github.com/YongQi241/LOSTANDFOUND/blob/main/pa/PA4/src_latex/sections/05-traceability.tex) · [Báo cáo PA5](https://github.com/YongQi241/LOSTANDFOUND/blob/main/pa/PA5/src_latex/sections/03-testing.tex)

## Trước khi chạy

1. Đặt mã lần chạy, ví dụ `RUN-01`. Thêm một dòng khi đổi build hoặc môi trường.
2. Ghi từng tình huống ở nhật ký, rồi cập nhật dòng tương ứng trong mục 3.2. Ô trống là dữ liệu cần điền.
3. Nếu phát hiện lỗi, ghi mục 3.3. Khi chạy lại, thêm dòng mới và giữ bằng chứng cũ.
4. Điền mục 3.5 khi chạy Playwright. Tổng hợp mục 3.1 sau cùng.

| Run ID | Ngày giờ VN | Người chạy | Local / staging | URL FE và API | SHA FE / BE | OS, trình duyệt, phiên bản | Bộ dữ liệu / cách reset |
|---|---|---|---|---|---|---|---|
| RUN-01 | | | | | | | |

### Điều kiện bắt đầu theo PA4 mục 2.6

- [x] BA và nhóm xác nhận phiên bản PA4, danh sách Must-have, phạm vi FR-09 và các ngoại lệ.
- [x] Đã ghi SHA, kiểm tra CI, lint, unit và smoke test FE, API, DB.
- [x] Đã xác nhận môi trường được phép ghi dữ liệu và tách biệt production.
- [ ] Có Guest, Student đã xác minh, chưa xác minh, bị khóa, Admin và tài khoản riêng cho các vai trò.
- [ ] Có bài LOST/FOUND, Claim, Report, danh mục và yêu cầu trường. Có cách khôi phục dữ liệu.
- [ ] Đã kiểm tra Auth, Storage và email cho các ca cần dịch vụ thật.

| Điều kiện còn thiếu | TC bị ảnh hưởng | Người xử lý | Link theo dõi | Ngày kiểm tra lại |
|---|---|---|---|---|
| | | | | |

## Nhật ký từng tình huống

Sao chép dòng cho mỗi tình huống, thiết bị hoặc lần chạy lại. Tên bằng chứng gợi ý `evidence/RUN-01/TC-F02/01-lost.png`. Che mật khẩu, token, cookie, email, số điện thoại và URL có chữ ký trước khi chia sẻ.

| Run | TC / bước | Tài khoản mẫu, dữ liệu và thao tác | Mong đợi | Thực tế / số đo | Trạng thái | Link bằng chứng | Bug / lý do chặn |
|---|---|---|---|---|---|---|---|
| RUN-01    | TC-F01/          |                                    |          |                 |            |                 |                  |
| RUN-01 | TC-F02 / LOST | Student đã xác minh tạo bài hợp lệ, 0 ảnh | Tạo bài ACTIVE | | Not Run | | |
| RUN-01 | TC-F02 / steps-02 | Điền đủ thông tin khác,  | Yêu cầu ảnh, không tạo bài | | Not Run | | |
| | | | | | Not Run | | |

## 3.2 · Kết quả theo mã PA4

**Not Run** chưa chạy · **Pass** đạt đủ bước áp dụng · **Fail** có kết quả sai · **Blocked** thiếu điều kiện để hoàn thành. Khi đang chạy dở, ghi các bước còn thiếu ở nhật ký và để trạng thái tổng trống cho tới khi kết luận. Nếu ngoài phạm vi, ghi N/A kèm quyết định của nhóm. Cột ưu tiên lấy từ PA4. Xác định Must-have theo phạm vi đã duyệt.

Ghi cấp độ vào cột Level. Với kết quả do Developer hoặc Designer cung cấp, ghi người chạy, link CI hoặc báo cáo và SHA tương ứng. Mỗi dòng dưới đây tóm tắt mục tiêu. Xem đặc tả PA4 để thực hiện đủ các bước.

### Chức năng (9)

| ID | Mục tiêu PA4 | Ưu tiên | Level | Run / nguồn | Thực tế | Trạng thái | Defect ID | Bằng chứng |
|---|---|---|---|---|---|---|---|---|
| TC-F01 | school registration, verification, login/logout, lockout and role access for valid and invalid accounts | High | | RUN-01| | Blocked | 7| |
| TC-F02 | post creation, validation, owner management and manual resolution | High | | RUN-01| | Not Run | | |
| TC-F03 | public search, detail, combined filters and empty results | High | | | | Not Run | | |
| TC-F04 | Claim submission for valid evidence and ineligible requests | High | | | | Not Run | | |
| TC-F05 | Claim acceptance, rejection and contact access | High | | | | Not Run | | |
| TC-F06 | distinct-report threshold and duplicate or ineligible reports | High | | | | Not Run | | |
| TC-F07 | Admin KEEP restores ACTIVE/RESOLVED, REMOVE and account bans enforce authorization | High | | | | Not Run | | |
| TC-F08 | category hide/show, public school-request submission and Admin approval/rejection | High | | | | Not Run | | |
| TC-F09 | notification recipients, events and read state when FR-09 is implemented | Medium | | | | Not Run | | |

### Phi chức năng (11)

| ID | Mục tiêu PA4 | Ưu tiên | Level | Run / nguồn | Thực tế | Trạng thái | Defect ID | Bằng chứng |
|---|---|---|---|---|---|---|---|---|
| TC-NF-01 | search/filter P95 ≤ 2 s with 100 virtual users for 5 minutes | High | System | k6 report, PR #102 | 100 VUs, 5 min. Dashboard P95 ≈ 1 s, HTTP errors 0%. | Pass | | [k6 summary](https://github.com/YongQi241/LOSTANDFOUND/blob/075911d2987f8212ebabbaeb3a5a51265e087c9c/docs/test/evidence/TC-NF-01/sumary-k6.png) |
| TC-NF-02 | P95 ≤ 2 s for the heaviest query with 100 virtual users | Medium | System | Local k6 run, PR #102 | 100 VUs, 5 min. P95 2.37 s against 2.00 s target, HTTP errors 0%. | Fail | | [k6 result](https://github.com/YongQi241/LOSTANDFOUND/blob/075911d2987f8212ebabbaeb3a5a51265e087c9c/docs/test/evidence/TC-NF-02/result.md) |
| TC-NF-03 | ordinary API responses omit protected contacts across account types | High | | | | Not Run | | |
| TC-NF-04 | contact endpoints deny unauthorized requests with valid existing resources | High | | | | Not Run | | |
| TC-NF-05 | contact endpoints allow entitled users and revoke access when eligibility changes | High | | | | Not Run | | |
| TC-NF-06 | HTTP requests to the web app and API are redirected to HTTPS | High | | | | Not Run | | |
| TC-NF-07 | first-time students create a complete post within 3 minutes without guidance | Medium | | | | Not Run | | |
| TC-NF-08 | core screens remain usable without page-level horizontal scrolling at 360–1920 px | High | | | | Not Run | | |
| TC-NF-09 | core flows work on a real Android phone and iPhone | Medium | | | | Not Run | | |
| TC-NF-10 | uptime ≥ 99% in weeks 10–11 with 5-minute checks | High | | | | Not Run | | |
| TC-NF-11 | keyboard navigation, visible focus and focus trap in popups SCR-08, SCR-09b, SCR-10 | Medium | | | | Not Run | | |

### Kỹ thuật (18)

| ID | Mục tiêu PA4 | Ưu tiên | Level | Run / nguồn | Thực tế | Trạng thái | Defect ID | Bằng chứng |
|---|---|---|---|---|---|---|---|---|
| TC-DEV-01 | registration accepts approved emails and rejects invalid names, unlisted or duplicate emails | High | | | | Not Run | | |
| TC-DEV-02 | registration checks 7/8/9-character passwords and matching confirmation | High | | | | Not Run | | |
| TC-DEV-03 | post validation rejects invalid type, fields, title, campus, category or verification question | High | | | | Not Run | | |
| TC-DEV-04 | zero-image LOST posts are published and zero-image FOUND posts are rejected | High | | | | Not Run | | |
| TC-DEV-05 | image count, decoded JPG/PNG content and size at 5 MB boundaries | High | | | | Not Run | | |
| TC-DEV-06 | phone/email format and incident-time boundaries against server time | High | | | | Not Run | | |
| TC-DEV-07 | incident-date filters include both endpoint days in Vietnam time and reject invalid or reversed ranges | Medium | | | | Not Run | | |
| TC-DEV-08 | guests, unverified students and banned users cannot create posts through the API | High | | | | Not Run | | |
| TC-DEV-09 | a student cannot edit or delete another student's post through the API | High | | | | Not Run | | |
| TC-DEV-10 | Claim submission rejects self-claims and duplicate PENDING Claims but allows resubmission after rejection | High | | | | Not Run | | |
| TC-DEV-11 | concurrent Claim submissions by the same student create only one PENDING Claim for a post | High | | | | Not Run | | |
| TC-DEV-12 | Claim acceptance atomically resolves the post and rejects other pending Claims, including notifications if enabled | High | | | | Not Run | | |
| TC-DEV-13 | a database failure before COMMIT rolls back Claim/Post independently of notifications | High | | | | Not Run | | |
| TC-DEV-14 | concurrent acceptance of two Claims leaves exactly one ACCEPTED Claim and one RESOLVED post | High | | | | Not Run | | |
| TC-DEV-15 | the third distinct report hides the post and duplicate or fourth reports preserve correct state | High | | | | Not Run | | |
| TC-DEV-16 | owner updates and new Claim submissions are rejected for non-ACTIVE posts | High | | | | Not Run | | |
| TC-DEV-17 | a FOUND post's verification question cannot change while a Claim is PENDING | High | | | | Not Run | | |
| TC-DEV-18 | banning a student blocks protected API requests with an unexpired token and cancels their pending Claims | High | | | | Not Run | | |

### Kiểm tra các nhánh dễ bỏ sót

Chỉ đánh dấu khi đã ghi kết quả và bằng chứng cho từng nhánh.

- [ ] F01 · Đăng nhập đúng/sai, đăng xuất, sai liên tiếp 5 lần, khóa 15 phút, đăng nhập sau khóa.
- [ ] F02 · Chủ bài tự hoàn tất cả LOST và FOUND. Claim PENDING bị REJECTED, liên hệ vẫn ẩn khi không có ACCEPTED.
- [ ] F07 · KEEP khôi phục đúng ACTIVE hoặc RESOLVED. Dùng bài riêng cho REMOVE.
- [ ] F08 · Ẩn danh mục, kiểm tra form tạo bài và bài cũ, hiện lại rồi tạo bài.
- [ ] F08 · Guest gửi yêu cầu trường hợp lệ, bỏ trống, sai miền và gửi trùng. Kiểm tra cả duyệt và từ chối.
- [ ] DEV-13 · Có bằng chứng rollback Claim/Post độc lập với thông báo.
- [ ] NF-01/02 · Ghi P95 thực đo, tải, thời lượng và báo cáo. Đúng 2.000 ms vẫn đạt ngưỡng.

## 3.3 · Danh sách lỗi

| ID / Issue | Tóm tắt | Severity | Priority | Trạng thái | TC phát hiện | Người xử lý | PR sửa | Retest / bằng chứng |
|---|---|---|---|---|---|---|---|---|
| | | | | | | | | |

### Phiếu tái hiện lỗi · sao chép cho từng lỗi

- **ID, TC, run, build** —
- **Điều kiện và dữ liệu mẫu** —
- **Các bước tái hiện** —
- **Kết quả mong đợi** —
- **Kết quả thực tế và số lần tái hiện / số lần thử** —
- **Ảnh, video hoặc log đã che dữ liệu** —
- **PR, SHA sau sửa, kết quả retest và regression** —

## 3.5 · Automated System Tests

Ghi tên test và link cố định tới script theo commit. Phân biệt Playwright local dùng PGlite với bản tích hợp dùng dịch vụ thật. Mỗi ca quyết định Claim dùng bài ACTIVE riêng với hai Claim PENDING.

| ID | UC / TC | Kịch bản và điều cần xác nhận | Link script | Run / môi trường | Kết quả thực tế | Trạng thái | Link report / trace |
|---|---|---|---|---|---|---|---|
| AT-01 | UC-05 / TC-F02 | LOST hợp lệ không ảnh tạo được bài ACTIVE | | | | Not Run | |
| AT-02 | UC-05 / TC-F02 | FOUND thiếu ảnh báo lỗi, không tạo bài | | | | Not Run | |
| AT-03 | UC-08 / TC-F05 | Accept một Claim, bài RESOLVED, Claim còn lại REJECTED, chỉ đúng hai bên xem được liên hệ | | | | Not Run | |
| AT-04 | UC-08 / TC-F05 | Reject một Claim, bài ACTIVE, Claim kia PENDING, người bị từ chối không xem được liên hệ | | | | Not Run | |

- **Lệnh chạy và phiên bản Playwright** —
- **Dữ liệu khởi tạo và cách reset giữa các lần chạy** —
- **Link CI, HTML report hoặc JSON đã rà soát** —
- **Số scenario thực sự chạy / số UC** — / —

## 3.1 · Tổng hợp thực thi

**Build chốt** —  
**Đơn vị đếm và nguồn dữ liệu từng cấp độ** —  
**Danh sách TC đang chạy dở hoặc chờ xác nhận** —

| Level | Planned | Executed | Passed | Failed | Blocked | Not Run | Nguồn / người xác nhận |
|---|---:|---:|---:|---:|---:|---:|---|
| Unit | | | | | | | |
| Integration | | | | | | | |
| System | | | | | | | |
| Acceptance | 13 | 13 | 13 | 0 | 0 | 0 | Team Lead xác nhận BA đã duyệt UC-01–UC-13 trong buổi walkthrough. |

Khi đã phân loại xong, kiểm tra `Executed = Passed + Failed` và `Planned = Executed + Blocked + Not Run`. Loại các ca N/A đã được duyệt khỏi Planned và ghi lý do. Chỉ tính kết quả cuối của mỗi ca trên build chốt. Tránh cộng trùng 4 scenario Playwright, 38 mã PA4 và các test con của CI.

### Đánh giá điều kiện kết thúc PA4

| Tiêu chí | Số liệu / link chứng minh | Đạt / Chưa đạt / Chờ | Việc còn lại và người phụ trách |
|---|---|---|---|
| Đã chạy 100% Must-have trên bản ứng viên cuối | … / … | | |
| Pass trên tổng Must-have ≥ 90% | … / … = …% | | |
| FR-01 đến FR-08 và UC-01 đến UC-13 đều truy vết được | | | |
| Không còn Critical/High mở. PM và BA duyệt các lỗi Medium/Low hoãn xử lý | | | |
| Ca bắt buộc BR-01 đến BR-04 và NFR-02 đều Pass | | | |
| NFR-01 đến NFR-04 đạt theo PA2 | TC-NF-01 Pass. TC-NF-02 Fail với P95 2,37 giây so với ngưỡng 2,00 giây. | Chưa đạt | Tối ưu và chạy lại TC-NF-02. |
| NFR-05 uptime ≥ 99% tuần 10–11, ghi Pending nếu chưa hết kỳ đo | | | |
| Đã retest lỗi sửa, smoke và regression cốt lõi đạt | | | |
| Báo cáo, bằng chứng và xác nhận của nhóm | | | |

**Kết luận Exit Criteria và lý do** — Chưa đạt. BA đã xác nhận 13 use case Must-have trong buổi walkthrough. TC-NF-02 chưa đạt ngưỡng hiệu năng của PA4.
**Blocker còn lại, ảnh hưởng và ngày dự kiến xử lý** —

## Bàn giao

| Người nhận | Nội dung | Link | Ngày / xác nhận |
|---|---|---|---|
| BA · 2.2 | Trạng thái từng chức năng, TC đối chiếu, giới hạn | | |
| Lead | Báo cáo 3.1–3.3 và 3.5, PR, bằng chứng, lỗi mở và kết luận | | |

- [ ] Đã đối chiếu kết quả Unit/Integration với Developer và usability/compatibility với Designer.
- [ ] Đã kiểm tra link, quyền truy cập và loại thông tin nhạy cảm.
- [ ] Đã cập nhật báo cáo PA5, kiểm tra bản PDF và đính kèm link PR vào #80.

