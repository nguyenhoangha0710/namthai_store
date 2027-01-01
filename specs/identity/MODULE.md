# Identity · Tài khoản và phiên

**Cấp 2 · IDN v0.2 · Chờ review** · [Quy tắc chung](../SPEC.md). Chọn đúng tính năng ở mục 3. Hiện có hàm kiểm tra thời hạn và thu hồi trong Domain. Năm API và lưu trữ vẫn ở mức thiết kế.

## 1. Trách nhiệm

Identity xác minh người dùng và cung cấp ID tài khoản, vai trò hiện hành hoặc lỗi. Không phụ thuộc module nghiệp vụ khác. Cart tự giới hạn giỏ theo chủ. Orders kiểm tra chủ ticket và trạng thái. Web dọn dữ liệu riêng khi đổi phiên. Ngoài phạm vi hiện tại có OTP, mạng xã hội, quên mật khẩu, đổi vai trò và đăng xuất mọi thiết bị.

## 2. Căn cứ

UC-02 · FR-04, FR-07, FR-27, FR-34, FR-37 · BR-012, BR-020, BR-021, BR-026 · NFR-05. Tra [ADR-006](../../docs/adr/adr-006-authentication-authorization.md) cho chính sách phiên và [DR mục 3](../../docs/architecture/design-requirements.md) cho các mã DR-IDN. Dùng [OpenAPI](../../docs/api/15-tickets.openapi.yaml) theo operationId, nhóm Identity.

## 3. Tính năng và giao tiếp HTTP

Đường dẫn dưới đây dùng tiền tố `/api/v1`. Mã IDN là định danh tính năng, không phải thứ tự lập trình. Chỉ dòng có liên kết mới có spec cấp 3.

| Tính năng | operationId và đầu vào | Kết quả | Kiểm chứng |
| --- | --- | --- | --- |
| [IDN-01 · Đăng ký](IDN-01-register.md) | register · POST /accounts · Credentials | 201 RegisteredCustomer, chưa tạo phiên | AT-04, AT-37, AT-58 |
| IDN-02 · Đăng nhập | login · POST /sessions · Credentials | 200 Login và cookie mới. Sai email hoặc mật khẩu cùng trả 401 | AT-04, AT-49 |
| IDN-03 · Đăng xuất | logout · DELETE /sessions/current · cookie, không body | 204 sau khi thu hồi phiên hiện tại, xóa cookie. Phiên khác và giỏ còn nguyên | AT-26, AT-73, AT-77 |
| IDN-04 · Làm mới | refreshSession · POST /sessions/refresh · cookie, không body | 200 Login và cookie thay thế, giữ sid và hạn tuyệt đối | AT-74, AT-75, AT-77 |
| [IDN-05 · Hiệu lực phiên](IDN-05-session.md) | Quy tắc Domain cho truy cập và làm mới | Quyết định theo thời gian và trạng thái thu hồi | AT-73, AT-74, AT-75, AT-76 |
| IDN-06 · Danh tính hiện tại | getMe · GET /me · Bearer access JWT | 200 Account hoặc 401 nếu phiên không hợp lệ | AT-73, AT-76 |
| IDN-07 · Admin ban đầu | Quy trình khởi tạo riêng ngoài API | Cấp admin đầu tiên, không dùng đăng ký công khai | AT-49 |

## 4. Ranh giới tích hợp

- Guard đối chiếu JWT hợp lệ, sub và sid với chủ phiên, hạn, thu hồi và vai trò tại server. Không tra được phiên thì không cho qua. Ca sử dụng nhận danh tính đã xác minh qua hợp đồng nội bộ. Không cần gọi HTTP /me giữa các module.
- Đăng nhập đúng tạo phiên độc lập, thay phiên cũ của trình duyệt nếu có. Web giữ access JWT trong bộ nhớ. Cookie `__Host-nt_refresh` chỉ cho vòng đời phiên. Access JWT hết hạn vẫn có thể logout bằng cookie hợp lệ. Login, refresh, getMe và logout thành công dùng no-store.
- Khi đổi phiên, web xóa cache riêng, lựa chọn, lần gửi cũ và bỏ phản hồi muộn. Cart giữ giỏ đã lưu. Kiểm tra AT-38, AT-63. Với ticket khác chủ, Orders trả 404 trước khi xét trạng thái theo AT-78.

## 5. Dữ liệu thuộc Identity

Mô hình logic theo [thiết kế PostgreSQL](../../docs/architecture/13-database-design.md). Chưa có migration ứng dụng.

| Bảng | Ràng buộc |
| --- | --- |
| accounts | email_key duy nhất chung cho hai vai trò. Lưu password_hash qua Argon2id. Một role CUSTOMER hoặc ADMIN |
| sessions | Nhiều phiên trên mỗi account_id. sid duy nhất, thời điểm tạo, hạn tuyệt đối, mốc hoạt động admin và thời điểm thu hồi |
| refresh_tokens | token_hash duy nhất, thuộc một phiên. Tối đa một mã chưa tiêu thụ mỗi phiên. Lưu dấu mã đã dùng ít nhất đến hạn tuyệt đối, không lưu mã thô |

## 6. Quy tắc phiên dùng chung

- Tính từ khi tạo phiên bằng giờ server. CUSTOMER tối đa 168 giờ. ADMIN tối đa 8 giờ và tối đa 30 phút nhàn rỗi. Đúng một trong các mốc thì từ chối. Kiểm tra trước khi ghi nhận hoạt động. Tải nền và refresh không gia hạn. JWT có hạn riêng không vượt hạn phiên.
- Refresh và logout tuần tự hóa trên cùng phiên. Khi xoay, khóa và đọc lại, tiêu thụ mã cũ và lưu hash mới cùng giao dịch. Lỗi ghi thì rollback. Chỉ trả token sau commit. Tái dùng đúng mã đã tiêu thụ thì commit thu hồi riêng phiên đó rồi trả 401. Token lạ không được thu hồi phiên khác.
- Logout vô hiệu toàn bộ token của đúng phiên. Sau tranh chấp với refresh, mọi credential của phiên đã logout phải vô hiệu. Web phối hợp các tab để tránh refresh trùng, không lặp vô hạn.

## 7. Bàn giao và test độc lập

- **Domain** · Chạy riêng quy tắc hiện có bằng `npm run test:feature --workspace=@nt/api -- identity-session`. Để gom unit test Identity theo tên thư mục, chạy `npm run build --workspace=@nt/api` rồi `node --test "apps/api/test/unit/identity-*/**/*.test.mjs"`. Lệnh build biên dịch API chung. Chỉ test được chọn chạy.
- **Application** · Dùng đồng hồ, cổng lưu tài khoản, dịch vụ hash và phiên giả để thử luồng thành công, lỗi và quyền. Khi triển khai, bàn giao migration, khởi tạo admin và hướng dẫn chạy trên môi trường thử.
- **Tích hợp** · Dùng PostgreSQL thử cho email trùng, khóa và rollback. Dùng NestJS qua HTTP để kiểm tra năm operation, cookie và lỗi. Dùng hai phiên với Cart và Orders để nghiệm thu cách ly dữ liệu. Chưa có bằng chứng cho các luồng tích hợp này.

## 8. Chờ chủ dự án review

| Mã | Quyết định cần chốt | Ảnh hưởng |
| --- | --- | --- |
| IDN-Q1 | Email khác hoa thường hay khoảng trắng có cùng email_key không? | Đăng ký, đăng nhập, cấp admin |
| IDN-Q2 | Chính sách tạo mật khẩu và lỗi từng trường? | Đăng ký, cấp admin |
| IDN-Q3 | Tuổi JWT và thao tác chủ động nào tính cho admin? 10 phút mới là đề xuất | Cấp JWT và cập nhật hoạt động, không đổi các hạn ở mục 6 |
| IDN-Q4 | Giữ lựa chọn sản phẩm công khai sau khi khách vãng lai đăng nhập thế nào? | Web, AT-03, AT-04 |
| IDN-Q5 | Cấp admin và xử lý khi chạy khởi tạo lần nữa thế nào? | Khởi tạo, AT-49 |
| IDN-Q6 | Giới hạn số lần thử theo tiêu chí và khoảng thời gian nào? | 429 của register, login và refreshSession |
