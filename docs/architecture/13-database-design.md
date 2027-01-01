# Bài 6 · Database Design, ERD và Normalization

**Trạng thái · Bản thiết kế logic để review** — Căn cứ [SRS 1.1](../requirements/05-srs.md), [mô hình khái niệm](../requirements/03-mo-hinh-du-lieu.md), [bài 5](12-sequence-state-machine.md) và [quyền sở hữu dữ liệu](../adr/adr-002-module-boundaries.md). Hai lựa chọn cho bài 6 đã rõ. Mỗi mẫu có một loại chính trong cây danh mục. Mỗi mẫu có nhiều ảnh và từng ảnh có thể gắn riêng với một SKU của mẫu đó.

[ERD lõi](../assets/nt-store-erd.png) · [SQL tạo bảng thử](../labs/13-schema-lab.sql) · [SQL thực hành M1 và T1](../labs/13-demo-lab.sql) · [ADR-004 · Giao dịch và gửi lặp](../adr/adr-004-transaction-concurrency-idempotency.md)

## 1. Bắt đầu từ việc mình cần chứng minh

Khách A đặt 2 G41 giá 500.000 ₫/đôi và 1 K giá 20.000 ₫/cuộn. Điện thoại mất phản hồi, admin xác nhận rồi A gửi lại M1. Sau đó shop tra doanh số. Ta phải tìm được một phiếu T1 dù giỏ đã trống, đọc đúng giá cũ và giải thích vì sao kho G41 chỉ giảm hai đôi.

**Database Design** là quyết định những sự kiện cần lưu, cách nhận diện và liên kết chúng, các điều kiện luôn phải đúng và những truy vấn hệ thống cần phục vụ.

| Mức | Việc cần làm ở NT Store | Kết quả |
| --- | --- | --- |
| Khái niệm (conceptual) | Phân biệt sản phẩm, biến thể, giỏ, phiếu và kho | Mô hình nghiệp vụ ở tài liệu 03 |
| Logic (logical) | Chọn bảng, khóa, quan hệ, phụ thuộc và ràng buộc độc lập với công nghệ | ERD và từ điển 17 bảng cho PostgreSQL |
| Vật lý (physical) | Chọn hệ quản trị, kiểu lưu, chỉ mục, cơ chế ghi đồng thời và migration | Ứng dụng dùng [PostgreSQL](16-tech-stack.md). Hai file SQLite dùng cho bài thực hành |

**Quy tắc thực hành** — Trước khi thêm cột, hãy nói rõ một dòng trong bảng đại diện cho điều gì. Một dòng trong `tickets` là một phiếu. Một dòng trong `ticket_items` là một SKU được đặt theo giá đã chốt trên một phiếu, kể cả khi phiếu còn chờ.

## 2. Chuẩn hóa từ một bảng sai

Giả sử lập bảng tính chỉ dùng một dòng cho mỗi lần mua.

| Phiếu | Khách | Email hiện tại | Trạng thái | Hàng đã chọn |
| --- | --- | --- | --- | --- |
| T1 | A | a@example.test | COMPLETED | G41 × 2 giá 500.000, K × 1 giá 20.000 |

Muốn tính tổng số cuộn K đã bán, hệ thống phải tách chuỗi. Nếu tách thành các cột SKU1, SKU2, SKU3 thì dòng hàng thứ tư lại đòi thêm cột. Với nghiệp vụ này, SKU, số lượng và giá là các giá trị cần truy vấn riêng.

### 1NF · Mỗi ô chứa một giá trị theo miền đã chọn

Tách thành các dòng. Trong ví dụ mỗi SKU chỉ xuất hiện một lần trên một phiếu, nên khóa ứng viên của bảng phẳng là cặp (phiếu, SKU ổn định).

| Phiếu | Khách | Email hiện tại | Trạng thái | SKU ID | Mã lúc đặt | Số lượng | Đơn giá chốt |
| --- | --- | --- | --- | ---: | --- | ---: | ---: |
| T1 | A | a@example.test | COMPLETED | 41 | G41 | 2 | 500000 |
| T1 | A | a@example.test | COMPLETED | 70 | K | 1 | 20000 |

Giờ có thể cộng số lượng nhưng trạng thái T1 bị lặp. Nếu chỉ đổi một dòng, cùng một ticket có thể vừa chờ vừa hoàn tất.

### 2NF · Loại phụ thuộc vào một phần khóa

Viết `X → Y` khi biết X thì xác định được duy nhất Y theo nghiệp vụ. Xét mọi khóa ứng viên. Một thuộc tính ngoài khóa phải phụ thuộc vào toàn bộ khóa, không chỉ một phần.

- `ticket_id → khách, trạng thái, thời điểm tạo`. Chỉ cần biết T1, chưa cần SKU. Tách thông tin chung sang phần đầu phiếu.
- `(ticket_id, sku_id) → qty, unit_price_vnd`. Hai thuộc tính này thuộc dòng hàng. G41 được bán nhiều lần với số lượng và đơn giá có thể khác nhau.
- Tạo khóa tự tăng cho từng dòng vẫn phải bảo vệ cặp (phiếu, SKU) nếu đó là quy tắc duy nhất của nghiệp vụ.

### 3NF · Loại phụ thuộc bắc cầu không phù hợp

Nếu phiếu lưu cả mã khách và email hiện tại thì `ticket_id → customer_id → email_key`. Đổi email có thể phải sửa hàng trăm phiếu. Giữ email hiện tại trong `accounts` và từ `tickets.customer_id` tham chiếu trực tiếp `accounts.id`.

Định nghĩa đầy đủ của 3NF xét mỗi phụ thuộc không tầm thường X → A. X phải là siêu khóa hoặc A thuộc ít nhất một khóa ứng viên. Trong bài này, ta dùng câu hỏi “điều gì thực sự xác định giá trị này?” để phát hiện chỗ cần tách. Xem [chương chuẩn hóa của Database Design, 2nd Edition](https://opentextbc.ca/dbdesign01/chapter/chapter-12-normalization/).

### Tại sao vẫn lưu giá trên ticket?

`skus.price_vnd` là giá bán hiện hành. `expectedPrice` là giá của dòng khách đã đồng ý trên giao diện, chỉ truyền trong yêu cầu. `ticket_items.unit_price_vnd` là giá chốt thành công. Nếu G41 đổi từ 500.000 lên 550.000 ₫ sau lúc đặt, T1 vẫn ghi 500.000 ₫. Theo BR-023, dòng phiếu lưu tên, mã, màu, size nếu có, số lượng, đơn giá và bỏ ảnh. Bản chụp và số dư kho hiện hành là lựa chọn lưu dữ liệu có chủ đích. Không khẳng định mọi bảng đã được chứng minh đạt 3NF tuyệt đối.

## 3. Đọc ERD từ một dòng dữ liệu

ERD (Entity Relationship Diagram) mô tả thực thể và quan hệ. Khóa chính (PK) nhận diện một dòng. Khóa ngoại (FK) liên kết tới một khóa hợp lệ. Ràng buộc duy nhất (UQ) bảo vệ một giá trị hoặc tổ hợp không trùng. CHECK kiểm tra điều kiện trên dữ liệu. Khóa ghép gồm nhiều cột được xét cùng nhau.

![ERD lõi của NT Store từ sản phẩm, SKU và kho đến M1, T1, dòng hàng và các biến động](../assets/nt-store-erd.png)

Đọc số sát một đầu để biết một bản ghi phía đối diện có thể gắn với bao nhiêu dòng ở đầu đó.

- **1–1** — Mỗi SKU phải có một dòng tồn vì bản đầu chỉ có một kho. Dùng `inventory.sku_id` làm cả PK và FK. Khóa đảm bảo tối đa một dòng. Ca CreateSKU tạo đủ dòng kho trong cùng giao dịch để đảm bảo tối thiểu một.
- **1–N** — Một mẫu đã mở bán có thể có nhiều SKU. Bản nháp có thể chưa có SKU. Một ticket phải chứa ít nhất một dòng hàng và có thể có nhiều dòng.
- **N–N** — Một mẫu dùng cho nhiều môn và một môn gồm nhiều mẫu. Tách thành hai quan hệ 1–N qua `product_sports`. Mỗi cặp mã sản phẩm và mã môn xuất hiện tối đa một lần.
- **1–0..N** — Một khách có thể có nhiều ticket. Mỗi ticket thuộc đúng một khách. Cặp `(customer_id, request_key)` là khóa duy nhất thứ hai, nhận diện một lần mua thành công kể cả khi gửi lại từ thiết bị khác.

### ERD PostgreSQL · 17 bảng

Hai file SQLite và ảnh ERD lõi minh họa mốc 16 bảng trước [ADR-006](../adr/adr-006-authentication-authorization.md). Đề xuất thêm refresh_tokens để lưu dấu xoay token cho PostgreSQL. Không sửa bài SQLite lịch sử. [Bài 18](18-data-access-migrations.md) thử thay đổi trong giao dịch tạm.

Ký hiệu Mermaid ở đầu quan hệ gồm `||` đúng một, `o|` không hoặc một, `o{` không hoặc nhiều, `|{` ít nhất một. Đường liền biểu thị quan hệ tham gia định danh, đường đứt biểu thị quan hệ không tham gia khóa chính. Một số ràng buộc tối thiểu và điều kiện theo vai trò do ca sử dụng bảo vệ. Xem [cú pháp ERD Mermaid](https://mermaid.js.org/syntax/entityRelationshipDiagram.html).

```mermaid
erDiagram
    accounts ||..o{ sessions : opens
    sessions ||..o{ refresh_tokens : rotates
    categories |o..o{ categories : parent_of
    categories ||..o{ products : classifies
    products ||--o{ product_sports : supports
    sports ||--o{ product_sports : includes
    products ||..o{ product_images : owns
    products ||..o{ skus : offers
    skus |o..o{ product_images : specifies
    skus |o..|{ sku_codes : has_history
    skus ||--|| inventory : tracks
    accounts ||--o| carts : owns
    carts ||--o{ cart_items : contains
    skus ||--o{ cart_items : selected
    accounts ||..o{ tickets : places
    tickets ||--|{ ticket_items : contains
    skus ||--o{ ticket_items : sold_as
    tickets ||..|{ ticket_events : records
    accounts ||..o{ ticket_events : acts
    inventory ||..o{ stock_events : changes
    accounts ||..o{ stock_events : triggers
    ticket_items |o..o{ stock_events : relates
```

**Truy vết T1** — Từ phiên lấy tài khoản A, tìm trực tiếp `tickets` theo `(A, M1)`. Đọc nguồn mua và các dòng ticket_items. Trả đúng T1 ngay cả khi giỏ trống hoặc giá hiện tại đã đổi. Không có bản ghi cho lần mua bỏ dở.

## 4. Từ điển dữ liệu đề xuất

Dùng tên giống [schema thực hành](../labs/13-schema-lab.sql). Các bảng có id dùng khóa nội bộ ổn định. Các bảng dòng có khóa ghép như mô tả. Giá trong lab là số nguyên VND. Mốc thời gian dùng cùng định dạng UTC, báo cáo lọc theo ngày Việt Nam.

| Module | Bảng | Một dòng đại diện cho | Khóa và điều kiện quan trọng |
| --- | --- | --- | --- |
| Identity | accounts | Một tài khoản khách hoặc admin | PK id, email_key duy nhất, password_hash, đúng một role. Lưu email đã trim, email_key viết thường toàn bộ, giữ dấu chấm và +tag |
| Identity | sessions | Một phiên của tài khoản | PK id, FK account_id, thời điểm tạo, hết hạn và thu hồi. Đăng xuất chặn phiên cũ, không xóa giỏ. Thêm sid duy nhất cho JWT và last_activity_at cho admin. ID nội bộ không dùng làm cookie |
| Identity | refresh_tokens | Một lần cấp refresh token thuộc một phiên | PK id, FK session_id, token_hash duy nhất, issued_at, consumed_at. Chỉ một mã chưa tiêu thụ mỗi phiên. Tra cả trạng thái phiên để vô hiệu ngay sau logout. Không lưu token thô |
| Catalog | categories | Một loại hàng trong cây | PK id, parent_id trỏ đến loại cha hoặc NULL ở gốc. Chặn tự làm cha và kiểm tra chu trình nhiều cấp khi đổi nhánh |
| Catalog | sports | Một môn thể thao | PK id, tên duy nhất trong lab |
| Catalog | products | Một mẫu hàng | PK id, FK category_id bắt buộc, tên, mô tả và trạng thái. Một loại chính, ví dụ Giày → Giày đá bóng |
| Catalog | product_sports | Một mẫu dùng cho một môn | PK (product_id, sport_id), cả hai là FK |
| Catalog | skus | Một biến thể bán được | PK id, FK product_id, color, size_label, price_vnd, status. Dùng chữ cho size 42 và M. Không lặp tổ hợp trong cùng mẫu, kể cả khi thiếu size hoặc màu |
| Catalog | product_images | Một ảnh của mẫu, có thể dành cho một SKU | PK id, FK product_id, sku_id tùy chọn. FK ghép (product_id, sku_id) buộc đúng mẫu. Vị trí duy nhất trong mẫu |
| Catalog | sku_codes | Một mã đã cấp | PK code, FK sku_id, valid_from, valid_to. Tối đa một mã đang hiệu lực cho mỗi SKU. Mã cũ không được dùng lại |
| Cart | carts | Giỏ lưu theo tài khoản khách | PK và FK customer_id. Khởi tạo khi cần, mỗi khách tối đa một giỏ |
| Cart | cart_items | Số lượng hiện tại của một SKU trong giỏ | PK (customer_id, sku_id), qty nguyên dương, added_at để giữ thứ tự thêm. Cộng dồn cùng SKU, không giữ kho |
| Orders | tickets | Một phiếu đã tạo | PK id, FK customer_id → accounts.id, request_key, purchase_source (CART hoặc BUY_NOW), UQ (customer_id, request_key), status, created_at, closed_at. Chỉ đóng khi kết thúc |
| Orders | ticket_items | Một biến thể và bản chụp trên phiếu | PK (ticket_id, sku_id), qty, unit_price_vnd, name_at_sale, code_at_sale, color_at_sale, size_at_sale |
| Orders | ticket_events | Một sự kiện tạo hoặc xử lý phiếu | PK id, FK ticket_id và actor_id, kind, occurred_at, reason. Từ chối bắt buộc có lý do |
| Inventory | inventory | Số dư của một SKU | PK và FK sku_id, on_hand và reserved. Khởi tạo 0, luôn giữ 0 ≤ reserved ≤ on_hand |
| Inventory | stock_events | Một biến động của một SKU | PK id, FK sku_id, actor_id, loại, biến động tồn và giữ, thời điểm, lý do. Với phiếu, FK ghép (ticket_id, sku_id) trỏ đúng dòng |

**Reporting** dùng giao diện đọc của Orders theo ADR-001 và ADR-002. Chưa cần bảng doanh số, bảng tổng số lượng hay cột available. Tổng hợp theo ngày xác nhận của phiếu COMPLETED, đếm mã phiếu riêng biệt và cộng từng dòng theo giá lúc đặt. Khóa ngoại phục vụ toàn vẹn dữ liệu. Chúng không cấp quyền ghi xuyên module.

### Ba quyết định dễ bỏ sót

1. **Mã SKU có thể sửa.** Giỏ, phiếu và kho tham chiếu sku_id. Đổi G41 thành NT41 bằng cách kết thúc hiệu lực mã cũ và cấp mã mới trong cùng giao dịch. Phiếu cũ vẫn hiện G41. Với bản nháp thực sự chưa được tham chiếu, đóng mã, gỡ dữ liệu nội bộ rồi mới xóa. Lab để sku_id của mã đã đóng thành NULL nếu biến thể nháp bị xóa để tiếp tục chặn tái sử dụng mã. Phải bảo vệ quy tắc không đưa hàng đã mở bán về nháp để xóa.
2. **Ảnh có hai phạm vi.** Ảnh của mẫu 10 với sku_id rỗng dùng chung. Ảnh (10, 41) chỉ gắn SKU 41 của mẫu 10. Cặp (10, 70) bị chặn vì SKU 70 thuộc mẫu 20. Đề xuất hiển thị ảnh riêng trước, sau đó đến ảnh chung theo position. Không lưu ảnh trên ticket.
3. **Hai luồng mua dùng một cấu trúc.** Web giữ checkbox, phần chọn, giá đã đồng ý và mã yêu cầu trong bộ nhớ. Không lưu bản nháp trước xác nhận. Khi đặt, máy chủ lấy danh tính từ phiên, so giá, kiểm tra SKU và giữ đủ hàng. BUY_NOW chỉ nhận một SKU và bỏ qua giỏ. CART chỉ trừ giỏ của mình theo max(0, lượng hiện tại − lượng mua) trong giao dịch tạo phiếu. Không bắt buộc dòng còn hiện diện (QD-22).

## 5. Ràng buộc nào do database bảo vệ?

| Tình huống | Database hỗ trợ | Phần ca sử dụng vẫn phải làm |
| --- | --- | --- |
| Cùng M1 gửi hai lần | UNIQUE(customer_id, request_key) trực tiếp trên tickets, dùng chung cho cả hai nguồn | Xác thực khách. So nguồn và nội dung với phiếu trước khi đọc giá hay giỏ mới. Trùng thì trả T1, khác thì báo xung đột (AT-44, AT-46, AT-71) |
| Hai khách tranh G42 | CHECK số dư và thao tác ghi có điều kiện | Kiểm tra số dòng cập nhật, rollback toàn bộ nếu bất kỳ SKU thiếu. Thử đồng thời trên hệ quản trị đích (AT-08, AT-09, AT-23) |
| Điều chỉnh kho | CHECK số dư, lý do của biến động | Kiểm tra quyền admin và lưu lý do cùng số dư trong một giao dịch (AT-20, AT-29, AT-33) |
| Hủy đua với xác nhận | Giới hạn trạng thái, chặn cập nhật phiếu đã đóng, mỗi dòng chỉ có một lần xuất hoặc trả giữ | Kiểm tra quyền và trạng thái khi ghi, chuyển phiếu và kho cùng nhau. Không tiết lộ phiếu khách khác (AT-12, AT-17, AT-48) |
| Thêm hàng, mở bán, đổi mã | FK và UQ kiểm tra liên kết và trùng lặp | Chủ giỏ đúng vai trò, lựa chọn không rỗng, mỗi SKU có đủ một mã hiện hành và một dòng kho. Mã phải được chụp đúng thời điểm, kiểm tra trạng thái bán (AT-50 đến AT-53) |

Các ràng buộc lab minh họa một phần quy tắc. Cần thêm kiểm tra của ứng dụng để bảo đảm mọi dòng phiếu phản ánh đúng lần mua, không sửa hoặc thêm dòng sau khi lập phiếu, số dư khớp sổ biến động và tổng giữ khớp các phiếu chờ. Không coi việc tạo bảng thành công là bằng chứng hệ thống đã đáp ứng SRS.

## 6. Thực hành trong bộ nhớ

Hai file SQL dùng SQLite 3.37 trở lên làm mô hình thử. Không chạy trong database đang có dữ liệu. Nếu có SQLite CLI, mở một phiên mới ở thư mục `docs/labs` bằng `sqlite3 :memory:` rồi nhập theo thứ tự sau.

```text
.headers on
.mode column
.bail on
.read 13-schema-lab.sql
.read 13-demo-lab.sql
```

Nếu máy có Python kèm SQLite, có thể chạy ngay trong PowerShell tại thư mục `docs/labs` bằng đoạn dưới đây. Dữ liệu chỉ tồn tại trong tiến trình này.

```powershell
@'
import sqlite3
from pathlib import Path
db = sqlite3.connect(":memory:")
for name in ("13-schema-lab.sql", "13-demo-lab.sql"):
    db.executescript(Path(name).read_text(encoding="utf-8"))
print(db.execute("SELECT sku_id, on_hand, reserved FROM inventory ORDER BY sku_id").fetchall())
print(db.execute("""SELECT count(DISTINCT t.id),sum(i.qty),sum(i.qty*i.unit_price_vnd)
    FROM tickets t JOIN ticket_items i ON i.ticket_id=t.id
    WHERE t.status='COMPLETED'""").fetchone())
'@ | python -
```

**Đọc kết quả** — Trong dữ liệu mẫu, id 1 là T1. Trước nửa đêm Việt Nam, A đặt M1 gồm 2 G41 và 1 K. Sau đó đổi mã G41 thành NT41 và tăng giá lên 550.000 ₫. Admin xác nhận lúc 00:01 ngày 2 tháng 1. Báo cáo ngày 2 phải trả **1 phiếu, 3 đơn vị, 1.020.000 ₫**. G41 còn 3, G42 còn 1 và K còn 7, cả ba giữ 0. COUNT(*) trên phép nối phiếu và dòng sẽ trả 2, vì vậy cần COUNT(DISTINCT t.id).

**Tự kiểm tra** — Nếu A đặt thêm lần mới với khóa M2, điều gì cho phép tạo phiếu thứ hai cùng sản phẩm? Giỏ trống có chặn Mua ngay không? Thử đối soát lượng đang giữ với số lượng trên các phiếu PENDING.

<details>
<summary>Đáp án và truy vấn đối soát</summary>

A và M2 tạo thành cặp khóa mới. Đơn BUY_NOW không cần giỏ. Đơn CART xuất phát từ ít nhất một dòng được chọn trên frontend, có thể gửi sau khi thiết bị khác xóa dòng. Khi số liệu khớp, truy vấn dưới trả 0 dòng.

```sql
WITH pending AS (
  SELECT i.sku_id, SUM(i.qty) AS units
  FROM ticket_items i JOIN tickets t ON t.id=i.ticket_id
  WHERE t.status='PENDING'
  GROUP BY i.sku_id
)
SELECT s.sku_id, s.reserved, COALESCE(p.units,0) AS expected
FROM inventory s LEFT JOIN pending p ON p.sku_id=s.sku_id
WHERE s.reserved <> COALESCE(p.units,0);
```

</details>

**Phạm vi bài lab** — Dữ liệu giả và các giao dịch mẫu cố định minh họa đường đi thành công. Số lượng cập nhật, quyền, nhánh lỗi, cạnh tranh và phục hồi cần được hiện thực trong các ca sử dụng. Đã chọn PostgreSQL cho ứng dụng. Cần viết migration riêng rồi chạy lại các ca cạnh tranh và rollback trên PostgreSQL.

## 7. Đọc thiết kế 1.1 và chuyển đổi dữ liệu

- Hai bảng đặt tạm đã được bỏ. WebSocket, checkbox và giá do người dùng vừa xem không yêu cầu bảng mới. Các thay đổi giá và số dư chỉ phát sau commit. Khi đăng ký lại, lấy ảnh chụp hiện hành cho các SKU đang xem. Xem [thiết kế truyền dữ liệu](08-system-design.md).
- Trong lab, một ràng buộc giới hạn nguồn mua, một trigger chặn tài khoản admin tạo phiếu, một trigger khác chặn dòng SKU thứ hai của BUY_NOW. Ca sử dụng vẫn phải bảo đảm phiếu có ít nhất một dòng, kiểm tra quyền, giá và số dòng thực sự được giữ trước khi commit.
- Bài demo tạo đơn CART của A trước. Trong một SAVEPOINT riêng, A Mua ngay G42 đã có trong giỏ và B Mua ngay K khi chưa có giỏ. Kiểm tra giỏ A còn 1 G42, B không phát sinh giỏ, khóa M1 của B không đụng M1 của A. Cuối ví dụ hoàn tác phần minh họa này để số liệu T1 không thay đổi.
- Hai file SQL là bài thực hành trên database trống. Nếu đã có dữ liệu phiên bản cũ, cần sao lưu, chuyển chủ và mã yêu cầu từ lần đặt cũ sang từng phiếu, gán nguồn CART cho phiếu cũ, kiểm tra khóa, số dòng, số dư và báo cáo trước khi loại bỏ cấu trúc cũ. Không dùng script khởi tạo thay migration.
