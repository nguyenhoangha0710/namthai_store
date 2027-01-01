# ADR-007 · TypeORM, ánh xạ dữ liệu và quản lý migration

**Trạng thái** · Chấp nhận (Accepted) · Kết quả review 1B, 2B, 3B, 4A  
**Căn cứ** · [ADR-002](adr-002-module-boundaries.md) · [ADR-003](adr-003-to-chuc-ma-nguon.md) · [ADR-004](adr-004-transaction-concurrency-idempotency.md) · [ADR-006](adr-006-authentication-authorization.md) · [Bài truy cập dữ liệu](../architecture/18-data-access-migrations.md)

## Bối cảnh

Backend NestJS gồm sáu module dùng chung PostgreSQL. Mỗi module sở hữu dữ liệu của mình. Một lần đặt có thể cần ghi phiếu, kho và giỏ cùng giao dịch. Việc thay công cụ lưu trữ cần giữ nguyên quy tắc nghiệp vụ, quyền theo tài khoản và hợp đồng HTTP.

## Quyết định

| Review | Quy ước triển khai |
| --- | --- |
| 1B · Tách entity | Domain giữ Ticket và các quy tắc. Infrastructure giữ TicketEntity kèm decorator TypeORM và TicketMapper. Application khai báo hợp đồng lưu trữ. Không trả TicketEntity qua API |
| 2B · Tránh N+1 | Cho phép JOIN hoặc đọc theo nhóm. Với danh sách một mẫu nhiều SKU, ưu tiên lấy trang theo mẫu rồi lấy các SKU của nhóm ID đó trong một truy vấn |
| 3B · Thay đổi cột bắt buộc | Thêm cột cho phép NULL, điền dữ liệu cũ theo quy tắc đã duyệt, xác minh rồi mới bật NOT NULL. Phải xử lý cả ghi mới trong lúc chuyển đổi |
| 4A · Công nghệ | TypeORM và driver pg ở Infrastructure. Repository cho thao tác đơn giản, Query Builder cho lọc động, SQL tham số hóa khi cần kiểm soát câu lệnh. Dùng TypeORM Migrations làm lịch sử thay đổi schema của ứng dụng |

### 1. Ranh giới và ánh xạ

```text
orders/
  domain/Ticket.ts
  application/CancelTicket.ts
  application/ports/TicketRepository.ts
  infrastructure/typeorm/TicketEntity.ts
  infrastructure/typeorm/TicketMapper.ts
  infrastructure/typeorm/TypeOrmTicketRepository.ts
```

- Domain và Application không import TypeORM, EntityManager hay kết nối PostgreSQL. Bộ ghép phụ thuộc của NestJS nối hợp đồng với adapter. Adapter hiện thực hợp đồng do phía nghiệp vụ xác định.
- Mapper khôi phục Ticket từ dữ liệu đã lưu mà không gọi lại luồng tạo mới, phát CREATED hoặc giữ hàng. Bảo toàn chủ phiếu, trạng thái, thời điểm và snapshot từng dòng. Khi ghi, chỉ cập nhật trường hợp lệ. Không ghi đè lịch sử bằng dữ liệu của Catalog.
- Truy vấn chỉ đọc có thể trả mô hình đọc riêng, ví dụ danh sách phiếu chỉ cần ID, trạng thái, thời gian và tổng. Không cần khởi tạo một Ticket hoàn chỉnh cho mọi dòng đọc.
- Việc đổi ORM vẫn đòi hỏi sửa adapter, mapper, cấu hình, cách chạy migration và kiểm thử tích hợp. Mục tiêu là giữ nguyên hành vi Domain và chữ ký hợp đồng khi ngữ nghĩa lưu trữ tương đương.

### 2. Truy vấn và giao dịch

- Danh mục phân trang theo productId ổn định. Áp dụng điều kiện tồn tại SKU phù hợp trước khi phân trang. Phép đếm tính theo sản phẩm riêng biệt. Lấy SKU và ảnh theo nhóm, ghép lại theo ID và giữ thứ tự trang. Nếu dùng JOIN, kiểm tra tình huống một mẫu có nhiều SKU và ảnh làm nhân dòng. Không phân trang trực tiếp trên dòng đã nhân.
- Truy vấn tài nguyên cá nhân luôn lọc theo chủ từ phiên. Kiểm tra ID trước khi gọi repository. Không để bộ lọc động ghi đè điều kiện chủ. Khi hủy, kiểm tra quyền trước trạng thái, ghi có điều kiện theo chủ và PENDING. Không dùng save một đối tượng cũ để phân xử tranh chấp.
- Application quyết định phạm vi giao dịch. Infrastructure sử dụng DataSource.transaction. Mọi repository, Query Builder và SQL trong callback phải được tạo từ **cùng EntityManager do callback cung cấp**. Không dùng repository toàn cục, pool riêng hay commit từng module. Duy trì biên module bằng cách truyền các cổng đã gắn với giao dịch, không chuyển manager vào Domain.
- Kiểm tra số dòng cập nhật của từng SKU. Thiếu hàng hoặc lỗi giữa chừng phải rollback toàn bộ lần đặt. Chỉ phát WebSocket sau commit. Trường hợp phát hiện refresh token bị dùng lại phải commit thu hồi phiên trước khi phản hồi 401 theo ADR-006.

### 3. Migration và dữ liệu đang hoạt động

1. Tắt `synchronize` khi dùng migrations. Sinh hoặc viết migration có phiên bản, duyệt SQL và đưa vào Git. Chạy migration theo bước phát hành có kiểm soát. Không chỉnh lịch sử đã áp dụng ở môi trường dùng chung.
2. Ví dụ sessions.last_activity_at. Thêm cột nullable, triển khai đường ghi điền giá trị mới, xử lý các phiên cũ theo chính sách. Không dùng thời điểm chạy migration để kéo dài phiên admin. Vô hiệu phiên cũ nếu không xác định được hiệu lực một cách an toàn.
3. Với bảng lớn, điền theo lô, theo dõi thời gian khóa. Bảo đảm phiên bản cũ không còn ghi NULL. Kiểm tra giá trị thiếu và sai trước khi đặt NOT NULL. Duyệt tính tương thích của phiên bản ứng dụng khi rollback. Down migration có thể làm mất dữ liệu.
4. Kiểm tra nâng cấp trên dữ liệu mẫu và khởi tạo từ database trống. [Lab SQL](../labs/18-session-migration-lab.sql) minh họa transaction với bảng tạm, chưa phải migration ứng dụng.

## Hệ quả, phương án khác và kiểm chứng

TypeORM cho phép học cả entity mapping, Query Builder và SQL trong cùng một cách quản lý giao dịch. Đổi lại, dự án phải duy trì mapper và kiểm soát truy vấn sinh ra. Prisma, Drizzle và pg trực tiếp vẫn là lựa chọn có thể xem xét nếu đo được giới hạn cụ thể. Chưa có số đo để kết luận công cụ nào nhanh nhất.

| Kiểm tra cần viết khi triển khai | Kết quả mong đợi |
| --- | --- |
| Unit test Domain và mapper | Domain chạy không cần database. Khôi phục rồi ánh xạ lại giữ nguyên snapshot, không phát sự kiện mới |
| Danh mục 1 mẫu rồi 20 mẫu, mỗi mẫu nhiều SKU và ảnh | Số lượt truy vấn không tăng theo từng mẫu. Đúng tổng, đúng kích thước trang, không thiếu hoặc lặp mẫu |
| AT-09, AT-17, AT-23, AT-46 | Dùng PostgreSQL thật, các lần gửi đồng thời dùng kết nối độc lập. Mỗi giao dịch dùng đúng một manager |
| AT-12, AT-77, AT-78 | Không lộ phiếu khách khác. Thu hồi phiên khi replay vẫn có hiệu lực sau khi trả 401 |
| Kiểm tra migration | Chạy từ trống và từ phiên bản trước, kiểm tra dữ liệu sau nâng cấp và kế hoạch phục hồi |

Tài liệu TypeORM · [Transactions](https://typeorm.io/docs/transactions/) · [Select Query Builder](https://typeorm.io/docs/query-builder/select-query-builder/) · [Migrations](https://typeorm.io/docs/migrations/setup/).
