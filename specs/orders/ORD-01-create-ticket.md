# ORD-01 · Tạo phiếu

**Cấp 3 · Đã chốt · Có code, chờ review** · Slug `orders-create`. UC-04, FR-08 đến FR-11, FR-17, FR-24, FR-32, FR-33, FR-38, FR-39, FR-42, DR-ORD-LG-01, NFR-02, NFR-03, NFR-04.

## Phạm vi và phụ thuộc

Khách đặt mua mô phỏng từ giỏ hoặc mua ngay một SKU. Cần Catalog, [INV-02](../inventory/INV-02-adjust-stock.md) và [CART-02](../cart/CART-02-edit-cart.md). Áp dụng ORD-Q1 đến ORD-Q4, ORD-Q8.

## Luồng và công việc

1. Chỉ nhận CUSTOMER, chủ phiếu lấy từ phiên. Header `Idempotency-Key` là mã lần đặt. Thiếu hoặc sai trả 400.
2. Body gồm `purchaseSource` và `items`. BUY_NOW đúng một dòng, CART từ một dòng. Mỗi SKU một lần, số lượng nguyên từ 1, giá đã đồng ý là số đồng nguyên từ 0. Sai trả 422 INVALID_PURCHASE kèm trường, ví dụ `items[0].quantity`. Trường thừa trả 400.
3. Các bước sau chạy trong một giao dịch. Hai lần gửi cùng khách và cùng mã phải chờ nhau.
4. Tìm phiếu theo khách và mã trước. Đã có và cùng nguồn, SKU, số lượng, giá thì trả 200 với phiếu cũ, trạng thái hiện tại và giá đã chốt. Thứ tự dòng không quan trọng. Khác nội dung trả 409 IDEMPOTENCY_CONFLICT. Cả hai không ghi gì.
5. Chưa có phiếu thì kiểm tra trạng thái bán và giá, đồng thời chặn admin đổi cho đến khi ghi xong. Ngừng bán trả 409 SKU_UNAVAILABLE. Giá tăng hay giảm đều trả 409 PRICE_CHANGED kèm giá cũ, giá mới và tổng mới của toàn bộ dòng.
6. Giữ hàng theo thứ tự ID. Thiếu dù một dòng cũng trả 409 INSUFFICIENT_STOCK và không giữ dòng nào. Không tự giảm số lượng.
7. Ghi phiếu PENDING, dòng chụp, sự kiện CREATED và biến động RESERVE. Tồn hiện có không đổi.
8. CART trừ phần đã mua khỏi giỏ mới nhất, về 0 thì xóa dòng, dòng đã mất thì bỏ qua. Giỏ ít hơn số đặt vẫn mua đủ số đã gửi. BUY_NOW không đụng giỏ.
9. Ghi xong mới trả 201 kèm `Location`. Lần đặt bị từ chối không chiếm mã lần đặt.

## Kiểm chứng

| Cấp test và mã AT | Given / When | Then |
| --- | --- | --- |
| HTTP · AT-07 | Giỏ có 2 G41 và 1 K, đặt cả hai | 201, 1.020.000 đồng, giữ 2 và 1, tồn không đổi, giỏ trống |
| HTTP · AT-08, AT-36, AT-57 | Một dòng thiếu hoặc ngừng bán | 409 kèm đúng SKU, không phiếu, không giữ, giỏ nguyên |
| HTTP · AT-11, AT-34 | Giá tăng, giảm, đổi tiếp sau khi đồng ý | 409 với tổng mới mỗi lần, chỉ tạo phiếu khi đồng ý đúng giá hiện tại |
| HTTP · AT-10, AT-44, AT-45, AT-71 | Gửi lại cùng mã, mã mới, cùng mã khác nội dung | Phiếu cũ, phiếu mới, 409. Kho và giỏ không đổi thêm |
| HTTP · AT-39 đến AT-42, AT-54 đến AT-56, AT-61, AT-62 | Đặt một phần giỏ, giỏ đổi trên máy khác, mua ngay | Giỏ còn đúng phần chưa mua, mua ngay không đụng giỏ |
| HTTP · AT-27, AT-64, AT-65 | Rỗng, trùng SKU, số lượng sai, nguồn lạ, chưa đăng nhập, ADMIN | 422, 401, 403, không ghi gì |
| PostgreSQL · AT-09, NFR-02 | Hai khách tranh G42 cuối, 20 lượt | Mỗi lượt đúng một phiếu, tồn 1, giữ 1 |
| PostgreSQL · AT-46, AT-70 | Hai bản cùng mã đến cùng lúc. Hai khách trùng mã | Một phiếu. Hai khách có hai phiếu riêng |
| PostgreSQL | Đặt cùng lúc với admin đổi giá, ngừng bán, xuất kho. Hai phiếu chéo SKU | Không có phiếu sai giá, không âm kho, không kẹt khóa |
| PostgreSQL · AT-23, NFR-04 | Ép lỗi ở từng bước ghi | 503, không còn thay đổi dở dang |

Lệnh: `npm run test:feature --workspace=@nt/api -- orders-create`, rồi `npm run check` với `NT_TEST_DATABASE_URL`.
