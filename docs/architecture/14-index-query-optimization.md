# Bài 8 · Index, B-tree và tối ưu truy vấn

**Tình huống** · Khách đã đăng nhập muốn xem 10 ticket mới nhất của mình. Xem [SRS 1.1](../requirements/05-srs.md), [thiết kế dữ liệu](13-database-design.md) và [bài thực hành](../labs/14-index-lab.py). Số lượng 10 là ví dụ học truy vấn. Bài này không thay đổi yêu cầu sản phẩm.

## 1. Vì sao chọn C?

```sql
SELECT *
FROM tickets
WHERE customer_id = 1024
ORDER BY created_at DESC
LIMIT 10;
```

Trong ứng dụng, Orders lấy mã khách từ phiên đã xác thực và truyền qua tham số. Số 1024 chỉ dùng làm dữ liệu mẫu.

[Schema SQLite](../labs/13-schema-lab.sql) đã có `CREATE INDEX by_customer_time ON tickets(customer_id,created_at)`. Index là cấu trúc phụ giúp tìm đến những dòng cần đọc. SQLite tổ chức index theo cây cân bằng (B-tree). Mỗi bước đi qua một nút, so sánh khóa để thu hẹp vùng tìm kiếm. Sau khi tìm thấy vị trí bắt đầu, bộ máy có thể đọc tuần tự các mục lân cận.

Với index ghép này, SQLite so sánh mã khách trước. Trong cùng mã khách, nó so sánh thời gian tạo. Khi cả hai trùng, mỗi mục vẫn có rowid để phân biệt. Bảng tickets khai báo `id INTEGER PRIMARY KEY`, nên id chính là rowid. Hình dưới minh họa thứ tự khóa, không mô tả cách chia trang vật lý.

```text
customer_id   created_at (UTC)      id
1023          2026-01-02 09:55      80
1024          2026-01-01 16:20      21
1024          2026-01-02 09:10      62   ← đọc thứ ba
1024          2026-01-02 09:40      75   ← đọc thứ hai
1024          2026-01-02 09:40      76   ← bắt đầu tại cuối nhóm 1024
1025          2026-01-02 10:05      88
```

Vì đã cố định khách 1024, SQLite có thể đọc ngược nhóm đó và dừng khi đủ 10 dòng hoặc hết nhóm. Không cần thêm một index DESC cho truy vấn này. Cột thời gian trong lab dùng chuỗi UTC cùng định dạng và độ chính xác để thứ tự chuỗi khớp thứ tự thời gian.

**Nếu hai phiếu trùng thời gian**, SQL ban đầu không quy định phiếu nào đứng trước. Đề xuất `ORDER BY created_at DESC, id DESC` để có thứ tự ổn định trên cùng dữ liệu. ID lớn hơn là quy ước phá hòa, không chứng minh thời điểm tạo chính xác hơn.

## 2. Đọc kế hoạch thực thi

Thêm `EXPLAIN QUERY PLAN` trước SELECT để xem cách SQLite dự kiến thực hiện truy vấn. Trong bài này, chú ý hai việc riêng biệt. SQLite tìm được nhóm của khách bằng cách nào? Sau khi tìm được, các dòng đã đúng thứ tự chưa?

| Phương án | Dấu hiệu trong kế hoạch thử | Công việc còn lại |
| --- | --- | --- |
| A · Quét bảng | SCAN tickets và USE TEMP B-TREE FOR ORDER BY | Xét toàn bảng, chọn 10 dòng mới nhất của khách bằng cấu trúc tạm |
| B · Chỉ customer_id | SEARCH với lab_customer và USE TEMP B-TREE FOR ORDER BY | Tìm đúng nhóm nhưng vẫn xét các phiếu của khách để xác định 10 phiếu mới nhất |
| C · customer_id, created_at | SEARCH với by_customer_time, không có bước sắp xếp tạm | Đọc từ cuối nhóm và dừng sớm. SELECT * cần lấy các cột còn thiếu từ bảng |

`LIMIT 10` giới hạn đầu ra. Việc có dừng đọc sớm được hay không phụ thuộc vào thứ tự truy cập. Kế hoạch mô tả cách đọc, không cho biết số mili giây thực tế. Với bảng nhỏ hoặc truy vấn lấy gần hết dữ liệu, quét bảng có thể là lựa chọn hợp lý.

## 3. Thực hành trên máy

Trong PowerShell tại thư mục NT Store, chạy `python .\docs\labs\14-index-lab.py`. Dùng Python có SQLite từ 3.37 để đọc schema STRICT. Script tạo database trong bộ nhớ, nạp 1.000 khách và 100.000 ticket giả, mỗi khách có 100 ticket. Chỉ tạo dữ liệu phục vụ SELECT, không mô phỏng kho hay giao dịch mua.

1. C chạy với schema gốc. Kiểm tra SQLite tự chọn by_customer_time. Thử thêm id vào ORDER BY rồi chỉ đọc id và created_at.
2. A dùng NOT INDEXED. B tạo một index đơn tạm trong database thử và dùng INDEXED BY. Hai lệnh này cô lập hai đường đọc để so sánh vì schema còn có khóa duy nhất theo khách và mã lần đặt. Không đưa chỉ thị ép kế hoạch vào ứng dụng.
3. Mỗi truy vấn chạy một lượt làm nóng và 21 lượt đo. Script in trung vị, kiểm tra cả ba kết quả giống nhau và xác nhận 10 ID từ 99025 đến 90025, cách nhau 1000. Cuối cùng, chèn thêm một phiếu trùng thời gian. Cặp ID mong đợi là 100001 rồi 99025.
4. So sánh bước sắp xếp trước khi so thời gian. Kết quả đo phụ thuộc máy, dữ liệu và phiên bản. Đây là thử nghiệm lịch sử cá nhân, không đo báo cáo NFR-06 hoặc tải production 10 triệu phiếu.

## 4. Khi nào nên thêm index?

- **Thứ tự cột** · Index ghép phục vụ tốt điều kiện theo cột đầu và thứ tự của cột kế tiếp trong nhóm. Đảo thành (created_at, customer_id) khiến các phiếu của một khách nằm xen với khách khác. Truy vấn của admin lấy phiếu mới nhất toàn shop cũng cần đánh giá riêng.
- **Covering index** · Với `SELECT id, created_at`, SQLite có thể lấy đủ dữ liệu ngay trong by_customer_time. Kế hoạch hiện USING COVERING INDEX. Nếu giao diện cần status, vẫn phải trả status. Đừng bỏ dữ liệu cần thiết để đạt một kế hoạch đẹp.
- **Chi phí ghi** · Mỗi index chiếm dung lượng và phải được duy trì khi chèn, xóa hoặc sửa khóa liên quan. Không thêm index đơn customer_id chỉ vì thấy WHERE customer_id. Đo lợi ích tăng thêm so với index ghép hiện có.
- **Ràng buộc nghiệp vụ** · Giữ UNIQUE(customer_id, request_key) theo [ADR-004](../adr/adr-004-transaction-concurrency-idempotency.md). Index lịch sử không ngăn hai lần gửi cùng mã tạo hai phiếu.

## 5. Tự kiểm tra

Admin cần 20 phiếu PENDING **cũ nhất trước** để xử lý theo thứ tự chờ.

```sql
SELECT id, customer_id, created_at
FROM tickets
WHERE status = 'PENDING'
ORDER BY created_at ASC, id ASC
LIMIT 20;
```

Schema có `by_status_time(status, closed_at)`. Cột closed_at của phiếu đang chờ có giá trị gì? Giữa (status), (status, closed_at) và (status, created_at), phương án nào hỗ trợ cả lọc lẫn thứ tự? Thử giải thích trước khi tạo thêm index. Khi đo bài này cần dữ liệu có cả phiếu chờ và phiếu đã kết thúc.

## Đọc thêm

SQLite giải thích cách tìm và sắp xếp qua [Query Planning, mục 3](https://www.sqlite.org/queryplanner.html#searching_and_sorting_at_the_same_time), cách nhận diện bước sắp xếp tạm qua [EXPLAIN QUERY PLAN](https://www.sqlite.org/eqp.html) và tác dụng của [INDEXED BY](https://www.sqlite.org/lang_indexedby.html).
