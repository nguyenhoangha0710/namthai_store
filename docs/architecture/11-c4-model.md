# Bài 4 · C4 Model cho NT Store

[SRS 1.1, mục 5](../requirements/05-srs.md) · [Tác nhân và quyền](../requirements/02-ca-su-dung.md) · [Kiến trúc](../adr/adr-001-kien-truc.md) · [Ranh giới module](../adr/adr-002-module-boundaries.md) · [Phân tầng](../adr/adr-003-to-chuc-ma-nguon.md)

**Trạng thái · Đã duyệt (Accepted)** — [L1 · System Context](../assets/nt-store-c4-context.png) và [L2 · Container](../assets/nt-store-c4-containers.png) là hai sơ đồ cấu trúc đã chốt cho SRS 1.1. Xem biên bản ở mục 6 và [bài 5 · Luồng checkout và vòng đời ticket](12-sequence-state-machine.md).

**Mục tiêu thực hành** — Đọc một yêu cầu, chọn đúng mức chi tiết và tự vẽ lại hai sơ đồ. Hai hình có cùng người dùng và cùng phạm vi nghiệp vụ. Khi chuyển từ Level 1 sang Level 2, chỉ mở rộng ô NT Store.

## 1. Bốn mức, bốn câu hỏi

[C4 Model](https://c4model.com/diagrams) mô tả cấu trúc phần mềm ở các mức chi tiết khác nhau. Người đọc và câu hỏi cần giải đáp quyết định nên vẽ mức nào. Có thể dừng ở hai mức đầu khi đã đủ thông tin.

| Mức | Phạm vi và người đọc | Câu hỏi khi vẽ NT Store | Ví dụ với việc hủy phiếu |
| --- | --- | --- | --- |
| [L1 · System Context](https://c4model.com/diagrams/system-context) | Một hệ thống và môi trường xung quanh. Chủ shop và nhóm phát triển | Ai dùng hệ thống? Có kết nối trực tiếp tới hệ thống khác không? | Khách đã đăng nhập hủy phiếu chờ của mình trong NT Store |
| [L2 · Container](https://c4model.com/diagrams/container) | Các ứng dụng và kho dữ liệu bên trong hệ thống. Người phát triển và vận hành | Người dùng thao tác ở đâu, phần nào xử lý, dữ liệu lưu ở đâu? | Ứng dụng web gọi Backend API. Backend ghi thay đổi vào cơ sở dữ liệu |
| [L3 · Component](https://c4model.com/diagrams/component) | Bên trong một container. Nhóm phát triển backend | Các thành phần nào của backend phối hợp? | Orders kiểm tra chủ và trạng thái phiếu, gọi Inventory giải phóng lượng giữ |
| [L4 · Code](https://c4model.com/diagrams/code) | Bên trong một component. Người viết và review code | Thành phần được hiện thực bằng kiểu dữ liệu, hàm, lớp và hợp đồng nào? | Có thể minh họa CancelTicketUseCase, Ticket và TicketRepository. Tên này là ví dụ thiết kế |

C4 mô tả **cấu trúc**. Muốn biết bước nào xảy ra trước, lỗi ở đâu phải rollback, hãy dùng sơ đồ tuần tự. Muốn biểu diễn ứng dụng nào chạy trên máy chủ nào, hãy dùng sơ đồ triển khai. Bốn mức C4 cũng khác bốn tầng của [bài 3](10-layered-clean-solid.md). Một backend ở L2 có thể chứa cả bốn tầng.

## 2. Cùng vẽ Level 1 · System Context Diagram

1. Đặt **NT Store** vào một ô. Mô tả mục đích bằng ngôn ngữ của chủ shop.
2. Từ bảng quyền ở UC-01 đến UC-08, tìm ba nhóm tương tác. Khách vãng lai là trạng thái chưa đăng nhập. Hai vai trò tài khoản là khách hàng và admin theo BR-020.
3. Vẽ mũi tên từ từng nhóm đến NT Store, ghi động từ cụ thể. Các nhãn nêu hoạt động chính. Quyền đầy đủ nằm trong [bảng tác nhân](../requirements/02-ca-su-dung.md).
4. Kiểm tra biên tích hợp ở SRS mục 5. Bản học mô phỏng mua hàng, kho và nhận hàng. Chưa có kết nối đến cổng thanh toán, hãng vận chuyển, kho thật hoặc dịch vụ gửi đơn. Vì vậy hình này có ba nhóm người và một hệ thống.

![Level 1. Khách vãng lai xem hàng, khách đã đăng nhập quản lý giỏ và phiếu cá nhân, admin quản trị NT Store.](../assets/nt-store-c4-context.png)

**Tự vẽ lại** — Che hình rồi thử mô tả NT Store cho chủ cửa hàng trong 30 giây. Nếu phải giải thích SQL, API hoặc repository, hãy chuyển những chi tiết đó xuống mức phù hợp.

### Mã Mermaid có thể sửa · L1

```mermaid
flowchart TB
    guest["Khách vãng lai<br/>Người chưa đăng nhập"]
    customer["Khách hàng<br/>Người đã đăng nhập"]
    admin["Admin<br/>Người quản trị cửa hàng"]
    store["NT Store · Hệ thống phần mềm<br/>Bán đồ thể thao, mô phỏng đặt mua, giữ hàng và doanh số"]
    guest -->|Xem và tìm hàng, đăng ký hoặc đăng nhập| store
    customer -->|Mua ngay hoặc từ giỏ, quản lý phiếu cá nhân| store
    admin -->|Quản lý hàng và kho, xử lý phiếu, xem báo cáo| store
    classDef person fill:#E2EAF0,color:#112A43,stroke:#3D576A
    classDef system fill:#112A43,color:#FFFFFF,stroke:#112A43
    class guest,customer,admin person
    class store system
```

## 3. Cùng vẽ Level 2 · Container Diagram

Theo [định nghĩa container trong C4](https://c4model.com/abstractions/container), ta tìm những ứng dụng có môi trường thực thi riêng và những nơi lưu dữ liệu. Docker là một công nghệ đóng gói và vận hành. Số container C4 không quyết định số Docker container, số máy chủ hay số pipeline.

1. Giữ nguyên ba nhóm người bên ngoài. Thay ô NT Store bằng đường bao nét đứt.
2. Theo lựa chọn cho bài này, đặt một ứng dụng web chạy trong trình duyệt bên trong đường bao. Khách và admin sử dụng các màn hình khác nhau của cùng ứng dụng.
3. Đặt Backend API làm điểm xử lý nghiệp vụ. Sáu module của [ADR-002](../adr/adr-002-module-boundaries.md) cùng chạy trong backend theo Modular Monolith. Không vẽ sáu dịch vụ độc lập.
4. Thêm nơi lưu dữ liệu nghiệp vụ. Chỉ backend trực tiếp truy cập dữ liệu. Nối các ô và ghi mục đích cùng công nghệ giao tiếp dự kiến. Mũi tên chỉ bên chủ động gọi, kết quả trả về đi qua cùng tương tác.

![Level 2. Người dùng vào ứng dụng trình duyệt, ứng dụng gọi Backend API, backend đọc và ghi cơ sở dữ liệu.](../assets/nt-store-c4-containers.png)

| Mã trong hình | Trách nhiệm cụ thể | Căn cứ |
| --- | --- | --- |
| C1 · Ứng dụng web | Hiển thị danh mục, giỏ, tóm tắt đơn mô phỏng, lịch sử và màn hình admin theo quyền | UC-01 đến UC-08, FR-25, NFR-01 |
| C2 · Backend API | Kiểm tra phiên, quyền và chủ sở hữu. Điều phối giao dịch qua Identity, Catalog, Cart, Orders, Inventory và Reporting | FR-12, FR-22, NFR-02 đến NFR-05, ADR-001 đến ADR-003 |
| C3 · Cơ sở dữ liệu | Lưu tài khoản, lịch sử mã, giỏ, phiếu kèm mã lần đặt, giá đã chốt, số dư và biến động kho. Reporting đọc phiếu hoàn tất qua Orders | BR-016, BR-023, BR-024, BR-027, [mô hình dữ liệu](../requirements/03-mo-hinh-du-lieu.md) |

**Đã lựa chọn cho sơ đồ** — WebSocket truyền giá và tồn từ C2 tới C1 sau commit. Checkbox chỉ thuộc C1. Cả hai cách mua gửi yêu cầu đến C2. C3 không lưu dữ liệu chọn tạm. Một ứng dụng trong trình duyệt phục vụ cả khách lẫn admin và gọi API của backend Modular Monolith. C1–C3 là mã các ô trong hình L2. L1–L4 là các mức của mô hình.

**Ánh xạ theo [phương án C](16-tech-stack.md)** · C1 dùng React + TypeScript, C2 dùng NestJS và C3 dùng PostgreSQL. Giao diện gọi backend qua HTTPS với JSON và nhận cập nhật qua WebSocket. [API Contract](../api/15-api-design-contract.md) đang review. Cách phát hành chung hay riêng còn mở. Dù phát hành cùng đợt, ứng dụng trình duyệt và backend vẫn chạy ở hai môi trường riêng.

### Mã Mermaid có thể sửa · L2

```mermaid
flowchart TB
    guest["Khách vãng lai<br/>Người chưa đăng nhập"]
    customer["Khách hàng<br/>Người đã đăng nhập"]
    admin["Admin<br/>Người quản trị cửa hàng"]
    subgraph NT["NT Store · Ranh giới hệ thống"]
        web["C1 · Ứng dụng web trong trình duyệt<br/>Cửa hàng và quản trị theo vai trò"]
        api["C2 · Backend API · Modular Monolith<br/>Kiểm tra quyền, xử lý nghiệp vụ và giao dịch"]
        db[("C3 · Cơ sở dữ liệu quan hệ đề xuất<br/>Tài khoản, danh mục, giỏ, phiếu và kho")]
        web -->|Gửi yêu cầu và nhận kết quả · đề xuất HTTPS và JSON| api
        api -->|Cập nhật giá và tồn qua WebSocket| web
        api -->|Đọc và ghi dữ liệu · đề xuất SQL qua driver| db
    end
    guest -->|Xem hàng, đăng ký và đăng nhập| web
    customer -->|Mua ngay hoặc từ giỏ, xem phiếu| web
    admin -->|Quản lý hàng, kho, phiếu và báo cáo| web
    classDef person fill:#E2EAF0,color:#112A43,stroke:#3D576A
    class guest,customer,admin person
    style NT fill:#F7F8F7,stroke:#3D576A,stroke-dasharray:6 4
    style web fill:#16588C,color:#FFFFFF
    style api fill:#112A43,color:#FFFFFF
    style db fill:#096964,color:#FFFFFF
```

**Chú giải** — Ô xám là người dùng. Ô màu nằm trong phạm vi phần mềm. Các mũi tên có nhãn chỉ mục đích sử dụng. Hai đoạn Mermaid mô tả cùng cấu trúc với hình PNG và có thể chỉnh sửa trong Markdown. Khi thay đổi thiết kế, cập nhật cả ảnh minh họa. Tham khảo [hướng dẫn ký hiệu C4](https://c4model.com/diagrams/notation).

## 4. Kiểm tra sơ đồ bằng nghiệp vụ thật

**Tình huống A · Hủy ticket.** Khách A mở lịch sử và chọn hủy một phiếu đang chờ. C1 gửi yêu cầu đến C2. C2 lấy danh tính đã xác thực, kiểm tra chủ sở hữu, bảo vệ trạng thái phiếu và thực hiện thay đổi phiếu cùng lượng giữ trong một giao dịch ở C3. Nếu B biết mã phiếu của A, C2 phải từ chối và không để lộ trạng thái (AT-12). Nếu A gửi lại, kho không được giải phóng lần hai (AT-16). Sơ đồ L2 cho thấy đường đi qua các ứng dụng. Chi tiết cạnh tranh với admin nằm trong AT-17 và cần sơ đồ tuần tự riêng.

**Tình huống B · Xem báo cáo.** Admin chọn ngày trên C1. C2 kiểm tra quyền, lấy phiếu hoàn tất theo ngày xác nhận tại Việt Nam từ C3 rồi trả ba chỉ số cho C1. Nếu giá danh mục đã thay đổi, báo cáo dùng giá trên phiếu (AT-30). Không xuất hiện thêm dịch vụ báo cáo hoặc đường nối trực tiếp từ trình duyệt tới cơ sở dữ liệu.

## 5. Bài tập tự vẽ

1. Nếu thêm ứng dụng di động cho khách và dùng lại Backend API, cần thêm ô nào ở L2? L1 có thêm người dùng mới không?
2. Nếu sau này shop tích hợp cổng thanh toán do bên thứ ba vận hành, đặt hệ thống đó ở đâu trên L1 và L2? Giả sử chỉ backend gọi cổng này.
3. Nếu thay thư viện truy vấn mà giữ nguyên trách nhiệm và cách giao tiếp, hình nào cần đổi?

<details>
<summary>Đối chiếu sau khi tự vẽ</summary>

1. Thêm ứng dụng di động trong NT Store ở L2, nối khách tới ứng dụng và ứng dụng tới backend. L1 giữ nguyên nếu vẫn là nhóm khách cũ và không có hệ thống ngoài mới.
2. Đặt cổng thanh toán ngoài NT Store ở cả hai hình. L1 nối NT Store tới cổng. L2 nối cụ thể backend tới cổng. Đây là giả định cho bài tập, nằm ngoài SRS 1.1.
3. L1 giữ nguyên. L2 hiện không ghi tên thư viện nên cũng giữ nguyên. Xem lại chi tiết Infrastructure ở mức mã và kiểm thử tích hợp nếu cần.

</details>

## 6. Biên bản review bài 4

| Hình | Phạm vi đã duyệt | Kết quả đối chiếu |
| --- | --- | --- |
| L1 · System Context | Ba nhóm người dùng và một hệ thống NT Store | Khớp bảng quyền UC-01 đến UC-08 và biên tích hợp SRS mục 5. Kho và nhận hàng đều mô phỏng |
| L2 · Container | Một ứng dụng web cho cả khách và admin, Backend API dạng Modular Monolith và một kho dữ liệu nghiệp vụ | C1 gọi C2, C2 gửi giá và tồn về C1 qua WebSocket, C2 truy cập C3. Sáu module thuộc C2. Quyền, giao dịch và báo cáo tuân theo ADR-001 đến ADR-003 |

Chốt cấu trúc, trách nhiệm và hướng giao tiếp của hai hình. HTTPS, JSON, SQL và mô hình quan hệ là các phương án minh họa trên hình. Lựa chọn thư viện, hệ quản trị, hạ tầng và cách phát hành sẽ được quyết định riêng.

### Đối chiếu bốn tình huống mở rộng

1. **Ứng dụng di động** — Giữ nguyên L1 nếu vẫn phục vụ các nhóm người cũ. L2 thêm ứng dụng di động gọi Backend API, tách riêng Android và iOS nếu cần mô tả hai ứng dụng độc lập. Có thể giữ Modular Monolith.
2. **Cổng thanh toán thật** — Nếu bổ sung, cổng là hệ thống ngoài trên cả L1 và L2. Backend chịu trách nhiệm xác minh kết quả với nhà cung cấp. Chi tiết tương tác còn phụ thuộc phương án tích hợp. Thanh toán thật nằm ngoài bản học.
3. **Chung một VPS** — Ứng dụng của khách chạy trong trình duyệt, còn backend chạy trên máy chủ. Cùng máy chủ phân phát tài nguyên web và cung cấp API vẫn cho hai container ứng dụng trong L2. Thông tin máy chủ thuộc sơ đồ triển khai.
4. **Promotion** — Nếu chỉ thêm module bên trong backend, giữ nguyên L1 và L2 khi phạm vi giao tiếp không đổi. Cập nhật L3 của backend và những hình L4 bị ảnh hưởng nếu đã vẽ. Khi thực sự mở rộng, cần xem lại SRS và ADR-002.

Các tình huống trên dùng để kiểm tra cách đọc sơ đồ. Chưa bổ sung tính năng hoặc hệ thống ngoài vào SRS 1.1.
