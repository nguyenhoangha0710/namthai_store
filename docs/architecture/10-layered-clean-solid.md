# Bài 3 · Layered Architecture, Clean Architecture và SOLID

[Quyết định module](../adr/adr-002-module-boundaries.md) · [Bài 2](09-module-boundaries.md) · [SRS 1.0](../requirements/05-srs.md) · [Ca nghiệm thu](../requirements/04-kiem-thu-nghiem-thu.md)

**Đã chốt [ADR-003](../adr/adr-003-to-chuc-ma-nguon.md)** — Tổ chức mã theo module nghiệp vụ và chia bốn tầng theo trách nhiệm. Bài này dùng CreateSKU, CancelTicket và AdjustInventory để minh họa. Các ví dụ là mã giả. Framework, cơ sở dữ liệu và tên thư mục cụ thể vẫn để mở.

## 1. Một lỗi để bắt đầu

Admin tạo biến thể giày trắng size 42 với mã G42 mới. Catalog đã ghi biến thể và mã. Inventory gặp lỗi khi khởi tạo kho. Giao diện hiện “Thất bại”. Admin thử lại thì nhận “Mã đã được sử dụng”.

Điều gì đã xảy ra? Nếu Catalog tự commit trước, một phần của lần tạo thất bại vẫn còn trong dữ liệu. Thông báo lỗi ở giao diện không thể tự hoàn tác lần ghi đó. BR-027 cấm tái sử dụng mã cũ, nên việc bỏ sót lịch sử mã còn khiến lần thử sau bị chặn.

[ADR-002](../adr/adr-002-module-boundaries.md) chốt CreateSKU phải điều phối một giao dịch chung. Bài này giải thích cách đặt quy tắc và cách thực hiện quyết định đó.

| Góc nhìn | Câu hỏi | Ví dụ |
| --- | --- | --- |
| Module Boundary | Ai sở hữu nghiệp vụ? | Catalog quản lý mã, Inventory quản lý số dư |
| Layered Architecture | Trong luồng này có những loại công việc nào? | Nhận yêu cầu, điều phối, áp dụng quy tắc, lưu dữ liệu |
| Clean Architecture | Mã nào được biết chi tiết của mã nào? | Quy tắc tồn kho vẫn dùng được khi đổi thư viện truy vấn |
| SOLID | Khi một yêu cầu thay đổi, có thể sửa và kiểm thử đúng nơi chịu trách nhiệm không? | Thêm cách nhập SKU từ tệp vẫn dùng lại CreateSKU |

## 2. Layered Architecture · Chia tầng theo trách nhiệm

Một module là một nhóm nghiệp vụ. Một tầng gom các công việc cùng loại. Trong NT Store có thể chia theo module trước rồi chia tầng bên trong khi cần. Một ca phối hợp như CreateSKU nằm ở tầng ứng dụng chung và gọi hai module qua hợp đồng công khai.

| Tầng | Công việc trong CreateSKU | Ví dụ lỗi cần tránh |
| --- | --- | --- |
| Presentation · Giao tiếp | Đọc dữ liệu nhập, kiểm tra hình dạng, lấy ngữ cảnh phiên đáng tin cậy, chuyển kết quả thành phản hồi | Tin trường vai trò admin do trình duyệt gửi |
| Application · Ca sử dụng | Kiểm tra quyền admin, xác định phạm vi giao dịch, gọi Catalog rồi Inventory bằng cùng định danh biến thể | Tự viết truy vấn cập nhật kho từ CreateSKU |
| Domain · Nghiệp vụ | Catalog bảo vệ lịch sử mã. Inventory tạo số dư ban đầu bằng 0 và giữ điều kiện 0 ≤ đang giữ ≤ hiện có | Buộc quy tắc tồn kho phải nhận đối tượng HTTP mới chạy được |
| Infrastructure · Hạ tầng | Hiện thực lưu dữ liệu, ràng buộc duy nhất của mã, giao dịch, commit và rollback | Mỗi repository tự commit khiến giao dịch bị tách đôi |

**Phân biệt quy tắc và cơ chế.** Quy tắc “mã đã dùng không được gán lại” thuộc Catalog. Domain có thể kiểm tra dựa trên thông tin lịch sử đã lấy. Một phép kiểm tra trước khi ghi vẫn có thể gặp hai yêu cầu đồng thời cùng thấy mã còn trống. Ràng buộc duy nhất bao phủ mã hiện tại và mã đã dùng ở nơi lưu trữ giúp bảo vệ quy tắc khi ghi. Hạ tầng chuyển lỗi xung đột đó thành kết quả mà ca sử dụng hiểu được.

### Luồng chạy của một lần tạo SKU

```mermaid
sequenceDiagram
    participant UI as Giao diện quản trị
    participant H as Bộ tiếp nhận
    participant U as CreateSKU
    participant T as Giao dịch chung
    participant C as Catalog
    participant I as Inventory
    UI->>H: Tạo G42
    H->>U: Người thao tác và dữ liệu hợp lệ về định dạng
    U->>U: Kiểm tra quyền admin
    Note over U: Thiếu quyền thì dừng trước khi ghi
    U->>T: Bắt đầu giao dịch
    U->>C: Tạo biến thể, đăng ký mã
    C-->>U: Định danh biến thể
    U->>I: Khởi tạo số dư 0 theo định danh
    alt Khởi tạo thành công
        I-->>U: Đã ghi trong giao dịch
        U->>T: Commit
        T-->>U: Thành công
        U-->>H: Trả định danh
    else Khởi tạo thất bại
        I-->>U: Lỗi
        U->>T: Rollback cả biến thể và mã
        U-->>H: Báo thất bại
    end
    H-->>UI: Hiển thị kết quả
```

Nếu Catalog từ chối mã cũ, dừng ngay tại bước đó, kết thúc giao dịch thất bại và không gọi Inventory. Số có thể bán tính bằng hiện có trừ đang giữ, nên khi khởi tạo cả ba số đều là 0. Muốn nhập 5 đôi, admin phải dùng ca điều chỉnh tồn có lý do (FR-19, AT-50).

## 3. Clean Architecture · Hướng phụ thuộc trong mã

**Quy tắc phụ thuộc** — Phần chứa chính sách nghiệp vụ có thể hoạt động mà không cần biết tên framework web, driver database hay thư viện ORM. Phần bên ngoài chuyển dữ liệu và hiện thực các thao tác kỹ thuật mà phần bên trong cần.

Ví dụ CreateSKU cần “chạy nhóm thao tác trong một giao dịch”. Tầng ứng dụng định nghĩa một hợp đồng nhỏ tên `TransactionRunner`. Lớp hạ tầng `SqlTransactionRunner` thực hiện hợp đồng đó bằng công nghệ được chọn sau. Phần khởi tạo ứng dụng nối chúng lại.

```mermaid
flowchart LR
    H["Presentation · Bộ tiếp nhận"] --> U["Application · CreateSKU"]
    U --> P["Application · TransactionRunner"]
    S["Infrastructure · SqlTransactionRunner"] -->|hiện thực| P
    U --> C["Catalog · hợp đồng tạo biến thể"]
    U --> I["Inventory · hợp đồng khởi tạo kho"]
```

Mũi tên trong hình biểu diễn sự phụ thuộc trong mã. Trong lúc chạy, CreateSKU vẫn yêu cầu đối tượng giao dịch thực thi công việc. Trong mã nguồn, CreateSKU chỉ biết `TransactionRunner`, còn lớp SQL phải tuân theo hợp đồng đó. Đây là **Dependency Inversion**. Việc truyền đối tượng đã tạo vào CreateSKU là **Dependency Injection**. Một bên là nguyên tắc thiết kế, bên kia là kỹ thuật cung cấp thành phần mà mã cần.

### Mã giả để review

```text
CreateSKU.execute(actor, input):
    requireAdmin(actor)
    return transaction.run(work):
        variantId = catalog.registerVariant(work, input)
        inventory.initializeZero(work, variantId)
        return variantId
```

Ở đây `work` biểu thị phạm vi giao dịch chung do tầng ứng dụng quy định. Hai module cùng tham gia qua cơ chế lưu trữ của hạ tầng. Domain không nhận đối tượng kết nối cơ sở dữ liệu. Hợp đồng `run` chỉ trả kết quả sau khi commit thành công. Một bước báo lỗi thì giao dịch thất bại, lỗi được truyền ra ngoài. Nếu một module dùng kết nối riêng rồi tự commit, đoạn mã trông đúng nhưng vẫn vi phạm ADR-002.

**Có cần tạo interface cho mọi class?** Hãy bắt đầu từ chỗ cần cô lập chi tiết kỹ thuật hoặc cần một hợp đồng ổn định giữa hai bên. Một phép tính đơn giản như `available = onHand − reserved` có thể là một hàm thuần trong Inventory.

## 4. SOLID · Năm câu hỏi khi review

| Nguyên tắc | Câu hỏi | Áp dụng vào NT Store |
| --- | --- | --- |
| **S · Single Responsibility** | Thành phần này thay đổi vì những lý do nào? | Bộ tiếp nhận thay đổi khi định dạng đầu vào đổi. Inventory thay đổi khi quy tắc số dư đổi. CreateSKU thay đổi khi quy trình tạo biến thể đổi |
| **O · Open/Closed** | Có thể mở rộng theo một hướng đã biết mà vẫn giữ nguyên phần ổn định không? | Giả sử sau này cho nhập từng SKU từ tệp. Thêm bộ đọc tệp và chuyển từng dòng thành đầu vào CreateSKU, dùng lại kiểm tra quyền và nghiệp vụ. Nhập tệp chỉ là ví dụ mở rộng |
| **L · Liskov Substitution** | Mọi cách hiện thực cùng hợp đồng có giữ lời hứa với bên gọi không? | Một bộ chạy giao dịch giả ghi luôn mã G42 dù bước kho lỗi không thể thay thế bộ chạy cam kết rollback. Cùng chữ ký hàm vẫn có thể sai hành vi |
| **I · Interface Segregation** | Bên gọi có phải phụ thuộc vào chức năng nó không dùng? | CreateSKU chỉ cần khả năng khởi tạo kho. Reporting chỉ cần đọc phiếu hoàn tất. Không cần cung cấp cho Reporting các thao tác xác nhận và hủy |
| **D · Dependency Inversion** | Chính sách cấp cao có bị buộc vào chi tiết cấp thấp không? | CreateSKU dùng hợp đồng giao dịch của ứng dụng. Bộ chạy SQL hiện thực hợp đồng ở bên ngoài |

**Phân biệt L và D** — D giúp CreateSKU có thể làm việc qua một hợp đồng. L yêu cầu mọi cách hiện thực hợp đồng đó phải giữ đúng cam kết. Một bộ chạy giả bỏ qua rollback có thể đúng cấu trúc phụ thuộc mà vẫn sai hành vi.

## 5. Chuyển thiết kế thành ca kiểm tra

| Phạm vi | Tình huống và kết quả cần quan sát | Căn cứ |
| --- | --- | --- |
| Unit · Domain | Khởi tạo tồn 0, giữ 0. Nếu đang giữ 2 mà giảm tồn còn 1 thì bị từ chối | BR-017, BR-026 |
| Unit · Application | Khách thường gọi CreateSKU thì dừng trước khi ghi. Khi Catalog từ chối mã cũ, không gọi Inventory | FR-22, FR-36 |
| Integration · Dữ liệu | Tạo SKU thành công có mã hiện hành và đúng một số dư 0. Thử dùng lại mã lịch sử phải bị chặn | AT-50, AT-52 |
| Integration · Giao dịch | Tạo mã hoàn toàn mới, gây lỗi ở bước khởi tạo kho. Kiểm tra bằng lần đọc độc lập rằng không còn biến thể, mã hay số dư của lần thất bại. Bỏ lỗi và thử lại cùng mã phải thành công | Ca bổ sung từ ADR-002 |
| Integration · Cạnh tranh | Hai admin cùng đăng ký một mã mới cho hai biến thể. Chỉ một lần thành công, không còn biến thể hoặc kho dở dang từ lần thua | Ca bổ sung từ BR-027 và ADR-002 |

Một unit test xác nhận thứ tự gọi hàm không chứng minh hai module thực sự cùng tham gia một transaction. Cần phép thử tích hợp có lỗi giữa chừng với cơ sở dữ liệu dự án. Các ca trên là thiết kế kiểm thử, chưa được chạy trên ứng dụng.

## 6. Bài tập · Review CancelTicket

Một bản nháp đặt toàn bộ logic vào bộ tiếp nhận yêu cầu.

```text
cancel(request):
    ticket = sql.findTicket(request.ticketId)
    if ticket.ownerId == request.body.customerId:
        sql.setStatus(ticket.id, "CANCELLED")
        sql.decreaseReserved(ticket.items)
    return success
```

1. Xác định rủi ro nếu khách tự nhập customerId, gửi lại lệnh hủy hoặc admin vừa xác nhận phiếu.
2. Chia trách nhiệm giữa Presentation, Application, Domain và Infrastructure. Chỉ rõ trách nhiệm của Orders và Inventory ở từng bước.
3. Giả sử ghi trạng thái thành công nhưng giải phóng hàng thất bại. Thiết kế ca kiểm tra cho tình huống đó và nêu nguyên tắc SOLID bị vi phạm nếu bộ chạy giao dịch giả vẫn trả thành công.

<details>
<summary>Gợi ý sau khi tự làm</summary>

Lấy danh tính từ phiên đã xác thực. Orders kiểm tra chủ sở hữu trước khi tiết lộ trạng thái và chỉ cho hủy phiếu Chờ. Ca sử dụng hủy của Orders bao trọn chuyển trạng thái có điều kiện và lời gọi Inventory giải phóng hàng trong một giao dịch. Hạ tầng bảo vệ thao tác ghi khi có cạnh tranh. Lần hủy lặp không trả kho thêm. Tham chiếu AT-12, AT-16, AT-17 và AT-48. Khi giải phóng hàng thất bại và không có yêu cầu khác, phiếu phải vẫn Chờ, số dư giữ nguyên. Bộ chạy giả nuốt lỗi và trả thành công vi phạm Liskov Substitution.

</details>

## 7. Review cuối bài · AdjustInventory (UC-07)

**Tình huống** — G42 có 10 đôi, đang giữ 4 nên còn 6 đôi có thể bán. Admin muốn xuất thủ công 7 đôi với lý do “Chuyển sang trưng bày”. Mức thay đổi là −7, tồn dự kiến còn 3. Mỗi dòng dưới đây bắt đầu độc lập từ cùng số dư ban đầu.

| Thao tác | Kết quả | Hiện có | Đang giữ | Có thể bán |
| --- | --- | ---: | ---: | ---: |
| Xuất 7 đôi | Từ chối vì 3 < 4 | 10 | 4 | 6 |
| Xuất 6 đôi, lý do hợp lệ | Chấp nhận vì bằng lượng đang giữ | 4 | 4 | 0 |
| Giảm đi 3, lý do hợp lệ | Chấp nhận, tồn mới bằng 7 | 7 | 4 | 3 |
| Xuất 3 đôi, ghi lịch sử thất bại | Hoàn tác toàn bộ | 10 | 4 | 6 |

**Câu 1 · Quy tắc.** BR-013 và BR-017 yêu cầu tồn hiện có ít nhất bằng lượng đang giữ. Lý do hợp lệ không cho phép phá vỡ điều kiện này. Không tự hủy phiếu của khách để giảm lượng giữ. Phiếu và doanh số không thay đổi khi điều chỉnh kho.

**Câu 2 · Chia tầng.** AdjustInventory nằm trong module Inventory theo [ADR-002](../adr/adr-002-module-boundaries.md).

| Tầng | Việc cần làm |
| --- | --- |
| Presentation | Đọc định danh biến thể, số lượng thay đổi có dấu và lý do. Lấy người thao tác từ phiên đã xác thực. Trả kết quả hoặc lỗi phù hợp |
| Application | Kiểm tra quyền admin. Trong một giao dịch, lấy số dư cần bảo vệ, gọi Domain, yêu cầu lưu số dư và biến động kèm lý do |
| Domain | Từ chối lý do rỗng hoặc chỉ có khoảng trắng. Kiểm tra tồn mới ≥ lượng giữ. Khi hợp lệ, giữ nguyên lượng đang giữ và tính số có thể bán |
| Infrastructure | Bảo vệ số dư trước cập nhật cạnh tranh, thực thi ghi tồn và lịch sử trong cùng giao dịch, commit hoặc rollback |

**Câu 3 · Lỗi giữa chừng.** Nếu ghi lịch sử thất bại, rollback lần ghi tồn và báo lỗi. Để thử được nhánh này, thử xuất 3 đôi để còn 7. Nếu xuất 7 đôi, Domain từ chối trước khi có bất kỳ lần ghi nào, nên chưa kiểm tra được rollback. Dùng một lần đọc độc lập để xác nhận số dư vẫn là 10 / 4 / 6 và không có bản ghi điều chỉnh thành công của lần lỗi.

**Câu 4 · Đổi hệ quản trị.** Nếu chuyển từ MySQL sang PostgreSQL, phần chịu tác động chính là Infrastructure, cấu hình khởi động, migration và kiểm thử tích hợp. Rà lại truy vấn, khóa, ràng buộc và hành vi giao dịch. Khi hợp đồng giữ nguyên, quy tắc Domain, ca sử dụng Application và giao diện Presentation có thể giữ nguyên. Đây là tình huống học tập. Dự án đã chọn [PostgreSQL](16-tech-stack.md).

**Đối chiếu kiểm thử** — AT-20 kiểm tra mức dưới lượng giữ, AT-29 kiểm tra cả trường hợp bằng lượng giữ, AT-33 kiểm tra lý do và quyền, AT-50 kiểm tra nhập tồn đầu kỳ. Trường hợp lỗi ghi lịch sử là ca tích hợp bổ sung theo ADR-003. Các ví dụ này chưa được chạy trên ứng dụng.
