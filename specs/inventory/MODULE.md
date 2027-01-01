# Inventory · Tồn kho

**Cấp 2 · INV v1.0 · Đã chốt INV-Q1 đến INV-Q8** · [Quy tắc chung](../SPEC.md). Chọn đúng tính năng ở mục 3. Backend đã có INV-01 và INV-02. Giao diện web làm sau.

## 1. Trách nhiệm

Inventory sở hữu số hiện có, số đang giữ và lịch sử biến động của từng SKU trong một kho mô phỏng. Không quyết định giá, trạng thái bán hay trạng thái phiếu. Không gọi module nghiệp vụ khác. Giữ, nhả và xuất hàng theo phiếu làm cùng Orders (UC-04, UC-05).

## 2. Căn cứ

UC-07 · FR-18, FR-19, FR-22, FR-35 · BR-005, BR-013, BR-017, BR-026 · NFR-04. Tra [DR mục 5](../../docs/architecture/design-requirements.md), [thiết kế dữ liệu](../../docs/architecture/13-database-design.md), [ADR-002](../../docs/adr/adr-002-module-boundaries.md), [ADR-003](../../docs/adr/adr-003-to-chuc-ma-nguon.md), [ADR-004](../../docs/adr/adr-004-transaction-concurrency-idempotency.md) và [OpenAPI](../../docs/api/15-tickets.openapi.yaml) theo operationId.

## 3. Tính năng và thứ tự làm

Đường dẫn dùng tiền tố `/api/v1`. Chỉ ADMIN được gọi.

| Tính năng | operationId | Kiểm chứng |
| --- | --- | --- |
| [INV-01 · Xem tồn](INV-01-view-stock.md) | listInventory, getInventory · GET /admin/inventory, /admin/inventory/{skuId} | AT-20 phần xem, AT-22, AT-50 |
| [INV-02 · Nhập và xuất kho](INV-02-adjust-stock.md) | adjustInventory · POST /admin/inventory/{skuId}/adjustments | AT-20, AT-22, AT-29, AT-33, AT-50, AT-53 |

## 4. Dữ liệu

| Bảng | Ràng buộc |
| --- | --- |
| inventory | sku_id, on_hand, reserved, 0 ≤ reserved ≤ on_hand. `available` tính khi đọc, không lưu |
| stock_events | id, sku_id, ticket_id (chỉ có ở biến động theo phiếu), actor_id, kind, delta_hand, delta_held, reason, occurred_at. Chỉ thêm, database chặn sửa và xóa. Khóa ngoại tới inventory và accounts không tự xóa theo |

## 5. Quy tắc chung

- Thứ tự kiểm tra, mã lỗi cho ID và tham số, `Cache-Control: no-store` và cách tính hoạt động của admin theo [Catalog mục 5](../catalog/MODULE.md) cùng CAT-Q12, CAT-Q13.
- Điều kiện `on_hand + delta ≥ reserved` được kiểm tra trên số dư hiện hành ngay lúc ghi, không dựa vào số admin đã nhìn thấy.
- Số dư và biến động cùng ghi hoặc cùng không ghi. Lỗi lưu trữ trả 503.
- Nhập và xuất được với SKU ở mọi trạng thái bán, vì UC-07 hiển thị cả SKU chưa bán và AT-53 có bản nháp đã nhập kho.
- Bản nháp đã có biến động thì không xóa được nữa, kể cả khi tồn đã về 0 (AT-53).

## 6. Quyết định đã chốt

Chủ dự án duyệt ngày 2027-01-01. Mỗi dòng là chỗ tài liệu từng thiếu hoặc mâu thuẫn.

| Mã | Vấn đề | Quy tắc |
| --- | --- | --- |
| INV-Q1 | [UC-07](../../docs/requirements/02-ca-su-dung.md) cho tìm theo tên hoặc mã SKU. OpenAPI từng chỉ có tham số `code` | Thêm tham số `q` tìm theo tên mẫu, không phân biệt hoa thường và dấu như CAT-Q4. Gửi cả hai thì phải khớp cả hai |
| INV-Q2 | Phản hồi từng chỉ có mã và ba con số. Tìm theo tên xong admin không biết dòng nào là màu, size nào | Thêm `productName`, `color`, `size` vào `Balance`. Tên và lựa chọn lấy từ Catalog lúc đọc |
| INV-Q3 | “Lọc theo mã hiện hành” chưa nói khớp toàn bộ hay một phần | Khớp một đoạn của mã, không phân biệt hoa thường. Gõ `g4` thấy G41 và G42. Mã cũ đã đổi thì không tìm thấy |
| INV-Q4 | Chưa có mức tối đa cho số nhập và tồn | Mỗi lần nhập hoặc xuất tối đa 1.000.000. Tồn hiện có tối đa 1.000.000 mỗi SKU. Vượt thì trả 422 ở trường `delta` |
| INV-Q5 | Lý do bắt buộc nhưng chưa có độ dài tối đa | Bỏ khoảng trắng hai đầu, một dòng, 1–500 ký tự |
| INV-Q6 | UC-07 chỉ “đề xuất” lưu người thực hiện, thời điểm và mức thay đổi. Thiết kế dữ liệu thì đã có các cột đó | Lưu cả ba, lấy người thực hiện từ phiên đăng nhập. Phản hồi giữ đúng hợp đồng, không trả người thực hiện |
| INV-Q7 | Khi mất mạng lúc nhập kho, tài liệu bảo đối soát và không chỉ dựa vào số dư, nhưng chưa có API đọc lịch sử. Yêu cầu mục “phiên bản sau” lại xếp màn hình lịch sử vào sau | Chưa làm API lịch sử trong đợt này. Lịch sử vẫn lưu đủ để bổ sung sau. Giới hạn là admin chỉ so được số dư, và gửi hai lần thì hệ thống cộng hai lần |
| INV-Q8 | Thiết kế gộp biến động nhập xuất với giữ, nhả, xuất theo phiếu, nhưng bảng phiếu chưa có | Lúc đầu bảng `stock_events` chỉ nhận loại `ADJUST`. Migration của [Orders](../orders/MODULE.md) đã thêm cột phiếu và ba loại `RESERVE`, `RELEASE`, `FULFILL` |

Kênh WebSocket vẫn là việc riêng sau UC-07 theo CAT-Q14, nên AT-72 và phần phát sự kiện của DR-INV-LG-01.02 chưa đạt trong đợt này.
