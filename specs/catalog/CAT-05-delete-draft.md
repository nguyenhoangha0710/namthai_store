# CAT-05 · Xóa bản nháp

**Cấp 3 · Đã chốt · Có code, chờ review** · Slug `catalog-delete-draft`. UC-06, FR-26, BR-027, BR-028, DR-CAT-LG-02.02, AT-18, AT-19, AT-53.

## Phạm vi và phụ thuộc

Admin xóa hẳn mẫu hoặc SKU nháp chưa từng dùng. Hàng đã mở bán chỉ ngừng bán được. Cần [CAT-02](CAT-02-admin-product.md) và [CAT-03](CAT-03-admin-sku.md). Áp dụng CAT-Q10, CAT-Q16.

## Luồng và công việc

1. `deleteProduct` khóa mẫu, không có thì 404. Mẫu không còn DRAFT thì 409 NOT_UNUSED_DRAFT. Xóa ảnh, môn, số dư, SKU rồi mẫu trong một giao dịch, trả 204.
2. `deleteSku` chỉ nhận SKU đang DRAFT. Xóa ảnh gắn riêng, số dư rồi SKU. Mẫu giữ nguyên.
3. Mã của SKU bị xóa vẫn nằm trong lịch sử, được đóng lại và bỏ liên kết tới SKU, nên không ai dùng lại được.
4. Khi có biến động kho, dòng giỏ hoặc dòng phiếu trỏ tới SKU thì khóa ngoại của database chặn xóa. Chuyển lỗi đó thành 409 NOT_UNUSED_DRAFT và hoàn tác hết. Nhờ vậy Catalog không phải biết các module kia. Các bảng đó khi được tạo phải dùng khóa ngoại không tự xóa theo.

## Kiểm chứng

| Cấp test và mã AT | Given / When | Then |
| --- | --- | --- |
| HTTP · AT-18, AT-53 | Xóa mẫu nháp có SKU và ảnh | 204, đọc lại 404, không còn dòng phụ |
| PostgreSQL · BR-027 | Tạo SKU mới bằng mã của SKU vừa xóa | 409 SKU_CODE_TAKEN |
| HTTP · AT-19, AT-53 | Xóa mẫu đang bán, mẫu đã ngừng bán, SKU đã từng bán | 409, dữ liệu còn nguyên |
| PostgreSQL · AT-53 | Bảng thử có dòng trỏ tới số dư của SKU nháp | 409, không mất dòng nào. Kiểm lại bằng biến động kho thật ở UC-07 |
| PostgreSQL | Một admin xóa mẫu trong lúc admin khác mở bán mẫu đó | Chỉ một thao tác thành công, không có mẫu mở bán bị xóa |
| HTTP | Khách hoặc người chưa đăng nhập gọi xóa. Xóa lần hai | 403, 401. Lần hai 404 |

Lệnh: `npm run test:feature --workspace=@nt/api -- catalog-delete-draft`, rồi `npm run check` với `NT_TEST_DATABASE_URL`.
