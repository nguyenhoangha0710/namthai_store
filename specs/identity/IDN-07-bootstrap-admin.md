# IDN-07 · Tạo admin đầu tiên

**Cấp 3 · Đã chốt · Có code, chờ review** · Slug `identity-bootstrap-admin`. UC-02, FR-34, BR-026, DR-IDN-LG-01.01, AT-49.

## Phạm vi và phụ thuộc

Người vận hành chạy một lệnh riêng để tạo tài khoản ADMIN đầu tiên khi mở cửa hàng. Không có API, không có giao diện, không chạy tự động khi API khởi động. Đổi mật khẩu, thêm admin khác và đổi vai trò nằm ngoài phạm vi.

Dùng lại bảng `accounts`, quy tắc email, mật khẩu và cổng băm của [IDN-01](IDN-01-register.md). Áp dụng IDN-Q1, IDN-Q2, IDN-Q5. Không cần đăng nhập. Phần bổ sung: IDN-Q16.

## Luồng và công việc

1. Kết nối database qua `NT_DATABASE_URL`. Không tự chạy migration. Thiếu cấu hình, mất kết nối hoặc chưa có bảng thì báo lỗi.
2. Đã có bất kỳ tài khoản ADMIN nào thì báo bỏ qua và kết thúc thành công. Không đổi mật khẩu, email hay vai trò.
3. Chưa có thì đọc email và mật khẩu từ biến môi trường, kiểm tra như IDN-01. Sai thì nêu tên trường, không in giá trị.
4. Băm mật khẩu. Mở giao dịch, lấy khóa dành riêng cho lệnh này và kiểm tra lại đã có admin chưa. Nếu chưa thì thêm tài khoản ADMIN.
5. Email đã thuộc một khách thì báo lỗi, giữ nguyên tài khoản khách. Lỗi khác thì rollback.
6. Thông báo kết quả không chứa email, mật khẩu, hash hay chuỗi kết nối.

| Kết quả | Mã thoát |
| --- | --- |
| Đã tạo admin | 0 |
| Đã có admin, bỏ qua | 0 |
| Đầu vào sai, trùng email khách, lỗi database | 1 |

## Kiểm chứng

| Cấp test và mã AT | Given / When | Then |
| --- | --- | --- |
| Unit · IDN-Q2 | Mật khẩu 14, 15, 128, 129 điểm mã | Chỉ 15 và 128 được lưu |
| PostgreSQL · AT-49 | Database trống, chạy lệnh | Đúng một ADMIN, mật khẩu được lưu dạng Argon2id |
| PostgreSQL · IDN-Q5 | Chạy lại với email và mật khẩu khác | Bỏ qua, mã thoát 0, dòng cũ không đổi |
| PostgreSQL · IDN-Q5 | Email đã thuộc khách, khác chữ hoa thường | Mã thoát 1, khách giữ nguyên vai trò và mật khẩu |
| PostgreSQL | Hai lệnh chạy đồng thời với hai email khác nhau | Chỉ có một ADMIN, cả hai mã thoát 0 |
| Tiến trình thật | Thiếu biến, chưa chạy migration | Mã thoát 1, đầu ra không chứa bí mật |

Lệnh: `npm run test:feature --workspace=@nt/api -- identity-bootstrap-admin`, rồi `npm run check` với `NT_TEST_DATABASE_URL`. Cần IDN-02 để đăng nhập thử bằng admin vừa tạo. Phần vào trang quản trị của AT-49 chờ tính năng quản trị.
