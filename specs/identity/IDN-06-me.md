# IDN-06 · Danh tính hiện tại và kiểm tra truy cập

**Cấp 3 · Đã chốt · Có code, chờ review** · Slug `identity-me`. UC-02, FR-07, NFR-05, DR-IDN-LG-02.01, DR-API-01.01, AT-73, AT-74, AT-75, AT-76.

## Phạm vi và phụ thuộc

`GET /me` trả tài khoản của người đang gọi. Tính năng này cũng tạo guard xác thực mà Cart, Orders và phần quản trị dùng lại. Kiểm tra vai trò CUSTOMER hoặc ADMIN làm cùng API đầu tiên cần đến. Kiểm tra chủ phiếu thuộc Orders.

Cần phiên và cổng JWT từ [IDN-02](IDN-02-login.md). Phần bổ sung: IDN-Q7, IDN-Q15.

## Luồng và công việc

Tra [OpenAPI](../../docs/api/15-tickets.openapi.yaml) tại getMe, Account, LoginRequired và accessJwt.

1. Đọc `Authorization: Bearer`. Thiếu hoặc sai dạng trả 401. Không nhận danh tính từ cookie, URL hay body.
2. Xác minh JWT bằng thư viện: chữ ký, thuật toán cho phép, loại token, issuer, audience, exp, sub và sid. Đúng thời điểm exp là hết hạn, không cho lệch giờ.
3. Tra phiên theo sid kèm tài khoản. Phiên phải tồn tại, `account_id` khớp sub và còn hiệu lực theo [IDN-05](IDN-05-session.md). Vai trò lấy từ database, không lấy từ JWT. Không lưu tạm kết quả giữa các yêu cầu, vì thu hồi phải có hiệu lực ngay.
4. Guard gắn danh tính tin cậy gồm accountId, email, sid và role vào yêu cầu. Module khác import `IdentityModule`, dùng `AccessGuard` và `CurrentIdentity`, không gọi HTTP `/me`.
5. Trả 200 với accountId, email, role và `Cache-Control: no-store`. Mọi lý do từ chối trả cùng 401 UNAUTHENTICATED, kèm `WWW-Authenticate: Bearer realm="nt-store"`. Không tra được database thì trả 503, không cho qua chỉ vì chữ ký đúng.

Yêu cầu này chỉ đọc. Không cập nhật `last_activity_at`.

## Kiểm chứng

| Cấp test và mã AT | Given / When | Then |
| --- | --- | --- |
| Unit | JWT sai chữ ký, `alg: none`, sai loại, sai issuer, sai audience, thiếu sid, đúng thời điểm exp | Từ chối tất cả, không tra phiên |
| PostgreSQL | JWT ký đúng nhưng sub không phải chủ của sid | 401 |
| PostgreSQL + HTTP · AT-73 | JWT còn hạn, phiên vừa bị thu hồi | 401 ngay yêu cầu kế tiếp |
| PostgreSQL · AT-74, AT-76 | Khách đúng 168 giờ. Admin đúng 8 giờ | 401 |
| PostgreSQL · AT-75 | Admin hoạt động 09:20, gọi `/me` 09:40 bằng JWT còn hạn, rồi 09:50 | 200 và mốc hoạt động không đổi, rồi 401 |
| HTTP · hợp đồng | Khách và admin gọi bằng JWT hợp lệ. Gọi chỉ với cookie refresh | 200 đúng schema, không lộ hash hay sid. Chỉ cookie thì 401 |
| HTTP | Database không sẵn sàng, JWT hợp lệ | 503 |

Lệnh: `npm run test:feature --workspace=@nt/api -- identity-me`, rồi `npm run check` với `NT_TEST_DATABASE_URL`.
