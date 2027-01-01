# IDN-04 · Làm mới phiên

**Cấp 3 · Đã chốt · Có code, chờ review** · Slug `identity-refresh`. UC-02, FR-07, NFR-05, DR-IDN-DB-02.01, DR-IDN-LG-02.02, AT-74, AT-75, AT-77.

## Phạm vi và phụ thuộc

Trình duyệt đổi refresh token đang có lấy access JWT mới và refresh token mới, cùng phiên. Không tạo phiên, không kéo dài hạn tuyệt đối, không tính là hoạt động của admin. Việc phối hợp giữa các tab thuộc web.

Cần bảng, cổng ký JWT và cách tạo token từ [IDN-02](IDN-02-login.md). Phần bổ sung: IDN-Q7, IDN-Q8, IDN-Q12, IDN-Q14.

## Luồng và công việc

Tra [OpenAPI](../../docs/api/15-tickets.openapi.yaml) tại refreshSession, Login, RefreshRequired và WriteGuard.

1. Kiểm tra nguồn gửi (403), không nhận body, rồi xét hạn mức 30 lần/phút/IP (429).
2. Đọc cookie `__Host-nt_refresh`, băm và tìm token. Thiếu, sai dạng hoặc không tìm thấy thì trả 401, không thu hồi phiên nào.
3. Trong một giao dịch, khóa dòng phiên, đọc lại token và phiên, lấy giờ server sau khi có khóa. Xét lần lượt:
   - Phiên đã thu hồi hoặc hết hạn theo [IDN-05](IDN-05-session.md): trả 401, không ghi gì.
   - Token đã dùng: ghi `revoked_at` cho riêng phiên này, **commit**, rồi trả 401. Không ném lỗi làm rollback việc thu hồi.
   - Token chưa dùng: ghi `consumed_at`, thêm token mới, giữ nguyên sid, `created_at`, `expires_at` và `last_activity_at`.
4. Ký JWT mới trước khi commit, để lỗi ký không làm mất token cũ. Hạn JWT là mốc sớm hơn giữa 10 phút và hạn tuyệt đối.
5. Chỉ sau commit mới trả 200 theo schema Login, `Cache-Control: no-store` và cookie mới có Max-Age bằng thời gian còn lại. Tài khoản và vai trò đọc từ database. Lỗi lưu trữ trả 503.

Phản hồi 401 giống nhau cho mọi lý do. Hai yêu cầu đồng thời cùng một token thì một bên nhận 200, bên còn lại làm phiên bị thu hồi và người dùng phải đăng nhập lại. Đây là hệ quả đã chấp nhận ở [ADR-006](../../docs/adr/adr-006-authentication-authorization.md), nên web phải bảo đảm chỉ một tab làm mới tại một thời điểm.

## Kiểm chứng

| Cấp test và mã AT | Given / When | Then |
| --- | --- | --- |
| PostgreSQL · AT-74 | Khách đăng nhập 01/01 lúc 09:00 UTC. Refresh 08/01 ngay trước 09:00 một mili giây, rồi thử độc lập đúng 09:00 | 200 với cùng `sessionExpiresAt`, rồi 401 |
| PostgreSQL · AT-75 | Admin hoạt động 09:20, refresh 09:40. Thử độc lập 09:49:59 và 09:50 | `last_activity_at` vẫn là 09:20. 200 rồi 401 |
| PostgreSQL · AT-76 | Admin đăng nhập 09:00, hoạt động 16:55, refresh 17:00 | 401 |
| PostgreSQL + HTTP · AT-77 | R1 đổi sang R2, gửi lại R1. Sau đó thử R2, JWT cũ và phiên 2 độc lập | 401 cho R1, R2 và mọi JWT của phiên 1. Phiên 2 vẫn dùng được |
| PostgreSQL | Hai yêu cầu đồng thời cùng R1 | Đúng một 200 và một 401, phiên bị thu hồi |
| PostgreSQL | Ép lỗi khi thêm token mới | Rollback, R1 chưa bị đánh dấu đã dùng |
| HTTP | Token lạ, thiếu cookie, thiếu WriteGuard, lần thứ 31 trong một phút | 401, 401, 403, 429. Không phiên nào bị thu hồi |

Lệnh: `npm run test:feature --workspace=@nt/api -- identity-refresh`, rồi `npm run check` với `NT_TEST_DATABASE_URL`. Thời gian trong test lấy từ đồng hồ giả, không chờ thật.
