# Identity · Module Specification

> Ví dụ dài của bài 28, lưu để học cách phân tích. Khi code, dùng [Identity v0.2](../../specs/identity/MODULE.md) và spec tính năng tương ứng.

**IDN · v0.1 · Mốc bài học**

**Phạm vi** UC-02 và điểm giao với các luồng mua, quản trị · **Người duyệt** Chủ dự án NT Store

[Bài 28](28-module-specification.md) · [Mẫu chung](../../specs/templates/module.template.md) · [SRS 1.1](../requirements/05-srs.md) · [DR v0.1](../architecture/design-requirements.md) · [OpenAPI 0.4.0-review](../api/15-tickets.openapi.yaml) · [Ca nghiệm thu](../requirements/04-kiem-thu-nghiem-thu.md)

## 1. Mục tiêu và phạm vi

Khách tạo tài khoản, đăng nhập và kết thúc phiên trên một thiết bị mà vẫn giữ giỏ và các phiên độc lập. Admin đăng nhập bằng tài khoản được cấp sẵn. Mỗi yêu cầu được bảo vệ có danh tính và đúng một vai trò đã xác minh.

| Trong phạm vi | Thuộc nơi khác hoặc để sau | Chủ trách nhiệm / căn cứ |
| --- | --- | --- |
| Cấp admin đầu tiên, đăng ký CUSTOMER, kiểm tra email trùng và xác minh mật khẩu | Không có API tự cấp ADMIN, không có màn hình quản trị tài khoản trong phạm vi hiện hành | Identity · FR-04, FR-27, FR-34, FR-37 |
| Tạo phiên, tra danh tính, kiểm tra hạn, xoay refresh token, thu hồi đúng phiên | Trình duyệt quản lý trạng thái màn hình, cache riêng và điều hướng | Identity và web · FR-07, ADR-008 |
| Cung cấp định danh đã xác minh cùng vai trò cho lớp tiếp nhận yêu cầu | Cart giới hạn giỏ theo chủ. Orders kiểm tra chủ ticket trước trạng thái. Từng ca quản trị kiểm tra quyền | ADR-002, ADR-003, FR-12, FR-22, FR-28 |
| Hỗ trợ khách đăng nhập trước khi mua | Thêm giỏ, giữ kho, tạo ticket hoặc tính doanh số vẫn do các ca sử dụng tương ứng quyết định | FR-05, FR-09, FR-39 |

Chưa có yêu cầu cho đăng nhập mạng xã hội, OTP, xác minh email, quên mật khẩu, thay vai trò hay đăng xuất mọi thiết bị. Đề xuất thêm chức năng cần đi qua review phạm vi.

## 2. Đầu vào và căn cứ

| Nguồn và trạng thái | Mã hoặc liên kết | Quyết định ảnh hưởng tới module |
| --- | --- | --- |
| SRS 1.1 và [UC-02](../requirements/02-ca-su-dung.md) | BR-002, BR-012, BR-020, BR-021, BR-026, FR-04, FR-07, FR-27, FR-34, FR-37, NFR-05 | Email và mật khẩu, một vai trò, admin khởi tạo riêng, giới hạn phiên, ngăn truy cập trái quyền |
| ADR đã duyệt | [ADR-002](../adr/adr-002-module-boundaries.md), [ADR-003](../adr/adr-003-to-chuc-ma-nguon.md), [ADR-007](../adr/adr-007-typeorm.md) | Identity không gọi module nghiệp vụ khác. Domain độc lập NestJS và TypeORM. PostgreSQL và migration ở Infrastructure |
| Chính sách phiên | [ADR-006](../adr/adr-006-authentication-authorization.md), [ADR-008](../adr/adr-008-frontend.md) | JWT gắn phiên có thể thu hồi, cookie refresh, tách cache theo tài khoản. Các đề xuất về thời lượng JWT và cách ghi nhận hoạt động xem mục 8 |
| Thiết kế đang review | DR-IDN tại mục 3 của DR, DR-API-01.01, DR-NFR-05.01 và [mô hình dữ liệu](../architecture/13-database-design.md) | Chi tiết thiết kế ở mục 3–6 bên dưới. Mô hình logic chưa phải migration đã chạy |
| Hợp đồng đang review | OpenAPI, nhóm Identity, UC-02 | Nguồn tên trường, phương thức, đường dẫn, schema, header và lỗi. Nếu thay đổi giao tiếp, cập nhật hợp đồng và ví dụ cùng lúc |
| Nghiệm thu dự kiến | AT-03, AT-04, AT-26, AT-37, AT-38, AT-49, AT-58, AT-63, AT-73 đến AT-78 | Dùng khách A, B, admin và hai phiên độc lập. Kiểm thử liên module ở mục 7 |

## 3. Tính năng và trách nhiệm

| Tính năng | Ai kích hoạt và đầu vào lúc chạy | Kết quả, điều kiện từ chối và tác động | DR / AT |
| --- | --- | --- | --- |
| Khởi tạo | Quy trình khởi tạo cửa hàng | Cấp sẵn admin đầu tiên ngoài API công khai. Thông tin khởi tạo cần chuẩn bị riêng, không nhúng bí mật vào Git | DR-IDN-LG-01.01 · AT-49 |
| Đăng ký | Người dùng gửi email và mật khẩu | Chỉ tạo CUSTOMER. Từ chối trường role. Email đã thuộc khách hoặc admin thì không tạo thêm hay sửa tài khoản cũ. Sau đó khách đăng nhập riêng | DR-IDN-API-01.01, DR-IDN-DB-01.01 · AT-04, AT-37, AT-58 |
| Đăng nhập | Khách hoặc admin gửi thông tin đăng nhập | Xác minh mật khẩu bằng Argon2id qua thư viện. Thành công tạo phiên riêng và thay phiên cũ của trình duyệt nếu có. Sai email hoặc mật khẩu trả cùng 401, không mở phiên | DR-IDN-LG-02.01 · AT-04, AT-49, AT-73 |
| Danh tính hiện hành | Web gửi JWT hoặc lớp tiếp nhận cần xác minh danh tính | Xác minh JWT, đối chiếu sub với chủ sid, kiểm tra trạng thái, hạn và vai trò tại server. Không cho qua nếu không tra được phiên | DR-IDN-LG-02.01, DR-IDN-LG-02.02 · AT-73, AT-74, AT-75, AT-76 |
| Làm mới | Trình duyệt gửi cookie refresh | Đổi refresh token một lần, cấp access JWT mới trên cùng sid và giữ hạn tuyệt đối. Dùng lại token đã tiêu thụ thì thu hồi phiên tương ứng | DR-IDN-DB-02.01 · AT-74, AT-75, AT-77 |
| Đăng xuất | Người dùng kết thúc phiên hiện tại bằng cookie refresh | Thu hồi phiên tại server, xóa cookie và dữ liệu riêng trên web. Giữ phiên trên máy khác và giỏ đã lưu | DR-IDN-LG-02.03, DR-IDN-UI-02.01 · AT-26, AT-38, AT-63, AT-73, AT-77 |

## 4. Giao tiếp và phụ thuộc

### 4.1. Web → Identity

Đọc tên schema theo OpenAPI. Bảng ghi đường dẫn đầy đủ để tra từng operation. Cột cuối liệt kê các lỗi cần đối chiếu khi viết Feature Spec.

| operationId | HTTP | Đầu vào | Thành công | Lỗi HTTP |
| --- | --- | --- | --- | --- |
| register | POST /api/v1/accounts | Công khai, Credentials | 201 RegisteredCustomer | 400, 403, 409, 415, 422, 429, 503 |
| login | POST /api/v1/sessions | Công khai, Credentials | 200 Login và cookie mới | 400, 401, 403, 415, 422, 429, 503 |
| refreshSession | POST /api/v1/sessions/refresh | Cookie refresh, không body | 200 Login và cookie thay thế | 401, 403, 429, 503 |
| getMe | GET /api/v1/me | Bearer access JWT | 200 Account | 401, 503 |
| logout | DELETE /api/v1/sessions/current | Cookie refresh, không body | 204, xóa cookie, không body | 401, 403, 503 |

- Lệnh ghi từ web dùng HTTPS cùng origin. Kiểm tra Origin và header `X-NT-Request` bằng `1`, kể cả đăng ký và đăng nhập. Vi phạm trả 403 CSRF_REJECTED. Phân biệt với 403 do sai vai trò ở các API nghiệp vụ.
- Credentials chỉ có email và password. RegisteredCustomer gồm accountId, email và role CUSTOMER. Account cho phép CUSTOMER hoặc ADMIN. Login gồm account, accessToken, tokenType, accessExpiresAt và sessionExpiresAt. Đăng ký thành công chưa cấp phiên.
- Access JWT chỉ ở bộ nhớ web. Cookie `__Host-nt_refresh` dùng cho vòng đời phiên tại Identity, không cấp quyền nghiệp vụ. Theo hợp đồng web đang review, dùng Secure, HttpOnly, SameSite=Lax và Path=/, không Domain. Các phản hồi thành công của login, refreshSession, getMe và logout dùng `Cache-Control: no-store`.
- Lỗi xác thực trả 401 UNAUTHENTICATED theo từng operation. Đăng ký trùng trả 409 EMAIL_IN_USE. Trường không hợp lệ trả 422 INVALID_INPUT kèm field. Hợp đồng có 429 RATE_LIMITED và 503 TEMPORARILY_UNAVAILABLE. Không suy ra ngưỡng giới hạn từ mã lỗi.

### 4.2. Bên trong Modular Monolith

| Bên gọi → bên cung cấp | Dữ liệu trao đổi và trách nhiệm | Giới hạn |
| --- | --- | --- |
| Lớp tiếp nhận API → Identity | Xác minh credential, nhận danh tính tin cậy gồm ID tài khoản và vai trò hiện hành, hoặc lỗi | Đây là hợp đồng nội bộ về hành vi. Không buộc các module gọi GET /me qua mạng |
| Lớp tiếp nhận → ca sử dụng | Truyền chủ đã xác minh và kiểm tra quyền tương ứng | Không tin customerId hoặc role tự khai. Không đưa hash, cookie hoặc entity TypeORM qua ranh giới |
| Identity Application → Infrastructure | Cổng lưu tài khoản, phiên, lịch sử refresh, đồng hồ và dịch vụ mật khẩu, token | Domain giữ quy tắc. Infrastructure thực hiện ánh xạ, truy vấn và giao dịch. Tên class sẽ xác định ở task |

Ví dụ B thử hủy phiếu đã hoàn tất của A. Identity xác minh B. Orders lọc theo B trước khi xét trạng thái và trả cùng 404 TICKET_NOT_FOUND như phiếu không tồn tại. Chỉ A mới nhận 409 TICKET_ALREADY_COMPLETED trong tình huống đó. Xem FR-12, AT-12, AT-78.

## 5. Dữ liệu và tính nhất quán

Mô hình logic đề xuất cho PostgreSQL theo bài 13 và ADR-006. Mỗi tài khoản có thể có nhiều phiên. Mỗi phiên có lịch sử các lần cấp refresh token.

| Dữ liệu sở hữu | Một bản ghi đại diện cho gì? | Ràng buộc và vòng đời |
| --- | --- | --- |
| accounts | Một tài khoản | ID ổn định, email_key duy nhất toàn hệ thống, password_hash và đúng một role. Hai đăng ký cùng khóa email chỉ tạo tối đa một dòng |
| sessions | Một phiên thuộc một tài khoản | sid duy nhất, thời điểm tạo, hạn tuyệt đối, mốc hoạt động admin và thời điểm thu hồi. Không dùng account_id làm điều kiện duy nhất để logout |
| refresh_tokens | Một lần cấp refresh token của một phiên | Lưu hash duy nhất, thời điểm cấp và tiêu thụ. Tối đa một mã chưa tiêu thụ mỗi phiên. Giữ dấu mã đã dùng ít nhất đến hạn tuyệt đối để phát hiện tái sử dụng |

- Khi đăng ký đồng thời, ràng buộc duy nhất là lớp kiểm tra cuối. Chỉ ánh xạ đúng xung đột khóa email sang EMAIL_IN_USE. Không ghi đè tài khoản đã có.
- Khi cấp hoặc xoay phiên, hoàn tất các ghi liên quan trước khi trả credential. Nếu ghi token thay thế thất bại, rollback cả việc đánh dấu đã tiêu thụ của lần xoay đó. Khi phát hiện tái sử dụng thật sự, phải commit thu hồi dù kết quả HTTP là 401.
- Identity không sửa bảng giỏ, ticket hoặc kho. Trình duyệt dọn cache riêng, lựa chọn và lần gửi cũ khi kết thúc hay đổi phiên. Bỏ phản hồi muộn của phiên trước. Việc này không xóa giỏ đã lưu tại Cart.

## 6. Luồng quan trọng và yêu cầu chất lượng

### 6.1. Kiểm tra hạn theo đồng hồ server

| Vai trò | Hạn hiệu lực | Kiểm tra biên |
| --- | --- | --- |
| CUSTOMER | Tối đa 168 giờ kể từ lúc tạo phiên | Ngay trước hạn còn dùng được nếu các điều kiện khác hợp lệ. Đúng hạn, cả access và refresh bị từ chối |
| ADMIN | Mốc sớm hơn giữa 8 giờ từ lúc tạo và 30 phút từ hoạt động hợp lệ gần nhất | Hoạt động lúc 09:20, tự refresh lúc 09:40. Thử độc lập lúc 09:49:59 và 09:50. Lần sau bị từ chối. Đăng nhập lúc 09:00 thì 17:00 hết hạn dù vừa hoạt động |

Kiểm tra hạn trước khi cập nhật hoạt động. Refresh và tải nền không kéo dài phiên. JWT có hạn riêng không vượt hạn tuyệt đối của phiên. JWT còn hạn vẫn bị từ chối khi phiên bị thu hồi. Nếu chỉ JWT hết hạn, cookie hợp lệ có thể thực hiện refresh hoặc logout.

### 6.2. Khi làm mới và đăng xuất cạnh tranh

1. Trình duyệt phối hợp các tab để chỉ gửi một refresh tại một thời điểm. Backend vẫn kiểm soát cạnh tranh độc lập.
2. Identity tra theo hash, khóa phiên và đọc lại trạng thái trong giao dịch. Token lạ không được làm mất phiên khác. Từ chối phiên hết hạn hoặc đã thu hồi.
3. Nếu refresh hợp lệ, tiêu thụ mã cũ, ghi hash mới và chỉ cấp credential sau commit. Nếu phát hiện dùng lại mã đã tiêu thụ, thu hồi đúng phiên rồi trả 401.
4. Logout tuần tự hóa trên cùng phiên và vô hiệu hóa mọi refresh token của phiên đó trước khi báo 204. Dù lệnh nào chạy trước, kết thúc cuộc đua không còn credential sử dụng được của phiên đã logout. Phiên khác vẫn hoạt động.
5. Sau khi mất phản hồi refresh, việc gửi lại mã cũ có thể buộc đăng nhập lại. Web không lặp refresh vô hạn hoặc tự phát lại lệnh cộng giỏ và điều chỉnh tồn. Việc thử lại lần mua chưa rõ kết quả theo [ADR-004](../adr/adr-004-transaction-concurrency-idempotency.md).

**NFR-05** · Kiểm tra bằng API trực tiếp và qua web. Mỗi trường hợp trái quyền phải chặn đọc và ghi trái phép. Không ghi mật khẩu, token hay cookie vào log, URL hoặc bằng chứng test. Kiểm tra với dữ liệu giả, thời gian điều khiển được và hai phiên độc lập.

## 7. Sản phẩm bàn giao và nghiệm thu

Đây là danh sách bằng chứng sẽ cần khi triển khai. Mã D dùng để review đầu ra, không thay cho mã task. Backend có thể bàn giao trước UI nếu ghi rõ các ca chưa thể chạy xuyên suốt.

| Mã | Sản phẩm | Bằng chứng cần có | Tiêu chí đạt và nguồn |
| --- | --- | --- | --- |
| IDN-D1 | Thiết kế và quyết định | Bản spec có người duyệt, phiên bản và liên kết tới từng quyết định liên quan | Phạm vi rõ, nhất quán với SRS, ADR, DR và OpenAPI. Mọi điểm mở có nơi xử lý |
| IDN-D2 | Migration PostgreSQL và khởi tạo admin | Chạy migration trên DB thử, xác minh ràng buộc và quy trình khôi phục. Chạy khởi tạo trên cửa hàng mới | Admin đăng nhập được, đăng ký công khai chỉ có CUSTOMER. Hai đăng ký đồng thời cùng email hợp lệ cho một 201, một 409 và đúng một tài khoản. AT-49, AT-58 và ca đồng thời bổ sung |
| IDN-D3 | Năm API và cổng xác minh danh tính | Kiểm thử HTTP thực cho mỗi operation, body, header, mã lỗi và trường bị cấm. Kiểm tra đăng ký không cấp token | AT-04, AT-37, AT-58. Dùng JWT hết hạn và cookie hợp lệ để logout, xác minh 204 và xóa cookie |
| IDN-D4 | Quản lý phiên và kiểm thử tự động | Unit test mốc thời gian, integration test PostgreSQL cho thu hồi, xoay token, rollback và tranh chấp, kết quả chạy cục bộ và CI | AT-26, AT-73, AT-74, AT-75, AT-76, AT-77. Không cấp lại phiên đã thu hồi. Không ảnh hưởng phiên khác |
| IDN-D5 | Tích hợp web và phân quyền liên module | Hai trình duyệt, hai tab, tài khoản A và B, một admin. Thử cả API trực tiếp và phản hồi chậm sau đổi phiên | AT-03, AT-12, AT-22, AT-37, AT-38, AT-63, AT-64, AT-78. Đúng vai trò, giữ giỏ A và không lộ dữ liệu cho B |
| IDN-D6 | Hướng dẫn chạy và xác minh | README khởi tạo admin, cấu hình môi trường bằng giá trị giả, lệnh test và hạn chế còn lại | Người khác tái hiện được AT-49 và AT-73 trên môi trường thử. Không có bí mật thật trong Git |

**Hiện trạng ở bài 28** · Bài 28 bàn giao bản nháp của D1. Các API là hợp đồng thiết kế. Chưa tạo migration, code Identity, tài khoản admin hay kết quả nghiệm thu. Kiểm tra tĩnh OpenAPI không chứng minh hành vi lúc chạy.

## 8. Quyết định và câu hỏi còn mở

Các mã IDN-Q là điểm cần review trong module. Chủ dự án chốt chính sách, người triển khai cập nhật các nguồn được nêu. Không tự coi giá trị mẫu trong API là quyết định.

| Mã và trạng thái | Vấn đề / quyết định | Phạm vi bị ảnh hưởng | Nơi cần cập nhật |
| --- | --- | --- | --- |
| IDN-Q1 · Mở · DR Q-01 | Hai địa chỉ khác hoa thường hoặc có khoảng trắng hai đầu có cùng email_key không? Áp dụng một quy tắc cho đăng ký, đăng nhập và cấp admin. | So trùng và tìm tài khoản. Cần phân biệt chuẩn hóa tại form với đầu vào API có format email | Feature Spec đăng ký, đăng nhập, mô hình dữ liệu, hợp đồng nếu đổi đầu vào và AT-58 |
| IDN-Q2 · Mở · DR Q-01 | Chính sách mật khẩu mới và thông báo khi không đạt là gì? Credentials dùng chung hiện chỉ yêu cầu chuỗi có nội dung theo minLength 1. | Xác thực đầu vào đăng ký và cấp admin. Chưa có căn cứ tự áp luật tạo mật khẩu mới cho mỗi lần đăng nhập | Feature Spec đăng ký, schema nếu cần và ca biên |
| IDN-Q3 · Mở · DR Q-02 | Chốt tuổi thọ JWT và thao tác chủ động nào cập nhật mốc hoạt động admin. 10 phút trong ADR-006 là đề xuất. | Cấp JWT, thao tác admin và kiểm thử thời gian. Hạn 168 giờ, 8 giờ và 30 phút đã chốt | DR, Feature Spec phiên và kiểm thử AT-74 đến AT-76 |
| IDN-Q4 · Mở | Sau khi khách vãng lai được mời đăng nhập từ trang sản phẩm, có giữ lựa chọn công khai để khách xác nhận lại không? | Web và ca AT-03, AT-04. Luôn tách dữ liệu riêng giữa các phiên | UC-02, Feature Spec đăng nhập và UI |
| IDN-Q5 · Mở | Khởi tạo admin bằng cách nào và chạy lại xử lý ra sao? | Quy trình khởi tạo và kiểm tra chạy lại | Kế hoạch vận hành, hướng dẫn và AT-49 |
| IDN-Q6 · Mở | Giới hạn số lần thử theo tiêu chí và khoảng thời gian nào? | register, login và refreshSession. Không suy ra ngưỡng từ 429 | Cấu hình và kiểm thử các ngưỡng |

**Kết luận review** · Có thể viết bản nháp Feature Spec đăng ký ở bài 29 dựa trên FR-04, FR-27, FR-37 và hợp đồng register. Chốt chính sách email và mật khẩu trước khi giao phần xử lý dữ liệu tương ứng. Các luồng khác được tiếp tục phân tích độc lập. Chưa duyệt triển khai toàn module.
