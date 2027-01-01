# Nam Thái Store • Final Review

> Biên bản lịch sử của bản 1.0. Với bản hiện hành, áp dụng [SRS 1.1](../05-srs.md) và QD-25 đến QD-27. Các ví dụ trừ giỏ chỉ áp dụng cho đơn CART.

**Tài liệu đối chiếu** · SRS 1.0 · [24 quyết định](../01-yeu-cau-nghiep-vu.md) · [60 ca nghiệm thu](../04-kiem-thu-nghiem-thu.md)

**Kết luận** — Đã chốt phạm vi bản học. SRS 1.0 là cơ sở để chuyển sang thiết kế hệ thống. Các tình huống dưới đây mô tả kết quả mong đợi. Chưa có kết quả chạy thử ứng dụng.

## 1. Kiểm tra một giao dịch từ đầu tới cuối

Dùng dữ liệu thử G41 có 5 đôi, giá 500.000 ₫. Mỗi hàng dưới đây nối tiếp hàng trước. Tồn ghi theo thứ tự hiện có / đang giữ / có thể bán.

| Sự kiện | Giỏ A | Phiếu | Kho G41 | Doanh số |
| --- | --- | --- | --- | ---: |
| A chọn 1 G41, bỏ chọn K | G41 và K | Chưa có | 5 / 0 / 5 | 0 ₫ |
| Tạo T1 thành công nhưng khách mất kết nối | K | T1 chờ | 5 / 1 / 4 | 0 ₫ |
| A thêm lại G41 rồi thử lại lần cũ | G41 và K | Vẫn là T1 | 5 / 1 / 4 | 0 ₫ |
| A chủ động đặt thêm G41, vẫn bỏ chọn K | K | T1 và T2 chờ | 5 / 2 / 3 | 0 ₫ |
| Admin đổi tên và tăng giá lên 550.000 ₫ | K | T1 và T2 giữ tên và giá cũ | 5 / 2 / 3 | 0 ₫ |
| A hủy T1 thành công trước khi admin xác nhận T1 | K | T1 đã hủy, T2 chờ | 5 / 1 / 4 | 0 ₫ |
| Admin xác nhận T2 và gửi lại thao tác xác nhận | K | T1 đã hủy, T2 hoàn tất | 4 / 0 / 4 | 500.000 ₫ |

**Câu hỏi tự kiểm tra** — Tại sao hệ thống có hai mã phiếu nhưng chỉ tính doanh số một đôi? Vì lần thử lại không tạo T2, T2 được tạo khi A chủ động mua thêm. T1 bị hủy nên chỉ T2 được tính theo giá lúc đặt.

## 2. Các quyết định cuối cùng

| Quyết định | Yêu cầu đã chốt | Kiểm chứng |
| --- | --- | --- |
| QD-19 · Khởi tạo | Cấp sẵn admin đầu tiên. SKU mới có tồn bằng 0. Admin nhập hàng qua điều chỉnh có lý do | FR-34, FR-35, FR-19 · AT-49, AT-50 |
| QD-20 · Mã SKU | Cho đổi mã sau mở bán. Lưu lịch sử và cấm dùng lại mã cũ. Chỉ xóa hẳn bản nháp chưa được tham chiếu | FR-26, FR-36 · AT-51 đến AT-53 |
| QD-21 · Giỏ tăng | Mua đúng lượng đã chọn và giữ phần tăng thêm trong giỏ | FR-11, FR-38 · AT-54 |
| QD-22 · Giỏ giảm hoặc bị xóa | Vẫn mua theo lượng đã chọn nếu đủ điều kiện. Giỏ không âm. Nếu thiếu kho, từ chối toàn bộ lần đặt | FR-10, FR-11, FR-38 · AT-55 đến AT-57 |
| QD-23 · Chức năng | Tìm và lọc sản phẩm, đăng xuất, chặn email trùng, kiểm tra số lượng cộng dồn theo SKU, tóm tắt đơn mô phỏng, lịch sử cá nhân và báo cáo theo ngày xác nhận tại Việt Nam | FR-02, FR-07, FR-37, FR-06, FR-25, FR-30, FR-21 · AT-25 đến AT-28, AT-58 đến AT-60 |
| QD-24 · Chất lượng | NFR-01 đến NFR-05 bắt buộc. NFR-06 tham khảo tới khi chốt máy đo | [SRS mục 4](../05-srs.md) · AT-32 đo tốc độ và kiểm tra số liệu |

**Đổi mã SKU** — Khi đổi G41 thành NT41, biến thể vẫn là đôi giày cũ. Giỏ và kho tiếp tục tham chiếu biến thể này. Phiếu đã tạo ghi G41, phiếu tạo sau ghi NT41. Cấm gán lại G41 kể cả cho chính biến thể trước đó. Phép thử AT-51 kiểm tra đồng thời lịch sử, giỏ và tồn sau hai lần đổi mã.

## 3. Vì sao cần phân biệt ba số lượng khi đặt hàng?

Điện thoại gửi **lượng khách đã chọn**. Hệ thống so sánh lượng này với **lượng có thể bán**. Sau khi tạo phiếu thành công, hệ thống dùng **lượng hiện tại trong giỏ** để tính phần còn lại của từng SKU theo công thức `max(0, lượng hiện tại − lượng đã mua)`. Dòng có kết quả bằng 0 được bỏ khỏi giỏ. Dòng đã xóa không được tạo lại.

Mỗi hàng dưới đây là một tình huống độc lập. Giả sử giá và trạng thái bán không đổi, khách đã chọn sản phẩm từ giỏ của mình.

| Điện thoại đặt | Giỏ hiện tại | Có thể bán | Kết quả | Giỏ sau xử lý | Ca thử |
| ---: | ---: | ---: | --- | --- | --- |
| 1 | 3 | 5 | Tạo phiếu và giữ 1 | Còn 2 | AT-54 |
| 3 | 1 | 5 | Tạo phiếu và giữ 3 | Bỏ dòng | AT-55 |
| 3 | Đã xóa | 5 | Tạo phiếu và giữ 3 | Dòng vẫn vắng, giữ nguyên K | AT-56 |
| 3 | 1 | 2 | Báo thiếu, không tạo phiếu, không giữ thêm | Còn 1 | AT-57 |

**Thứ tự kiểm tra** — Sau khi xác thực đúng khách, nếu lần đặt đã thành công, trả lại phiếu cũ và dừng (FR-32). Với lần đặt mới, kiểm tra phần khách đã chọn, trạng thái bán, giá và tồn. Giá đổi phải được khách xác nhận lại. Nếu một dòng thiếu hàng, cả lần đặt thất bại. Tạo phiếu, giữ hàng và cập nhật giỏ phải thành công cùng nhau.

**Bài tự kiểm tra** — Trong AT-54, nếu lần gửi đầu đã thành công nhưng điện thoại mất mạng, lần gửi lại để lại mấy đôi trong giỏ? Vẫn còn 2. Công thức trừ số lượng chỉ áp dụng một lần cho mỗi lần đặt thành công.

## 4. Mốc chuyển sang thiết kế

- Dùng SRS 1.0 làm căn cứ cho thiết kế. Khi đổi nghiệp vụ, cập nhật quyết định, quy tắc, yêu cầu và ca nghiệm thu liên quan.
- Khi thiết kế, cần phân biệt biến thể với mã SKU có thể đổi, phần khách đã chọn với giỏ hiện tại và lần đặt với từng lần gửi. Mô tả cách đảm bảo cập nhật đồng thời phiếu, kho và giỏ khi có lỗi hoặc yêu cầu cạnh tranh.
- Báo cáo phải đúng số liệu theo ngày Việt Nam. Mốc ít nhất 95/100 lượt trong 2 giây chỉ để tham khảo tới khi chốt cấu hình máy đo. Việc duyệt yêu cầu chưa chứng minh ứng dụng đạt các tiêu chí này.
