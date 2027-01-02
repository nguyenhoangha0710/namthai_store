# Bài 9 · API Design và API Contract

**0.4.0-review** · [OpenAPI 3.1.1 cho UC-01 đến UC-08](15-tickets.openapi.yaml) · [SRS 1.1](../requirements/05-srs.md) · [Luồng đặt hàng](../architecture/12-sequence-state-machine.md) · [ADR-004](../adr/adr-004-transaction-concurrency-idempotency.md)

## 1. Từ một nút bấm đến hợp đồng

Khách đã đăng nhập, chọn 2 đôi G41 và 1 cuộn băng K. Khi khách bật tắt checkbox, frontend tính lại tổng. Khi khách xác nhận mua, backend phải tạo một phiếu hoặc giải thích vì sao chưa tạo được.

| Câu hỏi | Việc cần làm | Ví dụ |
| --- | --- | --- |
| Tính năng phải đảm bảo điều gì? | SRS | Thiếu K thì giỏ còn nguyên và không giữ G41 (BR-015) |
| Frontend được yêu cầu thao tác nào? | API Design | Tạo một tài nguyên ticket bằng POST /api/v1/tickets |
| Hai bên trao đổi và phản ứng ra sao? | API Contract | 409 với code INSUFFICIENT_STOCK và skuIds chứa 70 để giao diện đánh dấu K |
| Bên trong backend bảo đảm điều đó thế nào? | Thiết kế triển khai | Orders điều phối các module và rollback cùng giao dịch theo ADR-004 |

Một endpoint được nhận diện ở đây bằng phương thức HTTP và đường dẫn. API Design là quá trình thiết kế tương tác. API Contract ghi lại những cam kết mà hai bên có thể dựa vào và kiểm thử. OpenAPI cho phép công cụ đọc mô tả đó. Hợp đồng cũng cần giải thích các tác động nghiệp vụ mà schema không tự kiểm tra được.

## 2. Phác thảo API theo ca sử dụng

Đây là đề xuất để phân biệt tài nguyên, đường dẫn và tham số. Xem mục 5 về hủy phiếu và mục 6 để tra toàn bộ thao tác.

| Ca sử dụng | Method và đường dẫn đề xuất | Ý nghĩa |
| --- | --- | --- |
| UC-01 | GET /api/v1/products?sportId=1 | Đọc danh sách và lọc bằng query parameter |
| UC-03 | PUT /api/v1/cart/items/{skuId} | Đặt số lượng tuyệt đối của một dòng giỏ thuộc phiên hiện tại |
| UC-03 | DELETE /api/v1/cart/items/{skuId} | Xóa dòng giỏ đó |
| UC-04 | POST /api/v1/tickets | Đặt mua mô phỏng từ giỏ hoặc Mua ngay |
| UC-05 | GET /api/v1/tickets/{ticketId} | Đọc phiếu sau khi kiểm tra quyền |
| UC-05 | POST /api/v1/tickets/{ticketId}/cancellations | Chủ phiếu hủy khi còn chờ, không gửi body |

Path parameter chọn một đối tượng. Query parameter mô tả cách lọc hay phân trang. Header mang thông tin của lần gọi. Body diễn tả dữ liệu nghiệp vụ. Cùng một tài nguyên có thể hỗ trợ nhiều method với ý nghĩa khác nhau. Ví dụ PUT đặt số lượng 3 gửi lại vẫn là 3, còn lệnh cộng thêm 3 cần giải pháp chống cộng lặp.

**Ranh giới** · Frontend yêu cầu tạo ticket một lần. Nếu tách thành ba lệnh công khai giữ kho, ghi phiếu và xóa giỏ, mất mạng giữa các lệnh có thể để lại hàng bị giữ mà chưa có phiếu. Giữ các bước này trong một ca sử dụng backend. Các bảng và module nội bộ không quyết định số endpoint.

## 3. Cùng đọc contract của UC-04

Đọc file YAML theo thứ tự paths → post → parameters → requestBody → responses. Khi thấy `$ref`, tìm định nghĩa ở components. Khóa `openapi` chỉ phiên bản chuẩn mô tả. `info.version` là phiên bản tài liệu. Đoạn `/v1` trong đường dẫn là đề xuất phiên bản API công khai.

```http
POST /api/v1/tickets HTTP/1.1
Host: nt-store.example
Origin: https://nt-store.example
Authorization: Bearer <access-jwt>
X-NT-Request: 1
Content-Type: application/json
Idempotency-Key: M1

{
  "purchaseSource": "CART",
  "items": [
    {"skuId": 41, "quantity": 2, "expectedPrice": 500000},
    {"skuId": 70, "quantity": 1, "expectedPrice": 20000}
  ]
}
```

- Ví dụ dùng tên miền minh họa. Chưa có máy chủ. Theo [ADR-006](../adr/adr-006-authentication-authorization.md), frontend đính kèm access JWT. Cookie refresh không cấp quyền thao tác nghiệp vụ. Frontend đặt X-NT-Request cho lệnh ghi. Danh tính và quyền lấy từ phiên hợp lệ.
- Header Idempotency-Key mang requestKey của thiết kế hệ thống. Chỉ gửi một lần ở header. Cặp khách và khóa nhận diện lần đặt trên cả hai nguồn. M1 là mã minh họa.
- BUY_NOW cần đúng một SKU. CART có ít nhất một SKU, chỉ gửi các dòng đã chọn. quantity là số nguyên dương. Không gửi checkbox, customerId, tổng tiền, số dư hay trạng thái phiếu.
- expectedPrice là đơn giá nguyên theo VND mà khách đã đồng ý. Backend kiểm tra lại với danh mục khi mua mới và tự tính tổng. Hai dòng cùng skuId nhưng khác quantity vẫn là hai object khác nhau đối với uniqueItems. Application kiểm tra duy nhất theo skuId (FR-42).

### Nhánh thành công

```http
HTTP/1.1 201 Created
Location: /api/v1/tickets/102
Content-Type: application/json

{"ticketId":102,"status":"PENDING","totalVnd":1020000}
```

201 xác nhận tài nguyên đã tạo. PENDING là trạng thái nghiệp vụ đang chờ admin. Nếu mất phản hồi, gửi lại cùng M1 và cùng nội dung. 200 trả ticket 102 với trạng thái hiện tại và giá đã chốt. Không giữ hoặc trừ giỏ lần hai. Cùng mã đã thành công nhưng khác nguồn, SKU, lượng hay giá thì báo xung đột. Lần mua chủ động tiếp theo dùng mã mới.

### Nhánh giá thay đổi trước khi tạo phiếu

Trong kịch bản độc lập này M1 chưa từng thành công. G41 tăng từ 500.000 lên 550.000 đồng, K giữ nguyên giá.

```json
{
  "code": "PRICE_CHANGED",
  "changes": [
    {"skuId": 41, "expectedPrice": 500000, "currentPrice": 550000}
  ],
  "newTotalVnd": 1120000
}
```

Với HTTP 409 này, giao diện hiển thị chênh lệch và tổng mới là 2 × 550.000 + 20.000. Chưa tạo phiếu, chưa giữ hàng, giỏ vẫn nguyên. Chỉ gửi giá mới sau khi khách đồng ý và backend phải kiểm tra lại. Đề xuất dùng mã mới cho nội dung đã sửa sau khi nhận rõ lỗi từ chối. Nếu chưa biết lần trước thành công hay chưa, thử lại đúng mã và dữ liệu cũ trước. WebSocket không đồng nghĩa với khách đã chấp nhận giá.

### Cách giao diện phản ứng

| HTTP | Mã hoặc kết quả | Hành vi |
| --- | --- | --- |
| 201 / 200 | Tạo mới / trả phiếu cũ | Hiển thị cùng một phiếu theo ticketId và trạng thái hiện tại |
| 400 / 415 | Thiếu header, JSON hỏng / sai kiểu nội dung | Sửa cách gửi yêu cầu |
| 403 | CSRF_REJECTED | Kiểm tra origin và header của lệnh ghi, không gửi lại tự động |
| 401 / 403 | UNAUTHENTICATED / CUSTOMER_REQUIRED | Đăng nhập khi thiếu phiên. Tài khoản admin cần chuyển sang tài khoản khách |
| 422 | INVALID_PURCHASE | Dùng field để chỉ lỗi, ví dụ items[0].quantity |
| 409 | INSUFFICIENT_STOCK hoặc SKU_UNAVAILABLE | Đánh dấu các skuIds liên quan, giữ nguyên giỏ, không đặt một phần |
| 409 | PRICE_CHANGED | Hiển thị thay đổi và chờ xác nhận rõ ràng |
| 409 | IDEMPOTENCY_CONFLICT | Dừng gửi tự động, kiểm tra lần đặt trước. Không tự sinh mã mới để bỏ qua lỗi |
| 503 hoặc mất phản hồi | Tạm thời chưa xử lý được hoặc chưa biết kết quả | Nếu thử lại, dùng cùng tài khoản, mã và nội dung với số lần hữu hạn |

HTTP mô tả nhóm kết quả. Trường code giúp frontend chọn hành vi cụ thể, không phụ thuộc câu thông báo được dịch sang ngôn ngữ nào. Các mã và cấu trúc này là đề xuất của bài 9.

## 4. Từ contract đến test

| Ca thử | Kiểm tra contract | Kiểm tra tích hợp sau khi có backend |
| --- | --- | --- |
| AT-07, AT-61, AT-62 | Hai request mẫu hợp lệ, 201 chỉ nhận PENDING | CART trừ đúng phần mua, BUY_NOW không đụng giỏ |
| AT-08, AT-11, AT-34 | 409 có mã, SKU thiếu hoặc đủ giá cũ, mới và tổng | Không có cập nhật dở dang. Nếu giá đổi tiếp phải hỏi lại |
| AT-44, AT-46, AT-70, AT-71 | 200 trả cùng ID hoặc 409 khi khác nội dung | Hai kết nối cùng gửi chỉ có một phiếu và một lần giữ |
| AT-40, AT-64, AT-65 | Chặn mảng trống, BUY_NOW nhiều SKU và sai vai trò | Xác thực phiên thật và kiểm tra SKU trùng dù số lượng khác |

Kiểm tra một JSON mẫu chỉ chứng minh được hình dạng dữ liệu của ví dụ. Khi có backend, thực thi yêu cầu thật, kiểm tra phản hồi so với OpenAPI rồi đối soát trạng thái dữ liệu. Khi sửa contract, rà lại client cũ. Đổi tên totalVnd hoặc thêm trường bắt buộc vào request có thể làm client cũ hỏng.

## 5. Review hủy phiếu · 1C, 2B, 3B, 4C

**Đã thống nhất** · Dùng thao tác hủy riêng, không gửi body. Chỉ chủ phiếu được biết kết quả. Khi admin đã xác nhận, khách nhận 409 cùng trạng thái COMPLETED. Khách khác nhận 404 giống như không tìm thấy.

```http
POST /api/v1/tickets/102/cancellations HTTP/1.1
Host: nt-store.example
Origin: https://nt-store.example
Authorization: Bearer <access-jwt>
X-NT-Request: 1
```

Hủy là một hành động chuyển trạng thái có tác động lên kho và lịch sử. Phiếu vẫn xem được bằng GET sau khi hủy. DELETE không nhất thiết xóa vật lý dữ liệu, nhưng ở đây tài nguyên vẫn còn truy cập được. PATCH cũng có thể thiết kế hợp lệ nếu giới hạn chặt các chuyển trạng thái. Đường dẫn riêng cho phép mô tả trực tiếp quyền của khách và tác động của thao tác hủy. Xem [RFC 9110 về DELETE](https://www.rfc-editor.org/rfc/rfc9110.html#section-9.3.5) và [trường hợp dùng 404 để ẩn tài nguyên](https://www.rfc-editor.org/rfc/rfc9110.html#section-15.5.4).

| Điều kiện | HTTP và dữ liệu | Tác động |
| --- | --- | --- |
| Phiên thiếu, hết hạn hoặc đã đăng xuất | 401 UNAUTHENTICATED | Mời đăng nhập, không đọc phiếu |
| Tài khoản admin gọi đường dẫn dành cho khách | 403 CUSTOMER_REQUIRED | Chặn theo vai trò trước khi tìm phiếu |
| Sai chủ hoặc không có ID | 404 `{"code":"TICKET_NOT_FOUND"}` | Cùng nội dung và chính sách cache. Không lộ trạng thái, chủ hay mã phiếu |
| Chủ phiếu hủy thành công từ PENDING | 200 `{"ticketId":102,"status":"CANCELLED","closedAt":"2026-01-02T03:00:00Z"}` | Một sự kiện hủy, một RELEASE mỗi dòng. Giảm lượng giữ, giữ nguyên tồn thực và giỏ |
| Cùng chủ hủy lại phiếu đã hủy | Đề xuất 200, cùng kết quả và closedAt ban đầu | Đọc lại, không ghi lịch sử hoặc trả kho lần nữa |
| Admin xác nhận thành công trước | 409 `{"code":"TICKET_ALREADY_COMPLETED","status":"COMPLETED"}` | Hiển thị Hoàn tất, không hủy và không hoàn kho |
| Admin từ chối thành công trước | Đề xuất 409 `{"code":"TICKET_ALREADY_REJECTED","status":"REJECTED"}` | Hiển thị Đã từ chối, không giải phóng lần hai |

**Thứ tự rất quan trọng.** Sau khi kiểm tra nguồn gửi lệnh ghi, xác thực, kiểm tra vai trò, giới hạn truy vấn theo cả ticketId và tài khoản từ phiên rồi mới phân nhánh theo trạng thái. Khi ghi, vẫn phải kiểm tra chủ và PENDING trong cùng thao tác. Nếu không cập nhật được dòng nào, đọc lại theo quyền. Luôn bảo vệ cả GET chi tiết và POST hủy. Không nhận customerId, số lượng hay trạng thái đích do client chọn. Backend lấy lượng đã giữ từ dòng phiếu. Các phản hồi riêng tư dùng Cache-Control no-store.

### Thực hành với hai kết nối

| Tình huống | Kết quả cần đối soát | Ca nghiệm thu |
| --- | --- | --- |
| B thử GET và POST hủy T1 của A ở mọi trạng thái, sau đó thử một ID không tồn tại | Hai trường hợp cùng 404 và cùng body. Không có thay đổi trong kho hoặc lịch sử | AT-12 |
| A hủy T1 giữ 2 G41 rồi mất phản hồi, gửi lại | Hai lần nhận CANCELLED với cùng closedAt. Tồn 5, giữ 0, doanh số 0 ₫. Một sự kiện kết thúc | AT-16 |
| Admin xác nhận T1 trước khi A hủy | A nhận 409 COMPLETED. Tồn 3, giữ 0, doanh số 1.000.000 ₫ | AT-17 |
| A hủy trước khi admin xác nhận | A nhận 200. Admin nhận 409 TICKET_ALREADY_CANCELLED. Tồn 5, giữ 0, doanh số 0 ₫ | AT-17 |
| Admin từ chối thiếu lý do hoặc ghi rồi rollback | Không giành được quyền kết thúc phiếu. A vẫn có thể hủy | AT-47, AT-48 |

## 6. Bản đồ API 0.4.0-review

[File YAML](15-tickets.openapi.yaml) giữ tên cũ để không gãy liên kết. Tất cả đường dẫn HTTP bên dưới có tiền tố `/api/v1`. Các lựa chọn ngoài bốn quyết định hủy phiếu là đề xuất kỹ thuật để review. UC và FR vẫn theo [SRS 1.1](../requirements/05-srs.md).

| Ca sử dụng | Phạm vi | Yêu cầu liên quan |
| --- | --- | --- |
| UC-01 | Danh sách, tìm theo tên, lọc môn, xem mẫu, SKU và ảnh | FR-01, FR-02, FR-03 |
| UC-02 | Đăng ký khách, đăng nhập, xem phiên và đăng xuất. Cấp admin đầu tiên ngoài API | FR-04, FR-07, FR-27, FR-34, FR-37 |
| UC-03 | Giỏ của tài khoản, cộng thêm, đặt lượng tuyệt đối, xóa dòng. Phần chọn chỉ ở frontend | FR-05, FR-06, FR-28, FR-29 |
| UC-04 | Cả hai nguồn mua, giá, tồn, giỏ mới nhất, gửi lại. Tóm tắt mô phỏng ở frontend | FR-08, FR-09, FR-10, FR-11, FR-25, FR-32, FR-33, FR-38, FR-39, FR-42 |
| UC-05 | Lịch sử, chi tiết, hủy, hàng đợi admin, xác nhận và từ chối. Không tự hết hạn | FR-12, FR-13, FR-14, FR-15, FR-23, FR-30, FR-31 |
| UC-06 | Quản trị mẫu, SKU, giá, lịch sử mã, ngừng bán, xóa nháp | FR-16, FR-17, FR-26, FR-36 |
| UC-07 | Xem tồn và điều chỉnh có lý do. Khởi tạo kho lúc tạo SKU | FR-18, FR-19, FR-35 |
| UC-08 | Báo cáo theo ngày xác nhận tại Việt Nam, đếm phiếu riêng và tổng dòng đã chốt | FR-20, FR-21, FR-24 |
| Xuyên suốt | Phân quyền quản trị và cập nhật trực tiếp sau commit | FR-22, FR-40, FR-41, FR-43 |

<details>
<summary>Tra cứu 34 thao tác HTTP theo quyền và operationId</summary>

| UC | Vai trò | Phương thức và đường dẫn | operationId |
| --- | --- | --- | --- |
| UC-01 | PUBLIC | `GET /catalog/filters` | `getFilters` |
| UC-01 | PUBLIC | `GET /products` | `listProducts` |
| UC-01 | PUBLIC | `GET /products/{productId}` | `getProduct` |
| UC-01 | PUBLIC | `GET /images/uploads/{hash}`, không có tiền tố `/api/v1` | `getUploadedImage` |
| UC-02 | PUBLIC | `POST /accounts` | `register` |
| UC-02 | PUBLIC | `POST /sessions` | `login` |
| UC-02 | AUTHENTICATED | `POST /sessions/refresh` | `refreshSession` |
| UC-02 | AUTHENTICATED | `GET /me` | `getMe` |
| UC-02 | AUTHENTICATED | `DELETE /sessions/current` | `logout` |
| UC-03 | CUSTOMER | `GET /cart` | `getCart` |
| UC-03 | CUSTOMER | `POST /cart/items` | `addCartItem` |
| UC-03 | CUSTOMER | `PUT /cart/items/{skuId}` | `setCartItem` |
| UC-03 | CUSTOMER | `DELETE /cart/items/{skuId}` | `removeCartItem` |
| UC-04 | CUSTOMER | `POST /tickets` | `createTicket` |
| UC-05 | CUSTOMER | `GET /tickets` | `listMyTickets` |
| UC-05 | CUSTOMER | `GET /tickets/{ticketId}` | `getMyTicket` |
| UC-05 | ADMIN | `GET /admin/tickets` | `listAdminTickets` |
| UC-05 | ADMIN | `GET /admin/tickets/{ticketId}` | `getAdminTicket` |
| UC-05 | CUSTOMER | `POST /tickets/{ticketId}/cancellations` | `cancelTicket` |
| UC-05 | ADMIN | `POST /admin/tickets/{ticketId}/confirmations` | `confirmTicket` |
| UC-05 | ADMIN | `POST /admin/tickets/{ticketId}/rejections` | `rejectTicket` |
| UC-06 | ADMIN | `GET /admin/products` | `listAdminProducts` |
| UC-06 | ADMIN | `POST /admin/products` | `createProduct` |
| UC-06 | ADMIN | `GET /admin/products/{productId}` | `getAdminProduct` |
| UC-06 | ADMIN | `PATCH /admin/products/{productId}` | `updateProduct` |
| UC-06 | ADMIN | `DELETE /admin/products/{productId}` | `deleteProduct` |
| UC-06 | ADMIN | `POST /admin/products/{productId}/skus` | `createSku` |
| UC-06 | ADMIN | `PATCH /admin/skus/{skuId}` | `updateSku` |
| UC-06 | ADMIN | `DELETE /admin/skus/{skuId}` | `deleteSku` |
| UC-06 | ADMIN | `POST /admin/images` | `uploadImage` |
| UC-07 | ADMIN | `GET /admin/inventory` | `listInventory` |
| UC-07 | ADMIN | `GET /admin/inventory/{skuId}` | `getInventory` |
| UC-07 | ADMIN | `POST /admin/inventory/{skuId}/adjustments` | `adjustInventory` |
| UC-08 | ADMIN | `GET /admin/reports/sales` | `getSales` |

</details>

### Quy ước cần biết khi giao AI triển khai

- `security` mô tả phương thức xác thực. `x-role` chỉ vai trò mà backend phải kiểm tra. PUBLIC cho phép xem công khai, AUTHENTICATED chấp nhận mọi phiên hợp lệ. Các trường x- là phần mở rộng của dự án. Công cụ sinh code có thể bỏ qua chúng. Kiểm tra quyền và điều kiện ghi ở backend.
- `x-forbid-body` yêu cầu POST hủy và xác nhận không có body. Khi nhận body ngoài hợp đồng, trả 400. Lệnh từ chối cần reason có nội dung. Thử lại cùng thao tác thành công trả kết quả đã lưu, không ghi lặp. Đổi lý do sau khi phiếu đã bị từ chối trả 409.
- Khi mất phản hồi của lệnh cộng giỏ hoặc điều chỉnh tăng giảm kho, không tự gửi lại lệnh cộng. Đọc lại và đối soát trước. Mã lần đặt ở UC-04 chỉ áp dụng cho thao tác tạo ticket.
- Các danh sách phân trang dùng page từ 1, limit mặc định 20 và tối đa 100. Response gồm items, page, limit, total. Giỏ và chi tiết phiếu không phân trang. Input dùng JSON. Thời điểm dùng UTC, giá trị VND là số nguyên. Khoảng ngày báo cáo bao gồm cả hai ngày theo Việt Nam.
- `x-websocket` ở cuối YAML mô tả riêng kênh `wss://nt-store.example/api/v1/ws/skus`. Client đăng ký `{"type":"sku.subscribe","skuIds":[41,42]}`. Mỗi phản hồi sku.updated là giá trị tuyệt đối và revision theo SKU. Không cộng delta. Sau khi kết nối lại, đăng ký lại và nhận ảnh chụp mới. Bỏ sự kiện đến từ kết nối cũ. Không gửi lượng giữ, giỏ hay phiếu lên kênh công khai. Xem [thiết kế kết nối](../architecture/08-system-design.md).
- Bản 0.4 dùng JWT Bearer cho API được bảo vệ. POST /sessions/refresh và DELETE /sessions/current dùng cookie HttpOnly __Host-nt_refresh, không cần JWT hay body. Login và refresh trả account, accessToken, tokenType, accessExpiresAt, sessionExpiresAt cùng Set-Cookie. Không lưu bí mật vào log. Logout trả 204 và xóa cookie. Mọi POST, PUT, PATCH, DELETE cần đúng origin và header X-NT-Request với giá trị 1, kể cả đăng ký, đăng nhập và đăng xuất. Nếu vi phạm thì trả 403 CSRF_REJECTED. Phân trang và chính sách thử lại vẫn đang review. Không thêm endpoint quản trị tài khoản, thanh toán hoặc giao hàng ngoài phạm vi SRS.

### Vòng đời token

Thời hạn phiên do server quyết định theo ADR-006. JWT còn hạn vẫn bị chặn ngay khi phiên kết thúc. Không gửi refresh token trong JSON. Sau khi tải lại trang, có thể gọi refresh một lần để lấy JWT mới. Nếu refresh bị từ chối, xóa cache riêng và mời đăng nhập lại. Giữ đúng chủ, mã và nội dung khi thử lại yêu cầu mua. Không tự phát lại các lệnh cộng dồn.

## 7. Tự kiểm tra contract

Từ thư mục NT Store, chạy `python docs/api/15-check-contract.py` với Python có PyYAML và jsonschema 4 hỗ trợ Draft 2020-12. [Script](15-check-contract.py) kiểm tra YAML, tham chiếu, vai trò, mẫu request, response, dữ liệu lỗi và các trường bị cấm trên kênh công khai. Kết quả này chưa chứng minh quyền truy cập thật, giao dịch đồng thời hay số dư sau commit. Khi có backend, dùng [bộ nghiệm thu](../requirements/04-kiem-thu-nghiem-thu.md) để kiểm tra những điều đó.

Đọc thêm [OpenAPI 3.1.1](https://spec.openapis.org/oas/v3.1.1.html) về cấu trúc hợp đồng và [RFC 9110](https://www.rfc-editor.org/rfc/rfc9110.html#section-15) về ý nghĩa mã HTTP.
