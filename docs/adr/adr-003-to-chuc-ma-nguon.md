# ADR-003 · Phân tầng, hướng phụ thuộc và tổ chức mã nguồn

**Trạng thái** · Chấp nhận (Accepted)  
**Phạm vi** · Backend NT Store theo [ADR-001](adr-001-kien-truc.md) và [ADR-002](adr-002-module-boundaries.md)  
**Căn cứ** · [SRS 1.0](../requirements/05-srs.md) · [Bài 3 và review AdjustInventory](../architecture/10-layered-clean-solid.md) · [Kịch bản nghiệm thu](../requirements/04-kiem-thu-nghiem-thu.md)

## Bối cảnh

Ba luồng CreateSKU, CancelTicket và AdjustInventory đều có thể ghi dở dang nếu từng thao tác lưu dữ liệu tự kết thúc giao dịch. Nếu đặt quy tắc vào controller, mỗi điểm vào mới phải tự kiểm tra lại quyền và điều kiện nghiệp vụ. NT Store cần một cách tổ chức nhất quán để giao từng tính năng theo spec, kiểm tra quy tắc độc lập và thử lỗi trên cơ sở dữ liệu.

## Quyết định

**Chia mã theo module nghiệp vụ trước, phân tầng theo trách nhiệm bên trong mỗi module.** Giữ sáu module và các hướng gọi đã chốt ở ADR-002. Áp dụng Layered Architecture để phân công công việc, quy tắc phụ thuộc của Clean Architecture để bảo vệ nghiệp vụ và SOLID để review thiết kế.

### 1. Bốn tầng và hướng phụ thuộc

| Tầng | Trách nhiệm | Giới hạn |
| --- | --- | --- |
| Presentation | Đọc đầu vào, kiểm tra định dạng, lấy danh tính từ phiên đã xác thực, gọi ca sử dụng và chuyển kết quả thành phản hồi | Không tự quyết định quyền nghiệp vụ, ghi dữ liệu hoặc tin vai trò do client khai |
| Application | Kiểm tra quyền thực hiện ca sử dụng, điều phối module, xác định phạm vi giao dịch và hợp đồng cần dùng | Gọi Domain và các hợp đồng công khai. Không gắn ca sử dụng với HTTP, SQL, ORM hoặc driver cụ thể |
| Domain | Bảo vệ các điều kiện nghiệp vụ và chuyển trạng thái hợp lệ | Không phụ thuộc Presentation, Application, Infrastructure hay đối tượng kết nối |
| Infrastructure | Hiện thực hợp đồng lưu trữ và giao dịch, ánh xạ dữ liệu, bảo vệ thao tác ghi khi có cạnh tranh | Không tự quyết định chính sách nghiệp vụ hoặc tự commit giữa ca sử dụng |

```mermaid
flowchart LR
    P[Presentation] --> A[Application]
    A --> D[Domain]
    A --> C["Hợp đồng do Application định nghĩa"]
    I[Infrastructure] -->|hiện thực| C
    I -->|ánh xạ dữ liệu| D
```

Mũi tên chỉ hướng phụ thuộc trong mã. Khi chạy, Application có thể gọi bộ lưu trữ qua hợp đồng. Phần khởi tạo ứng dụng nối hợp đồng với lớp hiện thực bằng cách truyền dependency từ bên ngoài. Đây là cách áp dụng Dependency Inversion và Dependency Injection.

### 2. Đặt mã ở đâu

- Ca sử dụng thuộc rõ một module nằm trong Application của module đó. Ví dụ, AdjustInventory thuộc Inventory. CancelTicket thuộc Orders và gọi giao diện giải phóng hàng của Inventory.
- Ca sử dụng chung như CreateSKU và AddToCart nằm ở tầng Application chung. Chúng chỉ phối hợp qua các giao diện công khai của module. Mỗi module tự ghi dữ liệu của mình.
- Giữ các quy tắc theo nghiệp vụ trong module sở hữu chúng. Chỉ đưa thành phần dùng chung thật sự vào phần dùng chung, chẳng hạn hợp đồng giao dịch. Mỗi module giữ riêng repository và kiểu dữ liệu lưu trữ nội bộ.
- Dùng bốn tầng như ranh giới trách nhiệm. Chỉ tạo thư mục, class hoặc interface khi có chức năng tương ứng. Một ca đọc đơn giản có thể dùng hợp đồng đọc của module và trả dữ liệu đã chiếu theo nhu cầu.

Ví dụ bố trí minh họa cho một phần dự án. Tên tệp và cấu trúc vật lý có thể thay đổi theo ngôn ngữ.

```text
src/
  application/               CreateSKU, AddToCart
  modules/
    inventory/
      presentation/          bộ tiếp nhận điều chỉnh tồn
      application/           AdjustInventory, hợp đồng lưu trữ
      domain/                quy tắc số dư và điều chỉnh
      infrastructure/        lưu số dư và lịch sử
    orders/
      application/           CancelTicket
      domain/                quy tắc chuyển trạng thái
  shared/
    application/             hợp đồng giao dịch
    infrastructure/          bộ chạy giao dịch
  bootstrap/                 nối các thành phần khi khởi động
```

### 3. Giao dịch và cạnh tranh

Ca sử dụng xác định những thay đổi phải cùng thành công. Hạ tầng thực thi giao dịch. Các bước ghi cùng tham gia một giao dịch, lỗi trước commit phải được truyền ra để rollback. Chỉ báo thành công sau khi commit thành công. Nếu mất phản hồi sau commit, việc gửi lại phải tuân theo quy tắc của từng ca sử dụng.

| Ca sử dụng | Các thay đổi phải cùng thành công | Nếu một bước thất bại |
| --- | --- | --- |
| CreateSKU | Ghi biến thể, lịch sử mã và số dư kho ban đầu | Không để lại biến thể, mã hoặc số dư của lần tạo lỗi |
| CancelTicket | Chuyển phiếu Chờ của đúng chủ sang Đã hủy và giải phóng phần giữ | Không hủy phiếu mà vẫn giữ hàng hoặc giải phóng hai lần |
| AdjustInventory | Ghi tồn hiện có mới và lịch sử điều chỉnh kèm lý do | Giữ số dư trước thao tác, không ghi lịch sử điều chỉnh thành công |

Bảo vệ điều kiện nghiệp vụ ngay khi ghi. Ví dụ, nếu lượng giữ tăng trong lúc admin sửa tồn, hệ thống phải kiểm tra lại số dư mới nhất trước khi chấp nhận. Có thể dùng khóa hoặc ghi có điều kiện. Việc chọn kỹ thuật cụ thể thuộc thiết kế dữ liệu.

### 4. SOLID trong review

| Nguyên tắc | Phép kiểm tra trên NT Store |
| --- | --- |
| SRP | Đổi định dạng HTTP có buộc sửa quy tắc số dư không? |
| OCP | Có thể thêm một bộ tiếp nhận khác sử dụng lại AdjustInventory mà không chép quy tắc không? |
| LSP | Mọi bộ chạy giao dịch, kể cả bản giả dùng trong test, có giữ đúng cam kết trả lỗi và rollback không? |
| ISP | Reporting có thể chỉ phụ thuộc vào giao diện đọc phiếu hoàn tất không? |
| DIP | Ca sử dụng có thể chạy qua hợp đồng mà không nhập trực tiếp lớp SQL cụ thể không? |

## Hệ quả và kiểm chứng

So với gom mọi nghiệp vụ vào các thư mục kỹ thuật chung, cách chia theo module giúp xác định phạm vi thay đổi khi giao AI triển khai từng tính năng. Chi phí là phải duy trì hợp đồng, ánh xạ dữ liệu và kiểm tra hướng phụ thuộc. Tránh thêm lớp trung gian chỉ để chuyển tiếp lời gọi.

Khi review một tính năng, đối chiếu mã yêu cầu, module sở hữu, quyền thực hiện, phạm vi giao dịch và ca thử lỗi. Dùng unit test cho quy tắc và luồng điều phối. Dùng integration test với cơ sở dữ liệu dự án cho rollback, ghi đồng thời và ràng buộc dữ liệu. Kiểm tra đường đi qua giao diện với tài khoản đủ và thiếu quyền.

**Còn mở** — Ngôn ngữ, framework, hệ quản trị cơ sở dữ liệu, thư viện truy vấn, cơ chế đồng bộ và tên thư mục cụ thể. Xem lại ADR nếu một lựa chọn kỹ thuật làm thay đổi ranh giới module, hướng phụ thuộc hoặc khả năng dùng giao dịch chung.
