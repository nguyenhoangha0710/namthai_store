# 03 • Mô hình dữ liệu nghiệp vụ

**Mô hình khái niệm theo SRS 1.1 · [Thiết kế logic đề xuất ở bài 6](../architecture/13-database-design.md)**. Đây là các đối tượng và quan hệ phục vụ [ca sử dụng](02-ca-su-dung.md). Thiết kế triển khai dùng [PostgreSQL và TypeORM](../adr/adr-007-typeorm.md). Mô hình khái niệm vẫn độc lập với thư viện lưu trữ.

## 1. Phân biệt sản phẩm và mã hàng

**Sản phẩm** là mẫu khách xem trên trang chi tiết. **SKU** là phiên bản cụ thể có thể mua, mang giá và tồn kho riêng. **Dòng ticket** là nội dung giao dịch được lưu ở thời điểm khách đặt.

Ví dụ minh họa dưới đây sử dụng dữ liệu giả.

| Sản phẩm | SKU | Màu | Size | Đơn giá | Tồn hiện có | Đang giữ | Có thể bán |
| --- | --- | --- | --- | ---: | ---: | ---: | ---: |
| Giày sân cỏ A | A-TR-41 | Trắng | 41 | 500.000 ₫ | 3 | 1 | 2 |
| Giày sân cỏ A | A-TR-42 | Trắng | 42 | 500.000 ₫ | 1 | 1 | 0 |
| Giày sân cỏ A | A-DE-41 | Đen | 41 | 520.000 ₫ | 4 | 0 | 4 |
| Băng keo B | B-01 | — | — | 20.000 ₫ | 8 | 0 | 8 |

Khách vẫn mua được màu trắng size 41 dù size 42 đang được giữ hết. Không dùng tổng tồn của mẫu giày để kết luận còn size 42.

## 2. Các quan hệ chính đề xuất

Sản phẩm có một loại chính và nhiều ảnh. Ảnh có thể dành riêng cho một SKU. Sơ đồ khái niệm lược bớt ảnh và bảng nối. Xem [ERD PostgreSQL với lịch sử cấp lại token](../architecture/13-database-design.md) để tra khóa và quan hệ.

```mermaid
erDiagram
    CATEGORY ||--o{ PRODUCT : classifies
    PRODUCT }o--o{ SPORT : suits
    PRODUCT ||--o{ SKU : offers
    SKU ||--|{ SKU_CODE : uses
    SKU ||--|| INVENTORY : tracks
    ACCOUNT ||--o| CART : owns
    CART ||--o{ CART_ITEM : contains
    SKU ||--o{ CART_ITEM : selected
    ACCOUNT ||--o{ TICKET : creates
    TICKET ||--|{ TICKET_ITEM : contains
    SKU ||--o{ TICKET_ITEM : describes
    TICKET ||--|{ TICKET_EVENT : records
    ACCOUNT |o--o{ TICKET_EVENT : acts
    SKU ||--o{ STOCK_EVENT : changes
    TICKET_ITEM |o--o{ STOCK_EVENT : references
```

| Đối tượng | Thông tin cần lưu | Điều kiện quan trọng |
| --- | --- | --- |
| Account | Định danh, email, giá trị băm mật khẩu, vai trò | Đúng một vai trò cho mỗi tài khoản, khách hàng hoặc admin |
| Category, Sport | Nhóm hoặc loại hàng, môn thể thao | Danh mục có thể phân cấp. Một sản phẩm dùng cho nhiều môn |
| Product | Tên, mô tả, ảnh, phân loại, trạng thái | Bản nháp có thể chưa có SKU. Muốn bán cần ít nhất một SKU đang bán |
| SKU | Định danh biến thể ổn định, sản phẩm, tập lựa chọn, giá và trạng thái bán | Đổi mã hiển thị không làm đổi định danh. Không trùng tổ hợp trong cùng mẫu |
| SKU_CODE | Định danh biến thể, mã, khoảng hiệu lực | Mỗi biến thể đang tồn tại có một mã hiện hành. Tất cả mã cũ được bảo lưu, không được gán lại |
| Inventory | Định danh biến thể, tồn hiện có, lượng giữ | Một kho. Ban đầu cả hai bằng 0. Đổi mã không làm thay đổi số dư |
| Cart, CartItem | Chủ giỏ, SKU, số lượng | Giỏ hiện hành thuộc về tài khoản khách và tồn tại qua các phiên. Không lặp SKU trong giỏ |
| Ticket | Mã phiếu, customer_id, request_key, purchase_source, trạng thái, thời điểm tạo và xử lý | Cặp khách và mã lần đặt duy nhất. Nguồn BUY_NOW hoặc CART. Không lưu lựa chọn tạm vào database |
| TicketItem | Tham chiếu SKU và bản chụp tên sản phẩm, mã SKU, màu và size nếu có, số lượng, đơn giá | Chốt khi tạo phiếu. Độc lập với thay đổi danh mục, không lưu ảnh lịch sử |
| TicketEvent | Phiếu, thao tác, người thực hiện hoặc hệ thống, thời gian, lý do | Truy vết được quyết định xử lý |
| StockEvent | SKU, thay đổi tồn và lượng giữ, thời điểm, lý do khi admin điều chỉnh, dòng ticket nếu có | Đối chiếu từng lần giữ, giải phóng hoặc trừ tồn |

Báo cáo là kết quả tổng hợp từ phiếu đã xác nhận và các dòng hàng. Chưa cần một bảng doanh số nhập thủ công.

## 3. Vòng đời ticket

| Từ | Thao tác | Đến | Hệ quả |
| --- | --- | --- | --- |
| Chưa có phiếu | Khách tạo phiếu thành công | Chờ xác nhận | Giữ hàng |
| Chờ xác nhận | Admin xác nhận | Hoàn tất | Giả lập khách đã nhận, trừ tồn và ghi nhận doanh số |
| Chờ xác nhận | Admin từ chối kèm lý do | Đã từ chối | Giải phóng hàng |
| Chờ xác nhận | Khách hủy phiếu của mình | Đã hủy | Giải phóng hàng |

**Hoàn tất** là kết quả trực tiếp của hành động xác nhận. Không có trạng thái trung gian “Đã xác nhận”, “Đang giao” hoặc bước khách bấm nhận hàng. Thời điểm xác nhận cũng là thời điểm nhận hàng giả lập và ghi nhận doanh số. Ba trạng thái cuối cùng không chuyển sang nhau.

**Quy tắc bắt buộc từ QD-02 và QD-03** — Tồn và lượng giữ được xét riêng cho từng SKU. Khi xác nhận, trừ cả tồn hiện có và phần giữ tương ứng. Giảm tồn mà quên giảm lượng giữ sẽ làm số có thể bán bị tính thiếu.

| Sự kiện cho số lượng q | Tồn hiện có | Đang giữ | Có thể bán | Doanh số mô phỏng |
| --- | ---: | ---: | ---: | ---: |
| Thêm vào giỏ | 0 | 0 | 0 | 0 |
| Tạo ticket thành công | 0 | +q | −q | 0 |
| Admin xác nhận | −q | −q | 0 | +q × đơn giá đã lưu |
| Ticket bị khách hủy hoặc admin từ chối | 0 | −q | +q | 0 |

Các con số trong bảng là **mức thay đổi**. Số có thể bán theo lượng luôn bằng tồn hiện có trừ đang giữ. SKU vẫn cần ở trạng thái đang bán để nhận phiếu mới. Phải duy trì **0 ≤ đang giữ ≤ tồn hiện có**.

**Ví dụ** — Kho có 5 đôi cùng mã, chưa giữ đôi nào. Khách đặt 2 đôi giá 500.000 ₫ mỗi đôi.

| Mốc | Tồn hiện có | Đang giữ | Có thể bán | Doanh số của phiếu |
| --- | ---: | ---: | ---: | ---: |
| Ban đầu hoặc mới thêm vào giỏ | 5 | 0 | 5 | 0 ₫ |
| Tạo phiếu | 5 | 2 | 3 | 0 ₫ |
| Nếu xác nhận | 3 | 0 | 3 | 1.000.000 ₫ |
| Nếu giải phóng thay vì xác nhận | 5 | 0 | 5 | 0 ₫ |

Hai dòng cuối là hai kết quả loại trừ nhau.

## 4. Điều kiện cần bảo toàn khi triển khai

- **Đổi mã (QD-20)** — G41 → NT41 → NT41B là cùng một biến thể. Không gán lại G41 hoặc NT41. Tra cứu lịch sử theo định danh biến thể, hiển thị mã SKU trên phiếu theo bản chụp từng dòng. Mã khởi tạo và dòng tồn 0 là dữ liệu nội bộ, không tự biến một bản nháp chưa sử dụng thành sản phẩm đã phát sinh nghiệp vụ.
- **Giỏ nhiều thiết bị (QD-21, QD-22)** — Gọi q là số lượng của lần đặt hợp lệ và c là số lượng mới nhất trong giỏ, coi dòng đã bị xóa có c = 0. Kiểm tra kho, giữ hàng và tính tiền theo q. Khi thành công, giỏ còn max(0, c − q). Không tạo dòng cho số 0. Thử lại không trừ thêm.
- **Điều chỉnh tồn (QD-10)** — Lưu lý do cùng thay đổi của SKU, không gắn thay đổi thủ công vào doanh số. So với lượng đang giữ tại thời điểm ghi. Khi hiện có 5 và giữ 2, giảm xuống 2 hợp lệ nếu có lý do, giảm xuống 1 không hợp lệ.
- **Giá (QD-11)** — Phân biệt giá danh mục, giá khách vừa đồng ý và giá đã chốt trên phiếu. So khớp hai giá đầu khi tạo phiếu. Giá đã chốt được giữ nguyên trong lịch sử.
- **Ngừng bán (QD-12)** — Trạng thái bán kiểm soát việc đặt mới. Phiếu chờ và phần giữ cũ vẫn tồn tại cho đến khi phiếu kết thúc hợp lệ.
- **Phạm vi mua (QD-25 đến QD-27)** — Frontend giữ checkbox và tóm tắt. Cả hai luồng gửi các SKU, số lượng và giá đã đồng ý. Chỉ đơn CART trừ giỏ theo QD-21, QD-22. BUY_NOW bỏ qua giỏ. Kiểm tra lại dữ liệu tại máy chủ dù đã nhận WebSocket.
- **Tạo phiếu mới (QD-16)** — Chốt dữ liệu từng dòng khi tạo phiếu. Kiểm tra và giữ đủ tất cả SKU đã chọn cùng với việc tạo phiếu. Nếu bất kỳ dòng đã chọn nào lỗi trước khi tạo phiếu thành công thì giữ nguyên giỏ, không lưu phiếu dở dang hoặc giữ hàng một phần. Nếu chỉ mất phản hồi sau khi đã tạo phiếu, lần gửi lại cùng yêu cầu phải nhận về mã phiếu đã tạo.
- **Cạnh tranh** — Khi còn một đôi, hai khách gửi cùng lúc thì tối đa một phiếu giữ được đôi đó. Kiểm tra trên giao diện là chưa đủ.
- **Xử lý phiếu (QD-18)** — Khi phiếu còn chờ, thao tác hợp lệ đầu tiên được ghi thành công quyết định kết quả. Chuyển trạng thái, thay đổi kho và tác động đến doanh số cùng thành công hoặc cùng thất bại. Một quyết định đã ghi thành công vẫn có hiệu lực dù mất phản hồi.
- **Gửi lại (QD-17)** — Định danh lần đặt thuộc về khách và giữ nguyên qua các lần thử lại. Nếu phiếu đã tồn tại, trả đúng phiếu kể cả khi giỏ đã thay đổi. Lần mua mới có định danh khác. Không dùng giỏ hiện tại hay bộ SKU và số lượng để kết luận là trùng. Tra trực tiếp tickets theo customer_id và request_key.
- **Đối soát** — Tổng lượng giữ theo từng SKU phải khớp tổng số lượng của các dòng đang được giữ hợp lệ. Có thể kiểm tra sai lệch từ lịch sử kho.
