# ORD-02 · Xem phiếu

**Cấp 3 · Đã chốt · Có code, chờ review** · Slug `orders-view`. UC-05, FR-13, FR-22, FR-30, FR-31, BR-009, BR-016, BR-023, DR-ORD-API-02.01, DR-ORD-API-02.02.

## Phạm vi và phụ thuộc

Khách xem lịch sử phiếu của mình. Admin xem hàng đợi và chi tiết phiếu. Cần [ORD-01](ORD-01-create-ticket.md). Áp dụng ORD-Q6.

## Luồng và công việc

1. `listMyTickets` trả phiếu của khách đang đăng nhập, mới nhất trước, 20 phiếu mỗi trang. Mỗi phiếu có mã, trạng thái, nguồn mua, thời điểm và tổng tiền.
2. `getMyTicket` tìm theo mã và chủ cùng lúc. Không khớp trả 404 TICKET_NOT_FOUND.
3. `listAdminTickets` mặc định chỉ lấy phiếu chờ, cũ nhất trước. Lọc được một trạng thái. Trạng thái lạ trả 422.
4. `getAdminTicket` trả chi tiết của mọi phiếu.
5. Tên, mã, màu, size, số lượng và đơn giá lấy từ bản chụp lúc đặt. Trạng thái là trạng thái hiện tại. Không có ảnh.
6. `closedAt` trống khi còn chờ. `rejectionReason` chỉ có khi bị từ chối và khách cũng thấy lý do.

## Kiểm chứng

| Cấp test và mã AT | Given / When | Then |
| --- | --- | --- |
| HTTP · AT-28 | Xem lịch sử và chi tiết trước, sau xác nhận | Đúng dòng, tổng, thời gian, trạng thái đổi sang hoàn tất |
| HTTP · AT-12, AT-78 | B xem phiếu A khi chờ và khi hoàn tất, xem mã không có | Cùng một 404, không lộ trạng thái |
| HTTP · AT-43 | Admin đổi tên, màu, ảnh, giá sau khi khách đặt | Phiếu giữ nguyên dữ liệu lúc đặt |
| HTTP · AT-22 | Khách gọi API admin. Admin gọi API khách | 403 |
| HTTP | Lọc trạng thái, phân trang, trang quá cuối, tham số sai | Đúng thứ tự, danh sách rỗng, 422 |
| PostgreSQL | Một phiếu và nhiều phiếu | Cùng số câu truy vấn |

Lệnh: `npm run test:feature --workspace=@nt/api -- orders-view`.
