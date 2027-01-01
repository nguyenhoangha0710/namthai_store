# ADR-002 · Ranh giới module và hướng phụ thuộc

**Trạng thái** · Chấp nhận (Accepted)  
**Căn cứ** · [ADR-001](adr-001-kien-truc.md) · [SRS 1.0](../requirements/05-srs.md) · [Review bài 2](../architecture/09-module-boundaries.md) · [Ca nghiệm thu](../requirements/04-kiem-thu-nghiem-thu.md)

## Bối cảnh

Nhiều thao tác cần phối hợp danh mục, giỏ, kho và phiếu. Nếu mỗi nơi đều được sửa trực tiếp số dư, việc kiểm tra tồn hoặc hủy phiếu có thể đi theo các quy tắc khác nhau. Cần phân định ai quyết định nghiệp vụ, ai ghi dữ liệu và ai điều phối giao dịch.

## Quyết định

Mỗi module quản lý dữ liệu của mình. Các module khác sử dụng hợp đồng công khai của bên sở hữu. Bảng dưới đây liệt kê các phụ thuộc trực tiếp được phép giữa sáu module. Việc trả kết quả cho bên gọi không thêm một chiều phụ thuộc.

| Module | Trách nhiệm | Được gọi trực tiếp |
| --- | --- | --- |
| Identity | Tài khoản, phiên, vai trò | Không có module nghiệp vụ khác |
| Catalog | Sản phẩm, biến thể, lịch sử mã, giá và trạng thái bán | Không có module nghiệp vụ khác |
| Cart | Giỏ thuộc tài khoản, số lượng cộng dồn và phần còn lại sau mua | Không có module nghiệp vụ khác |
| Inventory | Tồn hiện có, lượng giữ, số có thể bán và biến động kho | Không có module nghiệp vụ khác |
| Orders | Lần đặt, phiếu, dòng chụp, quyền sở hữu và chuyển trạng thái | Catalog, Cart, Inventory |
| Reporting | Tổng hợp theo kỳ từ phiếu hoàn tất | Giao diện đọc của Orders |

Phần tiếp nhận yêu cầu lấy danh tính từ Identity. Các ca sử dụng kiểm tra quyền tương ứng với thao tác. Ca sử dụng chung của ứng dụng có thể phối hợp nhiều module qua giao diện công khai. Điều phối không cấp quyền ghi trực tiếp vào bảng của module khác.

## Ba luồng đã duyệt

1. **AddToCart (1B)** lấy trạng thái bán từ Catalog, lượng có thể bán từ Inventory rồi chuyển cho Cart. Cart kiểm tra tổng sau khi cộng và chỉ lưu khi hợp lệ. Kho chưa giữ hàng. Khi đặt phải kiểm tra lại (FR-06, AT-59).
2. **CreateSKU (2B)** kiểm tra quyền admin, điều phối Catalog tạo biến thể và ghi mã, Inventory khởi tạo tồn hiện có và lượng giữ bằng 0. Cùng một giao dịch bao trọn các thay đổi. Nếu một bước lỗi thì hoàn tác toàn bộ. Nhập tồn dương là thao tác điều chỉnh riêng có lý do (BR-026, FR-35, AT-50).
3. **CancelTicket (3C)** thuộc Orders. Kiểm tra quyền sở hữu trước khi tiết lộ trạng thái. Chỉ phiếu Chờ mới được chuyển sang Đã hủy. Cập nhật trạng thái và giải phóng lượng giữ qua Inventory trong cùng giao dịch. Không giảm tồn hiện có, không ghi doanh số. Phải xử lý đúng khi hủy lặp hoặc đua với xác nhận (BR-009, BR-011, BR-025, AT-12, AT-16, AT-17).

## Hệ quả

- Giữ đồ thị phụ thuộc giữa các module không có chu trình. Ví dụ, Inventory nhận danh sách biến thể và số lượng từ Orders thay vì gọi ngược để lấy chi tiết phiếu.
- Có thể kiểm thử quy tắc từng module riêng. Phải kiểm thử tích hợp các thay đổi xuyên module, đặc biệt trường hợp Inventory lỗi sau khi Catalog đã ghi mã.
- Nếu cần thêm một chiều phụ thuộc, xem lại ca sử dụng và cập nhật quyết định tương ứng. [ADR-003](adr-003-to-chuc-ma-nguon.md) chốt cách phân tầng và tổ chức mã trong các module. Chữ ký hàm, tên thư mục, cách hiện thực giao dịch và công nghệ vẫn để mở.
