# IDN-01 · Đăng ký tài khoản khách

**Cấp 3 · Đã chốt · Có code, chờ review** · Slug `identity-register`. UC-02, FR-04, FR-27, FR-37, BR-012, BR-020, DR-IDN-API-01.01, DR-IDN-DB-01.01.

## Phạm vi và phụ thuộc

Người dùng công khai tạo tài khoản CUSTOMER bằng email và mật khẩu. Kết thúc khi trả tài khoản. Đăng nhập, cấp admin, tạo phiên, giỏ và UI là việc khác. Phụ thuộc lưu trữ accounts, dịch vụ hash và các quy tắc [Identity](MODULE.md). Không cần Cart hay Orders.

Áp dụng IDN-Q1, Q2 và Q6. Sau kiểm tra nguồn và kiểu JSON, tính một lượt mỗi yêu cầu đến controller, kể cả lỗi trường hoặc trùng email. Body thừa trường vẫn tính lượt, JSON hỏng thì không. Kiểm tra email trước password. Lưu email đã trim, trả đúng chữ hoa thường đã lưu.

Email có dạng ten@tenmien.duoi, không có khoảng trắng bên trong, tối đa 254 ký tự sau khi trim. Băm bằng Argon2id của `node:crypto` với 19 MiB, 2 vòng, 1 luồng. Cấu hình qua `NT_DATABASE_URL` và `NT_WEB_ORIGIN`. Thiếu Origin trả 403. Khi chưa kết nối được database, API vẫn chạy và chỉ đăng ký trả 503. Migration chạy bằng lệnh riêng.

## Luồng và xử lý lỗi

Tra [OpenAPI](../../docs/api/15-tickets.openapi.yaml) tại register, RegistrationInput, RegisteredCustomer và WriteGuard.

1. Presentation kiểm tra nguồn gửi và body. Chỉ nhận email và password. Từ chối trường tự gán role. Nguồn hoặc dấu hiệu ghi sai trả 403. Sai media type trả 415. JSON hỏng, body ngoài hợp đồng hoặc thừa trường trả 400. Sai hoặc thiếu trường trả 422. Vượt hạn mức trả 429.
2. Application dùng quy tắc đã duyệt để xác định email_key, kiểm tra mật khẩu và gọi cổng băm. Domain tạo tài khoản chỉ mang vai trò CUSTOMER.
3. Infrastructure lưu tài khoản qua repository. Migration bảo vệ email_key duy nhất kể cả khi đăng ký đồng thời. Chỉ xung đột ràng buộc email trả 409 EMAIL_IN_USE, không sửa bản ghi có sẵn. Lỗi lưu trữ khác trả 503, không lộ chi tiết DB.
4. Sau commit trả 201 với accountId, email và role. Không trả mật khẩu, hash, token hoặc cấp cookie phiên.

## Tiêu chí nghiệm thu

| Ca | Bằng chứng cần có |
| --- | --- |
| Unit · AT-04, AT-37 | Tài khoản mới là CUSTOMER. Input vi phạm chính sách bị từ chối, không gọi lưu |
| PostgreSQL · AT-58 | Email đã thuộc khách hoặc admin bị từ chối, giữ nguyên thông tin và quyền cũ |
| PostgreSQL + HTTP · bổ sung | Hai yêu cầu hợp lệ cùng email chạy đồng thời, một 201, một 409, DB có đúng một tài khoản |
| HTTP · hợp đồng | Thử role tự khai, trường sai, thiếu WriteGuard và dữ liệu hợp lệ. Kiểm tra status, schema lỗi và không lộ bí mật |

Dùng `npm run test:feature --workspace=@nt/api -- identity-register` cho unit, chạy `npm run check` với `NT_TEST_DATABASE_URL` để gồm cả kiểm thử PostgreSQL thực. CI dùng PostgreSQL 17. Để hoàn tất AT-04 cần thử tiếp đăng nhập bằng tài khoản vừa tạo.
