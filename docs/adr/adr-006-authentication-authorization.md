# ADR-006 · JWT, thu hồi phiên theo thiết bị và quyền sở hữu

**Trạng thái** · Chấp nhận (Accepted) · Bài 10, review 1B, 2B, 3B, 4C  
**Căn cứ** · [SRS](../requirements/05-srs.md) · [Bài 10](../architecture/17-authentication-authorization.md) · [ADR-004](adr-004-transaction-concurrency-idempotency.md) · [Hợp đồng HTTP](../api/15-tickets.openapi.yaml)

## Bối cảnh

NT Store có một web React, một NestJS Modular Monolith và PostgreSQL. FR-07 yêu cầu chặn ngay phiên cũ sau đăng xuất. Cookie phiên đơn thuần ở bản nháp 0.3 là phương án ít bước hơn. JWT chỉ xác minh cục bộ có thể tiếp tục được chấp nhận tới exp dù người dùng đã đăng xuất. Chọn mô hình có trạng thái để học vòng đời hai token và vẫn thu hồi ngay.

## Quyết định đã chốt

| Review | Quy tắc bắt buộc | Ca thử |
| --- | --- | --- |
| 1B | JWT làm access token, có refresh token và cơ chế thu hồi. Mỗi API được bảo vệ kiểm tra phiên còn hiệu lực tại server | AT-26, AT-73, AT-77 |
| 2B | Mỗi lần đăng nhập độc lập có phiên riêng. Logout chỉ kết thúc phiên đang dùng, không xóa giỏ hay làm mất phiên trên thiết bị khác | AT-38, AT-73 |
| 3B | CUSTOMER tối đa 7 ngày. ADMIN tối đa 8 giờ và hết phiên khi không hoạt động đủ 30 phút. Áp dụng hạn đến trước | AT-74, AT-75, AT-76 |
| 4C | Kiểm tra chủ sở hữu trước trạng thái ticket. Phiếu người khác và phiếu không tồn tại cùng trả 404 TICKET_NOT_FOUND | AT-12, AT-78 |

Các thời hạn trên tính từ lúc tạo **phiên**, không cấp JWT 7 ngày. So sánh theo đồng hồ server. Khi now bằng hạn hoặc vượt hạn thì từ chối cả API và refresh. Mọi kiểm tra sau khi thu hồi đã commit phải thấy trạng thái mới. Nếu kho phiên không khả dụng, không cho qua dựa vào chữ ký JWT đơn thuần.

## Quy ước triển khai cho bản web

- **Đăng nhập.** Identity xác minh mật khẩu qua thư viện Argon2id, sinh sid ngẫu nhiên mới, lưu phiên gắn tài khoản và hash của refresh token. Khi đổi tài khoản thành công trên cùng trình duyệt, thu hồi phiên cũ của trình duyệt đó. Không cấp vai trò từ request.
- **Access.** JWT sống tối đa 10 phút, rút ngắn theo hạn phiên còn lại. React giữ trong bộ nhớ, gửi Authorization Bearer. Dùng thư viện xác minh chữ ký, danh sách thuật toán cho phép, loại token, issuer, audience, exp và các claim thời gian liên quan. Ràng buộc sub với chủ của sid. Tra phiên và vai trò hiện hành từ PostgreSQL. Không tin vai trò client khai.
- **Hoạt động admin.** Tính cả xem và ghi nghiệp vụ do admin chủ động thực hiện và đã được phép. Không tính refresh, đồng bộ nền, WebSocket hay GET /me. Đường đọc tự động không được cập nhật hoạt động. Xác định rõ các thao tác được tính trong spec giao diện admin. Kiểm tra hạn trước khi ghi last_activity_at, không cho hồi sinh phiên đã hết hạn.
- **Refresh.** Đề xuất chuỗi bí mật ngẫu nhiên 32 byte từ thư viện hệ thống, cookie __Host-nt_refresh qua HTTPS, Secure, HttpOnly, SameSite=Lax, Path=/, không Domain. Cookie chỉ dùng để làm mới, thu hồi hoặc thay phiên tại Identity. Không dùng để truy cập giỏ, ticket hay chức năng admin. Không lưu token trong localStorage, URL hay log. Giữ quy tắc chống CSRF và kiểm tra Origin của [bài API](../api/15-api-design-contract.md).
- **Xoay token.** Trong một giao dịch, tra theo hash, khóa phiên, đọc lại trạng thái token, kiểm tra thu hồi và cả hai hạn. Tiêu thụ token cũ có điều kiện, lưu hash mới, cùng sid và hạn tuyệt đối. Chỉ trả token sau commit. Nếu phát hiện đúng token từng tiêu thụ, commit thu hồi riêng phiên liên quan rồi trả 401. Token lạ không được làm mất phiên bất kỳ. Lưu dấu token đã dùng ít nhất tới hạn tuyệt đối của phiên.
- **Đồng thời.** Client phối hợp giữa các tab để chỉ có một yêu cầu refresh tại một thời điểm. Dùng lại refresh token cũ sau khi mất phản hồi có thể buộc đăng nhập lại. Không tự lặp refresh vô hạn. Không tự phát lại thao tác tăng giỏ hoặc điều chỉnh kho. Khi chưa rõ kết quả tạo ticket, giữ nguyên mã lần đặt, nội dung và đúng tài khoản theo ADR-004.
- **Đăng xuất.** DELETE /sessions/current dùng cookie refresh để nhận diện phiên ngay cả khi JWT đã hết hạn. Thu hồi sid và vô hiệu toàn bộ refresh token của sid đó trong cùng giao dịch. Xóa cookie, xóa bộ nhớ và cache riêng ở các tab sau thành công. Không dùng account_id làm điều kiện duy nhất khi thu hồi. Logout và refresh phải tuần tự hóa trên cùng phiên.
- **Phân quyền.** Kiểm tra nguồn gửi trước lệnh ghi. NestJS xác thực, sau đó kiểm tra vai trò. Orders giới hạn truy vấn theo ticketId và customerId từ danh tính tin cậy. Chỉ chủ phiếu mới được biết trạng thái qua đường dẫn khách. Lệnh hủy vẫn phải ghi có điều kiện PENDING theo ADR-004. Không cấp quyền admin qua WebSocket công khai.

## Hệ quả

Tốn một lần kiểm tra trạng thái phiên cho mỗi yêu cầu được bảo vệ và phải quản lý lịch sử refresh. Bù lại có thể vô hiệu JWT chưa hết exp theo đúng phiên. Đề xuất thêm refresh_tokens vào [thiết kế PostgreSQL](../architecture/13-database-design.md). Bản lab SQLite 16 bảng giữ nguyên. Chưa có backend xác thực thật. Kiểm thử cần hai thiết bị, hai tab, thời gian giả lập và tranh chấp logout với refresh.

## Nguồn kỹ thuật

[RFC 8725](https://www.rfc-editor.org/rfc/rfc8725.html#section-3) hướng dẫn xác minh JWT. Tham khảo cách xoay và phát hiện replay trong [RFC 9700 §4.14](https://www.rfc-editor.org/rfc/rfc9700.html#section-4.14). NT Store chưa triển khai OAuth. [OWASP Session Management](https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html) và [OWASP REST Security](https://cheatsheetseries.owasp.org/cheatsheets/REST_Security_Cheat_Sheet.html) giải thích giới hạn thời gian và thu hồi. Thời hạn cụ thể là lựa chọn của NT Store.
