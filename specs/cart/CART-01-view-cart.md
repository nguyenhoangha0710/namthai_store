# CART-01 · Xem giỏ

**Cấp 3 · Đã chốt · Có code, chờ review** · Slug `cart-view`. UC-03, FR-28, BR-020, BR-021, DR-CART-DB-01.01, AT-26, AT-38.

## Phạm vi và phụ thuộc

Khách xem giỏ của mình trên mọi thiết bị. Cần [CAT-06](../catalog/CAT-06-public-read.md) và [INV-01](../inventory/INV-01-view-stock.md). Áp dụng CART-Q3, CART-Q4, CART-Q6.

## Luồng và công việc

1. Chỉ nhận CUSTOMER, lấy chủ giỏ từ phiên.
2. Đọc các dòng của giỏ, ghép tên, mã hiện hành, màu, size, giá, trạng thái bán từ Catalog và số có thể bán từ Inventory trong một lần đọc nhất quán.
3. Giữ lại dòng đã ngừng bán với `sellable` bằng false, và dòng thiếu hàng với số lượng nguyên như khách đã chọn.
4. Giỏ chưa có hoặc trống trả `items` rỗng và `totalVnd` bằng 0. Xem giỏ không tạo bản ghi nào.
5. Ca sử dụng chung ở `apps/api/src/application/shopping/` ghép ba module. Các module không đọc bảng của nhau.

## Kiểm chứng

| Cấp test và mã AT | Given / When | Then |
| --- | --- | --- |
| HTTP | Khách mới | Giỏ rỗng, tổng 0, không có dòng nào trong bảng carts |
| HTTP · AT-38 | A có 2 G41, đăng xuất. B đăng nhập. A đăng nhập lại ở phiên khác | B thấy giỏ rỗng, A thấy 2 G41 |
| HTTP · AT-26 | Dùng lại phiên đã đăng xuất | 401, không lộ giỏ |
| HTTP | Admin đổi giá, đổi mã, đổi tên rồi khách xem | Giá, mã, tên mới. Số lượng giữ nguyên |
| HTTP | SKU ngừng bán, cả mẫu ngừng bán, tồn giảm dưới số trong giỏ | Dòng vẫn còn, `sellable` hoặc `available` đúng, tổng theo CART-Q6 |
| HTTP | Chưa đăng nhập, ADMIN | 401, 403 CUSTOMER_REQUIRED |
| PostgreSQL | Giỏ 1 dòng và giỏ nhiều dòng | Cùng số câu truy vấn |

Lệnh: `npm run test:feature --workspace=@nt/api -- cart-view`.
