# INV-02 · Nhập và xuất kho

**Cấp 3 · Đã chốt · Có code, chờ review** · Slug `inventory-adjust-stock`. UC-07, FR-19, FR-22, FR-35, BR-017, BR-026, NFR-04, DR-INV-API-01.01, DR-INV-LG-01.01, DR-INV-LG-01.02, AT-20, AT-22, AT-29, AT-33, AT-50, AT-53.

## Phạm vi và phụ thuộc

Admin tăng hoặc giảm tồn của một SKU và phải ghi lý do. Nhập lần đầu cũng dùng thao tác này. Cần [INV-01](INV-01-view-stock.md). Áp dụng INV-Q4 đến INV-Q8. Xác nhận phiếu tự trừ kho, không làm ở đây.

## Luồng và công việc

1. Chỉ nhận ADMIN. Body gồm đúng `delta` và `reason`. `delta` là số nguyên khác 0, dương để nhập, âm để xuất.
2. Thiếu hoặc sai `delta` hay `reason` trả 422 kèm tên trường. Trường thừa trả 400. SKU không tồn tại trả 404.
3. Khóa dòng số dư rồi kiểm tra số hiện hành. Tồn mới thấp hơn số đang giữ thì trả 409 BELOW_RESERVED. Vượt mức tối đa thì trả 422 ở `delta`.
4. Ghi số dư mới và một dòng biến động ADJUST kèm lý do, người thực hiện, thời điểm trong cùng giao dịch. Số đang giữ không đổi.
5. Sau commit trả 201 với mã biến động, thời điểm, `delta`, lý do đã lưu và số dư mới.
6. Mỗi lần gửi hợp lệ là một lần nhập xuất riêng. Máy chủ không nhận ra gửi trùng, nên web không tự gửi lại khi mất phản hồi.
7. Quy tắc số dư và ca sử dụng AdjustInventory nằm trong module Inventory theo ADR-003. Phần ghép mã và tên từ Catalog nằm ở `apps/api/src/application/stock/`.

## Kiểm chứng

| Cấp test và mã AT | Given / When | Then |
| --- | --- | --- |
| HTTP · AT-50 | SKU mới. Nhập 5 không lý do, rồi nhập 5 với “Nhập đầu kỳ” | 422, rồi hiện có 5, giữ 0, có thể bán 5 |
| PostgreSQL · AT-29 | Có 5, giữ 2. Nhập 2, rồi xuất 5 | Hiện có 7 rồi 2, có thể bán 5 rồi 0, giữ vẫn 2, có hai biến động đúng lý do |
| PostgreSQL · AT-20 | Có 5, giữ 2. Xuất 4 | 409 BELOW_RESERVED, số dư giữ nguyên, không thêm biến động |
| HTTP · AT-33 | Lý do trống, toàn khoảng trắng. Khách gửi với lý do đầy đủ | 422, 422, 403, số dư giữ nguyên |
| HTTP | `delta` bằng 0, 1.5, `"2"`, quá mức tối đa. Thiếu trường, trường thừa | 422, trường thừa 400 |
| PostgreSQL | Có 5, giữ 0. Hai admin cùng lúc xuất 3 | Một lần thành công, một lần 409, còn 2, đúng một biến động |
| PostgreSQL | Có ticket vừa giữ hàng ngay trước lúc admin lưu, giả lập bằng giao dịch thứ hai | So với số giữ mới nhất |
| PostgreSQL · NFR-04 | Ép lỗi khi ghi biến động | 503, số dư không đổi |
| HTTP · AT-53 | Nhập kho cho SKU nháp, xuất về 0, rồi xóa SKU và xóa mẫu | 409 NOT_UNUSED_DRAFT, dữ liệu còn nguyên |
| HTTP | Nhập kho xong, khách xem sản phẩm đang bán | `available` đúng số mới |

Lệnh: `npm run test:feature --workspace=@nt/api -- inventory-adjust-stock`, rồi `npm run check` với `NT_TEST_DATABASE_URL`.
