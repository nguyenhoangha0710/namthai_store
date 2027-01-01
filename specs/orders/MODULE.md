# Orders · Đặt hàng

**Cấp 2 · ORD v1.0 · Đã chốt ORD-Q1 đến ORD-Q8** · [Quy tắc chung](../SPEC.md). Chọn đúng tính năng ở mục 3. Backend đã có ORD-01 đến ORD-03. Giao diện web làm sau.

## 1. Trách nhiệm

Orders sở hữu phiếu đặt mua mô phỏng, các dòng chụp lúc đặt, chủ phiếu, trạng thái và lịch sử xử lý. Orders không tự sửa số dư kho, giỏ hay giá. Không thu tiền, không giao hàng. Báo cáo doanh số (UC-08) chỉ đọc phiếu đã hoàn tất và làm ở module Reporting.

## 2. Căn cứ

UC-04, UC-05 · FR-08 đến FR-15, FR-22 đến FR-25, FR-30 đến FR-33, FR-38 đến FR-42 · NFR-02, NFR-03, NFR-04. Tra [DR mục 7](../../docs/architecture/design-requirements.md), [vòng đời phiếu](../../docs/architecture/12-sequence-state-machine.md), [thiết kế dữ liệu](../../docs/architecture/13-database-design.md), [ADR-004](../../docs/adr/adr-004-transaction-concurrency-idempotency.md) và [OpenAPI](../../docs/api/15-tickets.openapi.yaml) theo operationId.

## 3. Tính năng và thứ tự làm

Đường dẫn dùng tiền tố `/api/v1`.

| Tính năng | operationId | Kiểm chứng |
| --- | --- | --- |
| [ORD-01 · Tạo phiếu](ORD-01-create-ticket.md) | createTicket · POST /tickets | AT-07 đến AT-11, AT-23, AT-27, AT-34, AT-36, AT-39 đến AT-46, AT-54 đến AT-57, AT-61, AT-62, AT-64, AT-65, AT-70, AT-71 |
| [ORD-02 · Xem phiếu](ORD-02-view-tickets.md) | listMyTickets, getMyTicket, listAdminTickets, getAdminTicket | AT-12, AT-22, AT-28, AT-43, AT-78 |
| [ORD-03 · Hủy, xác nhận, từ chối](ORD-03-close-ticket.md) | cancelTicket, confirmTicket, rejectTicket | AT-12 đến AT-17, AT-19, AT-23, AT-31, AT-35, AT-47, AT-48, AT-78 |

## 4. Dữ liệu

| Bảng | Ràng buộc |
| --- | --- |
| tickets | id, customer_id, request_key, purchase_source, status, created_at, closed_at. Duy nhất (customer_id, request_key). Chờ thì closed_at trống, đã kết thúc thì bắt buộc có |
| ticket_items | Khóa chính (ticket_id, sku_id), qty, unit_price_vnd, name, code, color, size lúc đặt. Không lưu ảnh. Database chặn sửa và xóa |
| ticket_events | id, ticket_id, actor_id, kind, reason, occurred_at. Mỗi phiếu một CREATED và tối đa một sự kiện kết thúc. REJECTED bắt buộc có lý do |
| stock_events (của Inventory) | Thêm cột phiếu và ba loại RESERVE, RELEASE, FULFILL theo INV-Q8. Mỗi dòng phiếu chỉ được giữ một lần và ra một lần |

Tổng tiền tính từ các dòng chụp, không lưu riêng.

## 5. Quy tắc chung

- Phiếu bắt đầu ở PENDING và chỉ chuyển một lần sang COMPLETED, CANCELLED hoặc REJECTED. Phiếu chờ không tự hết hạn.
- Phiếu, dòng chụp, lịch sử, kho và giỏ cùng ghi hoặc cùng không ghi.
- Khách chỉ thấy phiếu của mình. Phiếu người khác và phiếu không tồn tại trả cùng 404 TICKET_NOT_FOUND, trước khi xét trạng thái.
- Thứ tự khóa luôn là lần đặt hoặc phiếu, Catalog theo ID, Inventory theo ID, rồi giỏ.
- Mã lỗi cho ID, trường thừa và tham số lọc theo [Catalog mục 5](../catalog/MODULE.md) và CAT-Q12. Mọi phản hồi dùng `Cache-Control: no-store`. Lỗi lưu trữ trả 503.

## 6. Quyết định đã chốt

Chủ dự án duyệt ngày 2027-01-01. Mỗi dòng là chỗ tài liệu từng thiếu hoặc chưa rõ.

| Mã | Vấn đề | Quy tắc |
| --- | --- | --- |
| ORD-Q1 | Mã lần đặt ở header `Idempotency-Key` chỉ bị cấm để trống. Chưa từng có độ dài và ký tự cho phép | 1–100 ký tự ASCII nhìn thấy được, không có khoảng trắng. Thiếu hoặc sai trả 400. Web sẽ dùng UUID |
| ORD-Q2 | Một lần đặt có thể vừa có hàng ngừng bán, vừa đổi giá, vừa thiếu hàng. Hợp đồng chỉ trả một loại lỗi mỗi lần | Xét theo thứ tự ngừng bán, đổi giá, thiếu hàng như sơ đồ nhánh. Mỗi lần trả một loại nhưng liệt kê đủ mọi dòng bị loại đó |
| ORD-Q3 | Chưa nói gửi mua SKU không tồn tại hoặc còn nháp thì trả gì | 409 SKU_UNAVAILABLE giống hàng ngừng bán, cùng cách với CART-Q2 |
| ORD-Q4 | Chưa có số lượng tối đa cho một phiếu | Tối đa 1.000 mỗi SKU như CART-Q5 và tối đa 100 dòng mỗi phiếu. Vượt trả 422 INVALID_PURCHASE. Giỏ nhiều hơn 100 dòng thì đặt thành nhiều phiếu |
| ORD-Q5 | Lý do từ chối bắt buộc nhưng chưa có độ dài tối đa | Bỏ khoảng trắng hai đầu, một dòng, 1–500 ký tự như INV-Q5 |
| ORD-Q6 | Chi tiết phiếu cho admin từng chỉ có `customerId` là một con số, nên admin không biết phiếu của ai | Thêm `customerEmail` vào chi tiết phiếu của admin. Lấy email hiện tại từ Identity, không chép vào phiếu, không hiện ở danh sách |
| ORD-Q7 | Phiếu chờ không tự hết hạn. Một khách có thể tạo nhiều phiếu và giữ hết hàng. Tài liệu chấp nhận rủi ro phiếu bị quên nhưng không nói giới hạn số phiếu | Chưa giới hạn trong bản học. Admin xử lý bằng cách từ chối phiếu. Cần quyết định lại trước khi mở cho khách thật |
| ORD-Q8 | ADR-004 cho thử lại khi database báo hai giao dịch khóa chéo nhau, nhưng chưa chốt số lần | Chạy tối đa 3 lần, mỗi lần kiểm tra lại từ đầu. Vẫn lỗi thì trả 503 và không ghi gì |

Cập nhật giá và tồn qua WebSocket (AT-66 đến AT-69, AT-72) vẫn là việc riêng theo CAT-Q14. Phần doanh số trong các ca kiểm thử chỉ kiểm tra được khi có Reporting. Màn hình đặt mua làm cùng web React.
