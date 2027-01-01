# IDN-02 · Đăng nhập

**Cấp 3 · Đã chốt · Có code, chờ review** · Slug `identity-login`. UC-02, FR-04, FR-07, BR-012, DR-IDN-LG-02.01, AT-04, AT-49, AT-73.

## Phạm vi và phụ thuộc

Khách hoặc admin đổi email và mật khẩu lấy một phiên mới. Kết thúc khi trả access JWT và cookie refresh. Giao diện, điều hướng theo IDN-Q4 và giỏ là việc khác.

Tính năng này tạo phần dùng chung cho IDN-03, IDN-04 và IDN-06: bảng `sessions`, bảng `refresh_tokens`, cổng ký JWT và cách tạo refresh token. Áp dụng [Identity mục 6](MODULE.md), IDN-Q1, IDN-Q2, IDN-Q6. Phần bổ sung: IDN-Q7 đến IDN-Q11.

## Luồng và công việc

Tra [OpenAPI](../../docs/api/15-tickets.openapi.yaml) tại login, Credentials, Login, InvalidCredentials và WriteGuard.

1. Presentation kiểm tra theo thứ tự nguồn gửi (403), media type (415), JSON và trường thừa (400). Sau đó kiểm tra email rồi password. Email sai dạng hoặc password rỗng, thiếu, sai kiểu trả 422 kèm `field`. Không áp mức tối thiểu 15 ký tự khi đăng nhập.
2. Xét hạn mức theo IP và email_key trước khi băm. Đã hết lượt thì trả 429, kể cả khi mật khẩu đúng. Cách đếm theo IDN-Q9.
3. Application tìm tài khoản theo email_key, xác minh mật khẩu qua cổng băm. Email không tồn tại và sai mật khẩu cùng trả 401, cùng nội dung. Không tạo phiên, không đụng cookie và phiên cũ. Cách xử lý email không tồn tại theo IDN-Q10.
4. Đúng mật khẩu thì sinh sid và refresh token mới, ký JWT. Trong một giao dịch: thu hồi phiên cũ của trình duyệt nếu có (IDN-Q11), thêm một dòng `sessions`, thêm một dòng `refresh_tokens`. Lỗi bất kỳ bước nào thì rollback, phiên cũ còn nguyên.
5. Sau commit trả 200 theo schema Login, `Cache-Control: no-store` và cookie `__Host-nt_refresh` với Secure, HttpOnly, SameSite=Lax, Path=/, không Domain. Max-Age bằng số giây còn lại đến hạn tuyệt đối, làm tròn xuống. Khách là 604800, admin là 28800.
6. Không kết nối được database thì trả 503 và không tính là một lần sai. Không ghi mật khẩu, token, hash hay cookie vào log.

## Dữ liệu

Một migration mới, không sửa migration `accounts`.

| Bảng | Cột và ràng buộc |
| --- | --- |
| sessions | `id` bigint identity, khóa chính. `account_id` tham chiếu accounts. `sid` uuid duy nhất. `created_at`, `expires_at`, `last_activity_at` timestamptz bắt buộc. `revoked_at` có thể trống. `created_at < expires_at`. `created_at <= last_activity_at < expires_at` |
| refresh_tokens | `id` bigint identity, khóa chính. `session_id` tham chiếu sessions. `token_hash` bytea duy nhất. `issued_at` bắt buộc, `consumed_at` có thể trống và không trước `issued_at`. Chỉ mục duy nhất trên `session_id` với điều kiện `consumed_at IS NULL` |

## Kiểm chứng

| Cấp test và mã AT | Given / When | Then |
| --- | --- | --- |
| Unit · AT-04 | Mật khẩu sai, rồi email không tồn tại | Cùng một lỗi, không gọi lưu phiên |
| Unit · IDN-Q1 | Đăng ký `Nam@Example.com`, đăng nhập bằng ` nam@example.com ` | Tìm đúng tài khoản |
| Unit · IDN-Q6 | Sai 5 lần cùng email, lần 6 gửi mật khẩu đúng. Thử lại đúng 15 phút sau lần sai đầu | 429, sau đó 200 |
| Unit · IDN-Q6 | Sai 30 lần từ một IP với các email khác nhau, rồi lần 31 | 429 |
| PostgreSQL · AT-73 | Một tài khoản đăng nhập hai lần, không gửi cookie | Hai sid khác nhau, cả hai còn hiệu lực |
| PostgreSQL · ADR-006 | Trình duyệt có phiên A đăng nhập thành công bằng tài khoản B. Lặp lại với mật khẩu sai | Lần đúng thu hồi phiên A. Lần sai giữ nguyên phiên A |
| PostgreSQL | Ép lỗi khi thêm `refresh_tokens` | Không có phiên mới, phiên cũ chưa bị thu hồi |
| HTTP · hợp đồng | Đăng nhập khách và admin. Thiếu WriteGuard, thừa trường, thiếu password | 200 đúng schema, cookie và no-store. 403, 400, 422 đúng mã lỗi. Refresh token không có trong JSON |

Lệnh: `npm run test:feature --workspace=@nt/api -- identity-login`, rồi `npm run check` với `NT_TEST_DATABASE_URL`. Phần web của AT-04 và phần vào trang quản trị của AT-49 chưa thể nghiệm thu khi chưa có giao diện.
