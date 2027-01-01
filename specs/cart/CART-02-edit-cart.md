# CART-02 · Thêm, sửa, xóa dòng giỏ

**Cấp 3 · Đã chốt · Có code, chờ review** · Slug `cart-edit`. UC-03, FR-05, FR-06, FR-27, BR-002, BR-003, DR-CART-LG-01.01, DR-CART-LG-01.02, AT-03, AT-05, AT-06, AT-37, AT-59.

## Phạm vi và phụ thuộc

Khách thêm SKU đang bán, đổi số lượng hoặc xóa dòng. Không giữ hàng. Cần [CART-01](CART-01-view-cart.md). Áp dụng CART-Q1, CART-Q2, CART-Q5.

## Luồng và công việc

1. Chỉ nhận CUSTOMER. Số lượng là số nguyên từ 1. Gửi 0, số âm, số lẻ hoặc chữ trả 422 kèm tên trường. Trường thừa trả 400.
2. `addCartItem` khóa giỏ của khách, cộng vào số đang có rồi kiểm tra. SKU hoặc mẫu không mở bán trả 409 SKU_UNAVAILABLE. Tổng vượt số có thể bán trả 409 INSUFFICIENT_STOCK. Cả hai kèm `skuIds`.
3. `setCartItem` thay số lượng của dòng đã có. Không có dòng trả 404. Kiểm tra trạng thái bán và tồn như lệnh thêm.
4. `removeCartItem` xóa dòng, kể cả khi hàng đã ngừng bán hoặc hết. Không có dòng trả 404.
5. Cả ba lệnh trả 200 với toàn bộ giỏ mới và tổng mới. Bị từ chối thì giỏ giữ nguyên.
6. Gửi lệnh thêm hai lần là cộng hai lần. Web không tự gửi lại khi mất phản hồi mà đọc lại giỏ.
7. Quy tắc cộng dồn và giới hạn nằm trong module Cart. Cart nhận trạng thái bán và số có thể bán từ ca sử dụng chung.

## Kiểm chứng

| Cấp test và mã AT | Given / When | Then |
| --- | --- | --- |
| HTTP · AT-05 | Thêm G41 hai lần, mỗi lần 1, rồi thêm G42 | Hai dòng, ba đôi, 1.500.000 đồng. Tồn G41 vẫn 5, G42 vẫn 1 |
| HTTP · AT-59 | Còn bán 5, giỏ có 3. Thêm 3 rồi thêm 2 | 409 và vẫn 3, rồi 5. Số đang giữ vẫn 0 |
| HTTP · AT-06 | Sửa thành 0, −1, 1.5, quá tồn. Rồi xóa dòng | 422, 422, 422, 409, giỏ giữ nguyên. Xóa xong tổng tính lại |
| HTTP · AT-03, AT-37 | Chưa đăng nhập, ADMIN gọi cả ba lệnh | 401, 403 CUSTOMER_REQUIRED, không ghi giỏ |
| HTTP · AT-38 | B sửa và xóa SKU chỉ có trong giỏ A | 404, giỏ A giữ nguyên |
| HTTP | SKU nháp, ngừng bán, mẫu ngừng bán, không tồn tại | 409 SKU_UNAVAILABLE |
| HTTP | Xóa dòng đã ngừng bán. Xóa lần hai | 200, rồi 404 |
| PostgreSQL | Còn bán 5. Hai thiết bị cùng lúc thêm 3 vào giỏ trống | Một lần thành công, một lần 409, giỏ có 3 |
| PostgreSQL | Hai thiết bị cùng thêm dòng đầu tiên với SKU khác nhau | Một giỏ, đủ hai dòng |
| PostgreSQL · NFR-04 | Ép lỗi khi ghi dòng | 503, giỏ không đổi |

Lệnh: `npm run test:feature --workspace=@nt/api -- cart-edit`, rồi `npm run check` với `NT_TEST_DATABASE_URL`.
