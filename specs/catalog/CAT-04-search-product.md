# CAT-04 · Tìm sản phẩm và chọn SKU

**Cấp 3 · UC-01 · Bản nháp, phần giao diện web** · [Catalog](MODULE.md) · API ở [CAT-06](CAT-06-public-read.md) · FR-01, FR-02, FR-03, FR-40, FR-41, NFR-01. Xem [bài 20](../../docs/learning/20-uc01-feature-spec.md) nếu cần wireframe và bộ AC chi tiết.

1. Ai cũng xem được hàng mở bán. Tìm theo tên, lọc môn, đồng bộ bộ lọc với URL. Không có kết quả thì hiện trạng thái trống và cách bỏ lọc. AT-01, AT-25.
2. Mẫu nhiều size chờ chọn trước khi thêm giỏ hoặc Mua ngay. Chọn G41 → G42 đã hết → G41 theo AT-02 phải hiện lần lượt 500.000 → 550.000 → 500.000 ₫. Chặn mua G42. Mở K không yêu cầu size.
3. Áp dụng cập nhật đúng SKU theo revision. Khi mất kết nối, cảnh báo và đồng bộ lại khi nối lại. Không tự đổi lựa chọn. AT-66, AT-68, AT-69.
4. Kiểm tra bàn phím ở 360 và 1280 px cho phần xem và chọn của AT-24. UC-01 dừng ở xác định SKU, chưa ghi giỏ hay tạo phiếu.

**Hiện trạng** · Mục 1, 2 có code trong `apps/web`. Mục 3 chờ WebSocket (CAT-Q14).

**Còn mở** · Giá trước khi chọn size và cách xử lý size cũ khi đổi màu theo DR Q-03, đề xuất ở [WEB-Q2, WEB-Q3](../web/MODULE.md).
