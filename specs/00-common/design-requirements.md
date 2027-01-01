# NT Store · Yêu cầu thiết kế hệ thống

**DR v0.1 · Bản nháp để review theo SRS 1.1** · Phạm vi bản học, một kho, giao dịch mô phỏng. Bản này mô tả hành vi cần xây dựng. Các mã AT là ca phải kiểm chứng khi triển khai.

[Bài 27](../../docs/learning/27-design-requirements.md) · [SRS](../../docs/requirements/05-srs.md) · [Use case](../../docs/requirements/02-ca-su-dung.md) · [Ca nghiệm thu](../../docs/requirements/04-kiem-thu-nghiem-thu.md) · [OpenAPI và WebSocket](../../docs/api/15-tickets.openapi.yaml) · [Mô hình dữ liệu](../../docs/architecture/13-database-design.md)

## 1. Cách đọc và phạm vi quyết định

- **Nguồn** ghi mã yêu cầu từ SRS. **Thiết kế** nêu trách nhiệm và điều kiện quan sát được. **Kiểm chứng** nối tới AT và nêu thêm điều cần kiểm tra nếu AT chỉ bao quát một phần.
- Mã như `DR-INV-LG-01.02` gồm module, loại thiết kế, nhóm và yêu cầu con. UI là tương tác, LG là xử lý, DB là lưu trữ, API là giao tiếp. ARC, EVT và NFR áp dụng xuyên module. Các bước P01… thuộc luồng có thứ tự, không phải thứ tự ưu tiên.
- Các dòng kế thừa SRS và ADR đã duyệt. Tên thao tác trong dấu nháy ngược, trường HTTP, mã lỗi và WebSocket tham chiếu **OpenAPI 0.4.0-review**. Đây vẫn là bản hợp đồng đang review. Gặp khác biệt thì ghi rõ tác động và đối chiếu trước khi lập trình. Mục 10 tách các điểm chưa quyết định.
- Phạm vi bắt buộc theo SRS, riêng NFR-06 chỉ tham khảo. Không tự gán ưu tiên, gói sản phẩm, ngưỡng độ phủ hoặc yêu cầu phần cứng theo WMS. Dùng SKU G41, G42 và K theo dữ liệu từng AT, khôi phục dữ liệu giữa các ca độc lập.
- Tìm theo mã FR, BR hoặc AT để đi ngược về thiết kế. Khi chia task, tham chiếu mã DR, operationId và AT tương ứng. Một DR có thể cần nhiều task, một task có thể phục vụ nhiều DR.

## 2. Quy tắc chung

Căn cứ [ADR-001](../../docs/adr/adr-001-kien-truc.md), [ADR-002](../../docs/adr/adr-002-module-boundaries.md), [ADR-003](../../docs/adr/adr-003-to-chuc-ma-nguon.md), [ADR-004](../../docs/adr/adr-004-transaction-concurrency-idempotency.md), [ADR-007](../../docs/adr/adr-007-typeorm.md) và [ADR-008](../../docs/adr/adr-008-frontend.md).

| Mã DR | Nguồn | Thiết kế | Kiểm chứng |
| --- | --- | --- | --- |
| DR-ARC-01.01 | FR-05, FR-09, FR-20, FR-35 | Một backend NestJS Modular Monolith. Mỗi module sở hữu dữ liệu của mình. Orders gọi hợp đồng Catalog, Inventory và Cart. Reporting chỉ gọi cổng đọc Orders. Application phối hợp tạo SKU và thêm giỏ qua các hợp đồng công khai. | Review phụ thuộc theo ADR-002. AT-07, AT-21, AT-50, AT-59 |
| DR-ARC-01.02 | FR-12, FR-19, NFR-04 | Presentation nhận DTO và danh tính tin cậy. Application điều phối giao dịch. Domain giữ quy tắc độc lập NestJS và TypeORM. Infrastructure dùng repository trong cùng giao dịch PostgreSQL, ánh xạ giữa dữ liệu lưu và Domain. | Review import, kiểm tra quy tắc riêng và ép lỗi ghi lịch sử. AT-23, AT-72 |
| DR-ARC-01.03 | FR-09, FR-13, FR-35, NFR-04 | Các bước ghi bắt buộc của một ca sử dụng cùng commit hoặc rollback. Chỉ báo thành công sau commit. Khi lỗi, giữ nguyên thay đổi hợp lệ của giao dịch khác. | AT-23, AT-48. Thử thêm lỗi khi khởi tạo kho cho SKU mới |
| DR-API-01.01 | FR-05, FR-22, FR-27, NFR-05, BR-002, BR-020 | Backend kiểm tra nguồn gửi cho lệnh ghi, xác thực phiên rồi kiểm tra vai trò theo operation. Danh tính từ phiên. Khách vãng lai vào luồng mua được mời đăng nhập. API bảo vệ trả 401 khi thiếu phiên hợp lệ, 403 khi sai vai trò. | AT-03, AT-22, AT-37, AT-64. Gọi trực tiếp ngoài UI |
| DR-EVT-01.01 | FR-43, BR-032 | Sau commit làm đổi giá hoặc khả dụng, chỉ phát bản công khai `sku.updated` gồm type, skuId, priceVnd, available, sellable, revision. Không phát giỏ, chủ phiếu, ticket, lượng giữ hoặc thay đổi đã rollback. | AT-66, AT-67, AT-72. Đọc payload và đếm sự kiện sau lỗi |
| DR-EVT-01.02 | FR-40, FR-41 | React nhận giá trị tuyệt đối, chỉ áp dụng revision mới hơn theo SKU trong cùng kết nối. Cập nhật danh sách, chi tiết, giỏ và tóm tắt. Bỏ phản hồi cũ, tính lại tổng và đánh dấu thiếu, giữ nguyên lượng chọn và giá đã đồng ý. | AT-66, AT-67, AT-69. Cho HTTP cũ về sau WebSocket |
| DR-EVT-01.03 | FR-41, BR-032 | Khi ngắt kết nối, cảnh báo dữ liệu có thể cũ. Khi nối lại, đăng ký lại, lấy bản hiện hành và bỏ sự kiện của kết nối cũ. Dù mất kết nối, backend vẫn kiểm tra mọi lần đặt mới. | AT-68, AT-69 |

## 3. Identity · UC-02

Áp dụng [ADR-006](../../docs/adr/adr-006-authentication-authorization.md). Identity cấp danh tính. Module sở hữu tài nguyên kiểm tra quyền trên từng tài nguyên.

| Mã DR | Nguồn | Thiết kế | Kiểm chứng |
| --- | --- | --- | --- |
| DR-IDN-API-01.01 | FR-04, FR-27, BR-012, BR-020 | `register` nhận email và mật khẩu, từ chối trường role. Thành công trả 201 với đúng vai trò CUSTOMER. Mỗi tài khoản có đúng một vai trò. | AT-04, AT-37. Thử gửi kèm role |
| DR-IDN-DB-01.01 | FR-37 | Ràng buộc duy nhất trên email_key dùng chung cho khách và admin. Ánh xạ xung đột email sang 409 EMAIL_IN_USE. Không đổi mật khẩu hoặc vai trò cũ. | AT-58. Thử thêm hai đăng ký đồng thời cùng email, chỉ một tài khoản được tạo |
| DR-IDN-LG-01.01 | FR-34, BR-026 | Cấp admin đầu tiên khi khởi tạo, tách khỏi đăng ký công khai. | AT-49 |
| DR-IDN-LG-02.01 | FR-04, FR-07, BR-012 | `login` xác minh mật khẩu qua Argon2id. Sai thì không mở phiên. Đúng thì cấp phiên riêng, access JWT ở bộ nhớ trình duyệt. `getMe` và mọi API bảo vệ xác minh cả JWT, chủ phiên, hiệu lực phiên và vai trò hiện hành. | AT-04, AT-73. JWT hợp lệ nhưng phiên đã thu hồi vẫn bị chặn |
| DR-IDN-LG-02.02 | FR-07 | So theo đồng hồ server. Từ chối cả truy cập và refresh ngay tại hạn. Khách tối đa 168 giờ, admin lấy mốc sớm hơn giữa 8 giờ và 30 phút nhàn rỗi. Tải nền không kéo dài hạn. | AT-74, AT-75, AT-76 |
| DR-IDN-DB-02.01 | FR-07, NFR-05 | `refreshSession` khóa và kiểm tra phiên, tiêu thụ token cũ, lưu hash token mới trong cùng giao dịch, giữ hạn tuyệt đối. Tái dùng token đã tiêu thụ thì thu hồi riêng phiên liên quan và trả 401. Token lạ không thu hồi phiên khác. | AT-77. Kiểm tra cả token mới và phiên độc lập |
| DR-IDN-LG-02.03 | FR-07, FR-28, BR-021 | `logout` nhận diện phiên bằng cookie refresh, tuần tự hóa với refresh, thu hồi phiên và các token của phiên đó. Giữ giỏ và phiên thiết bị khác. | AT-26, AT-73, AT-77 |
| DR-IDN-UI-02.01 | FR-07, FR-28, FR-29 | Sau logout hoặc đổi tài khoản, xóa cache riêng, lựa chọn và lần gửi cũ trên trình duyệt, bỏ phản hồi muộn từ phiên trước. | AT-38, AT-63. Thử đổi tài khoản trong lúc tải giỏ |

## 4. Catalog · UC-01 và UC-06

| Mã DR | Nguồn | Thiết kế | Kiểm chứng |
| --- | --- | --- | --- |
| DR-CAT-API-01.01 | FR-01, FR-02, BR-001 | Cho truy cập công khai `getFilters`, `listProducts`, `getProduct`. Chỉ trả mẫu mở bán có SKU mở bán. SKU hết hàng có thể hiển thị với available bằng 0. Kết hợp tìm tên và lọc môn. | AT-01, AT-02, AT-25 |
| DR-CAT-UI-01.01 | FR-02 | Đồng bộ điều kiện đã áp dụng với URL. Đổi lọc về trang đầu. Nếu kết quả rỗng, hiển thị trạng thái trống và thao tác bỏ lọc. | AT-25. Thử tải lại và quay lui |
| DR-CAT-UI-01.02 | FR-03, FR-05, FR-39, review bài 27 | Lần đầu mở mẫu có nhiều size, chờ khách chọn size. Trước khi có lựa chọn hợp lệ, chặn thêm giỏ và Mua ngay. Không tự chọn size còn hàng. | AT-02. Mở mẫu có mỗi size 41 còn hàng, kiểm tra chưa có size nào được chọn |
| DR-CAT-UI-01.03 | FR-03, FR-39, BR-005, BR-013 | Khi chọn màu và size, tra đúng biến thể. Hiển thị giá và tình trạng của SKU đó. G42 hết hàng vẫn xem được giá nhưng chặn mua. Mở K không yêu cầu size, không giữ lựa chọn giày. | AT-02. Đổi G41 → G42 → G41 → K |
| DR-CAT-API-02.01 | FR-16, FR-22 | Admin xem bằng `listAdminProducts`, `getAdminProduct`, tạo qua `createProduct`, sửa qua `updateProduct` và `updateSku`. Chỉ áp dụng trường gửi khi sửa. | AT-18, AT-22. Đọc lại danh sách và chi tiết |
| DR-CAT-LG-02.01 | FR-35, FR-36, BR-026 | Khi `createSku`, Application phối hợp Catalog tạo biến thể và mã, Inventory tạo số dư 0 hiện có, 0 giữ. Cùng một giao dịch. Nhập lần đầu qua điều chỉnh có lý do. | AT-18, AT-50. Ép lỗi tạo số dư và kiểm tra mã không bị cấp dở |
| DR-CAT-DB-02.01 | FR-36, BR-027 | Giỏ, kho và dòng phiếu liên kết bằng ID ổn định. Đổi mã thì đóng mã cũ và cấp mã mới cùng giao dịch. Bảo đảm duy nhất trên toàn lịch sử, kể cả khi đổi về mã cũ của chính SKU. | AT-51, AT-52. Phiếu cũ giữ G41, phiếu mới dùng NT41B |
| DR-CAT-LG-02.02 | FR-26, BR-028 | `deleteProduct` và `deleteSku` chỉ xóa hẳn nháp chưa có tham chiếu nghiệp vụ. Bảo toàn lịch sử mã. Kiểm tra cả việc từng mở bán và biến động nhập kho. | AT-18, AT-19, AT-53 |
| DR-CAT-LG-02.03 | FR-17, BR-019 | Ngừng bán chặn đặt mới, kể cả từ giỏ cũ. Không nhả phần giữ, thay giá chốt hay ngăn xử lý ticket đã tạo. | AT-19, AT-35, AT-36, AT-41 |

## 5. Inventory · UC-07

**Phạm vi đã làm rõ ở bài 27** · Admin tự quyết định nhập hoặc xuất thủ công theo SKU trong một kho mô phỏng. Không có kiểm kê, kết nối kho thật hoặc bước duyệt của nhân viên kho. Admin xác nhận ticket thì hệ thống đã trừ kho theo BR-006. Không yêu cầu admin xuất thủ công lần nữa cho cùng đơn.

| Mã DR | Nguồn | Thiết kế | Kiểm chứng |
| --- | --- | --- | --- |
| DR-INV-UI-01.01 | FR-18, BR-005, BR-013 | Admin tra SKU qua `listInventory` và `getInventory`. Hiển thị riêng mã, hiện có, đang giữ và có thể bán. | AT-20. G41 có 5, giữ 2, khả dụng 3 |
| DR-INV-DB-01.01 | FR-18, FR-35, BR-005, BR-013 | Một số dư cho mỗi sku_id. Lưu on_hand, reserved và ràng buộc 0 ≤ reserved ≤ on_hand. Tính available khi đọc bằng on_hand − reserved. Khả dụng dương vẫn phải xét trạng thái mở bán. | AT-19, AT-20, AT-50. Thử vi phạm ràng buộc ở DB |
| DR-INV-API-01.01 | FR-19, FR-22, BR-017 | `adjustInventory` chỉ cho ADMIN. Nhận delta nguyên khác 0, dương để nhập, âm để xuất và reason có ít nhất một ký tự ngoài khoảng trắng. Dữ liệu sai trả 422, khách đã đăng nhập gửi trực tiếp nhận 403. | AT-33. Thử thêm delta bằng 0 và số lẻ |
| DR-INV-LG-01.01 | FR-19, BR-017 | Ngay khi ghi, Inventory chỉ cập nhật nếu on_hand + delta ≥ reserved theo số dư hiện hành. Nếu thấp hơn trả 409 BELOW_RESERVED, giữ nguyên số dư, không thêm biến động và không phát sự kiện. | AT-20. Thử thêm trường hợp có ticket vừa giữ hàng trước lúc admin lưu |
| DR-INV-LG-01.02 | FR-19, FR-43, BR-017, NFR-04 | Ghi số dư và biến động ADJUST kèm lý do trong cùng giao dịch. Giữ nguyên reserved, ticket và doanh số. Sau commit trả 201 với biến động và số dư mới, đồng thời áp dụng DR-EVT-01.01. | AT-29, AT-72. Ép lỗi ghi biến động để kiểm tra rollback |
| DR-INV-UI-01.02 | FR-19, ADR-006 | Nếu mất phản hồi khi điều chỉnh, báo kết quả chưa rõ và đọc lại số dư để đối soát. Không tự gửi lại phép cộng trừ hoặc suy ra thành công chỉ từ số dư. | Thử ngắt mạng sau commit. Đếm đúng một request ghi từ UI |

## 6. Cart · UC-03

| Mã DR | Nguồn | Thiết kế | Kiểm chứng |
| --- | --- | --- | --- |
| DR-CART-DB-01.01 | FR-05, FR-28, BR-021 | `getCart` và mọi lệnh ghi giỏ giới hạn theo CUSTOMER từ phiên. Mỗi cặp tài khoản và SKU có tối đa một dòng. Lưu số lượng qua đăng xuất và giữa thiết bị. | AT-03, AT-26, AT-38, AT-42 |
| DR-CART-LG-01.01 | FR-05, FR-06, BR-003 | Application lấy trạng thái bán từ Catalog và khả dụng từ Inventory. Cart kiểm tra lượng sau cộng với `addCartItem` hoặc lượng thay thế với `setCartItem`. Chỉ lưu lượng nguyên dương trong giới hạn bán. Từ chối giữ nguyên dòng. | AT-05, AT-06, AT-59. Có 3, còn bán 5, thêm 3 bị chặn, thêm 2 hợp lệ |
| DR-CART-LG-01.02 | FR-06, BR-003 | `removeCartItem` xóa đúng dòng. Tính lại tổng giỏ sau thêm, sửa hoặc xóa. Các thao tác giỏ không đổi số dư và không phát sinh giữ hàng. | AT-05, AT-06. Kiểm tra lại tồn sau từng lệnh |
| DR-CART-UI-01.01 | FR-29, FR-38, BR-022, BR-031 | Checkbox, ID, lượng đã chọn và giá đồng ý thuộc thiết bị. Tính tổng chọn từ giá hiển thị. Giỏ trống hoặc bỏ chọn hết thì chặn mua từ giỏ. Thay đổi checkbox không gửi lệnh ghi, không tạo bản ghi checkout. | AT-27, AT-39, AT-40, AT-41, AT-63. Quan sát request và DB |
| DR-CART-UI-01.02 | FR-17, FR-29, BR-019 | Hiện rõ dòng cũ đã ngừng bán. Dòng không chọn dù thiếu hàng, đổi giá hay ngừng bán không ngăn đặt những dòng hợp lệ. | AT-19, AT-41 |

## 7. Orders · UC-04 và UC-05

Xem [luồng tuần tự và vòng đời](../../docs/architecture/12-sequence-state-machine.md). Orders điều phối. Inventory sở hữu các biến động kho. Cart sở hữu phép trừ giỏ.

### 7.1. Xác nhận ý định mua

| Mã DR | Nguồn | Thiết kế | Kiểm chứng |
| --- | --- | --- | --- |
| DR-ORD-UI-01.01 | FR-25, FR-39, BR-022, BR-030 | Mua ngay lấy một SKU cùng lượng nguyên dương từ chi tiết, không yêu cầu giỏ. Cả hai nguồn hiển thị mã SKU, lượng, giá, tổng VND và thông báo mô phỏng trước khi khách xác nhận. | AT-24, AT-27, AT-61, AT-62, AT-64 |
| DR-ORD-UI-01.02 | FR-08, FR-40, BR-018 | Giá bất kỳ dòng chọn tăng hoặc giảm thì hiển thị từng giá cũ, giá mới và tổng mới của toàn bộ phần chọn. Đòi hỏi khách đồng ý đúng mức mới. Nếu đổi tiếp, hỏi lại. | AT-11, AT-34, AT-41, AT-66 |
| DR-ORD-UI-01.03 | FR-32, FR-33, BR-024 | Giữ nguyên khóa, nguồn và nội dung đã gửi khi chưa rõ kết quả trong phiên đang chạy. Thử lại đúng bản đã gửi. Chỉ lần mua mới dùng khóa mới. Khi nhận lại phiếu cũ, làm mới dữ liệu, không tự trừ giỏ. | AT-10, AT-44, AT-45, AT-46 |
| DR-ORD-DB-01.01 | FR-24, FR-31, BR-016, BR-023 | Mỗi dòng ticket giữ ID SKU, tên sản phẩm, mã, màu và size khi có, lượng và đơn giá VND lúc đặt. Không lưu ảnh. Lịch sử hiển thị bản chụp và trạng thái hiện tại. | AT-19, AT-30, AT-43, AT-51 |
| DR-ORD-DB-01.02 | FR-32, FR-42, BR-024 | Ràng buộc duy nhất (customer_id, request_key) trên tickets cho cả hai nguồn. Lưu nguồn và các dòng đã chốt để so sánh. Không cần bảng lưu lựa chọn tạm. | AT-46, AT-63, AT-70, AT-71 |

### 7.2. DR-ORD-LG-01 · Tạo ticket qua `createTicket`

Đọc theo thứ tự. P02–P07 thuộc cùng giao dịch đối với lần mua mới. Nhánh trả lại kết quả cũ hoặc báo lỗi phải kết thúc tại bước tương ứng. Khi chưa commit, bất kỳ lỗi ghi nào cũng hoàn tác toàn bộ thay đổi của lần này.

| Mã DR | Nguồn | Thiết kế | Kiểm chứng |
| --- | --- | --- | --- |
| DR-ORD-LG-01.P01 | FR-09, FR-42, BR-002, BR-022 | Lấy CUSTOMER từ phiên. Kiểm tra Idempotency-Key, nguồn và items. BUY_NOW đúng một dòng, CART ít nhất một. Mỗi skuId xuất hiện một lần, quantity nguyên dương, expectedPrice là số đồng nguyên không âm. | AT-37, AT-40, AT-64, AT-65 |
| DR-ORD-LG-01.P02 | FR-32, FR-42, BR-024 | Tuần tự hóa cùng cặp khách và khóa, đọc lại ticket trước khi xét giá, giỏ và kho. Nếu đã có, so nguồn và bộ (skuId, quantity, expectedPrice) theo thứ tự skuId. Khớp trả 200 với ticket cũ và trạng thái hiện hành. Khác trả 409 IDEMPOTENCY_CONFLICT. Cả hai không ghi. | AT-10, AT-44, AT-46, AT-70, AT-71 |
| DR-ORD-LG-01.P03 | FR-08, FR-17, FR-33, BR-018, BR-019, BR-032 | Với lần mới, Catalog kiểm tra mọi SKU gửi mua và bảo vệ kết quả đến lúc ghi. Ngừng bán trả 409 SKU_UNAVAILABLE. Giá lệch trả 409 PRICE_CHANGED kèm changes và newTotalVnd. Kết thúc giao dịch trước khi chờ khách xác nhận. | AT-11, AT-34, AT-36, AT-45, AT-68 |
| DR-ORD-LG-01.P04 | FR-09, FR-10, FR-38, BR-004, BR-015 | Inventory xử lý theo thứ tự ID, tăng reserved đúng lượng gửi nếu available đủ lúc ghi. Nếu thiếu, trả 409 INSUFFICIENT_STOCK kèm SKU thiếu và hoàn tác cả các dòng đã giữ. Không giảm lượng theo giỏ. | AT-08, AT-09, AT-39, AT-57 |
| DR-ORD-LG-01.P05 | FR-09, FR-24, BR-004, BR-023 | Ghi một ticket PENDING, các dòng chụp, sự kiện CREATED và biến động RESERVE tương ứng. Giữ nguyên on_hand. Chưa tính doanh số. | AT-07, AT-23, AT-43, AT-61 |
| DR-ORD-LG-01.P06 | FR-11, FR-38, BR-029, BR-030 | Với CART, mỗi dòng mua còn trong giỏ mới nhất giữ max(0, lượng hiện tại − lượng mua). Xóa dòng về 0, bỏ qua dòng đã mất, giữ nguyên dòng khác. BUY_NOW bỏ qua giỏ. | AT-42, AT-54, AT-55, AT-56, AT-62 |
| DR-ORD-LG-01.P07 | FR-09, FR-43, NFR-04 | Sau commit trả 201 kèm mã phiếu, cho admin tra được phiếu chờ và phát cập nhật khả dụng. Nếu gặp xung đột đúng khóa lần đặt do đua ghi, rollback lần thua rồi đọc lại trong giao dịch mới theo P02. | AT-07, AT-23, AT-46, AT-70 |

### 7.3. Tra cứu và kết thúc ticket

| Mã DR | Nguồn | Thiết kế | Kiểm chứng |
| --- | --- | --- | --- |
| DR-ORD-API-02.01 | FR-12, FR-30, FR-31, BR-009 | `listMyTickets`, `getMyTicket` chỉ trả phiếu của khách từ phiên, gồm mã, thời điểm, tổng, trạng thái và chi tiết khi mở. Với xem hoặc hủy, lọc chủ trước trạng thái. Sai chủ và không tồn tại cùng trả 404 TICKET_NOT_FOUND. | AT-12, AT-28, AT-78 |
| DR-ORD-API-02.02 | FR-13, FR-22, FR-23, BR-014 | Chỉ admin dùng `listAdminTickets` và `getAdminTicket`. Ticket PENDING giữ hàng qua các ngày cho đến khi có lệnh kết thúc hợp lệ. | AT-22, AT-31. Kiểm tra sau 48 giờ |
| DR-ORD-LG-02.01 | FR-15, BR-025, NFR-03 | Sau kiểm tra quyền và đầu vào, chỉ chuyển từ PENDING bằng ghi có điều kiện. Ghi trạng thái, closedAt, lịch sử và mọi thay đổi kho cùng giao dịch. Ai commit hợp lệ trước quyết định kết quả. | AT-14, AT-17, AT-47, AT-48 |
| DR-ORD-LG-02.02 | FR-13, BR-006, BR-007, BR-008 | Admin `confirmTicket` chuyển COMPLETED. Inventory ghi FULFILL, giảm cả on_hand và reserved theo từng dòng. Khách thấy đã nhận hàng mô phỏng. Reporting đọc được doanh số ngay sau commit. | AT-13, AT-14, AT-19, AT-23, AT-67 |
| DR-ORD-LG-02.03 | FR-12, BR-009, BR-011 | Chủ dùng `cancelTicket` chuyển CANCELLED. Inventory ghi RELEASE, chỉ giảm reserved. Không phục hồi giỏ, không tăng doanh số. | AT-12, AT-16, AT-31, AT-35 |
| DR-ORD-LG-02.04 | FR-14, BR-010, BR-011 | Admin `rejectTicket` cần lý do có nội dung. Thiếu thì 422, vẫn giữ hàng. Hợp lệ lưu lý do, chuyển REJECTED và RELEASE như khi hủy. | AT-15, AT-35, AT-47 |
| DR-ORD-API-02.03 | FR-15, BR-025 | Người có quyền gửi lại cùng hành động đã thành công với cùng nội dung nhận 200, không ghi lại. Trạng thái cuối khác hoặc đổi lý do từ chối trả 409. Không tiết lộ trạng thái cho người khác chủ qua API khách. | AT-14, AT-17, AT-48, AT-78. Thử thêm đổi lý do sau từ chối |

## 8. Reporting · UC-08

| Mã DR | Nguồn | Thiết kế | Kiểm chứng |
| --- | --- | --- | --- |
| DR-RPT-LG-01.01 | FR-20, FR-24, BR-008, BR-016 | Qua giao diện đọc Orders, lấy các phiếu COMPLETED trong kỳ. Đếm từng phiếu một lần, cộng số đơn vị và tổng lượng nhân giá chốt từng dòng. Không lưu bản doanh số thứ hai. | AT-13, AT-14, AT-21, AT-30. Một phiếu nhiều dòng vẫn đếm một |
| DR-RPT-API-01.01 | FR-21, FR-22 | `getSales` chỉ cho ADMIN. Lọc closedAt từ 00:00 ngày đầu đến trước 00:00 ngày kế ngày cuối theo Asia/Ho_Chi_Minh. Khoảng ngược trả 422. Kỳ trống trả ticketCount, unitCount, totalVnd đều 0. | AT-21, AT-22, AT-30, AT-60. Thử thêm đảo hai mốc |

## 9. Tiêu chí chất lượng và cách đo

| Mã DR | Nguồn | Thiết kế | Kiểm chứng |
| --- | --- | --- | --- |
| DR-NFR-01.01 | NFR-01 | Cho hoàn tất luồng xem hàng → nhận mã phiếu ở 360 px, 1280 px và bằng bàn phím. Focus nhìn thấy, không cuộn ngang toàn trang hay che nút chính. | AT-24. Kiểm tra cả dấu hiệu mô phỏng trước và sau gửi |
| DR-NFR-02.01 | NFR-02 | Giữ hàng có điều kiện tại DB. Đồng bộ hai khách tranh đôi G42 cuối và khôi phục dữ liệu mỗi lượt. | AT-09. Cả 20/20 lượt đều đúng một phiếu chờ, giữ 1, khả dụng 0, doanh số 0 |
| DR-NFR-03.01 | NFR-03 | Tách khóa lần mua khỏi điều kiện chuyển trạng thái. Mỗi lần mua hợp lệ chỉ giữ một lần và mỗi phiếu chỉ xuất một lần. | AT-10, AT-14, AT-44, AT-45, AT-46. So cả số phiếu, biến động và báo cáo |
| DR-NFR-04.01 | NFR-04 | Ép lỗi sau dòng đầu lúc tạo và xác nhận nhiều dòng. So sánh phiếu, kho, giỏ và báo cáo trước và sau. Không phát dữ liệu đã rollback. | AT-23, AT-72. Phân biệt với mất phản hồi sau commit ở AT-44 |
| DR-NFR-05.01 | NFR-05 | Kiểm tra truy cập qua API bằng tài khoản khác, sai vai trò, phiên đã thu hồi hoặc hết hạn. Không trả dữ liệu riêng hoặc ghi trái phép. | AT-12, AT-22, AT-26, AT-37, AT-38, AT-73, AT-74, AT-75, AT-76, AT-77, AT-78 |
| DR-NFR-06.01 | NFR-06 | **Tham khảo về thời gian**. Một admin, máy cục bộ không tải khác, 1.000 phiếu × 2 dòng. Sau 1 lượt làm nóng, đo 100 lượt từ bấm xem đến đủ ba chỉ số. Mục tiêu ≥ 95 lượt trong 2 giây. | AT-32. Bắt buộc đúng 1.000 phiếu, 2.000 đơn vị, 520.000.000 ₫. Chưa dùng tốc độ để chặn CI |

## 10. Nhật ký review và câu hỏi mở

| Mã | Trạng thái | Phạm vi và tác động |
| --- | --- | --- |
| RV-01 | Đã chốt ở bài 27 | Kho mô phỏng, admin quản lý nhập xuất thủ công, không có quy trình kiểm kê. Giữ điều kiện BR-017 và trừ kho khi xác nhận. Xem mục 5. |
| RV-02 | Đã chốt ở bài 27 | Mẫu nhiều size chờ khách chọn. Size hết hàng xem giá được, không mua được. Xem DR-CAT-UI-01.02 và DR-CAT-UI-01.03. |
| Q-01 | Mở · Identity | Email khác hoa thường hoặc khoảng trắng có trùng không? Chốt cách tạo email_key và chính sách mật khẩu trước task đăng ký. Schema Credentials hiện chỉ mô tả đầu vào dùng chung. |
| Q-02 | Mở · Identity | Chốt danh sách thao tác chủ động được gia hạn mốc nhàn rỗi admin và tuổi thọ JWT. Không thay hạn phiên hoặc tính tải nền thành hoạt động. |
| Q-03 | Mở · Catalog | Trước khi chọn size hiển thị giá nào? Khi đổi màu khiến size cũ không tồn tại, giao diện yêu cầu chọn lại ra sao? Xem [bản nháp UC-01](../02-catalog/features/20-uc01-feature-spec.md). |
| Q-04 | Mở · Inventory | Chốt bố cục nút nhập và xuất, cách hiển thị kết quả chưa rõ và đối soát sau mất mạng khi thiết kế UI. Hợp đồng hiện dùng delta có dấu. |
| Q-05 | Mở · Orders | Khi tải lại toàn trang lúc chưa rõ kết quả, có khôi phục được khóa và nội dung lần đặt không? ADR-008 mới đảm bảo trong phiên ứng dụng đang chạy. |
| Q-06 | Mở · Reporting | Ghi cấu hình máy đo và duyệt lại ngưỡng thời gian trước khi dùng NFR-06 làm điều kiện nghiệm thu tốc độ. |

Chỉ RV-01 và RV-02 là quyết định mới của vòng này. Review các dòng còn lại theo module trước khi chuyển thành task. Khi một câu hỏi ảnh hưởng đến nhiều tài liệu, cập nhật đồng thời nguồn liên quan và ca kiểm thử.
