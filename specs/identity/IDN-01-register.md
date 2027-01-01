# IDN-01 · Đăng ký tài khoản khách

**Cấp 3 · Bản nháp chờ review · Chưa code** · Slug dự kiến `identity-register`. UC-02, FR-04, FR-27, FR-37, BR-012, BR-020, DR-IDN-API-01.01, DR-IDN-DB-01.01.

## Phạm vi và phụ thuộc

Người dùng công khai tạo tài khoản CUSTOMER bằng email và mật khẩu. Kết thúc khi trả tài khoản. Đăng nhập, cấp admin, tạo phiên, giỏ và UI là việc khác. Phụ thuộc lưu trữ accounts, dịch vụ hash và các quy tắc [Identity](MODULE.md). Không cần Cart hay Orders.

**Chờ chốt** IDN-Q1 và IDN-Q2 trước khi viết chuẩn hóa email và policy mật khẩu. IDN-Q6 ảnh hưởng giới hạn request. Credentials hiện dùng chung với login, minLength 1 chưa xác định chính sách mật khẩu mới. Không tự thay hợp đồng đăng nhập.

## Luồng và công việc dự kiến

Tra [OpenAPI](../../docs/api/15-tickets.openapi.yaml) tại register, Credentials, RegisteredCustomer và WriteGuard.

1. Presentation kiểm tra nguồn gửi và body. Chỉ nhận email và password. Từ chối trường tự gán role. Trả lỗi theo hợp đồng, không ghi dữ liệu sai.
2. Application dùng quy tắc đã duyệt để xác định email_key, kiểm tra mật khẩu và gọi cổng băm. Domain tạo tài khoản chỉ mang vai trò CUSTOMER.
3. Infrastructure lưu tài khoản qua repository. Migration bảo vệ email_key duy nhất kể cả khi đăng ký đồng thời. Chỉ xung đột ràng buộc email trả 409 EMAIL_IN_USE, không sửa bản ghi có sẵn. Lỗi lưu trữ khác không được báo nhầm email trùng.
4. Sau commit trả 201 với accountId, email và role. Không trả mật khẩu, hash, token hoặc cấp cookie phiên.

## Tiêu chí nghiệm thu

| Ca | Bằng chứng cần có |
| --- | --- |
| Unit · AT-04, AT-37 | Tài khoản mới là CUSTOMER. Input vi phạm chính sách bị từ chối, không gọi lưu |
| PostgreSQL · AT-58 | Email đã thuộc khách hoặc admin bị từ chối, giữ nguyên thông tin và quyền cũ |
| PostgreSQL + HTTP · bổ sung | Hai yêu cầu hợp lệ cùng email chạy đồng thời, một 201, một 409, DB có đúng một tài khoản |
| HTTP · hợp đồng | Thử role tự khai, trường sai, thiếu WriteGuard và dữ liệu hợp lệ. Kiểm tra status, schema lỗi và không lộ bí mật |

Khi có test, dùng `npm run test:feature --workspace=@nt/api -- identity-register` cho unit, chạy kiểm tra workspace và bổ sung bước CI cho kiểm thử PostgreSQL thực. Để hoàn tất AT-04 cần thử tiếp đăng nhập bằng tài khoản vừa tạo.
