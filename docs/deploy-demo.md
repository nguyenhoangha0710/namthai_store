# NT Store · Diễn tập trước khi đưa bản demo lên mạng

Bản demo dùng một tiến trình Node cho cả React và NestJS. Trình duyệt tải web, ảnh và video từ cùng địa chỉ với `/api/v1`. Vite chỉ chạy khi phát triển. Dữ liệu nằm trong PostgreSQL riêng. Đây là bản học với đơn mô phỏng, không nhận thanh toán.

## 1. Kiểm tra trên máy

Chạy từ gốc repo với Node theo `.node-version`. Dùng cửa sổ PowerShell riêng để biến thử nghiệm không ảnh hưởng phiên làm việc khác. Nếu đã có hai database bên dưới thì bỏ qua lệnh tạo tương ứng. Sửa tên user, đường dẫn PostgreSQL và xác thực theo máy. Không đưa mật khẩu vào Git.

```powershell
$pg = 'C:\Program Files\PostgreSQL\17\bin'
& "$pg\createdb.exe" -h 127.0.0.1 -U postgres nt_store_test
& "$pg\createdb.exe" -h 127.0.0.1 -U postgres nt_store_deploy_check
npm ci
$env:NT_TEST_DATABASE_URL = 'postgres://postgres@127.0.0.1:5432/nt_store_test'
npm run check
```

Chỉ chạy tiếp sau khi kiểm tra thành công. Lệnh trên đã build cả hai workspace. Nếu bỏ qua test để chạy lại demo sau khi sửa code thì build bằng `npm run build`.

```powershell
$env:PORT = '3210'
$env:NT_WEB_ORIGIN = 'http://localhost:3210'
$env:NT_DATABASE_URL = 'postgres://postgres@127.0.0.1:5432/nt_store_deploy_check'
$env:NT_JWT_SECRET = node -e "console.log(crypto.randomBytes(32).toString('base64'))"
npm run start:demo
```

`start:demo` đọc các biến của tiến trình, không tự đọc `apps/api/.env`. Khóa trên chỉ dùng thử tại máy và thay đổi mỗi lần chạy lệnh tạo khóa. Bản demo kiểm tra cấu hình và bản build, kết nối PostgreSQL, chạy migration còn thiếu trong giao dịch rồi mới mở cổng. Bản dev vẫn dùng `npm run start:api` và `npm run start:web` như cũ.

- Mở [trang chủ](http://localhost:3210), tải lại [danh sách](http://localhost:3210/san-pham) và kiểm tra video.
- [Health](http://localhost:3210/health) kiểm tra tiến trình. [Bộ lọc](http://localhost:3210/api/v1/catalog/filters) kiểm tra truy vấn thực. [Danh sách sản phẩm](http://localhost:3210/api/v1/products) có thể trống nếu chưa nạp mẫu.
- Thử đăng ký bằng tài khoản thử, đăng nhập, tải lại trang và xem giỏ. Khi cần dừng, dùng Ctrl+C trong cửa sổ đang chạy demo.
- Không dùng `setup:local` để nạp dữ liệu cho cloud. Lệnh đó dành cho database phát triển trên máy.

## 2. Tự đưa nhánh lên GitHub

Repo công khai. Review thông tin liên hệ ở `apps/web/src/shared/shop.ts`, quyền dùng ảnh, video, font và các ô giữ chỗ ở trang chủ trước khi push. Kiểm tra diff và chắc chắn không có file .env, khóa, bản sao database hoặc file .patch trong commit.

```powershell
git status -sb
git fetch origin
git diff --stat origin/main...HEAD
git push -u origin chore/deploy-demo
```

Mở PR từ `chore/deploy-demo` vào `main` để chạy **NT Store CI**. Nhánh `chore/` không kích hoạt workflow test riêng cho nhánh tính năng. Chỉ merge sau khi CI xanh và chủ repo duyệt. Push chưa tạo website.

## 3. Vòng tiếp theo sau khi duyệt

1. Tạo một database mới trên [Neon Free](https://neon.com/pricing). Chọn vùng gần Singapore nếu có. Dùng URL PostgreSQL trực tiếp có TLS do Neon cung cấp, lưu riêng. Không sao chép tài khoản hay dữ liệu trên máy lên cloud.
2. Tạo [Render Blueprint](https://render.com/docs/blueprint-spec) từ đúng nhánh đã duyệt, dùng `render.yaml` tại gốc. Kiểm tra gói Free, vùng Singapore và một web service. Tắt tự deploy để lần phát hành sau do chủ repo quyết định.
3. Nhập `NT_DATABASE_URL` và `NT_JWT_SECRET` ở phần secret của dịch vụ. Sinh khóa mới 32 byte base64 một lần, lưu trong trình quản lý mật khẩu và giữ nguyên khi khởi động lại. Trên PowerShell có thể chuyển thẳng khóa vào clipboard bằng `node -e "process.stdout.write(crypto.randomBytes(32).toString('base64'))" | Set-Clipboard`. Không dán bí mật vào chat hay commit.
4. [Render cung cấp](https://render.com/docs/environment-variables) `PORT`, `RENDER` và `RENDER_EXTERNAL_URL`. Demo dùng URL đó làm origin. Nếu dùng tên miền riêng thì đặt `NT_WEB_ORIGIN` đúng địa chỉ HTTPS không có dấu / cuối. Kiểm tra URL trên trình duyệt trước khi thử ghi.
5. Lần đầu database chỉ có bảng và danh mục. Để tạo admin trên database demo đã được migrate, dùng `npm run admin:bootstrap --workspace=@nt/api` từ một terminal riêng có URL demo cùng `NT_ADMIN_EMAIL`, `NT_ADMIN_PASSWORD` của tài khoản thử. Chỉ khi đã xác nhận đúng đích, đặt `NT_API_URL` bằng URL HTTPS của demo kèm `/api/v1` và `NT_WEB_ORIGIN` bằng origin demo, sau đó chạy `npm run demo:seed --workspace=@nt/web` một lần. Xóa các biến nhạy cảm hoặc đóng terminal. Không lưu thông tin admin trong dịch vụ web.
6. Xác minh như phần 1 qua HTTPS. Kiểm tra thêm cookie phiên khi tải lại, trang quản trị và lần khởi động nguội. [Render Free](https://render.com/docs/free) có thể ngủ sau 15 phút không có truy cập. Đây là cấu hình cho một tiến trình. Không chạy migration từ nhiều bản sao đồng thời.

**Giới hạn trước khi mời khách.** Chưa kiểm tra giới hạn đăng nhập theo IP sau proxy, còn các mục trong [review storefront](reviews/storefront-readiness.md). Đánh giá lại trước khi cho người thật đặt hàng. Nếu bản phát hành lỗi, dừng phát hành và dùng lại bản ứng dụng tương thích với schema. Khôi phục database từ bản sao nếu cần, không tự động chạy migration ngược trên dữ liệu có người dùng.
