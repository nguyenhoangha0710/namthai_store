# 02 • Ca sử dụng và quy tắc xử lý

[Phạm vi và quyết định](01-yeu-cau-nghiep-vu.md) · [Mô hình dữ liệu](03-mo-hinh-du-lieu.md) · [Kiểm thử](04-kiem-thu-nghiem-thu.md)

**Bản 1.1** · Tra cứu [SRS](05-srs.md) theo mã UC, YC và QD. Không có tác nhân kho hoặc cổng thanh toán thật trong bản học.

## 1. Tác nhân và quyền

| Thao tác | Khách vãng lai | Khách đã đăng nhập | Admin |
| --- | --- | --- | --- |
| Xem, tìm và lọc sản phẩm đang bán | Có | Có | Có |
| Thêm, sửa, xóa dòng trong giỏ | Không | Giỏ của mình | Không |
| Mua ngay một SKU | Mời đăng nhập | Có, không cần giỏ | Không |
| Mua từ giỏ | Không | Lựa chọn trên giao diện giỏ của mình | Không |
| Xem ticket | Không | Của mình | Xem tất cả |
| Hủy ticket đang chờ | Không | Chỉ phiếu của mình | Dùng chức năng từ chối có lý do |
| Xác nhận hoặc từ chối ticket | Không | Không | Có |
| Quản lý sản phẩm, tồn kho, báo cáo | Không | Không | Có |

Đề xuất kiểm tra quyền tại nơi xử lý yêu cầu. Việc ẩn nút trên giao diện chỉ giúp khách biết họ làm được gì. Tài khoản khách không thể tự cấp quyền admin.

## 2. Hành trình chính

```mermaid
flowchart TD
    A[Xem sản phẩm] --> B[Chọn màu và size nếu có]
    B --> C{Tài khoản đang dùng?}
    C -- Chưa đăng nhập --> D[Đăng nhập và quay lại sản phẩm]
    C -- Admin --> X[Dùng tài khoản khách riêng để mua]
    D --> B
    C -- Mua ngay bằng tài khoản khách --> N1[Chọn một SKU và số lượng]
    N1 --> G
    C -- Khách mua từ giỏ --> E[Thêm SKU vào giỏ của tài khoản]
    E --> F[Chọn các dòng trên frontend]
    F --> R{Đã chọn ít nhất một dòng?}
    R -- Không --> F
    R -- Có --> G[Xem tổng đã chọn và gửi yêu cầu]
    S[Khách đã xác thực thử lại lần đặt cũ] --> T{Lần đặt này của khách đã có phiếu?}
    T -- Có --> U[Trả phiếu cũ, giữ nguyên giỏ và kho]
    T -- Chưa có --> Y[Kiểm tra yêu cầu gốc và các dòng đã chọn]
    Y --> V{Các SKU đã chọn đều đang bán?}
    G --> T
    V -- Không --> W[Báo mặt hàng ngừng bán, giữ giỏ]
    V -- Có --> P{Giá đúng như khách đã duyệt?}
    P -- Không --> Q[Hiện giá cũ, giá mới và tổng mới]
    Q -- Đồng ý --> G
    Q -- Chưa đồng ý --> Z[Giữ nguyên giỏ, chưa tạo phiếu]
    P -- Có --> H{Các SKU đã chọn còn đủ?}
    H -- Không --> I[Báo dòng thiếu và giữ nguyên giỏ]
    I --> B
    H -- Có --> J[Tạo phiếu và giữ hàng. Chỉ trừ giỏ nếu mua từ giỏ]
    J --> K[Admin kiểm tra]
    K --> L[Hoàn tất: coi như khách đã nhận, trừ tồn và tính doanh số]
    K --> N[Đã từ chối: ghi lý do và giải phóng hàng]
    J --> O[Khách tự hủy: giải phóng hàng]
```

Chỉ một nhánh kết thúc được thực hiện. Xác nhận, trừ tồn và ghi nhận doanh số là một kết quả nghiệp vụ duy nhất.

## 3. Ca sử dụng

### UC-01 · Tìm và chọn sản phẩm — YC-01, YC-02

**Mục tiêu** — Khách tìm được mặt hàng phù hợp và biết mình đang chọn phiên bản nào.

1. Khách chọn nhóm hàng, tìm theo tên hoặc lọc theo môn thể thao.
2. Mở chi tiết, xem ảnh, mô tả, giá và các lựa chọn hợp lệ.
3. Với mẫu có nhiều size, hệ thống chờ khách chọn size. Size hết hàng vẫn xem được giá và không thể mua. Chọn đủ thuộc tính để xác định một SKU. Ví dụ giày trắng size 41 và giày trắng size 42 là hai SKU riêng.
4. Giao diện nhận giá và số lượng có thể bán theo SKU qua WebSocket. Băng keo chỉ có một SKU, không yêu cầu chọn size.
5. Chọn **Mua ngay** để xem tóm tắt cho SKU hiện tại hoặc thêm vào giỏ. Đăng nhập bằng vai trò khách trước khi mua.

**Ngoại lệ** — Không có kết quả thì cho phép bỏ lọc. Tổ hợp không sản xuất hiển thị khác với tổ hợp có bán nhưng đã hết. Không để khách mua một SKU khác thay cho SKU hết hàng.

### UC-02 · Xác thực — YC-03, QD-01, QD-13, QD-19, QD-28, QD-29

Theo [ADR-006](../adr/adr-006-authentication-authorization.md), mỗi thiết bị có thể mở phiên riêng. Đăng xuất thu hồi ngay phiên hiện tại. Khách đăng nhập lại sau tối đa 7 ngày. Admin đăng nhập lại sau tối đa 8 giờ hoặc sau 30 phút không hoạt động, tùy điều kiện nào đến trước. Làm mới token không gia hạn các mốc này.

Tài khoản admin đầu tiên được tạo sẵn khi khởi tạo cửa hàng. Quy trình này tách khỏi đăng ký công khai.

Khách tự đăng ký bằng email và mật khẩu, sau đó đăng nhập bằng tài khoản vừa tạo (QD-06). Mỗi tài khoản có đúng một vai trò. Đăng ký công khai chỉ cấp vai trò khách. Tài khoản admin không được dùng giỏ hoặc tạo phiếu mua. Từ chối đăng ký trùng email, không thay đổi tài khoản đã tồn tại (QD-23).

Khách vãng lai nhấn thêm giỏ sẽ được mời đăng nhập. Đề xuất giữ lại trang và lựa chọn trước đó để khách xác nhận thêm sau khi đăng nhập. Đăng nhập lỗi hoặc hủy giữa chừng không tạo giỏ có hàng, ticket hay lượt giữ hàng. Đăng xuất xong không xem được giỏ hoặc ticket cá nhân trên thiết bị bằng phiên cũ.

### UC-03 · Quản lý giỏ — YC-04, QD-01, QD-03, QD-14, QD-15

- Khách đã đăng nhập thêm SKU đang bán, chọn số lượng nguyên dương, sửa số lượng hoặc xóa dòng. Thêm lại đúng SKU thì cộng dồn. Khác màu hoặc size thì tách dòng.
- Kiểm tra tổng số lượng của cùng SKU sau khi cộng thêm. Nếu đang có 3, thêm 3 nhưng chỉ có thể bán 5, từ chối và giữ nguyên 3. Khi đặt, kiểm tra lại số khách đã chọn.
- Giỏ **không giữ hàng**. Hai khách vẫn có thể cùng đưa đôi cuối vào giỏ. Kiểm tra lại khi tạo phiếu là bắt buộc.
- Khi khách đăng xuất, kết thúc phiên nhưng giữ các dòng và số lượng theo tài khoản. Đăng nhập lại trên thiết bị khác vẫn thấy giỏ của mình. Người dùng khác trên thiết bị cũ không được đọc hoặc sửa giỏ này.
- Checkbox và tổng tạm tính do frontend quản lý. Chọn hoặc bỏ chọn không ghi máy chủ, không làm đổi giỏ. Đăng xuất hoặc đổi tài khoản phải xóa lựa chọn trên thiết bị.

### UC-04 · Đặt mua mô phỏng — YC-05, QD-02, QD-03, QD-15 đến QD-17, QD-21, QD-22, QD-25 đến QD-27

**Điều kiện** — Khách đăng nhập. Mua ngay chọn một SKU và số lượng trên trang sản phẩm, không cần giỏ. Mua từ giỏ chọn ít nhất một dòng. Chặn bắt đầu từ giỏ rỗng. Đã chọn trên thiết bị này thì dù giỏ trên thiết bị khác bị xóa, vẫn kiểm tra theo đúng lượng gửi mua.

1. Hiển thị các dòng đã chọn, số lượng, đơn giá, tổng tiền và thông báo “Đây là đơn mô phỏng. Bạn sẽ không bị trừ tiền và shop sẽ không giao hàng.”
2. Khi khách xác nhận, gửi nguồn mua, mã yêu cầu và từng SKU kèm số lượng, giá đã đồng ý. Sau xác thực, kiểm tra lần đặt đã thành công trước khi xét điều kiện mới. Máy chủ kiểm tra dữ liệu gửi lên và đối chiếu giá, trạng thái bán, tồn. Chỉ xét các dòng gửi mua.
3. Tạo phiếu và giữ hàng trong cùng giao dịch. Mua ngay giữ nguyên toàn bộ giỏ. Chỉ khi mua từ giỏ mới trừ phần đã mua khỏi các dòng tương ứng trong giỏ mới nhất, xóa dòng về 0 và bỏ qua dòng đã bị xóa.
4. Khách thấy mã phiếu, trạng thái **Chờ xác nhận** và thông tin giữ hàng. Phiếu xuất hiện trong danh sách chờ của admin.

**Cập nhật trong lúc chọn** — Giá hoặc lượng có thể bán thay đổi thì cập nhật đúng SKU qua WebSocket. Giữ riêng giá đã đồng ý, yêu cầu khách xác nhận lại mọi thay đổi giá của dòng đặt. Nếu thiếu thì báo rõ và không tự giảm số lượng. Kết nối lại phải lấy lại dữ liệu hiện hành.

**Giỏ tăng trên thiết bị khác (QD-21)** — Điện thoại yêu cầu 1 G41, máy tính vừa tăng giỏ lên 3 G41. Nếu kho còn ít nhất 1 đôi, giá đã được khách đồng ý và SKU đang bán, tạo phiếu 1 đôi. Giỏ còn 2 đôi không được giữ hàng. Không tự đổi số đặt thành 3. Khi thử lại lần đã thành công, trả phiếu cũ trước khi xử lý giỏ.

**Giỏ giảm hoặc dòng đã bị xóa (QD-22)** — Điện thoại đã chọn 3 đôi. Máy tính giảm còn 1 hoặc xóa dòng. Khi điện thoại gửi, vẫn đặt 3 nếu SKU còn bán, giá đã được đồng ý và có đủ 3 đôi. Nếu không đủ, giữ nguyên giỏ mới nhất và không giữ hàng. Khi thành công, phần còn lại bằng max(0, số trong giỏ mới nhất − số vừa mua). Không khôi phục dòng đã xóa. Thay đổi giá vẫn yêu cầu đồng ý lại cho đúng số lượng của lần đặt.

**Đã chốt (QD-08, QD-09)** — Nếu thiếu dù chỉ một dòng đã chọn, từ chối toàn bộ, giữ nguyên giỏ, không giữ hàng một phần và chỉ rõ dòng cần sửa. Khi tạo phiếu thành công, lưu giá từng dòng để tính doanh số về sau.

**Giá và trạng thái bán (QD-11, QD-12)** — Nếu giá của một dòng đã chọn đổi trước khi tạo phiếu, hiển thị giá cũ, giá mới và tổng mới. Chưa được khách xác nhận lại thì giữ nguyên giỏ, không tạo phiếu hoặc giữ hàng. Khi khách đồng ý, kiểm tra lại giá, trạng thái bán và lượng có thể bán. SKU ngừng bán không được nhận phiếu mới, kể cả từ giỏ cũ.

**Lưu lịch sử (QD-16)** — Khi tạo phiếu, chốt tên sản phẩm, mã SKU, màu và size nếu có, số lượng và đơn giá trên từng dòng. Không sao lưu ảnh vào lịch sử phiếu.

**Thử lại hoặc mua thêm (QD-17)** — Sau khi xác thực đúng chủ sở hữu, nếu lần đặt đã có phiếu, trả phiếu đó trước khi kiểm tra giỏ hiện tại. Giỏ có thể đã trống hoặc chứa hàng khách vừa thêm lại. Hai lần gửi đồng thời của cùng lần đặt chỉ sinh một phiếu. Khách chủ động đặt tiếp là một lần mua mới và phải qua kiểm tra lại, dù toàn bộ dòng hàng giống phiếu trước.

### UC-05 · Theo dõi và xử lý ticket — YC-05, YC-07, QD-02, QD-16, QD-18

- Chi tiết phiếu dùng dữ liệu lúc đặt theo QD-16 và trạng thái hiện hành. FR-30 cho khách tra cứu lịch sử các phiếu của mình.
- Admin lọc phiếu chờ, mở chi tiết, đối chiếu lượng đã giữ và xác nhận. Phiếu chuyển ngay sang **Hoàn tất** và khách thấy “Đã nhận hàng (mô phỏng)” (QD-04). Mỗi phiếu chỉ chuyển sang trạng thái kết thúc một lần.
- Khách được hủy ticket của chính mình khi còn chờ. Admin được từ chối ticket đang chờ và phải ghi lý do (QD-05). Cả hai trường hợp đều trả lại lượng có thể bán, giữ nguyên tồn hiện có và không ghi nhận doanh số.
- Theo QD-07, phiếu chờ không tự hết hạn. Hàng được giữ tới khi admin xác nhận, từ chối hoặc khách hủy. Phiếu bị quên có thể khóa hàng lâu.
- Khi xác nhận, hủy hoặc từ chối cạnh tranh, chỉ thao tác hợp lệ được ghi thành công trước có hiệu lực (QD-18). Thao tác sai quyền, thiếu lý do hoặc thất bại giữa chừng không giành quyền xử lý. Người đến sau có quyền xem thì nhận trạng thái cuối, không cập nhật kho hay doanh số lần nữa.

### UC-06 · Quản lý sản phẩm — YC-06, QD-03, QD-19, QD-20

Admin tạo sản phẩm với tên, nhóm, mô tả, ảnh, môn phù hợp và ít nhất một SKU trước khi mở bán. Từng SKU có mã duy nhất, lựa chọn hợp lệ, giá bán và trạng thái. Admin xem danh sách, xem chi tiết, cập nhật thông tin hoặc xóa.

**Ngừng bán (QD-12)** — Cho phép ngừng bán cả khi có phiếu đang chờ. Chặn đặt mới, giữ nguyên lượng giữ và đơn giá của phiếu cũ. Admin vẫn xác nhận hoặc từ chối, chủ phiếu vẫn hủy được theo UC-05.

**Đổi mã và xóa (QD-20)** — Admin đổi mã kể cả khi đã bán. Chỉ chấp nhận mã chưa từng dùng. Lưu mã trước và sau mỗi lần đổi, cấm gán mã đã nghỉ cho chính SKU cũ hoặc SKU khác. Giỏ và kho tiếp tục tham chiếu cùng biến thể. Phiếu cũ hiển thị mã tại lúc đặt, phiếu mới ghi mã hiện hành. Chỉ xóa hẳn bản nháp chưa được tham chiếu. Sản phẩm từng mở bán chỉ có thể ngừng bán.

### UC-07 · Kiểm tra và điều chỉnh tồn kho — YC-08, QD-03, QD-10, QD-19

Tạo SKU mới với cả ba số hiện có, đang giữ và có thể bán bằng 0. Admin nhập kho lần đầu qua thao tác điều chỉnh có lý do như các lần sau. Đổi mã SKU không khởi tạo lại kho.

Admin tìm theo tên hoặc mã SKU để xem **tồn hiện có, đang giữ, có thể bán**. Admin tự nhập hoặc xuất thủ công với lý do bắt buộc trong kho mô phỏng. Không có bước kiểm kê hoặc kết nối kho thật. Xác nhận ticket đã trừ kho, không cần xuất thủ công thêm cho ticket đó. Từ chối khi thiếu lý do hoặc số mới thấp hơn lượng đang giữ. Khi hợp lệ, lưu lý do và cập nhật tồn, giữ nguyên lượng đang giữ và doanh số. Đề xuất ghi thêm người thực hiện, thời điểm và mức thay đổi để tra cứu lịch sử.

### UC-08 · Báo cáo doanh số — YC-09, QD-02

Admin chọn một ngày hoặc khoảng ngày, xem số phiếu đã xác nhận, số lượng sản phẩm và tổng giá trị mô phỏng. Lọc theo thời điểm xác nhận ở múi giờ Việt Nam và dùng VND. Phiếu tạo hôm qua nhưng xác nhận hôm nay thuộc báo cáo hôm nay.

**Cách tính theo QD-02 và QD-09** — Cộng một lần cho mỗi dòng của phiếu đã xác nhận trong kỳ, lấy số lượng nhân với đơn giá đã lưu khi đặt. Không tính lại theo giá mới trong danh mục. Kỳ không có phiếu hợp lệ hiển thị 0. Chưa tính phí vận chuyển, chiết khấu hay hoàn trả.
