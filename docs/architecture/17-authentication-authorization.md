# Bài 10 · Authentication và Authorization

**Đã chốt 1B, 2B, 3B, 4C** · [ADR-006](../adr/adr-006-authentication-authorization.md) · [OpenAPI 0.4.0-review](../api/15-tickets.openapi.yaml) · [SRS](../requirements/05-srs.md)

## 1. Vì sao JWT vẫn đi cùng sessions?

Authentication xác minh người gọi. Authorization xác định người đó có thể làm gì trên tài nguyên cụ thể. Hai khách cùng vai trò CUSTOMER không được đọc chéo phiếu. Trạng thái PENDING chỉ có ý nghĩa sau khi biết khách có quyền truy cập phiếu.

| Thành phần | Nhiệm vụ | Nơi giữ |
| --- | --- | --- |
| Access JWT | Xác định sub và sid đã được ký. JWT chỉ ký vẫn đọc được payload | Bộ nhớ React, gửi Bearer cho API nghiệp vụ |
| Refresh token | Xin access token mới và nhận diện phiên đăng xuất, mỗi mã chỉ làm mới thành công một lần | Cookie HttpOnly. Server giữ hash |
| Phiên | Gắn sid với tài khoản, thời hạn, hoạt động và thu hồi | PostgreSQL, kiểm tra cả khi chữ ký JWT hợp lệ |
| Idempotency-Key | Nhận diện lần mua. Không thay thế bằng token đăng nhập | Client giữ nguyên khi gửi lại, server duy nhất theo tài khoản và mã |

Ví dụ A đăng nhập lúc 09:00, JWT hết hạn lúc 09:10, logout lúc 09:05. Lúc 09:06, chỉ xét exp sẽ cho kết quả sai. Kiểm tra revoked_at chặn ngay JWT của phiên A đã kết thúc. Máy tính đăng nhập riêng vẫn có sid khác. Đây là lý do chấp nhận thêm lần tra PostgreSQL so với JWT xác minh cục bộ.

## 2. Luồng đề xuất cho web cùng origin

```mermaid
sequenceDiagram
    participant W as React và trình duyệt
    participant I as NestJS Identity
    participant D as PostgreSQL
    W->>I: POST /sessions với email và mật khẩu
    I->>D: Tạo sid và lưu hash R1
    I-->>W: 200 JWT A1 trong JSON, R1 qua Set-Cookie
    W->>I: GET /cart với Bearer A1
    I->>D: Kiểm tra sub, sid, hạn, thu hồi và vai trò
    I-->>W: 200 giỏ đúng chủ
    W->>I: POST /sessions/refresh với cookie R1
    I->>D: Kiểm tra phiên, dùng R1 và ghi R2 nguyên tử
    I-->>W: 200 JWT A2 và cookie R2
    W->>I: DELETE /sessions/current với cookie R2
    I->>D: Thu hồi đúng sid và commit
    I-->>W: 204 xóa cookie
    W->>I: GET /cart với A2 còn hạn
    I-->>W: 401 UNAUTHENTICATED
```

Tất cả URL minh họa có tiền tố /api/v1. Client dùng X-NT-Request với giá trị 1 và server xác minh nguồn gửi cho mọi lệnh ghi. Khi tải lại trang, nếu cần khôi phục đăng nhập thì gọi refresh có kiểm soát. Trình duyệt tự gửi cookie. Chỉ sau khi nhận JWT mới gọi GET /me hoặc nghiệp vụ riêng. Khi refresh bị từ chối, dừng thử lại, xóa dữ liệu riêng và mời đăng nhập.

```ts
// Đoạn minh họa sau khi đăng nhập. accessToken chỉ ở bộ nhớ.
const response = await fetch('/api/v1/cart', {
  headers: { Authorization: `Bearer ${accessToken}` }
});
```

## 3. Tự tính thời hạn

- Khách đăng nhập 09:00 ngày 1. Dù refresh nhiều lần, phiên hết hạn lúc 09:00 ngày 8 sau đúng 168 giờ.
- Admin đăng nhập 09:00, tương tác lần cuối 09:20. Refresh nền lúc 09:40 không kéo dài thời gian. Phiên hết hạn đúng 09:50.
- Nếu admin duy trì hoạt động liên tục đến 16:55, hạn tuyệt đối vẫn là 17:00.

## 4. Thực hành phân quyền

Giả định kiểm tra nguồn gửi và dữ liệu đầu vào đã đạt. T1 thuộc A và đã COMPLETED. B gửi yêu cầu hủy T1, sau đó thử ID không tồn tại.

| Người gọi | Phản hồi mong đợi | Lý do |
| --- | --- | --- |
| Thiếu JWT hoặc sid đã bị thu hồi | 401 UNAUTHENTICATED | Thiếu danh tính hợp lệ |
| Admin dùng đường dẫn hủy của khách | 403 CUSTOMER_REQUIRED | Sai vai trò |
| B gọi với T1 hoặc một ID không tồn tại | 404 TICKET_NOT_FOUND giống nhau | Không thấy tài nguyên trong phạm vi của B |
| A yêu cầu hủy T1 | 409 TICKET_ALREADY_COMPLETED | Đủ quyền xem, trạng thái không cho phép |
| A hủy một phiếu PENDING của mình | 200 CANCELLED | Giải phóng kho một lần khi commit |

Thử giải thích vì sao đổi thứ tự kiểm tra chủ và trạng thái sẽ làm lộ thông tin. Đối chiếu AT-12, AT-17 và [AT-73 đến AT-78](../requirements/04-kiem-thu-nghiem-thu.md). [Script contract](../api/15-check-contract.py) kiểm tra hình dạng dữ liệu. [Bài PostgreSQL](../labs/18-session-migration-lab.sql) kiểm tra lớp dữ liệu. Cả hai chưa thay thế kiểm thử NestJS và trình duyệt thật.

## 5. Trách nhiệm và an toàn

Presentation dùng guard cho danh tính và vai trò. Application kiểm tra quyền thực hiện ca sử dụng, Domain bảo vệ quy tắc sở hữu và trạng thái. Infrastructure dùng thư viện để xác minh JWT, băm mật khẩu bằng Argon2id và lưu phiên. Không phát hành token cho đăng ký có trường role tự khai. Không ghi token hoặc mật khẩu vào log. Giới hạn số lần thử đăng nhập. Kiểm tra Origin khi mở WebSocket và chỉ truyền giá, tồn công khai.

Tham khảo [OWASP Authorization](https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html), [Password Storage](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html), [CSRF Prevention](https://cheatsheetseries.owasp.org/cheatsheets/Cross-Site_Request_Forgery_Prevention_Cheat_Sheet.html) và [hướng dẫn về JWT](https://www.rfc-editor.org/rfc/rfc8725.html). Xem [bài 18 về truy cập dữ liệu và migration](18-data-access-migrations.md) để triển khai phần lưu trữ.
