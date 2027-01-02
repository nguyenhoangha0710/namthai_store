# CAT-02 · Quản lý mẫu

**Cấp 3 · Đã chốt · Có code, chờ review** · Slug `catalog-admin-product`. UC-06, FR-16, FR-17, FR-22, BR-019, BR-020, DR-CAT-API-02.01, DR-CAT-LG-02.03, AT-18, AT-22.

## Phạm vi và phụ thuộc

Admin xem danh sách, xem chi tiết, tạo và sửa mẫu, mở bán và ngừng bán. Xóa ở [CAT-05](CAT-05-delete-draft.md), SKU ở [CAT-03](CAT-03-admin-sku.md). Cần [CAT-01](CAT-01-taxonomy.md) và phần đọc số dư của Inventory. Áp dụng CAT-Q2, Q4, Q6, Q8, Q9, Q12, Q13, Q15, Q17.

Đây là API quản trị đầu tiên, nên làm luôn kiểm tra vai trò admin và việc ghi `last_activity_at` theo IDN-Q3, IDN-Q15. Hai phần này thuộc Identity, module khác chỉ gắn guard.

## Luồng và công việc

1. Guard quản trị xác thực phiên, thiếu thì 401, không phải ADMIN thì 403 ADMIN_REQUIRED. Sau đó ghi mốc hoạt động nếu không có `X-NT-Background: 1`. Lệnh ghi mốc có điều kiện để không làm sống lại phiên đã hết hạn hoặc đã thu hồi, không cập nhật được dòng nào thì trả 401.
2. `createProduct` nhận tên, mô tả, danh mục, môn, ảnh. Bỏ trống môn hoặc ảnh thì coi như rỗng. Chỉ nhận status DRAFT hoặc không gửi, giá trị khác trả 422. Mẫu mới chưa có SKU, nên ảnh có skuId khác null trả 422. Ghi mẫu, môn và ảnh trong một giao dịch, trả 201.
3. `updateProduct` chỉ đổi trường được gửi. Body rỗng trả 422. Mảng được gửi thay toàn bộ mảng cũ, gửi mảng rỗng là xóa hết. ID môn trùng trong mảng trả 422.
4. Đổi trạng thái theo CAT-Q9. Mở bán mà không có SKU ACTIVE trả 409 PRODUCT_REQUIRES_ACTIVE_SKU. Chuyển sai trả 409 INVALID_CATALOG_STATE. Khi lỗi, các trường khác gửi cùng cũng không được lưu.
5. Ngừng bán không đổi trạng thái từng SKU, không đụng số đang giữ hay phiếu cũ.
6. `listAdminProducts` lọc theo tên, danh mục (CAT-Q17) và trạng thái, xếp productId giảm dần, đếm tổng theo mẫu. Lấy trang trước, sau đó lấy SKU, ảnh, môn và số dư theo nhóm ID.

## Kiểm chứng

| Cấp test và mã AT | Given / When | Then |
| --- | --- | --- |
| Domain | Mọi cặp trạng thái mẫu, có và không có SKU ACTIVE | Đúng bảng CAT-Q9 |
| HTTP · AT-18 | Tạo mẫu, xem danh sách, xem chi tiết, sửa tên | 201 DRAFT, sau đó tên mới hiện ở cả hai nơi, trường khác không đổi |
| HTTP · AT-22 | Gọi cả bốn API khi chưa đăng nhập, bằng khách, bằng admin | 401, 403 ADMIN_REQUIRED, thành công. Khách không đổi được dữ liệu |
| HTTP | Thiếu `X-NT-Request`, sai kiểu nội dung, thừa trường, tên toàn khoảng trắng, danh mục không tồn tại | 403, 415, 400, 422 `name`, 422 `categoryId` |
| HTTP | Gửi tên mới kèm ACTIVE khi chưa có SKU ACTIVE | 409, tên cũ còn nguyên |
| PostgreSQL · CAT-Q17 | Lọc theo danh mục cha, kèm tên và trạng thái, danh mục không tồn tại, giá trị sai | Ra cả mẫu của danh mục con, đúng giao của các bộ lọc, danh sách rỗng, 422 `categoryId` |
| PostgreSQL | Lỗi khi ghi ảnh sau khi đã ghi mẫu | Không còn mẫu dở dang |
| PostgreSQL · ADR-007 | Danh sách 1 mẫu rồi 20 mẫu, mỗi mẫu nhiều SKU và ảnh | Số truy vấn bằng nhau, tổng đúng, không lặp mẫu |
| PostgreSQL · IDN-Q15 | Admin gọi API ở phút 29, rồi ở phút 58. Lặp lại với `X-NT-Background: 1` ở phút 29 | Lần đầu vẫn 200 ở phút 58. Lần sau nhận 401 |
| PostgreSQL | Gọi khi đã đủ 30 phút nhàn rỗi, và khi đã đủ 8 giờ dù vẫn hoạt động | Cả hai 401, mốc hoạt động không đổi |

Lệnh: `npm run test:feature --workspace=@nt/api -- catalog-admin-product`, rồi `npm run check` với `NT_TEST_DATABASE_URL`.
