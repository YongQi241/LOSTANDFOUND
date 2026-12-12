# Việc cần Leader thực hiện để triển khai PA5 — issue #79

Ngày: 11/12/2026. Repo chính: `YongQi241/LOSTANDFOUND`.

## Vì sao cần Leader hỗ trợ?

Repo hiện thuộc tài khoản cá nhân `YongQi241`. Vercel yêu cầu chủ repo cá nhân
thực hiện import/kết nối Git; Developer là collaborator nên không thấy repo
trong danh sách import. Quyền push code không đồng nghĩa quyền kết nối hosting.

Đề nghị Leader tạo project Vercel liên kết **repo gốc của nhóm**, không clone/fork
thành repo cá nhân của Developer để làm bản deploy chính. Chưa cần chuyển sang
GitHub Organization để hoàn thành bài; nếu nhóm muốn quản lý lâu dài thì có thể
chốt riêng việc chuyển repo và hosting sang tổ chức/team.

## 1. Leader tạo project Vercel

- [ ] Đăng nhập Vercel bằng tài khoản GitHub chủ repo `YongQi241`.
- [ ] Vào **Add New → Project**, cấp quyền Vercel GitHub App cho repo
  `YongQi241/LOSTANDFOUND`, rồi import repo này.
- [ ] Chọn nhánh production đã được nhóm review, dự kiến `main`.
- [ ] Đặt cấu hình:

| Mục | Giá trị |
| --- | --- |
| Project name | Tên viết thường, ví dụ `lostandfound` |
| Framework Preset | Vite |
| Root Directory | `src/frontend` |
| Node.js | 24.x |
| Install Command | `npm ci` |
| Build Command | `npm run build` |
| Output Directory | `dist` |
| Production environment variable | `VITE_API_BASE_URL` = URL HTTPS của API Render do Developer cung cấp, không có `/api` hoặc `/` cuối |

- [ ] Deploy khi đã có URL API. Nếu tạo project trước, bổ sung biến API và
  redeploy trước khi kiểm thử; bản mặc định `/api` chưa kết nối được Render.
- [ ] Gửi Developer URL project dashboard và URL production ổn định
  `https://<project>.vercel.app`.

**Không đưa `.env` backend, Supabase secret key hoặc database URL lên frontend.**
Vercel chỉ cần biến API public ở trên cho ứng dụng hiện tại.

## 2. Chốt người quản lý hosting và quyền thao tác

- [ ] Thống nhất tài khoản/workspace giữ project Vercel, Render và Supabase;
  ghi rõ ai có thể cấu hình, deploy và xử lý lỗi.
- [ ] Nếu gói hosting hỗ trợ phân quyền, mời Developer với quyền cần thiết.
  Nếu không hỗ trợ, Leader giữ thao tác dashboard Vercel và làm theo cấu hình
  Developer bàn giao. Không chia sẻ mật khẩu tài khoản cá nhân.
- [ ] Hỗ trợ cấp quyền GitHub App cho Render nếu Developer gặp giới hạn truy cập
  repo khi tạo API. Không cần Leader tạo lại service Render đã có.
- [ ] Chốt có dùng gói miễn phí hay trả phí trước khi phát sinh chi phí.

### Render có cần Leader trực tiếp tạo không?

**Không bắt buộc.** Render cho phép deploy repo mà tài khoản Git đã kết nối có
quyền truy cập, miễn Render GitHub App cũng được cấp quyền cho repo đó.
Developer có thể tự tạo Web Service từ repo gốc khi repo xuất hiện trong danh sách.

Nếu chưa thấy repo, Leader kiểm tra
[Render GitHub App](https://github.com/apps/render/installations/new), cấp
Repository access cho `YongQi241/LOSTANDFOUND`; Developer kiểm tra lại Git
Deployment Credentials trên Render rồi thử kết nối. Leader chỉ cần hỗ trợ quyền
repo, không mặc định phải đứng ra tạo và cấu hình backend.

Nếu repo public, Render còn hỗ trợ tạo service bằng **Public Git Repository URL**
trỏ thẳng tới repo gốc; không cần fork. Cách này phải deploy thủ công, không có
auto-deploy từ push như repo liên kết qua Git provider. Chỉ dùng khi repo thực sự
public; không đổi repo private thành public chỉ để deploy.

Quyền tạo service và quyền sở hữu hosting là hai việc khác nhau: nhóm vẫn cần
thống nhất workspace quản lý service để bàn giao. Không tạo service trùng nếu
Developer đã có API Render hoạt động.

Lưu ý: Vercel Hobby có giới hạn cộng tác với repo private và tác giả commit.
Việc chủ repo import thành công chưa bảo đảm mọi commit của thành viên khác đều
được auto-deploy. Cần kiểm tra một deployment từ commit thực tế của nhóm; nếu bị
chặn thì chốt cách tổ chức tài khoản/gói dịch vụ phù hợp, không mặc định mua Pro.

## 3. Chốt hướng gửi email và release

- [ ] Chốt hướng email quyết định trường: giữ Render Free và bổ sung gửi qua
  HTTPS API của nhà cung cấp email, hoặc chọn plan hỗ trợ SMTP. **Render Free
  chặn outbound SMTP 25/465/587**, nên chỉ điền SMTP không giải quyết được.
- [ ] Xác định người quản lý dịch vụ email, sender và hộp thư thử nghiệm. Email
  xác minh Supabase được cấu hình riêng với email quyết định trường của backend.
- [ ] Giữ UC-01/UC-13 ở Partial cho đến khi có bằng chứng nhận email thật.
- [ ] Sau khi deployment và kiểm thử đạt, cùng Developer/Tester chốt commit
  release candidate và version/tag. Hiện chưa có release/tag được xác nhận;
  không lấy version trong `package.json` làm bằng chứng nhóm đã duyệt release.

## 4. Thông tin Leader bàn giao

Gửi các thông tin không bí mật sau cho Developer:

```text
Vercel project dashboard:
Vercel production URL:
Nhánh production:
Tài khoản/workspace quản lý Vercel:
Người quản lý Render/Supabase:
Cách Developer thao tác hosting: được mời / Leader thực hiện dashboard
Plan hosting đã thống nhất:
Hướng email quyết định trường: HTTPS API / SMTP trên plan hỗ trợ
Người quản lý sender và hộp thư kiểm thử:
Version/tag: chưa chốt / giá trị đã được nhóm duyệt
```

API key, token và mật khẩu phải nhập trực tiếp vào hosting hoặc trao qua kênh
riêng được thống nhất; không đưa vào file này, issue, PR hay ảnh chụp công khai.

## Phần Developer sẽ tiếp tục làm

Developer cấu hình API Render, runtime DB/Auth/Storage, ghép URL frontend/API,
CORS và callback xác minh; xử lý adapter email theo lựa chọn đã chốt. Sau đó
kiểm tra HTTPS, health/readiness, login, upload, Claim/contact và các luồng chính
trên bản public; chuẩn bị tài khoản giảng viên, ghi SHA/bằng chứng vào PA5 4.1
và bàn giao Tester trước system test, Designer trước video demo.

Leader cần hỗ trợ quyền sở hữu/kết nối và quyết định của nhóm; việc triển khai
kỹ thuật và xác minh vẫn thuộc Developer theo #79.

## Tài liệu tham chiếu

- [Hướng dẫn cấu hình chi tiết trong repo](README.md).
- [Issue #79](https://github.com/YongQi241/LOSTANDFOUND/issues/79).
- [Vercel: quyền import repo GitHub](https://vercel.com/docs/git/vercel-for-github).
- [Vercel: giới hạn cộng tác](https://vercel.com/docs/deployments/troubleshoot-project-collaboration).
- [Render: giới hạn Free](https://render.com/docs/free).
- [Render: kết nối Git provider và quyền repo](https://render.com/docs/git-provider).
- [Render: deploy thủ công với public Git URL](https://render.com/docs/deploys).
