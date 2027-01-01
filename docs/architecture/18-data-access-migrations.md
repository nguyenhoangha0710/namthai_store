# Truy cập PostgreSQL · ORM, Query Builder, Raw SQL và Migration

**Bài thực hành sau Authentication** · [ADR-006](../adr/adr-006-authentication-authorization.md) · [SQL chạy thử](../labs/18-session-migration-lab.sql) · [Thiết kế dữ liệu](13-database-design.md)

## 1. Phân biệt theo công việc

Ba cách đầu giúp chương trình đọc và ghi dữ liệu. Migration quản lý phiên bản cấu trúc và dữ liệu qua thời gian. Một ORM có thể cung cấp cả Query Builder và khả năng chạy SQL trực tiếp. Dự án chọn TypeORM theo [ADR-007](../adr/adr-007-typeorm.md). Bài này minh họa ORM, Query Builder và SQL trên cùng ví dụ.

| Công cụ | Mình viết gì? | Hợp với NT Store khi nào? | Cần kiểm tra |
| --- | --- | --- | --- |
| ORM (Object–Relational Mapping) | Entity ánh xạ bảng và thao tác repository | Đọc mẫu, SKU, tài khoản hoặc phiếu theo khóa | SQL thực tế, số lượt gọi, cột nhạy cảm và quan hệ tải thừa |
| Query Builder | Chuỗi lời gọi xây câu SQL và bind tham số | Kết hợp bộ lọc tên, môn, nhóm hàng, giá và phân trang | Điều kiện theo chủ, thứ tự cố định, không nối tên cột tùy ý từ client |
| Raw SQL | SQL trực tiếp với tham số | Giữ hàng có điều kiện, báo cáo tổng hợp hoặc khóa phiên khi xoay token | Ràng buộc, kiểu kết quả, số dòng ghi, SQL phụ thuộc PostgreSQL |
| Migration | Thay đổi có thứ tự, có lịch sử chạy | Thêm cột, ràng buộc, index hoặc bảng refresh_tokens | Dữ liệu cũ, thời gian khóa, khả năng quay lại và tương thích giữa hai phiên bản |

## 2. Cùng đọc một phiếu theo đúng chủ

Đầu vào là ticketId từ URL và customerId từ danh tính đã xác thực. Ví dụ giả định TicketEntity ánh xạ customerId sang customer_id. repo là repository TypeORM, client là kết nối node-postgres để học cú pháp SQL. Khi dùng TypeORM trong transaction, chạy SQL qua manager của transaction và nhận trực tiếp mảng hàng thay cho result.rows của pg. Chỉ lấy id và status. Không có dòng thì trả 404. Chỉ sau đó mới diễn giải trạng thái. Đây là đoạn đọc minh họa. Thao tác hủy còn cần kiểm tra điều kiện ngay lúc UPDATE theo [ADR-004](../adr/adr-004-transaction-concurrency-idempotency.md).

### ORM

```ts
const ticket = await repo.findOne({
  select: { id: true, status: true },
  where: { id: ticketId, customerId }
});
```

Kiểm tra hai ID hợp lệ trước khi gọi. Từ chối khi thiếu danh tính và cấu hình ORM báo lỗi nếu bỏ lọt null hoặc undefined ở điều kiện quan trọng. Luôn thử bằng tài khoản khác.

### Query Builder

```ts
const ticket = await repo.createQueryBuilder('t')
  .select(['t.id', 't.status'])
  .where('t.id = :ticketId', { ticketId })
  .andWhere('t.customerId = :customerId', { customerId })
  .getOne();
```

Có thể thêm nhánh lọc tùy chọn bằng andWhere. Gọi lại where có thể thay điều kiện ban đầu. Không để bộ lọc do trình duyệt gửi xóa giới hạn chủ sở hữu.

### Raw SQL

```ts
const { rows } = await client.query(
  'SELECT id, status FROM tickets WHERE id = $1 AND customer_id = $2',
  [ticketId, customerId]
);
const ticket = rows[0] ?? null;
```

Giá trị đi qua tham số. Với tên cột sắp xếp phải ánh xạ từ danh sách cho phép. Ba ví dụ khác nhau về cách diễn đạt. Hiệu năng phụ thuộc SQL và kế hoạch thực thi thực tế. Xem lại [bài Index](14-index-query-optimization.md).

## 3. Khi cần ghi có điều kiện

Hai khách muốn giữ đôi cuối. Ca sử dụng chỉ chấp nhận số lượng nguyên dương. Dùng SQL sau trong cùng transaction với tạo phiếu, ghi các dòng, lịch sử và xử lý giỏ.

```sql
UPDATE inventory
SET reserved = reserved + $1
WHERE sku_id = $2 AND on_hand - reserved >= $1
RETURNING sku_id, on_hand - reserved AS available;
```

Cần đúng một dòng trả về cho mỗi SKU. Nếu thiếu dòng thì rollback toàn bộ. Trong TypeORM, các repository và câu SQL cùng giao dịch phải dùng manager của transaction đó. Trong pg, mọi câu lệnh dùng cùng client. Không lấy kết nối tùy ý từ pool giữa chừng. Module Inventory sở hữu SQL kho. Application chỉ gọi hợp đồng tryReserve.

## 4. Migration từ quyết định đăng nhập

V001 có accounts và sessions. V002 cần sid để gắn access token với phiên, last_activity_at để kiểm tra admin nhàn rỗi, và bảng refresh_tokens lưu hash từng mã để nhận ra việc dùng lại. Một phiên có nhiều mã theo thời gian nhưng tối đa một mã chưa tiêu thụ.

```sql
CREATE UNIQUE INDEX one_unused_per_session
ON refresh_tokens(session_id)
WHERE consumed_at IS NULL;
```

Chỉ mục này giới hạn số dòng chưa dùng, chưa chứng minh token hợp lệ. Cần đối chiếu phiên, hạn, thu hồi và hash. Khi phát hiện replay, ghi thu hồi và commit trước khi trả lỗi. Nếu ném lỗi làm rollback thay đổi thu hồi thì mã cũ có thể vẫn truy cập được.

**Cách chạy bài lab** · Trong thư mục NT Store, kết nối đến một database PostgreSQL thử nghiệm đã có bằng psql. Ví dụ trên máy Windows có PostgreSQL 17, thay tên database và tài khoản tương ứng.

```powershell
& 'C:\Program Files\PostgreSQL\17\bin\psql.exe' -X -v ON_ERROR_STOP=1 -U ten_nguoi_dung -d ten_database_thu -f .\docs\labs\18-session-migration-lab.sql
```

File chỉ dùng bảng và hàm tạm trong một kết nối thử riêng. Kết quả đúng là PASS V002 với ba dòng cũ, sau đó PASS V001 restored. Các kiểm tra bao gồm hạn 7 ngày, 8 giờ, 30 phút, logout một phiên, ràng buộc một mã chưa dùng, xoay và phát hiện dùng lại. Dữ liệu hash là ký hiệu giả. Không có JWT thật. Đây là bài thực hành, không phải migration ứng dụng.

**Phân biệt rollback và migration ngược** · ROLLBACK TO SAVEPOINT hoàn tác V002 chưa commit. Sau khi migration đã commit ở production, cần migration sửa tiếp hoặc kế hoạch khôi phục đã kiểm chứng. Không xóa lịch sử token dùng rồi để quay về mã cũ. Nếu có phiên thật ở định dạng cũ, cần vô hiệu hóa an toàn và yêu cầu đăng nhập lại khi không thể chuyển đổi, không tự biến dữ liệu mẫu thành phiên hợp lệ.

## 5. Review đã duyệt · 1B, 2B, 3B, 4A

Dùng TypeORM với PostgreSQL trong Infrastructure, dùng repository cho truy vấn đơn giản, Query Builder cho lọc động, SQL tham số hóa khi cần kiểm soát chính xác câu ghi. Giữ một công cụ migration, tắt synchronize tự động trên database có dữ liệu. Review SQL sinh ra, chạy migration trên database trống và bản có dữ liệu mẫu trước khi đưa lên staging. Tách Domain Entity và Persistence Entity bằng mapper. Tránh N+1 bằng JOIN hoặc truy vấn theo nhóm, phân trang theo sản phẩm. Thêm cột bắt buộc theo từng bước để giữ dữ liệu cũ. Xem [ADR-007](../adr/adr-007-typeorm.md) và [bài Frontend Architecture](19-frontend-architecture-state.md). Khung API đã có, chưa tích hợp TypeORM hay chạy migration ứng dụng.

**Bài tập** · Chọn cách xử lý cho ba yêu cầu. Tìm một phiếu của chính khách. Tìm sản phẩm với bộ lọc thay đổi. Bảo đảm chỉ một lần dùng refresh token thành công khi hai yêu cầu đến cùng lúc. Sau đó giải thích vì sao thêm cột bắt buộc last_activity_at vào bảng đã có dữ liệu cần bước điền dữ liệu trước khi bật NOT NULL.

Tài liệu tham khảo · [TypeORM Repository](https://typeorm.io/docs/working-with-entity-manager/repository-api/) · [Query Builder](https://typeorm.io/docs/query-builder/select-query-builder/) · [Thiết lập migration](https://typeorm.io/docs/migrations/setup/) · [Truy vấn tham số hóa với pg](https://node-postgres.com/features/queries) · [Transaction trong pg](https://node-postgres.com/features/transactions).
