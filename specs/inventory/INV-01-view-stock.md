# INV-01 · Xem tồn

**Cấp 3 · Đã chốt · Có code, chờ review** · Slug `inventory-view-stock`. UC-07, FR-18, BR-005, BR-013, DR-INV-UI-01.01, DR-INV-DB-01.01, AT-20, AT-22, AT-50.

## Phạm vi và phụ thuộc

Admin tra SKU và xem riêng ba số hiện có, đang giữ, có thể bán. Cần SKU từ [CAT-03](../catalog/CAT-03-admin-sku.md). Áp dụng INV-Q1, INV-Q2, INV-Q3. Chưa gồm giao diện web.

## Luồng và công việc

1. Chỉ nhận ADMIN. Nhận `X-NT-Background: 1` như các lệnh đọc quản trị khác.
2. `listInventory` lọc theo `code` và `q`, xếp theo skuId tăng dần, phân trang như danh sách mẫu. Gồm cả SKU nháp và ngừng bán. Không khớp thì trả danh sách rỗng.
3. `getInventory` trả một SKU. Không tồn tại thì 404.
4. `available` bằng hiện có trừ đang giữ. Số này lớn hơn 0 chưa có nghĩa là đang bán.
5. Mã, tên, màu và size thuộc Catalog, ba con số thuộc Inventory. Ca sử dụng chung ở `apps/api/src/application/stock/` ghép hai phần trong một lần đọc nhất quán. Hai module không đọc bảng của nhau.

## Kiểm chứng

| Cấp test và mã AT | Given / When | Then |
| --- | --- | --- |
| HTTP · AT-50 | SKU vừa tạo | Ba số đều 0 |
| PostgreSQL · AT-20 | G41 có 5, giữ 2. Số giữ được đặt thẳng trong database thử vì chưa có Orders | Hiện có 5, giữ 2, có thể bán 3 |
| HTTP | Lọc theo một đoạn mã, mã cũ đã đổi, tên không dấu, cả mã lẫn tên | Đúng SKU, mã cũ trả rỗng |
| HTTP | SKU nháp, đang bán, ngừng bán. Trang 1, trang 2, trang quá cuối | Có đủ cả ba, đúng thứ tự và `total` |
| HTTP | `code` trống, `limit` 0 hoặc 101, skuId `abc`, skuId không có | 422, 422, 400, 404 |
| HTTP · AT-22 | Chưa đăng nhập, khách đã đăng nhập | 401, 403, không lộ số tồn |

Lệnh: `npm run test:feature --workspace=@nt/api -- inventory-view-stock`.
