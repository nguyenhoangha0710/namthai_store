# Bài 5 · Sequence Diagram và State Machine Diagram

[C4 đã duyệt](11-c4-model.md) · [SRS 1.1](../requirements/05-srs.md) · [UC-04 và UC-05](../requirements/02-ca-su-dung.md) · [Ca nghiệm thu](../requirements/04-kiem-thu-nghiem-thu.md) · [Ranh giới module](../adr/adr-002-module-boundaries.md)

**Cập nhật theo SRS 1.1** — Giữ nguyên vòng đời ticket đã duyệt. Phần tạo phiếu chuyển sang hai nguồn mua dùng chung mã yêu cầu trực tiếp trên ticket. Xem [bài 6](13-database-design.md).

## 1. Chọn đúng sơ đồ cho câu hỏi

| Câu hỏi | Sơ đồ | Cách đọc |
| --- | --- | --- |
| Ai dùng NT Store? Ứng dụng và dữ liệu nằm ở đâu? | C4 L1 và L2 | Nhìn các thành phần và đường kết nối |
| Khi bấm đặt mua, ai gọi ai trước? Khi nào được trừ giỏ? | Sequence Diagram · sơ đồ tuần tự | Chọn một kịch bản, đọc thông điệp từ trên xuống |
| Phiếu đang chờ có thể đi đâu? Ai được phép chuyển trạng thái? | State Machine Diagram · sơ đồ trạng thái | Theo dõi một đối tượng, lần theo các chuyển đổi hợp lệ |

**Ví dụ xuyên suốt** — Theo AT-07, khách A đã đăng nhập, chọn 2 đôi G41 giá 500.000 ₫ mỗi đôi và 1 cuộn K giá 20.000 ₫. Kho có 5 G41 và 8 K, chưa giữ gì. Tổng phiếu là **1.020.000 ₫**. M1 là mã nhận diện lần đặt của A. T1 là mã ticket được tạo khi lần đặt thành công. Tên mã dùng để minh họa.

## 2. Cùng vẽ Sequence Diagram · Checkout thành công

1. Liệt kê các bên tham gia. Khách A dùng Web (C1). Trong Backend API (C2), Orders điều phối qua các giao diện Catalog, Inventory và Cart. Đường dọc dưới mỗi tên là **lifeline**, giúp theo dõi một bên qua thời gian.
2. Web tính tóm tắt mô phỏng từ lựa chọn trong bộ nhớ, kết hợp giá và tồn cập nhật qua WebSocket. Chưa tạo phiếu, chưa giữ hàng. Mua ngay dùng một SKU từ chi tiết. Mua từ giỏ dùng các dòng đã tích.
3. Web gửi mã lần đặt M1, nguồn, định danh SKU, số lượng và giá đã đồng ý. Máy chủ xác thực khách A, tìm phiếu theo (A, M1) và xử lý gửi lặp. Nếu chưa có phiếu thì kiểm tra trạng thái bán, giá và tồn thực tế của từng SKU.
4. Tạo phiếu, giữ hàng và chỉ với CART mới trừ giỏ trong một giao dịch. Hình lược bớt xác thực, truy vấn và thông báo WebSocket sau commit.
5. Vẽ kết quả sau commit. Nét liền chỉ yêu cầu, nét đứt ngang chỉ phản hồi trong hình này. T1 đang chờ admin, kho đã giữ hàng. Doanh số vẫn là 0 ₫.

![Luồng checkout thành công cho hai đôi G41 và một cuộn K](../assets/nt-store-checkout.png)

### Mã Mermaid · Luồng chính

```mermaid
sequenceDiagram
    actor A as Khách A
    participant W as Web
    participant O as Orders
    participant D as Catalog
    participant I as Inventory
    participant C as Cart
    A->>W: Chọn mua từ giỏ hoặc Mua ngay
    W->>W: Tính tổng cục bộ, không ghi lựa chọn
    Note over W: Checkbox chỉ ở Web
    Note over W,I: Giá và tồn cập nhật qua WebSocket không thay cho kiểm tra khi đặt
    W-->>A: Tóm tắt mô phỏng theo các dòng mua
    A->>W: Đồng ý đặt mua
    W->>O: Gửi M1, nguồn, SKU, số lượng và giá đã đồng ý
    rect rgb(233, 243, 240)
        Note over O,C: Kiểm tra M1 theo khách, nhánh này là lần mua mới
        O->>D: Kiểm tra trạng thái bán và giá đã đồng ý
        O->>I: Giữ đủ các dòng nếu còn hàng
        Note over O,C: Lưu T1 kèm khách A, M1, nguồn và bản chụp từng dòng
        opt Nguồn CART
            O->>C: Trừ phần đã mua khỏi giỏ mới nhất
        end
        Note over O,C: Commit thành công
    end
    O-->>W: T1 đang chờ xác nhận
    W-->>A: Hiển thị phiếu T1
```

**Mua ngay** — Chỉ gửi một SKU. Giỏ có sẵn chính SKU này vẫn giữ nguyên. Sau commit, backend phát giá hoặc lượng có thể bán đã thay đổi. Xem [thiết kế WebSocket](08-system-design.md).

**Tự kiểm tra** — Nếu A đặt từ giỏ trên điện thoại và đã tăng số lượng G41 từ 2 lên 3 ở máy tính, T1 mua bao nhiêu? Vẫn mua 2 nếu đủ điều kiện. Cart chỉ trừ phần đã mua, còn 1. Mỗi dòng sau khi thành công còn `max(0, lượng hiện tại − lượng mua)`. Nếu dòng đã bị xóa, không tạo lại. Giỏ giảm không tự giảm lượng đặt. Xem BR-029 và AT-54 đến AT-57.

## 3. Vẽ các nhánh dễ làm sai

Trong [cú pháp Sequence Diagram của Mermaid](https://mermaid.js.org/syntax/sequenceDiagram.html), dùng `alt / else` cho các nhánh loại trừ nhau. Hình dưới gom phần xử lý vào Backend để tập trung vào quyết định cho từng lần gửi. Mỗi lần khách đồng ý giá mới là một lần gửi lại có kiểm tra đầy đủ.

```mermaid
sequenceDiagram
    actor A as Khách A
    participant W as Web
    participant B as Backend API
    participant DB as Cơ sở dữ liệu
    A->>W: Gửi lần đặt M1
    W->>B: Gửi M1, nguồn và nội dung mua đã xác nhận
    Note over B: Xác thực khách và kiểm tra quyền
    B->>DB: Mở giao dịch và tra phiếu theo khách A và M1
    alt M1 đã có phiếu của A
        DB-->>B: T1 và trạng thái hiện tại
        B->>DB: Kết thúc mà không ghi thêm
        alt Cùng nội dung mua
            B-->>W: Trả T1 trước khi kiểm tra giá, tồn hoặc giỏ mới
        else Nguồn hoặc nội dung khác
            B-->>W: Báo xung đột mã
        end
    else M1 chưa có phiếu
        B->>DB: Kiểm tra các SKU đã chọn và giá
        alt Có dòng ngừng bán
            B->>DB: Kết thúc, không ghi đơn
            B-->>W: Báo dòng ngừng bán
        else Giá thay đổi
            B->>DB: Kết thúc, không giữ khóa chờ khách
            B-->>W: Giá cũ, giá mới và tổng mới
            W-->>A: Mời đồng ý lại hoặc dừng
        else Còn bán và giá khớp
            B->>DB: Thử giữ đủ từng dòng theo lượng đã chọn
            alt Thiếu ít nhất một dòng
                B->>DB: Rollback cả các dòng đã giữ trong lần này
                B-->>W: Báo SKU thiếu, giữ nguyên giỏ
            else Giữ đủ và mọi bước ghi thành công
                B->>DB: Lưu T1 kèm M1, chỉ cập nhật giỏ cho CART và commit
                DB-->>B: Đã commit
                B-->>W: T1 đang chờ
            else Lỗi kỹ thuật trước commit
                B->>DB: Rollback toàn bộ
                B-->>W: Báo lần đặt chưa thành công
            end
        end
    end
```

| Biến thể của bài toán | Kết quả cần quan sát |
| --- | --- |
| Giá G41 tăng lên 550.000 ₫ trước lúc tạo phiếu | Tổng mới 1.120.000 ₫. Chưa đồng ý thì chưa có phiếu. Nếu giá đổi tiếp, hỏi lại cả khi giảm (AT-11, AT-34) |
| Kho thiếu G42 trong giỏ có G42 và K | Không giữ riêng K, không tạo ticket, giỏ không đổi (AT-08) |
| Hai lần gửi M1 cùng đến | Chỉ một lần ghi thành công cho M1 của A. Lần trùng nhận cùng ticket. Bảo vệ bằng cơ chế đồng bộ và ràng buộc duy nhất theo khách và lần đặt (AT-46) |
| Commit xong nhưng phản hồi bị mất | Thử lại M1 trả T1 với trạng thái hiện hành, kể cả khi giỏ đã thay đổi. Không giữ thêm hàng hoặc trừ giỏ lần nữa (AT-10, AT-44) |
| A chủ động mua thêm cùng mặt hàng | Dùng mã lần đặt mới M2. Kiểm tra lại toàn bộ điều kiện mua. Nếu hợp lệ tạo T2 (AT-45) |

**Hai khách tranh đôi G42 cuối cùng** — Đây là hai lần đặt độc lập. Mã lần đặt không giải quyết tranh chấp tồn kho. Inventory phải bảo vệ phép kiểm tra và tăng lượng giữ ngay khi ghi. Nếu A commit trước, B nhận thông báo thiếu và giỏ B còn nguyên. Nếu A rollback, B có thể mua. [Bài 1, mục 5.3](08-system-design.md) có sơ đồ tuần tự riêng cho AT-09. NFR-02 yêu cầu thử 20 lượt, mỗi lượt chỉ một phiếu được tạo.

## 4. Cùng vẽ State Machine Diagram · Vòng đời T1

Chọn **một đối tượng duy nhất là ticket T1**. Việc chọn sản phẩm, chờ khách đồng ý giá mới và báo thiếu kho đều xảy ra trước khi có ticket. Vì vậy chúng không tạo trạng thái mới cho T1.

1. Vẽ chấm bắt đầu và trạng thái đầu tiên **Chờ xác nhận** khi tạo ticket thành công.
2. Từ trạng thái đó, liệt kê ba sự kiện hợp lệ. Ghi người thực hiện và điều kiện bảo vệ từng nhánh.
3. Ghi tác động lên kho và báo cáo khi chuyển trạng thái. Mỗi ticket có đúng một kết quả cuối nếu được xử lý. Phiếu có thể chờ vô thời hạn.
4. Kiểm tra các mũi tên không được phép. Không có đường từ Hoàn tất sang Đã hủy, không có tự hủy sau 48 giờ, không có bước giao hay xác nhận đã nhận riêng.

![T1 bắt đầu ở Chờ xác nhận, sau đó có thể Hoàn tất, Đã hủy hoặc Đã từ chối](../assets/nt-store-ticket-lifecycle.png)

### Mã Mermaid · Trạng thái và chuyển đổi

Trong [cú pháp State Diagram của Mermaid](https://mermaid.js.org/syntax/stateDiagram.html), `[*]` ở đầu mũi tên đánh dấu điểm bắt đầu. Nhãn cạnh dưới đây đọc theo quy ước `sự kiện [điều kiện] / tác động`. Ba trạng thái kết thúc vẫn được lưu cho lịch sử khách hàng và báo cáo.

```mermaid
stateDiagram-v2
    state "Chờ xác nhận" as Pending
    state "Hoàn tất" as Completed
    state "Đã hủy" as Cancelled
    state "Đã từ chối" as Rejected
    [*] --> Pending : Tạo ticket thành công / Giữ hàng
    Pending --> Completed : Xác nhận [admin] / Xuất phần đã giữ
    Pending --> Cancelled : Hủy [đúng chủ phiếu] / Giải phóng hàng
    Pending --> Rejected : Từ chối [admin có lý do] / Giải phóng hàng
    Completed --> [*]
    Cancelled --> [*]
    Rejected --> [*]
```

### Đối soát kho và doanh số

Mỗi ô kho ghi **hiện có / đang giữ / có thể bán**. Ba dòng cuối là các kịch bản độc lập cùng xuất phát từ T1 đang chờ. Không có điều chỉnh kho hay đơn nào khác trong ví dụ.

| Mốc | Kho G41 | Kho K | Doanh số từ T1 |
| --- | --- | --- | ---: |
| Trước khi tạo T1 | 5 / 0 / 5 | 8 / 0 / 8 | 0 ₫ |
| T1 chờ xác nhận | 5 / 2 / 3 | 8 / 1 / 7 | 0 ₫ |
| Admin xác nhận → Hoàn tất | 3 / 0 / 3 | 7 / 0 / 7 | 1.020.000 ₫ |
| Khách A hủy → Đã hủy | 5 / 0 / 5 | 8 / 0 / 8 | 0 ₫ |
| Admin từ chối có lý do → Đã từ chối | 5 / 0 / 5 | 8 / 0 / 8 | 0 ₫ |

**Vì sao xác nhận không làm số có thể bán giảm lần nữa?** Trước xác nhận, G41 còn 5 − 2 = 3 đôi có thể bán. Sau xác nhận, còn 3 − 0 = 3 đôi. Hai đôi đã được giữ từ lúc tạo T1. Reporting đọc phiếu Hoàn tất theo ngày xác nhận tại Việt Nam và giá chốt lúc tạo. Không cộng thêm một bản ghi doanh số riêng (ADR-001, AT-21, AT-30).

**Giao dịch tạo và xử lý phiếu** — Sau checkout, trạng thái Chờ và lượng giữ đã được lưu. Không giữ transaction mở chờ admin. Mỗi thao tác xác nhận, hủy hoặc từ chối chạy trong một giao dịch mới, bao gồm chuyển trạng thái có điều kiện và cập nhật kho. Khi có lỗi trước commit, hoàn tác cả hai (AT-23, AT-48).

## 5. Thực hành · Khách hủy đúng lúc admin xác nhận

Hai người có thể cùng nhìn thấy T1 đang chờ. Hình dưới minh họa nhánh A hủy thành công trước. Hai yêu cầu có thể chồng lấn về thời gian. Thứ tự ghi thành công quyết định kết quả theo BR-025.

```mermaid
sequenceDiagram
    actor A as Khách A
    actor M as Admin
    participant B as Backend API
    participant DB as Cơ sở dữ liệu
    par Hai yêu cầu cạnh tranh
        A->>B: Hủy T1 của mình
    and
        M->>B: Xác nhận T1
    end
    Note over B: Kiểm tra quyền của từng bên
    B->>DB: Hủy nếu T1 còn Chờ, giải phóng hàng và commit
    DB-->>B: Đã hủy thành công
    B-->>A: Đã hủy
    B->>DB: Thử xác nhận với điều kiện T1 còn Chờ
    DB-->>B: T1 đã hủy, không ghi thêm
    B-->>M: T1 đã hủy
```

- Nếu admin xác nhận thành công trước, A thấy Hoàn tất. Không giải phóng lần nữa. Cần thử cả hai thứ tự của AT-17.
- Nếu admin bắt đầu trước nhưng gặp lỗi trước commit, A vẫn có thể hủy. Khi admin thử lại, trả trạng thái đã hủy (AT-48).
- Admin từ chối thiếu lý do thì phiếu vẫn chờ. Khách B không được xem trạng thái của phiếu A. Bấm hủy lặp không giải phóng lần hai (AT-12, AT-15, AT-16, AT-47).
- Ngừng bán SKU hoặc để phiếu chờ 48 giờ đều không tự thay đổi trạng thái hay lượng giữ. Phiếu cũ vẫn được xử lý (AT-19, AT-31).

## 6. Bài tập tự vẽ

A gửi M1. Hệ thống đã tạo T1 và commit nhưng điện thoại mất mạng. Admin xác nhận T1 trong lúc A chưa thấy kết quả. Sau đó A gửi lại M1. Hãy vẽ thêm các mũi tên từ lúc mất phản hồi đến khi A nhận kết quả. Đánh dấu phần nào cần thay đổi trên sơ đồ trạng thái.

<details>
<summary>Đối chiếu sau khi vẽ</summary>

A gửi lại M1, backend xác thực đúng khách rồi tìm T1 và trả trạng thái Hoàn tất. Chỉ có một lần chuyển từ Chờ sang Hoàn tất, một lần xuất kho và 1.020.000 ₫ doanh số. Mất phản hồi và thử lại chỉ thêm thông điệp trên sơ đồ tuần tự. Không có trạng thái mới trên ticket. Đây là biến thể của AT-46 dùng bộ dữ liệu AT-07.

</details>

**Phạm vi kiểm chứng** — Các sơ đồ và bảng là mô tả hành vi mong đợi từ SRS 1.1. Mã M1, T1, tên hàm và cơ chế bảo vệ giao dịch minh họa cách thiết kế. Chưa chạy test trên ứng dụng.

## 7. Review và kết luận bài 5

**Ca chốt** — Sau khi M1 đã tạo T1 và commit, A mất phản hồi. Admin xác nhận T1 rồi A gửi lại M1. Backend xác thực phiên, tìm lần đặt của đúng khách và trả T1 cùng trạng thái hiện hành trước khi kiểm tra giỏ. Không tạo phiếu, trừ giỏ, giữ hàng, xuất kho hay ghi doanh số lần nữa (FR-32, AT-44, AT-46).

| Đại lượng | Kết quả sau khi gửi lại |
| --- | --- |
| Phiếu | 1 phiếu T1, Chờ xác nhận → Hoàn tất |
| G41 | Hiện có 3, giữ 0, có thể bán 3 |
| K | Hiện có 7, giữ 0, có thể bán 7 |
| Báo cáo ngày xác nhận | 1 phiếu, 3 đơn vị, 1.020.000 ₫ |

Mất mạng và thử lại là sự kiện giao tiếp, không phát sinh trạng thái ticket. Chốt bốn trạng thái nghiệp vụ và ba nhánh kết thúc như mục 4. Tên kỹ thuật dùng trong bài 6 lần lượt là PENDING, COMPLETED, CANCELLED và REJECTED.

### Phân tích tác động nếu sau này có quy tắc hết hạn 30 phút

Đây là bài tập phân tích thay đổi. **Bản học hiện tại vẫn giữ hàng đến khi có người xử lý.** BR-014, FR-23 và AT-31 tiếp tục áp dụng. Không tự thêm bộ hẹn giờ hoặc trạng thái hết hạn vào thiết kế dữ liệu.

| Phạm vi | Việc cần làm nếu duyệt thay đổi trong tương lai |
| --- | --- |
| SRS và Business Rules | Sửa QD-07, BR-014 và FR-23. Chốt mốc bắt đầu, điều kiện ở đúng phút 30, ai xử lý và cách hiển thị lý do |
| Sequence và State Machine | Vẽ tương tác kích hoạt theo thời gian, xử lý tranh chấp với admin và khách. Chốt kết quả hết hạn, chỉ giải phóng tồn một lần |
| C4 | Rà soát L2 nếu bổ sung worker riêng. Nếu tác vụ chạy trong backend hiện có thì xem lại L3, không mặc định thêm container |
| Dữ liệu | Đánh giá tính hạn từ thời điểm tạo hay lưu hạn cụ thể, cách ghi nhận tác nhân hệ thống và chỉ mục tìm phiếu đến hạn |
| Nghiệm thu | Sửa AT-31 và thử trước, đúng, sau hạn. Thử xử lý lặp, lỗi giữa chừng và cạnh tranh với xác nhận |
