# Nam Thái Store • Bài toán kinh doanh và phạm vi

**Bản 1.1 · Yêu cầu nghiệp vụ**
Nguồn yêu cầu là mô tả mới của chủ dự án trong cuộc trao đổi này. [Logo người dùng cung cấp](../assets/nam-thai-store.png) là tài sản tham khảo cho thiết kế.

## 1. Mục tiêu

Nam Thái muốn bán nhiều loại đồ thể thao trên một website. Khách cần tìm đúng món cho môn mình chơi, chọn đúng phiên bản và gửi yêu cầu mua. Admin cần biết khách chọn gì, còn bao nhiêu hàng và giá trị các giao dịch được ghi nhận trong quá trình mô phỏng.

**Ticket** là phiếu yêu cầu mua chứa một hoặc nhiều dòng hàng. Hệ thống lưu phiếu để admin xử lý nội bộ. “Gửi kho” trong phiên bản này chỉ là một bước mô phỏng. Website không chuyển yêu cầu cho kho thật, không thu tiền, không giao hàng và không ghi nhận doanh thu kế toán.

Phiên bản mới lấy việc tạo ticket trong website làm đích của hành trình mua. Hỏi qua Zalo có thể bổ sung như một kênh tư vấn, chưa thuộc luồng bắt buộc.

## 2. Yêu cầu gốc

| Mã | Nhu cầu chủ dự án đã nêu | Ai sử dụng |
| --- | --- | --- |
| YC-01 | Danh mục có giày, đồ thể thao và phụ kiện | Mọi người |
| YC-02 | Giao diện đẹp, dễ tương tác | Khách và admin |
| YC-03 | Cho phép xem ở chế độ khách và đăng nhập | Khách |
| YC-04 | Thêm sản phẩm vào giỏ hàng | Khách |
| YC-05 | Mua ngay hoặc đặt từ giỏ để tạo ticket mô phỏng | Khách |
| YC-06 | Tạo, xem, sửa và xóa sản phẩm (CRUD) | Admin |
| YC-07 | Xem và xác nhận ticket | Admin |
| YC-08 | Kiểm tra tồn kho | Admin |
| YC-09 | Xem báo cáo doanh số | Admin |

### Quyết định đã được chủ dự án xác nhận

| Mã | Quyết định | Tác động |
| --- | --- | --- |
| QD-01 | Khách chưa đăng nhập chỉ được xem. Phải đăng nhập mới được thêm vào giỏ. | Kiểm tra quyền khi ghi giỏ và khi tạo ticket, kể cả yêu cầu gửi trực tiếp. |
| QD-02 | Giữ hàng ngay khi tạo ticket. Admin xác nhận mới trừ tồn và tính doanh số mô phỏng. | Thêm vào giỏ chưa giữ hàng. Phiếu đang chờ chưa được tính vào doanh số. |
| QD-03 | Một kho mô phỏng, quản lý theo mã hàng (SKU), phân biệt màu và size nếu có. | Mỗi tổ hợp bán được có tồn riêng. Sản phẩm không có lựa chọn vẫn có mã hàng. |
| QD-04 | Khi admin xác nhận, coi như khách đã nhận hàng. | Ticket chuyển thẳng sang Hoàn tất. Không xây quy trình vận chuyển trong bản học. |
| QD-05 | Khi còn chờ, khách được hủy phiếu của mình. Admin được từ chối kèm lý do. | Giải phóng hàng và không ghi nhận doanh số trong cả hai trường hợp. |
| QD-06 | Khách tự đăng ký và đăng nhập bằng email và mật khẩu. | Khách có tài khoản riêng để sử dụng giỏ và theo dõi phiếu. |
| QD-07 | Giữ hàng đến khi admin xử lý hoặc khách hủy. | Bản học không tự hết hạn ticket. |
| QD-08 | Thiếu bất kỳ SKU nào khách chọn mua thì báo dòng thiếu, giữ nguyên giỏ và không tạo ticket. | Không giữ một phần hàng trong lần đặt thất bại. |
| QD-09 | Dùng đơn giá tại thời điểm tạo ticket cho doanh số. | Đổi giá danh mục sau đó không làm đổi số tiền của phiếu đã tạo. |
| QD-10 | Admin được điều chỉnh tồn kho theo SKU và phải ghi lý do. | Không được giảm tồn hiện có thấp hơn số đang giữ. Điều chỉnh không tạo doanh số. |
| QD-11 | Khi đơn giá của dòng đã chọn thay đổi trước lúc tạo phiếu, khách phải xác nhận lại. | Hiển thị giá cũ, giá mới và tổng mới. Chưa đồng ý thì giữ nguyên giỏ, không tạo phiếu hay giữ hàng. |
| QD-12 | Cho phép ngừng bán khi còn phiếu chờ. | Chặn mua mới, giữ nguyên các phiếu đã tạo và tiếp tục xử lý theo giá đã chốt. |
| QD-13 | Mỗi tài khoản chỉ có một vai trò, khách hàng hoặc admin. | Đăng ký công khai tạo khách hàng. Admin muốn mua hàng dùng tài khoản khách riêng. |
| QD-14 | Lưu giỏ theo tài khoản khách hàng. | Đăng xuất không xóa giỏ. Đăng nhập cùng tài khoản trên thiết bị khác vẫn thấy các dòng và số lượng. |
| QD-15 | Khi mua từ giỏ, khách chọn từng dòng SKU. | Phần đặt và phép trừ giỏ chỉ áp dụng cho các dòng đã chọn. Xem QD-25, QD-26. |
| QD-16 | Lưu bản chụp dữ liệu của từng dòng tại lúc tạo ticket, không lưu ảnh lịch sử. | Giữ nguyên tên, mã SKU, màu và size nếu có, số lượng, đơn giá. Đổi danh mục không sửa phiếu cũ. |
| QD-17 | Cùng khách thử lại cùng lần đặt thì trả ticket đã tạo. Lần mua mới hợp lệ tạo ticket mới. | Không lặp thao tác trên giỏ, kho hoặc doanh số. Hai lần mua độc lập được phép trùng nội dung. |
| QD-18 | Thao tác hợp lệ được hệ thống ghi thành công trước quyết định trạng thái cuối của phiếu chờ. | Mọi thao tác đến sau giữ nguyên kết quả. Thứ tự bấm trên thiết bị không quyết định bên thắng. |
| QD-19 | Tạo sẵn admin đầu tiên. Mỗi SKU mới có tồn hiện có và lượng giữ bằng 0. | Lần nhập đầu dùng đúng thao tác điều chỉnh kho có lý do của admin. |
| QD-20 | Admin được đổi mã SKU sau khi mở bán. Lưu lịch sử mã, không dùng lại mã cũ. Chỉ xóa hẳn bản nháp chưa được tham chiếu. | Đổi mã giữ nguyên biến thể, kho, giỏ, phiếu và lịch sử giao dịch. |
| QD-21 | Khi giỏ tăng trên thiết bị khác, mua đúng số lượng khách chọn trên thiết bị gửi đơn. | Đang có 3, đặt 1 thì còn 2. Gửi lại cùng lần đặt không trừ lần nữa. |
| QD-22 | Nếu thiết bị khác giảm số lượng hoặc xóa dòng, lần đặt hợp lệ vẫn mua đủ số lượng khách đã chọn trên thiết bị gửi. | Không ghi số âm hay tạo lại dòng đã xóa. Phải còn đủ tồn cho toàn bộ số đặt. |
| QD-23 | Giữ tìm kiếm, lọc, đăng xuất, chặn email trùng, kiểm tra tổng số lượng, tóm tắt mua mô phỏng, lịch sử cá nhân và báo cáo theo ngày Việt Nam. | Các yêu cầu FR-02, FR-06, FR-07, FR-21, FR-25, FR-30 và FR-37 thuộc phạm vi bản học. |
| QD-24 | Duyệt NFR-01 đến NFR-05. Mục tiêu NFR-06 chỉ để tham khảo đến khi chốt máy đo. | Chưa dùng ngưỡng 95/100 lượt trong 2 giây để chặn nghiệm thu. Báo cáo vẫn phải đúng. |
| QD-25 | Khách đã đăng nhập có thể Mua ngay một SKU với số lượng mong muốn hoặc mua các dòng đã chọn từ giỏ. | Không bắt buộc thêm vào giỏ trước khi Mua ngay. Cả hai cách cùng tạo phiếu mô phỏng. |
| QD-26 | Checkbox chỉ lưu ở frontend. Bỏ hai bảng trung gian cho lần đặt và dòng đặt tạm. | Lưu giỏ và số lượng theo tài khoản. Khi đặt thành công, lưu mã lần đặt trực tiếp trên ticket. |
| QD-27 | Cập nhật giá và tồn khả dụng theo SKU qua WebSocket. | Hiển thị thay đổi khi đang xem. Khi gửi đơn vẫn đối chiếu giá, tình trạng bán và tồn tại máy chủ. |
| QD-28 | Đăng xuất chỉ kết thúc phiên hiện tại, thu hồi ngay cả khi access JWT còn hạn. | Phiên khác trên thiết bị độc lập vẫn dùng được, giỏ đi cùng tài khoản. Xem [ADR-006](../adr/adr-006-authentication-authorization.md). |
| QD-29 | Khách tối đa 7 ngày. Admin tối đa 8 giờ, hết phiên sau 30 phút không hoạt động. | Tính từ lúc đăng nhập, làm mới token không kéo dài hạn tuyệt đối hoặc thay cho hoạt động admin. |
| QD-30 | Chỉ chủ phiếu được biết trạng thái qua API cá nhân. | Sai chủ và ID không tồn tại cùng trả 404, kiểm tra trước trạng thái. |

Xem [SRS mục 2](05-srs.md) để đối chiếu các quyết định với mã BR và yêu cầu phần mềm.

## 3. Danh mục cần hỗ trợ

| Nhóm | Ví dụ loại sản phẩm | Thuộc tính gợi ý, tùy loại |
| --- | --- | --- |
| Giày | Giày đá bóng, cầu lông, bóng chuyền, chạy bộ, gym | Size số, màu, loại mặt sân nếu có |
| Đồ thể thao | Đồ đá bóng, cầu lông, bóng chuyền, đồ bộ, áo khoác, áo giữ nhiệt | Size chữ, màu, kiểu dáng |
| Phụ kiện | Balo, tất, băng keo, bóng, chai xịt khử mùi | Kích cỡ bóng, dung tích, màu hoặc không có lựa chọn |

**Phân loại đã chốt khi thiết kế dữ liệu (bài 6)** — Mỗi mẫu sản phẩm thuộc một loại chính trong cây danh mục. Một mẫu có thể có nhiều ảnh, mỗi ảnh dùng chung hoặc được gắn riêng với một SKU của mẫu. Xem [thiết kế dữ liệu](../architecture/13-database-design.md).

**Ví dụ** — Tách nhóm hàng, loại sản phẩm và môn thể thao. Một bộ đồ đá bóng thuộc nhóm Đồ thể thao, môn Đá bóng. Khi khách lọc theo môn Đá bóng, kết quả có thể gồm giày, quần áo và bóng. Một đôi tất có thể dùng cho nhiều môn. Không buộc mọi món phải có size giày hoặc thuộc đúng một môn.

## 4. Ba tình huống dùng để kiểm tra thiết kế

1. Khách tìm giày đá bóng trên điện thoại, chọn đúng màu và size, đăng nhập để thêm giỏ rồi kiểm tra lại lựa chọn trong giỏ.
2. Khách mua áo size M và một cuộn băng keo không phân size trong cùng lần đặt. Hệ thống cần xử lý cả hai loại mà không bắt chọn thuộc tính không tồn tại.
3. Admin sửa giá một đôi giày sau khi khách đã tạo ticket. Người xem phiếu cũ cần hiểu được chính xác khách đã đặt gì, giá nào và thời điểm nào.

## 5. Định hướng trải nghiệm đề xuất

Logo có nền kem, chi tiết vàng kim, giày và bóng đá. Có thể dùng nền sáng, chữ tối, vàng làm điểm nhấn. Dòng chữ “Football Shoes” trên logo không giới hạn ba nhóm hàng đã yêu cầu. Dùng tên Nam Thái Store và hình ảnh của cả ba nhóm để khách nhận ra phạm vi cửa hàng.

| Màn hình | Việc người dùng cần làm được |
| --- | --- |
| Trang chủ và danh sách | Nhận ra ba nhóm hàng, tìm theo tên hoặc lọc theo môn, bỏ lọc khi không có kết quả |
| Chi tiết | Chọn SKU và số lượng để Mua ngay hoặc thêm giỏ. Cập nhật giá và tình trạng theo SKU qua WebSocket |
| Giỏ và xác nhận | Chọn dòng, sửa số lượng, xóa dòng, xem tổng phần đã chọn, nhận biết đây là mua mô phỏng trước khi gửi |
| Kết quả | Thấy mã ticket, trạng thái và việc cần làm tiếp theo |
| Admin | Xem danh sách ticket chờ xử lý, mở chi tiết, đối chiếu tồn và xem báo cáo theo kỳ |

**Tiêu chí thử giao diện** — Ở màn hình rộng 360 px và 1280 px, luồng mua đọc được, không phải cuộn ngang, nút chính không che nội dung. Dùng bàn phím để thực hiện luồng mua, nhìn được vị trí đang chọn. Phân biệt hết hàng, đã chọn và lỗi bằng chữ hoặc biểu tượng kèm nhãn. Đánh giá “đẹp” bằng duyệt wireframe và mẫu giao diện với chủ dự án trước khi lập trình.

## 6. Ranh giới bản đầu

- **Cần có** — YC-01 đến YC-09 cùng các quyết định QD-01 đến QD-30.
- **Đề xuất cho phiên bản sau** — Cảnh báo chủ động khi tồn thấp và giao diện tra cứu lịch sử thao tác admin.
- **Để sau** — Tích hợp thanh toán, vận chuyển và kho thật, mã giảm giá, đánh giá sản phẩm, tích điểm, đề xuất cá nhân hóa.
- **Công nghệ** · Xem [phương án C đã chốt](../architecture/16-tech-stack.md). Đã chốt [xác thực và phân quyền](../adr/adr-006-authentication-authorization.md). Hạ tầng còn mở.
