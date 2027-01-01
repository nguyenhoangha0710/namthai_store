# RPT-01 · Doanh số theo kỳ

**Cấp 3 · Đã chốt · Có code, chờ review** · Slug `reporting-sales`. UC-08, FR-20, FR-21, FR-22, FR-24, BR-008, BR-016, DR-RPT-LG-01.01, DR-RPT-API-01.01, NFR-06.

## Phạm vi và phụ thuộc

Admin chọn một ngày hoặc khoảng ngày và xem số phiếu, số đơn vị, tổng tiền. Cần [ORD-03](../orders/ORD-03-close-ticket.md). Áp dụng RPT-Q1 đến RPT-Q4.

## Luồng và công việc

1. Chỉ nhận ADMIN. Khách nhận 403, chưa đăng nhập nhận 401.
2. Nhận `fromDate` và `toDate`, gồm cả hai ngày. Xem một ngày thì gửi hai giá trị giống nhau. Sai trả 422.
3. Đổi hai ngày thành khoảng thời gian theo giờ Việt Nam.
4. Orders cộng các phiếu COMPLETED có thời điểm xác nhận trong khoảng đó bằng một câu truy vấn. Thêm chỉ mục theo thời điểm xác nhận.
5. Trả lại hai ngày kèm `ticketCount`, `unitCount`, `totalVnd`. Kỳ trống trả ba số 0.

## Kiểm chứng

| Cấp test và mã AT | Given / When | Then |
| --- | --- | --- |
| HTTP · AT-21 | Phiếu AT-07 tạo hôm qua, xác nhận hôm nay, có phiếu khác đang chờ | Hôm nay 1 phiếu, 3 đơn vị, 1.020.000 đồng. Hôm qua ba số 0 |
| HTTP · AT-30 | Đổi giá sau khi đặt rồi xác nhận | Vẫn tính theo giá lúc đặt |
| HTTP · AT-60 | Xác nhận lúc 23:59 ngày 1, 00:00 và 23:59 ngày 2, 00:00 ngày 3 | Ngày 2 có 2 phiếu, 2 đơn vị, 1.000.000 đồng |
| HTTP · AT-13, AT-14, AT-23 | Xác nhận hai lần, xác nhận lỗi giữa chừng, hủy, từ chối | Chỉ tính phiếu hoàn tất, đúng một lần |
| HTTP · AT-22 | Chưa đăng nhập, khách | 401, 403, không lộ số liệu |
| HTTP | Thiếu ngày, 2027-02-30, sai dạng, đảo hai mốc | 422 kèm tên trường |
| PostgreSQL · AT-32 | 1.000 phiếu, mỗi phiếu 1 G41 và 1 K | 1.000 phiếu, 2.000 đơn vị, 520.000.000 đồng |

Lệnh: `npm run test:feature --workspace=@nt/api -- reporting-sales`, rồi `npm run check` với `NT_TEST_DATABASE_URL`.

Đo tham khảo ngày 2027-01-01 (RPT-Q4): 1.000 phiếu hai dòng, 100 lượt gọi API, 95 lượt trong 5,8 ms, chậm nhất 7,1 ms. Máy Linux Intel Xeon 2.10 GHz 4 nhân, RAM 15 GB, Node 26, PostgreSQL 16, API và database cùng máy. Chưa gồm thời gian hiển thị trên web.
