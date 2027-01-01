# ORD-03 · Hủy, xác nhận, từ chối

**Cấp 3 · Đã chốt · Có code, chờ review** · Slug `orders-close`. UC-05, FR-12 đến FR-15, FR-22, FR-23, BR-006 đến BR-011, BR-014, BR-025, DR-ORD-LG-02, DR-ORD-API-02.03, NFR-03, NFR-04.

## Phạm vi và phụ thuộc

Khách hủy phiếu của mình. Admin xác nhận đã nhận hàng mô phỏng hoặc từ chối kèm lý do. Cần [ORD-02](ORD-02-view-tickets.md). Áp dụng ORD-Q5, ORD-Q8.

## Luồng và công việc

1. Hủy và xác nhận không nhận body, có body trả 400. Từ chối nhận đúng `reason`, thiếu hoặc trống trả 422 và phiếu vẫn chờ.
2. Chỉ chuyển khi phiếu còn PENDING ngay lúc ghi. Trạng thái, thời điểm, lịch sử và kho cùng một giao dịch.

| Thao tác | Trạng thái | Hiện có | Đang giữ | Biến động |
| --- | --- | --- | --- | --- |
| Khách hủy | CANCELLED | Không đổi | Giảm | RELEASE |
| Admin xác nhận | COMPLETED | Giảm | Giảm | FULFILL |
| Admin từ chối | REJECTED | Không đổi | Giảm | RELEASE |

3. Hai bên bấm cùng lúc thì bên ghi xong trước quyết định. Bên còn lại nhận 409 kèm trạng thái cuối, ví dụ TICKET_ALREADY_COMPLETED.
4. Bấm lại đúng thao tác đã thành công trả 200 với kết quả cũ, không ghi thêm. Từ chối lại với lý do khác trả 409 TICKET_ALREADY_REJECTED, giữ lý do đầu.
5. Hủy hoặc từ chối không trả hàng về giỏ và không mở bán lại SKU đã ngừng bán.

## Kiểm chứng

| Cấp test và mã AT | Given / When | Then |
| --- | --- | --- |
| HTTP · AT-13, AT-14 | Xác nhận phiếu giữ 2 G41, rồi xác nhận lại | 5 hiện có, 2 giữ thành 3 và 0. Lần sau không trừ thêm |
| HTTP · AT-15, AT-47 | Từ chối thiếu lý do, rồi có lý do hoặc khách hủy | 422 vẫn giữ hàng. Sau đó đúng một kết quả |
| HTTP · AT-16, AT-35 | Khách hủy hai lần, kể cả khi SKU đã ngừng bán | Trả lượng giữ một lần, SKU vẫn ngừng bán |
| HTTP · AT-12, AT-78 | B hủy phiếu A. A hủy phiếu đã hoàn tất | 404 cho B, 409 cho A |
| HTTP · AT-31 | Phiếu đã tạo 48 giờ trước | Vẫn chờ, vẫn giữ hàng, hủy được |
| PostgreSQL · AT-17, NFR-03 | Hủy và xác nhận cùng lúc, thử cả hai thứ tự | Một kết quả, một lần đổi kho |
| PostgreSQL · AT-23, AT-48 | Ép lỗi khi xác nhận phiếu nhiều dòng, rồi khách hủy | Không đổi gì, sau đó hủy được |

Lệnh: `npm run test:feature --workspace=@nt/api -- orders-close`, rồi `npm run check` với `NT_TEST_DATABASE_URL`.
