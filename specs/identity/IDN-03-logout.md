# IDN-03 · Đăng xuất

**Cấp 3 · Đã chốt · Có code, chờ review** · Slug `identity-logout`. UC-02, FR-07, FR-28, BR-021, DR-IDN-LG-02.03, AT-26, AT-73, AT-77.

## Phạm vi và phụ thuộc

Người dùng kết thúc đúng phiên đang dùng. Kết thúc khi phiên bị thu hồi tại server và cookie được xóa. Không đăng xuất mọi thiết bị, không xóa giỏ. Xóa bộ nhớ và cache ở các tab thuộc web (DR-IDN-UI-02.01).

Cần bảng và phiên từ [IDN-02](IDN-02-login.md). Phần bổ sung: IDN-Q12, IDN-Q13.

## Luồng và công việc

Tra [OpenAPI](../../docs/api/15-tickets.openapi.yaml) tại logout, RefreshRequired và WriteGuard.

1. Kiểm tra nguồn gửi trước, sai thì trả 403. Không nhận body. Không cần access JWT, nên JWT đã hết hạn vẫn đăng xuất được.
2. Đọc cookie `__Host-nt_refresh`, băm và tìm token. Thiếu cookie, sai dạng hoặc không tìm thấy thì trả 401, không thu hồi phiên nào.
3. Trong một giao dịch, khóa dòng phiên rồi đọc lại phiên và token. Lấy giờ server sau khi có khóa. Phiên đã thu hồi hoặc hết hạn theo [IDN-05](IDN-05-session.md) thì trả 401.
4. Token chưa dùng thì ghi `revoked_at` cho đúng phiên đó. Token đã dùng xử lý theo IDN-Q13. Mọi token và JWT của phiên mất hiệu lực vì mọi lần kiểm tra đều đọc `revoked_at`. Không thu hồi theo `account_id`.
5. Chỉ sau commit mới trả 204, `Cache-Control: no-store` và cookie cùng tên, cùng Path với Max-Age=0. Lỗi lưu trữ thì rollback, trả 503 và không xóa cookie.

## Kiểm chứng

| Cấp test và mã AT | Given / When | Then |
| --- | --- | --- |
| PostgreSQL + HTTP · AT-73 | Một tài khoản có phiên 1 và phiên 2. Đăng xuất phiên 1, gọi `GET /me` bằng JWT 1 còn hạn và refresh bằng cookie 1 | 204, sau đó hai lần 401. JWT 2 vẫn nhận 200 |
| HTTP · AT-26 | Đăng xuất khi JWT đã hết hạn, cookie còn hợp lệ | 204 và header xóa cookie |
| PostgreSQL · AT-77 | Refresh và logout chạy đồng thời trên cùng phiên, thử cả hai thứ tự giành khóa | Không còn JWT hay refresh token nào của phiên dùng được |
| HTTP | Không có cookie, cookie lạ, gọi logout lần hai bằng cookie cũ | 401, phiên khác không đổi |
| HTTP | Thiếu `X-NT-Request` hoặc sai Origin | 403, phiên còn hiệu lực |
| PostgreSQL | Mất kết nối trước commit | 503, không có header xóa cookie |

Khi refresh giành khóa trước, logout đọc thấy token của mình vừa được dùng. IDN-Q13 quyết định phản hồi, còn phiên vẫn phải bị thu hồi.

Lệnh: `npm run test:feature --workspace=@nt/api -- identity-logout`, rồi `npm run check` với `NT_TEST_DATABASE_URL`. Phần giỏ và phiếu của AT-26, AT-73 cần kiểm tra lại khi có Cart và Orders.
