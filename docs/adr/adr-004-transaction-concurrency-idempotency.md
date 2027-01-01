# ADR-004 · Transaction, Concurrency và Idempotency

**Trạng thái** · Chấp nhận (Accepted)  
**Phạm vi** · Tạo ticket từ giỏ hoặc Mua ngay (UC-04), xác nhận, hủy và từ chối ticket (UC-05), ghi số dư kho liên quan (UC-07).  
**Căn cứ** · [SRS 1.1](../requirements/05-srs.md) · [ADR-001](adr-001-kien-truc.md) · [ADR-002](adr-002-module-boundaries.md) · [ADR-003](adr-003-to-chuc-ma-nguon.md) · [Sơ đồ tuần tự và trạng thái](../architecture/12-sequence-state-machine.md) · [Mô hình dữ liệu](../architecture/13-database-design.md)

## Bối cảnh và kết quả review bài 7

| Tình huống | Quyết định đã duyệt | Quy tắc |
| --- | --- | --- |
| 1B · Đặt 1 G42 và 2 K. Đã giữ G42 nhưng kho chỉ còn 1 K | Báo thiếu K, hoàn tác toàn bộ lần đặt, giỏ giữ nguyên. Không tạo phiếu một phần | BR-015, NFR-04 |
| 2B · Khách hủy trong khi admin xác nhận T1 | Chuyển trạng thái có điều kiện ngay khi ghi. Thao tác hợp lệ **commit thành công trước** quyết định kết quả. Ghi trước rồi rollback vẫn cho phép bên kia thành công | BR-025, NFR-03 |
| 3C · M1 đã tạo T1 giá 500.000 ₫. Sau khi mất phản hồi, khách gửi lại M1 đúng nội dung lúc giá đã lên 600.000 ₫ | Trả T1 theo trạng thái hiện hành với đơn giá đã chốt 500.000 ₫. Chỉ xét giá danh mục cho lần đặt mới | BR-016, BR-024, FR-32, FR-42 |

## Quyết định

### 1. Một giao dịch cho một thay đổi nghiệp vụ

Application của Orders điều phối UC-04 và UC-05. Infrastructure dùng chung một giao dịch cơ sở dữ liệu cho mọi thao tác ghi của ca sử dụng. Mỗi module ghi dữ liệu của mình qua hợp đồng công khai. Không module nào commit riêng giữa chừng.

| Thao tác | Các thay đổi phải cùng thành công |
| --- | --- |
| Tạo phiếu | Giữ đủ từng SKU, tạo phiếu PENDING và các dòng chụp, ghi CREATED và các biến động RESERVE, cập nhật giỏ nếu nguồn là CART |
| Xác nhận | Chuyển sang COMPLETED, ghi thời điểm kết thúc và lịch sử, trừ cả lượng đang giữ và tồn hiện có theo từng dòng, ghi FULFILL |
| Khách hủy hoặc admin từ chối | Chuyển sang CANCELLED hoặc REJECTED, ghi thời điểm và lịch sử, chỉ giảm lượng giữ, ghi RELEASE. Từ chối bắt buộc có lý do |
| Admin chỉnh kho | Inventory kiểm tra quyền và lý do, ghi số dư mới với điều kiện không thấp hơn lượng giữ tại lúc ghi, lưu biến động ADJUST cùng giao dịch |

Nếu một bước bắt buộc thất bại trước commit, hoàn tác toàn bộ thay đổi của giao dịch đó. Giữ nguyên các thay đổi hợp lệ từ giao dịch khác. Chỉ báo thành công sau commit. Reporting đọc các phiếu COMPLETED theo thời điểm hoàn tất và đơn giá chụp, không ghi thêm doanh số.

### 2. Nhận diện lần đặt trước khi kiểm tra giá và tồn

1. Xác thực khách, lấy chủ tài khoản từ phiên. Kiểm tra cấu trúc, nguồn mua, ít nhất một dòng, số lượng nguyên dương, không lặp SKU. BUY_NOW có đúng một SKU. Frontend giữ nguyên mã và nội dung khi thử lại. Lần mua mới dùng mã mới.
2. Trong giao dịch ngắn, tuần tự hóa xử lý cùng cặp `(customer_id, request_key)` và tra lại phiếu trước khi đọc giỏ, giá hay tồn hiện tại. Cả CART và BUY_NOW dùng chung ràng buộc `UNIQUE(customer_id, request_key)` trên tickets. Không cần bảng checkout.
3. Nếu đã có phiếu, so nguồn và các bộ `(sku_id, qty, unit_price_vnd)` đã chốt với SKU, số lượng và giá khách đã đồng ý trong yêu cầu, sắp theo ID SKU. Cùng nội dung thì trả phiếu cũ với trạng thái hiện tại, kể cả trạng thái cuối. Khác nội dung thì báo xung đột. Cả hai nhánh đều không ghi thêm.
4. Nếu chưa có phiếu, Catalog kiểm tra trạng thái bán và giá từ máy chủ, bảo vệ dữ liệu đã kiểm tra đến lúc ghi bằng khóa hoặc kiểm tra phiên bản tương đương. Giá khác thì kết thúc giao dịch, yêu cầu khách xác nhận lại rồi kiểm tra lại khi gửi. Không chờ thao tác của khách trong giao dịch.
5. Giữ đủ hàng theo mục 3, lưu phiếu, ảnh chụp dữ liệu từng dòng theo BR-023 và lịch sử. Với CART, trừ đúng lượng đã mua trên giỏ mới nhất của khách, xóa dòng về 0 và bỏ qua dòng đã mất. BUY_NOW giữ nguyên giỏ kể cả khi trùng SKU. Chỉ lưu kết quả mua thành công.

**Hai bản gửi đến cùng lúc** · Hạ tầng phải bảo đảm bản gửi sau có thể thấy kết quả của bản gửi trước sau khi chờ. Ví dụ dùng khóa theo tài khoản rồi đọc lại trên dữ liệu mới nhất, hoặc mở giao dịch ghi trước khi tra cứu trong bài SQLite. Chỉ kiểm tra tồn tại rồi INSERT có thể khiến bản gửi sau báo hết hàng nhầm. Nếu vi phạm đúng khóa duy nhất của lần đặt, rollback toàn bộ lần ghi thua, đọc lại trong giao dịch mới và đối chiếu như bước 3. Không diễn giải lỗi ràng buộc khác thành gửi lặp.

### 3. Kiểm tra ngay khi ghi

Inventory xử lý các SKU theo cùng thứ tự ID để giảm nguy cơ chờ khóa lẫn nhau. Mỗi SKU phải cập nhật đúng một dòng.

```sql
UPDATE inventory
SET reserved = reserved + :qty
WHERE sku_id = :sku_id
  AND on_hand - reserved >= :qty;
```

Nếu không cập nhật được dòng nào, dừng lần đặt, hoàn tác cả những SKU đã giữ trước đó và thông báo dòng không thể mua. Ràng buộc `0 <= reserved <= on_hand` bảo vệ số dư. Dữ liệu WebSocket chỉ phục vụ hiển thị.

Orders xác thực quyền và điều kiện nghiệp vụ trước khi chuyển phiếu. Ví dụ khách hủy phiếu của chính mình.

```sql
UPDATE tickets
SET status = 'CANCELLED', closed_at = :now
WHERE id = :ticket_id
  AND customer_id = :customer_from_session
  AND status = 'PENDING';
```

Admin xác nhận hoặc từ chối dùng trạng thái đích cố định theo thao tác và cùng điều kiện PENDING sau khi kiểm tra vai trò. Chỉ khi cập nhật đúng một dòng mới tiếp tục thay đổi kho và lịch sử. Mỗi cập nhật kho phải đủ lượng giữ và tác động đúng một dòng. Nếu thất bại, rollback cả chuyển trạng thái.

Nếu cập nhật phiếu được 0 dòng, không thay đổi kho hay lịch sử. Đọc lại kết quả đã commit theo quyền truy cập. Chỉ người có quyền xem mới nhận trạng thái hiện hành. Không báo thao tác thua đã thành công hoặc tiết lộ phiếu của người khác. Không đưa phiếu đã kết thúc về PENDING.

### 4. Lỗi tạm thời và thông báo sau commit

- Lỗi bận ghi, deadlock hoặc xung đột cô lập có thể thử lại toàn giao dịch với số lần hữu hạn sau khi chắc chắn lần trước đã hủy. Hết lượt thì báo lỗi tạm thời. Lỗi khóa không chứng minh hết hàng.
- Khi chưa biết commit tạo phiếu đã thành công hay chưa, gửi lại cùng mã và nội dung qua đường xử lý ở mục 2. Với thao tác kết thúc phiếu, kiểm tra lại trạng thái theo quyền và giữ điều kiện PENDING. Không tự gửi lại lệnh điều chỉnh tồn theo số tăng giảm khi chưa biết kết quả.
- Chỉ phát thay đổi giá hoặc tồn khả dụng qua WebSocket sau commit. Không phát thay đổi bị rollback. Nếu mất thông báo, đồng bộ lại dữ liệu hiện tại khi kết nối lại. Lỗi phát tin không làm lại giao dịch đã thành công.

## Hệ quả và lựa chọn thay thế

Ghi có điều kiện phù hợp với phép giữ hàng và chuyển trạng thái vì điều kiện kiểm tra nằm ngay trên dòng cần ghi. Đọc rồi ghi chỉ theo ID có thể dùng dữ liệu cũ. Khóa dòng hoặc cột phiên bản vẫn hữu ích khi cần bảo vệ nhiều dữ liệu liên quan. Không bắt buộc thêm cột version cho mọi bảng.

Giao dịch chung giữ nhất quán trong Modular Monolith nhưng có thể phát sinh chờ khóa. Giữ phạm vi ngắn, tránh gọi mạng bên trong. Khóa lần đặt ngăn tạo phiếu lặp, còn hai lần mua độc lập vẫn phải tranh lượng tồn. Việc chọn hệ quản trị production, mức cô lập, cơ chế khóa cụ thể và giới hạn thử lại thuộc thiết kế triển khai. Bài thử SQLite không chốt các lựa chọn này.

## Kiểm chứng

Dùng [kịch bản nghiệm thu](../requirements/04-kiem-thu-nghiem-thu.md) và [schema thực hành](../labs/13-schema-lab.sql). Khi chọn database đích, chạy lại bằng các kết nối độc lập và kiểm tra cả số dư, lịch sử, giỏ, phiếu và báo cáo sau commit.

| Nhóm | Kết quả cần chứng minh |
| --- | --- |
| AT-08, AT-23 · NFR-04 | Thiếu một dòng hoặc lỗi giữa chừng khi tạo hay xác nhận phiếu nhiều dòng đều không để lại thay đổi một phần |
| AT-09 · NFR-02 | Hai khách tranh G42 cuối cùng trong 20 lượt độc lập. Mỗi lượt đúng 1 phiếu chờ, hiện có 1, giữ 1, khả dụng 0, doanh số 0 ₫ |
| AT-12 đến AT-17, AT-47, AT-48 | Chặn sai chủ và thiếu lý do. Thử cả hai thứ tự commit và lỗi trước commit. Chỉ một sự kiện kết thúc và một lần xuất hoặc giải phóng mỗi dòng |
| AT-10, AT-30, AT-44 đến AT-46, AT-70, AT-71 · NFR-03 | Thử lại sau mất phản hồi, đổi giá hoặc hoàn tất vẫn trả đúng phiếu. Thử thêm hai bản đồng thời, hai khách trùng mã, cùng mã khác nội dung và mua mới |
| AT-54 đến AT-57, AT-62, AT-67, AT-68, AT-72 | Trừ giỏ đúng một lần với CART, giữ giỏ với BUY_NOW, kiểm tra dữ liệu khi WebSocket chậm và không phát thay đổi đã hoàn tác |
