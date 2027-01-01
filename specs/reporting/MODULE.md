# Reporting · Báo cáo doanh số

**Cấp 2 · RPT v1.0 · Đã chốt RPT-Q1 đến RPT-Q4** · [Quy tắc chung](../SPEC.md). Chọn đúng tính năng ở mục 3. Backend đã có RPT-01. Giao diện web làm sau.

## 1. Trách nhiệm

Reporting tổng hợp doanh số mô phỏng theo kỳ từ phiếu đã hoàn tất. Chỉ đọc, không có bảng riêng và không ghi thêm sổ doanh số. Nhận dữ liệu qua cổng đọc của Orders.

## 2. Căn cứ

UC-08 · FR-20, FR-21, FR-22, FR-24 · BR-008, BR-016 · NFR-06. Tra [DR mục 8](../../docs/architecture/design-requirements.md), [ADR-001](../../docs/adr/adr-001-kien-truc.md), [ADR-002](../../docs/adr/adr-002-module-boundaries.md) và [OpenAPI](../../docs/api/15-tickets.openapi.yaml) theo operationId.

## 3. Tính năng

Đường dẫn dùng tiền tố `/api/v1`. Chỉ ADMIN được gọi.

| Tính năng | operationId | Kiểm chứng |
| --- | --- | --- |
| [RPT-01 · Doanh số theo kỳ](RPT-01-sales.md) | getSales · GET /admin/reports/sales | AT-13, AT-14, AT-21, AT-22, AT-23, AT-30, AT-32, AT-60 |

Báo cáo trả ba con số của cả kỳ theo hợp đồng. Chưa có biểu đồ từng ngày, chi tiết theo sản phẩm hay xuất file.

## 4. Quy tắc chung

- Chỉ tính phiếu COMPLETED, theo lúc admin xác nhận chứ không theo lúc khách đặt.
- Ngày tính theo `Asia/Ho_Chi_Minh`, từ 00:00 ngày đầu đến trước 00:00 ngày kế ngày cuối.
- Tiền bằng số lượng nhân đơn giá đã chốt trên phiếu. Đổi giá sau đó không ảnh hưởng.
- Một phiếu nhiều dòng vẫn đếm là một phiếu. Số đơn vị là tổng số lượng các dòng.
- Phản hồi dùng `Cache-Control: no-store`. Lỗi lưu trữ trả 503.

## 5. Quyết định đã chốt

Chủ dự án duyệt ngày 2027-01-01. Mỗi dòng là chỗ tài liệu từng thiếu hoặc chưa rõ.

| Mã | Vấn đề | Quy tắc |
| --- | --- | --- |
| RPT-Q1 | Chưa nói thiếu ngày hoặc ngày không có thật thì trả gì | Ngày phải đúng dạng `2027-01-31` và có thật. Thiếu hoặc sai trả 422 kèm tên trường, cùng cách với CAT-Q12 |
| RPT-Q2 | Ngày đầu sau ngày cuối trả 422, nhưng chưa nói báo lỗi ở trường nào | Báo ở `toDate` |
| RPT-Q3 | Chưa nói kỳ dài tối đa và có được chọn ngày tương lai không | Không giới hạn độ dài. Chọn được ngày tương lai, phần chưa tới tính là 0. Hôm nay tính đến lúc xem |
| RPT-Q4 | Mục tiêu 95/100 lượt trong 2 giây chỉ để tham khảo, đo từ lúc bấm Xem, nhưng chưa có web và chưa chốt máy đo | Test kiểm tra đúng số liệu với 1.000 phiếu. Đo riêng thời gian API 100 lượt và ghi lại kèm cấu hình máy, không dùng để chặn CI. Đo lại khi có web |
