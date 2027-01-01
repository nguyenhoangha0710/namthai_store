# CAT-06 · API xem hàng công khai

**Cấp 3 · Đã chốt · Có code, chờ review** · Slug `catalog-public-read`. UC-01, FR-01, FR-02, FR-03, BR-001, BR-013, DR-CAT-API-01.01, AT-01, AT-02, AT-25.

## Phạm vi và phụ thuộc

Ai cũng xem được danh sách và chi tiết hàng đang bán mà không cần đăng nhập. Phần màn hình thuộc [CAT-04](CAT-04-search-product.md). Cần [CAT-03](CAT-03-admin-sku.md) và phần đọc số dư của Inventory. Áp dụng CAT-Q3, Q4, Q12.

## Luồng và công việc

1. Chỉ lấy mẫu ACTIVE có ít nhất một SKU ACTIVE. Trong mẫu chỉ trả SKU ACTIVE, ảnh chung và ảnh của các SKU đó. Không để lộ SKU nháp hay đã ngừng.
2. `listProducts` kết hợp mọi điều kiện được gửi. `categoryId` gồm cả danh mục con ở mọi cấp. `maxPrice` cần ít nhất một SKU ACTIVE có giá không vượt mức đó, mẫu khớp vẫn trả đủ SKU ACTIVE.
3. Xếp productId tăng dần, trang mặc định 1, mỗi trang 20, tối đa 100. Tổng đếm theo mẫu. Lấy trang trước, sau đó lấy SKU, ảnh, môn và số dư theo nhóm ID.
4. SKU hết hàng vẫn hiện với `available` bằng 0.
5. `getProduct` trả 404 cho mẫu nháp, đã ngừng và không tồn tại, cùng một nội dung.

## Kiểm chứng

| Cấp test và mã AT | Given / When | Then |
| --- | --- | --- |
| HTTP · AT-01 | Có mẫu ACTIVE, DRAFT, STOPPED. Gọi không token, lọc môn Đá bóng | Chỉ thấy mẫu ACTIVE đúng môn. Chi tiết mẫu ẩn trả 404 |
| HTTP · AT-02 | G41 500.000 ₫ còn hàng, G42 550.000 ₫ đã giữ hết, K không size | Đúng giá và available từng SKU, G42 là 0, K có size null. Số dư được nạp thẳng vào database thử |
| HTTP · AT-25, CAT-Q4 | Tìm `giay da bong`, `GIÀY`, `%`, một chuỗi không khớp, rồi bỏ lọc | Hai lần đầu thấy mẫu. Hai lần sau items rỗng, total 0. Cuối cùng đủ danh sách |
| PostgreSQL | Lọc nhóm Giày khi mẫu thuộc Giày đá bóng. Kết hợp tên, môn, danh mục và giá | Khớp danh mục con. Chỉ trả mẫu thỏa mọi điều kiện |
| PostgreSQL | Mẫu có một SKU ACTIVE và một SKU DRAFT rẻ hơn, lọc giá trần ở giữa | Không khớp. Không thấy SKU nháp hay ảnh của nó |
| PostgreSQL · ADR-007 | 1 mẫu rồi 20 mẫu, mỗi mẫu nhiều SKU và ảnh. Đi hết các trang | Số truy vấn bằng nhau, không thiếu hay lặp mẫu |
| HTTP · CAT-Q12 | `page=0`, `limit=101`, `q` toàn khoảng trắng, `utm_source=x`, `/products/abc` | Ba lần 422 kèm tên trường, 200, 400 |

Lệnh: `npm run test:feature --workspace=@nt/api -- catalog-public-read`, rồi `npm run check` với `NT_TEST_DATABASE_URL`.
