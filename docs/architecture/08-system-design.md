# 08 · System Design cho NT Store

[Đặc tả SRS 1.1](../requirements/05-srs.md) · [Mô hình nghiệp vụ](../requirements/03-mo-hinh-du-lieu.md) · [Ca nghiệm thu](../requirements/04-kiem-thu-nghiem-thu.md) · [Quyết định kiến trúc ADR-001](../adr/adr-001-kien-truc.md)

## 1. Từ yêu cầu đến thiết kế

**System Design** là quá trình xác định cách các phần của hệ thống phối hợp để đáp ứng yêu cầu. Ta xem xét người dùng, giao diện, xử lý nghiệp vụ, dữ liệu, giao tiếp, vận hành và chuyện gì xảy ra khi một phần thất bại.

**Software Architecture** mô tả cấu trúc nền tảng của phần mềm, quan hệ giữa các phần và những quyết định có ảnh hưởng rộng. Với NT Store, ví dụ điển hình là ranh giới giữa giỏ và kho, quyền thay đổi dữ liệu và khả năng dùng chung một giao dịch. Kiến trúc là một phần quan trọng trong thiết kế hệ thống. Ranh giới hai khái niệm có thể chồng lấn.

| Góc nhìn | Câu hỏi về đôi G42 cuối cùng | Câu trả lời cho NT Store |
| --- | --- | --- |
| Yêu cầu | Kết quả nào mới đúng? | Hai khách cùng đặt thì chỉ một phiếu được tạo, giữ đúng một đôi (NFR-02) |
| Kiến trúc | Những phần nào phải phối hợp? | Đặt hàng điều phối, Kho quyết định có giữ được hàng, Giỏ cập nhật phần còn lại. Cả ba cùng tham gia một giao dịch dữ liệu |
| Thiết kế chi tiết | Làm sao hai khách cùng thấy còn một đôi mà chỉ một người giữ được? | Kiểm tra và tăng lượng giữ trong cùng một thao tác ghi có điều kiện. Nếu không giữ đủ thì hoàn tác toàn bộ lần đặt |
| Kiểm chứng | Bằng chứng nào đủ theo SRS? | AT-09 dùng hai khách độc lập, khôi phục một đôi trước mỗi lượt và lặp 20 lần. Mỗi lượt phải có đúng một phiếu chờ, doanh số bằng 0 |

**Cách học** — Chọn một ca có thể gây sai dữ liệu. Xác định điều luôn phải đúng, tìm các phần phải thay đổi cùng nhau, so sánh giải pháp rồi thiết kế phép thử có khả năng phát hiện sai sót.

## 2. Những yêu cầu chi phối kiến trúc

| Bằng chứng từ SRS | Điều dễ sai | Hệ quả thiết kế |
| --- | --- | --- |
| BR-013, NFR-02, AT-09 | Hai khách cùng đọc một số dư cũ | Kho là nơi duy nhất ghi số dư. Phải bảo vệ điều kiện `0 ≤ đang giữ ≤ hiện có` ngay lúc ghi |
| BR-024, NFR-03, AT-44 đến AT-46 | Mất phản hồi khiến khách bấm lại | Mỗi lần mua có định danh riêng gắn với khách. Tra kết quả trước khi xét giỏ mới |
| NFR-04, AT-23 | Tạo phiếu nhiều dòng nhưng chỉ giữ được dòng đầu | Một giao dịch bao trọn phiếu, các dòng hàng, phần giữ và thay đổi giỏ. Xác nhận cũng có giao dịch riêng |
| BR-025, AT-17, AT-47, AT-48 | Admin xác nhận đúng lúc khách hủy | Chỉ cho phép chuyển từ trạng thái Chờ. Thao tác hợp lệ ghi thành công trước thắng |
| BR-023, BR-027, AT-51, AT-52 | Đổi mã làm mất liên kết hoặc sửa lịch sử bán | Giỏ và kho dùng định danh biến thể ổn định. Ticket giữ bản chụp tại thời điểm mua |
| BR-029, AT-54 đến AT-57 | Giỏ đổi giữa hai thiết bị | Tách lựa chọn lúc bắt đầu đặt khỏi giỏ mới nhất. Tính tiền theo lựa chọn, trừ giỏ theo số dư mới nhất |
| NFR-05, AT-12, AT-22, AT-26 | Phiên cũ hoặc người khác truy cập dữ liệu riêng | Kiểm tra phiên, vai trò và chủ sở hữu ở phía máy chủ cho từng thao tác |
| FR-20, FR-21, NFR-06, AT-32, AT-60 | Đếm nhầm phiếu hoặc sai ngày | Báo cáo đọc phiếu hoàn tất theo ngày xác nhận tại Việt Nam. Đo với dữ liệu thử trước khi thêm bộ nhớ đệm |
| NFR-01, AT-24 | Không thể đặt hàng bằng bàn phím hoặc màn hình nhỏ | Kiểm tra toàn luồng ở 360 px, 1280 px và bằng bàn phím |

**Phạm vi** — Một kho, mua mô phỏng, không có thanh toán, vận chuyển hoặc kho thật. SRS chưa đặt ngưỡng tải đồng thời, thời gian hoạt động hay yêu cầu triển khai từng nghiệp vụ độc lập. 1.000 phiếu ở AT-32 là dữ liệu đo báo cáo, không suy ra được số người mua đồng thời.

## 3. Kiến trúc đã chọn và sơ đồ đề xuất

**Modular Monolith** nghĩa là các module nghiệp vụ nằm trong cùng một ứng dụng phía máy chủ và được phát hành cùng nhau. Hai sơ đồ đã duyệt trong [bài 4 · C4 Model](11-c4-model.md) thể hiện hai khu vực cửa hàng và quản trị trong cùng một ứng dụng chạy ở trình duyệt, gọi API của backend. Chưa chốt cách phát hành frontend và backend chung hay riêng.

Sơ đồ dưới đây minh họa luồng gọi qua các nhóm ca sử dụng và module. Hai ô giao diện tương ứng với hai khu vực của cùng frontend. Xem [System Context Diagram](../assets/nt-store-c4-context.png) và [Container Diagram](../assets/nt-store-c4-containers.png) để phân biệt hai mức của C4.

```mermaid
flowchart TB
    C["Khách vãng lai và khách đăng nhập"] --> Shop["Giao diện cửa hàng"]
    A["Admin"] --> AdminUI["Giao diện quản trị"]
    Shop -->|HTTPS| Web
    Web -->|WebSocket cập nhật giá và tồn theo SKU| Shop
    AdminUI -->|HTTPS| Web
    subgraph App["Ứng dụng NT Store"]
        Web["Điểm vào và kiểm tra phiên"] --> Identity["Identity"]
        Web --> Browse["Xem hàng và quản lý giỏ"]
        Web --> Orders["Orders · điều phối đặt và xử lý phiếu"]
        Web --> Manage["Quản lý sản phẩm và kho"]
        Web --> Reporting["Reporting"]
        Browse --> Catalog["Catalog"]
        Browse --> Cart["Cart"]
        Browse --> Inventory["Inventory"]
        Manage --> Catalog
        Manage --> Inventory
        Orders --> Catalog
        Orders -->|Chỉ đơn từ giỏ| Cart
        Orders --> Inventory
        Reporting -->|Đọc phiếu hoàn tất| Orders
    end
    Identity --> DB[("Một cơ sở dữ liệu quan hệ")]
    Catalog --> DB
    Cart --> DB
    Inventory --> DB
    Orders --> DB
```

Mũi tên biểu diễn hướng gọi. Các ô xem hàng và quản lý sản phẩm là nhóm ca sử dụng. Các đường bên trong ứng dụng là lời gọi trực tiếp trong chương trình. Trình duyệt chỉ giao tiếp với ứng dụng. Những thay đổi cần cùng thành công có thể dùng chung một giao dịch cơ sở dữ liệu.

**Cách tổ chức mã bên trong module** theo [ADR-003](../adr/adr-003-to-chuc-ma-nguon.md) — Điểm vào tiếp nhận yêu cầu, lớp ứng dụng thực hiện ca sử dụng, phần nghiệp vụ giữ quy tắc, phần hạ tầng làm việc với cơ sở dữ liệu. Ví dụ, quy tắc không được giảm tồn xuống dưới số đang giữ thuộc Inventory. Bộ xử lý yêu cầu quản trị chỉ chuyển thông tin cần thiết cho ca điều chỉnh kho. Với chức năng đọc đơn giản có thể dùng truy vấn trực tiếp qua giao diện đọc của module.

## 4. Ranh giới nghiệp vụ

[ADR-001](../adr/adr-001-kien-truc.md) ghi nhận hai quyết định đã chốt là Modular Monolith và tính doanh số khi đọc phiếu hoàn tất. Xem [Bài 2 · Module Boundaries và Dependency](09-module-boundaries.md) và [ADR-002](../adr/adr-002-module-boundaries.md) để tra ranh giới đã chốt của sáu module và hướng phụ thuộc.

Module là một phần của chương trình có trách nhiệm rõ và giao diện gọi công khai. Một module có thể chứa nhiều ca sử dụng. Vai trò Admin xuất hiện xuyên suốt nhiều module nên không cần gom toàn bộ nghiệp vụ quản trị vào một module Admin.

| Module | Chịu trách nhiệm | Ví dụ giao diện nội bộ | Giới hạn |
| --- | --- | --- | --- |
| Identity · Tài khoản | Tài khoản, vai trò, phiên, email duy nhất | Kiểm tra phiên, lấy người thao tác | Quyền sở hữu từng phiếu do Orders kiểm tra |
| Catalog · Danh mục | Sản phẩm, biến thể, lịch sử mã, giá và trạng thái bán | Lấy thông tin chốt đơn theo định danh biến thể | Không tự sửa kho hay dữ liệu phiếu cũ |
| Cart · Giỏ | Giỏ theo tài khoản và số lượng cộng dồn | Đọc giỏ, trừ phần đã mua từ giỏ | Không giữ hàng hoặc lưu checkbox |
| Inventory · Kho | Hiện có, đang giữ, điều chỉnh có lý do và lịch sử biến động | Giữ đủ, giải phóng, xuất phần đã giữ | Không quyết định trạng thái phiếu hoặc giá |
| Orders · Đặt hàng | Phiếu, nguồn mua, mã yêu cầu, bản chụp và trạng thái | Tạo phiếu, xác nhận, từ chối, hủy | Chỉ gọi Cart khi đơn CART cần cập nhật giỏ |
| Reporting · Báo cáo | Đọc dữ liệu bán hàng và tổng hợp theo kỳ | Tổng hợp số phiếu, số đơn vị, tổng VND | Chỉ đọc dữ liệu do Orders cung cấp. Không ghi thêm một sổ doanh số |

**Quy tắc phụ thuộc** — Mỗi module tự ghi dữ liệu mình quản lý. Lớp xử lý ca sử dụng điều phối các lời gọi và mở giao dịch chung. Ví dụ, Orders gọi Inventory để giữ hàng. Inventory nhận yêu cầu giữ theo biến thể và số lượng, không cần gọi ngược lại Orders để đọc phiếu. Các lời gọi cùng tham gia một giao dịch, từng module không được tự kết thúc giao dịch giữa chừng.

**Một ví dụ ngoài checkout** — Khi admin tạo SKU, ca sử dụng tạo biến thể gọi Catalog đăng ký mã và Inventory khởi tạo số dư 0 trong cùng giao dịch. Khi đổi mã, Catalog giữ định danh biến thể và lịch sử mã. Kho không cần chuyển hàng sang một bản ghi mới. Xem AT-50 đến AT-53.

## 5. Đi từ yêu cầu đến luồng đặt hàng

### 5.1. Chuẩn bị trước khi đặt

Web lưu checkbox và phần chọn trong bộ nhớ. Mua ngay chọn một SKU trực tiếp. Mua từ giỏ gửi các dòng đã đánh dấu. Đổi checkbox chỉ tính lại tổng tại chỗ. Xem tóm tắt chưa ghi dữ liệu và chưa giữ hàng. Giỏ và số lượng trong giỏ vẫn lưu theo tài khoản.

Mỗi lần mua có chủ đích mới dùng mã mới. Khi khách thử lại do mất kết nối, giao diện dùng lại mã cũ. Máy chủ kiểm tra người sở hữu, không lấy giá hoặc chủ giỏ do trình duyệt tự khai làm căn cứ.

### 5.2. Khi khách bấm đặt

1. Lấy tài khoản khách từ phiên. Yêu cầu gồm `requestKey`, `purchaseSource` (BUY_NOW hoặc CART) và `items` gồm `skuId`, `quantity`, `expectedPrice`. Kiểm tra định dạng, mỗi SKU chỉ một lần. Tra ticket theo cặp khách và khóa. Nếu có, so nguồn và danh sách chuẩn hóa theo SKU, số lượng, đơn giá đã chốt. Trùng thì trả phiếu và trạng thái hiện tại, khác thì báo xung đột. Dùng lại cùng khóa và nội dung khi thử lại sau mất phản hồi. Chủ động mua mới dùng khóa mới.
2. Khi chưa có phiếu, mở giao dịch. Tuần tự hóa các lần gửi của cùng khách và khóa, đọc lại trước khi kiểm tra tồn. Ví dụ có thể khóa dòng tài khoản trong giao dịch ngắn, đồng thời áp dụng UNIQUE(customer_id, request_key). Nếu đụng khóa duy nhất, rollback rồi đọc lại phiếu theo đúng khách và so nội dung. Kiểm tra tình trạng bán và giá theo dữ liệu máy chủ với bảo vệ lúc ghi. So giá hiện tại với giá đã đồng ý. Chênh lệch thì không ghi phiếu, kết thúc giao dịch, yêu cầu khách đồng ý lại rồi kiểm tra lại. Không giữ khóa trong lúc chờ khách.
3. Với từng biến thể theo thứ tự định danh ổn định, Inventory chỉ tăng lượng giữ khi `hiện có − đang giữ ≥ lượng đặt`. Nếu một dòng không đủ thì hoàn tác mọi thay đổi của giao dịch, chỉ rõ dòng thiếu. Thứ tự nhất quán giúp giảm nguy cơ hai giao dịch chờ khóa của nhau.
4. Orders ghi ticket với khách, nguồn, mã yêu cầu và bản chụp từng dòng. BUY_NOW bỏ qua Cart. Với CART, chỉ trừ trên giỏ của khách trong phiên theo max(0, lượng hiện tại − lượng mua), bỏ dòng về 0 và không tạo lại dòng đã xóa. Các dòng khác giữ nguyên.
5. Ghi nhận toàn bộ giao dịch thành công (commit) rồi mới trả mã phiếu. Lỗi trước commit thì hoàn tác (rollback). Mất phản hồi sau commit thì gửi lại cùng mã để nhận kết quả cũ.

### 5.3. Hai khách cùng đặt đôi G42 cuối cùng

Giả sử A và B có hai mã lần đặt độc lập. Hai người đều thấy còn một đôi. Trình tự sau minh họa trường hợp A ghi thành công trước.

```mermaid
sequenceDiagram
    participant A as Khách A
    participant B as Khách B
    participant W as Ứng dụng
    participant D as Cơ sở dữ liệu
    A->>W: Đặt 1 G42
    W->>D: Giao dịch A giữ 1 nếu còn đủ
    D-->>W: A giữ được, chưa commit
    B->>W: Đặt 1 G42
    W->>D: Giao dịch B thử giữ cùng G42
    Note over D: B chờ lượt ghi trên cùng dòng kho
    W->>D: A ghi phiếu, trừ giỏ và commit
    W-->>A: T1 đang chờ xác nhận
    D-->>W: B kiểm tra lại, còn 0 đôi có thể bán
    W->>D: Hoàn tác giao dịch B
    W-->>B: Báo thiếu G42, giữ nguyên giỏ B
```

Kho sau đó có **1 đôi hiện có, 1 đôi đang giữ, 0 đôi có thể bán**. Doanh số bằng 0. Nếu A gặp lỗi trước commit, B có thể giữ đôi này sau khi giao dịch A hoàn tác. Cách chờ và kiểm tra lại phụ thuộc hệ quản trị được chọn. Phải thử với cơ sở dữ liệu thật của dự án ở bước triển khai.

### 5.4. Xử lý phiếu chờ

Việc giữ hàng trong thời gian chờ được thể hiện bằng **dữ liệu đã lưu**. Giao dịch tạo phiếu đã kết thúc. Khi admin hoặc khách xử lý phiếu, ứng dụng mở một giao dịch ngắn khác, kiểm tra quyền, lý do nếu cần và chỉ chuyển trạng thái khi phiếu vẫn Chờ. Nếu không còn Chờ, người có quyền xem nhận trạng thái cuối. Trường hợp này không ghi kho thêm lần nữa.

| Thao tác hợp lệ trên phiếu giữ q đơn vị | Thay đổi hiện có | Thay đổi đang giữ | Báo cáo |
| --- | ---: | ---: | --- |
| Admin xác nhận | −q | −q | Phiếu Hoàn tất, cộng q × đơn giá lúc đặt theo ngày xác nhận |
| Khách hủy phiếu của mình | 0 | −q | Phiếu Đã hủy, không tính |
| Admin từ chối có lý do | 0 | −q | Phiếu Đã từ chối, không tính |

Nếu ghi dòng kho thứ hai thất bại thì cả chuyển trạng thái và thay đổi dòng kho đầu tiên đều hoàn tác. Reporting cộng các dòng của phiếu hoàn tất theo thời điểm xác nhận từ đầu ngày đầu đến trước đầu ngày sau ngày cuối tại Việt Nam. Đếm mỗi phiếu một lần dù có nhiều dòng. Không dùng giá hiện hành của Catalog.

Xem [bài 5 · Luồng checkout và vòng đời ticket](12-sequence-state-machine.md) để đối chiếu cách xử lý gửi lặp, thiếu hàng và các trạng thái kết thúc của phiếu.

## 6. Từ thiết kế đến bằng chứng

| Cấp kiểm tra | Thử điều gì | Ca đối chiếu |
| --- | --- | --- |
| Unit test | Tính số còn trong giỏ, điều chỉnh tồn, chuyển trạng thái hợp lệ, tổng tiền theo giá đã chốt | AT-29, AT-30, AT-54 đến AT-57 |
| Integration test với cơ sở dữ liệu | Dùng hai kết nối độc lập để tranh đôi cuối, gửi trùng và tranh xử lý phiếu. Gây lỗi giữa hai dòng để kiểm tra rollback | AT-09, AT-17, AT-23, AT-46, AT-48 |
| Kiểm tra quyền qua giao diện máy chủ | Thử cùng thao tác với chủ phiếu, khách khác, admin và phiên đã đăng xuất | AT-12, AT-22, AT-26, AT-37 |
| End-to-end | Xem hàng, chọn size, đăng nhập, đặt, admin xác nhận và xem báo cáo. Kiểm tra cả bàn phím và màn hình nhỏ | AT-02, AT-07, AT-13, AT-24 |
| Đo báo cáo | Dùng 1.000 phiếu, mỗi phiếu 2 dòng theo AT-32. Kiểm tra số liệu và ghi thời gian 100 lượt sau một lượt làm nóng | AT-32, AT-60 |

Mốc 95/100 lượt trong 2 giây chỉ tham khảo tới khi chốt máy đo. Đây là kế hoạch kiểm chứng. Chưa có ứng dụng để đo hoặc chạy các ca trên.

**Bài tập trước khi thiết kế dữ liệu** — A chọn 3 đôi trên điện thoại, máy tính giảm giỏ còn 1. Kho có 5 đôi, chưa giữ đôi nào. A đặt thành công nhưng mất phản hồi, thêm lại 1 đôi rồi thử lại lần đặt cũ. Hãy tính số phiếu, hiện có, đang giữ, có thể bán và giỏ sau cùng.

<details>
<summary>Đối chiếu kết quả</summary>

Một phiếu chờ giữ 3 đôi. Kho hiện có 5, đang giữ 3, có thể bán 2. Giỏ còn 1 đôi vừa thêm lại. Lần gửi lại tìm thấy phiếu trước khi thay đổi giỏ. Doanh số vẫn bằng 0. Bài này kết hợp AT-55 và AT-44.

</details>

## 7. Điều cần quyết định khi thiết kế chi tiết

- Xác định khóa và ràng buộc dữ liệu cho mã SKU, lần đặt, số dư kho và quyền sở hữu giỏ. Dùng [PostgreSQL theo phương án C](16-tech-stack.md) và kiểm thử đồng thời bằng nhiều kết nối độc lập.
- Áp dụng ghi có điều kiện và xử lý gửi lặp theo [ADR-004](../adr/adr-004-transaction-concurrency-idempotency.md). Khi chọn hạ tầng, chốt mức cô lập, cách lấy khóa và quản lý phiên bản sự kiện theo SKU. Phiếu chờ không tự hết hạn.
- Trước khi triển khai, chốt môi trường đo, cách theo dõi lỗi giao dịch, phục hồi dữ liệu và mục tiêu vận hành. Khi thay đổi phạm vi nghiệp vụ, cập nhật SRS và ca nghiệm thu liên quan.

## 8. WebSocket giữa C2 và C1 · QD-27

Backend hiện có phục vụ kênh WebSocket. Không tách dịch vụ hoặc thêm bảng đặt tạm. C1 đăng ký các định danh biến thể đang hiển thị. Khi thay đổi giá, trạng thái bán hoặc số có thể bán, sau commit C2 đọc trạng thái công khai của SKU và gửi dữ liệu tuyệt đối, không gửi mức tăng giảm. Không gửi danh tính, số phiếu hoặc nội dung giỏ. Kết nối lỗi không làm đảo giao dịch đã commit.

Ví dụ thông điệp đề xuất trong một phiên đăng ký.

```json
{"type":"sku.updated","skuId":41,"priceVnd":550000,"available":3,"sellable":true,"revision":12}
```

- C2 sắp xếp lần đọc và phát theo SKU, cấp phiên bản tăng dần trong mỗi luồng đăng ký. C1 bỏ qua phiên bản trùng hoặc thấp hơn và dữ liệu của kết nối cũ. Khi mở hoặc kết nối lại, đăng ký trước, nhận trạng thái hiện hành rồi áp dụng sự kiện mới hơn để tránh khoảng trống. Có thể làm mới qua API khi thiếu dữ liệu hoặc mất kênh. Nếu thay đổi bị bỏ lỡ thì lần gửi đơn vẫn kiểm tra lại.
- Inventory giữ, giải phóng hoặc điều chỉnh làm đổi số khả dụng. Xác nhận trừ cả lượng giữ và tồn nên không làm giảm khả dụng lần nữa. Sự kiện công khai lấy giá từ Catalog và số có thể bán từ Inventory qua tầng ứng dụng. Không tạo phụ thuộc ngược giữa module.
- Frontend tách giá hiển thị khỏi giá khách đã đồng ý. WebSocket không được tự ghi đè giá đã đồng ý trong lần gửi lại, tự hạ số lượng hay tự gửi đơn. Khi chưa biết lần trước đã commit chưa, gửi lại nguyên nội dung với cùng mã. Nếu máy chủ đã trả lỗi giá chưa tạo phiếu, khách có thể xác nhận mức mới rồi gửi lại.
- Kiểm tra các trường hợp AT-66 đến AT-69 và AT-72. Hợp đồng truyền cụ thể là đề xuất thiết kế, chưa có máy chủ WebSocket trong project.
