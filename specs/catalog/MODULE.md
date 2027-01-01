# Catalog · Sản phẩm và SKU

**Cấp 2 · Bản rút gọn cho UC-01, chờ review**. [SPEC](../SPEC.md) · FR-01, FR-02, FR-03, FR-16, FR-17, FR-26, FR-35, FR-36. Nguồn chi tiết ở [DR mục 4](../../docs/architecture/design-requirements.md).

- Catalog sở hữu danh mục, môn, mẫu, ảnh, SKU, lịch sử mã, giá và trạng thái bán. Dùng ID ổn định, cấm dùng lại mã cũ. Chỉ xóa hẳn nháp chưa tham chiếu.
- [CAT-04 · Tra cứu và chọn SKU](CAT-04-search-product.md) dùng getFilters, listProducts và getProduct. Các thao tác quản trị UC-06 chưa có file cấp 3.
- Catalog không gọi trực tiếp Inventory. Khi cần hiển thị số có thể bán, lớp điều phối kết hợp bản đọc công khai với dữ liệu Inventory. Tạo SKU và khởi tạo số dư 0 cùng giao dịch. Ticket cũ thuộc Orders.
- Unit test ánh xạ thuộc tính và chọn biến thể dùng dữ liệu cố định. Khi triển khai cần kiểm thử API với dữ liệu tồn, trạng thái bán và web cập nhật theo SKU. Chưa có test Catalog.
