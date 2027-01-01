# Tóm tắt nghiệp vụ NT Store

[Mục lục](../README.md) · [SRS hiện hành](05-srs.md) · [Use case](02-ca-su-dung.md) · [Nghiệm thu](04-kiem-thu-nghiem-thu.md)

Số thứ tự dưới đây dùng để dễ đọc. Tra mã QD trong [sổ quyết định](01-yeu-cau-nghiep-vu.md).

1. Khách vãng lai được xem sản phẩm. Mẫu nhiều size chờ khách chọn, size hết hàng vẫn xem giá được nhưng không mua được. Đăng nhập mới được thêm giỏ.
2. Thêm giỏ chưa giữ hàng. Tạo ticket giữ hàng. Admin xác nhận mới trừ tồn và ghi nhận doanh số mô phỏng.
3. Một kho mô phỏng quản lý theo SKU. Màu và size dùng khi có.
4. Không thu tiền hay gửi lệnh đến kho thật trong bản này.
5. **Admin xác nhận là hoàn tất**. Coi như khách đã nhận hàng ngay, không có bước giao hoặc xác nhận nhận hàng riêng.
6. Chỉ khi phiếu còn chờ, khách được hủy phiếu của mình và admin được từ chối kèm lý do. Cả hai nhánh đều giải phóng hàng.
7. Khách tự đăng ký và đăng nhập bằng email, mật khẩu.
8. Phiếu chờ không tự hết hạn. Hàng tiếp tục được giữ đến khi admin xử lý hoặc khách hủy.
9. Khi thiếu một SKU đã chọn, báo dòng thiếu, giữ nguyên giỏ, không tạo phiếu hoặc giữ hàng một phần.
10. Giá ghi nhận doanh số là giá chốt lúc tạo phiếu, kể cả khi giá danh mục đổi sau đó.
11. Admin tự nhập xuất thủ công theo SKU và phải ghi lý do. Kho mô phỏng không có quy trình kiểm kê. Không được giảm tồn xuống dưới lượng đang giữ.
12. Khi giá đổi trước lúc tạo phiếu, khách phải xác nhận lại giá mới. Chưa xác nhận thì chưa giữ hàng.
13. Ngừng bán chặn yêu cầu mua mới. Các phiếu chờ đã giữ hàng vẫn được xử lý theo giá đã chốt.
14. Mỗi tài khoản có đúng một vai trò, khách hàng hoặc admin. Admin muốn mua hàng dùng tài khoản khách riêng.
15. Giỏ thuộc tài khoản khách và còn nguyên khi đăng xuất, đăng nhập lại trên thiết bị khác. Giỏ không giữ hàng.
16. Mua từ giỏ chỉ trừ phần đã mua. Mua ngay một SKU không cần có giỏ và giữ nguyên giỏ kể cả khi trùng SKU.
17. Mỗi dòng ticket giữ nguyên tên, mã SKU, màu và size nếu có, số lượng và đơn giá khi đặt. Không lưu ảnh lịch sử.
18. Thử lại cùng lần đặt trả ticket đã tạo. Lần mua mới hợp lệ tạo ticket mới dù nội dung giống nhau.
19. Khi nhiều người xử lý cùng phiếu chờ, thao tác hợp lệ được ghi thành công trước quyết định kết quả.
20. Tạo sẵn admin đầu tiên. SKU mới có tồn 0, nhập tồn lần đầu bằng thao tác điều chỉnh có lý do.
21. Admin được đổi mã SKU. Giữ lịch sử, cấm tái sử dụng mã cũ. Chỉ xóa hẳn bản nháp chưa được tham chiếu.
22. Khi giỏ tăng từ 1 lên 3 trên máy khác, yêu cầu mua 1 vẫn chỉ đặt 1 và để lại 2 nếu đủ điều kiện.
23. Nếu giỏ đã giảm hoặc dòng đã bị xóa, vẫn đặt đủ số khách đã chọn nếu hợp lệ. Giỏ không âm và không tạo lại dòng đã xóa.
24. Giữ tìm kiếm, lọc, đăng xuất, chặn email trùng, kiểm tra tổng số lượng, tóm tắt mua mô phỏng, lịch sử cá nhân và báo cáo theo ngày Việt Nam.
25. Duyệt NFR-01 đến NFR-05. NFR-06 là mục tiêu tham khảo tới khi chốt máy đo.
26. Dấu chọn chỉ nằm ở frontend. Hai luồng dùng chung ticket và mã lần đặt theo tài khoản. Lab SQLite có 16 bảng. Thiết kế PostgreSQL bổ sung lịch sử refresh token theo ADR-006.
27. Giao diện nhận giá và tồn qua WebSocket. Backend kiểm tra lại khi đặt. Giá thay đổi vẫn phải được khách đồng ý lại.
28. JWT và refresh token gắn với phiên có thể thu hồi. Đăng xuất chỉ kết thúc phiên hiện tại. Khách tối đa 7 ngày. Admin tối đa 8 giờ và hết phiên sau 30 phút không hoạt động.
29. Kiểm tra chủ trước trạng thái phiếu. Sai chủ nhận 404 như phiếu không tồn tại.

## Phạm vi hiện hành

[SRS 1.1](05-srs.md) áp dụng QD-25 đến QD-27 và bổ sung QD-28 đến QD-30 về xác thực sau [Final Review 1.0](archive/07-final-review.md). Xem [thiết kế hai luồng và WebSocket](../architecture/08-system-design.md), [ERD và SQL](../architecture/13-database-design.md) và [ca nghiệm thu](04-kiem-thu-nghiem-thu.md).

## Truy vết yêu cầu

| Nhu cầu | Ca sử dụng | Tình huống kiểm tra chính |
| --- | --- | --- |
| YC-01, YC-02 · Danh mục và trải nghiệm | UC-01 | AT-01, AT-02, AT-24 |
| YC-03 · Tài khoản | UC-02 | AT-03, AT-04, AT-12, AT-22 |
| YC-04 · Giỏ | UC-03 | AT-05, AT-06 |
| YC-05 · Tạo phiếu | UC-04 | AT-07 đến AT-11, AT-23, AT-61 đến AT-72 |
| YC-07 · Xử lý phiếu | UC-05 | AT-12 đến AT-17, AT-23 |
| YC-06 · Sản phẩm | UC-06 | AT-18, AT-19, AT-22 |
| YC-08 · Tồn kho | UC-07 | AT-09, AT-13 đến AT-17, AT-20 |
| YC-09 · Doanh số | UC-08 | AT-13, AT-14, AT-21, AT-22 |

Các ca bổ sung AT-25 đến AT-78 được nối với từng yêu cầu trong SRS, mục 3 và 4.
