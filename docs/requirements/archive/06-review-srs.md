# Biên bản review SRS • Nam Thái Store

> Biên bản lịch sử của bản 1.0. Với bản hiện hành, áp dụng [SRS 1.1](../05-srs.md) và QD-25 đến QD-27. Các ví dụ trừ giỏ chỉ áp dụng cho đơn CART.

**Đầu vào** · [SRS 1.0](../05-srs.md) · [Ca sử dụng](../02-ca-su-dung.md) · [Dữ liệu](../03-mo-hinh-du-lieu.md) · [Ca nghiệm thu](../04-kiem-thu-nghiem-thu.md) · [Final Review](07-final-review.md)

**Mục đích** — Biên bản này giải thích cách rà soát yêu cầu qua từng vòng. Xem [sổ quyết định](../01-yeu-cau-nghiep-vu.md) để biết nguồn và [SRS 1.0](../05-srs.md) để tra yêu cầu đã chốt cho bản học.

## 1 · Mục tiêu và phạm vi

**Cách viết** — Nêu người dùng, công việc họ muốn hoàn thành, kết quả có thể nhận biết và nơi trách nhiệm của hệ thống kết thúc. Dùng động từ cụ thể để phân quyền. “Quản lý” có thể nghĩa là xem, tạo, sửa, xóa hoặc phê duyệt.

**Điểm tốt** — Bản học có một kho mô phỏng. Khi admin xác nhận, đơn hoàn tất ngay. Phạm vi này loại bỏ ba phần việc lớn là thanh toán, vận chuyển và kết nối kho thật.

**Vòng 1 đã chốt** — Admin xem và điều chỉnh tồn với lý do bắt buộc. FR-19 kiểm tra cả quyền, lý do và giới hạn lượng đang giữ.

**Vòng 2 đã chốt** — Mỗi tài khoản có đúng một vai trò. Đăng ký công khai tạo tài khoản khách. Tại Final Review, QD-19 bổ sung cấp sẵn admin đầu tiên.

## 2 · Quy tắc nghiệp vụ

**Cách viết** — Một dòng nên nêu điều kiện áp dụng và kết quả luôn đúng. Đặt tên rõ cho mốc thời gian. Thử thay đổi thứ tự hai sự kiện để phát hiện chỗ thiếu.

| Tình huống | Đọc quy tắc nào? | Điều cần phân biệt |
| --- | --- | --- |
| A thêm G42 vào giỏ, B mua trước | BR-003, BR-004, BR-015 | Giỏ của A không chứng minh A còn quyền mua đôi cuối |
| Giá đổi trước khi tạo phiếu | FR-08, AT-11 | QD-11 yêu cầu khách đồng ý lại giá mới trước khi tạo phiếu. |
| Giá đổi sau khi tạo phiếu | BR-016, FR-24, AT-30 | Dùng giá đã chốt kể cả khi admin chưa xác nhận |
| Phiếu chờ qua 48 giờ | BR-014, AT-31 | Không có thời hạn tự hủy. Thời gian trôi qua không tự giải phóng hàng |
| Ngừng bán SKU đã giữ | FR-17, AT-19 | QD-12 cho phép ngừng bán. Phiếu chờ được xử lý bình thường, đơn mới bị chặn. |

**Bài tập đối soát** — Khi G42 có 1 đôi và đang giữ 1, số có thể bán là 0. Admin xác nhận thì hiện có và đang giữ cùng về 0. Nếu chỉ trừ tồn hiện có, ta nhận số có thể bán là −1. Đây là lý do cần kiểm tra cả ba số thay vì chỉ nhìn trạng thái phiếu.

## 3 · Yêu cầu chức năng

**Cách viết** — Ghi ai thực hiện, sự kiện kích hoạt, điều kiện, thay đổi quan sát được, điều gì phải giữ nguyên khi bị từ chối. Nếu hai phần có thể được duyệt độc lập thì tách chúng khi viết spec chi tiết.

### 3.1 · Sản phẩm, tài khoản và giỏ

- **FR-03 / AT-02**. Trong 0.2 hai size cùng giá 500.000 ₫. Nếu giao diện luôn giữ nguyên giá của size đầu, bài thử cũ vẫn có thể qua. Bản 0.3 dùng giá khác nhau cho riêng ca này và kiểm tra cả trường hợp hết hàng.
- **FR-04**. Tách đăng ký thành công, email đã được dùng và đăng nhập sai. FR-37 chặn đăng ký bằng email đã có của khách hoặc admin (AT-58).
- **FR-06**. Với 5 đôi G41 có thể bán, giỏ đang có 3, khách thêm 3. Cần so sánh 6 với 5. FR-06 yêu cầu từ chối phần thêm và giữ nguyên 3 (AT-59). FR-28 đã chốt việc giữ giỏ theo tài khoản qua các phiên và thiết bị.

### 3.2 · Tạo và xử lý phiếu

- **FR-08** đã chốt bước xác nhận lại giá. FR-25 yêu cầu hiển thị tóm tắt và chặn bắt đầu mua từ giỏ rỗng. Mua ngay hoạt động độc lập với giỏ theo SRS 1.1.
- **FR-10** là ví dụ viết tốt. Khi thiếu G42 dù K vẫn còn, khách thấy mã thiếu, giỏ giữ nguyên, không tạo phiếu, không giữ K. Câu “hệ thống xử lý khi hết hàng” thiếu cả bốn kết quả này.
- **FR-11 và FR-29**. Khách chọn từng dòng SKU. Khi lập phiếu từ giỏ thành công, chỉ trừ lượng đã mua một lần theo BR-029. Nếu giỏ đã giảm, phần còn lại nhỏ nhất là 0. Dòng không chọn không làm thay đổi tổng, không giữ hàng và không chặn giao dịch. FR-30 tách riêng việc xem lịch sử.
- **FR-15** chỉ trả trạng thái hiện hành khi người thao tác được quyền xem phiếu. Nếu B cố hủy phiếu đã hoàn tất của A, không được tiết lộ trạng thái cho B. Kiểm tra cả AT-12 và AT-17.

### 3.3 · Quản trị

- **FR-16 và FR-17**. Đã chốt việc ngừng bán khi còn phiếu chờ và chặn đặt mới từ giỏ cũ. FR-26 chỉ cho phép xóa hẳn bản nháp chưa được tham chiếu.
- **FR-18 và FR-19**. Xem số dư và thay đổi số dư cần hai tiêu chí độc lập. Dùng trường hợp tồn hiện có 5, đang giữ 2 để thử quyền điều chỉnh và ngưỡng tối thiểu.
- **FR-20 và FR-21**. Báo cáo cần nêu ngày dùng để lọc, múi giờ, đơn vị tính và kết quả khi không có phiếu. Nên thử các phiếu sát nửa đêm. Hai đôi G41 và một cuộn K là 3 đơn vị, 2 dòng, 1 phiếu.

## 4 · Chất lượng và phép đo

**Cách viết** — Ghi điều kiện ban đầu, tác động cần thử, đại lượng đo, ngưỡng đạt và phương pháp kiểm chứng. Đừng biến ngưỡng đề xuất thành kết quả đã đo.

| Đối chiếu | Cách review |
| --- | --- |
| NFR-01 / AT-24 | Kiểm tra sử dụng bàn phím và hai chiều rộng. Duyệt thẩm mỹ bằng mẫu thiết kế riêng |
| NFR-02 / AT-09 | Dùng hai khách và hai yêu cầu độc lập. Mỗi lượt khôi phục đúng một đôi. Thực hiện 20 lượt, không có lần nào giữ vượt tồn |
| NFR-03 / AT-10 | Một khách gửi lại cùng lần đặt do mất phản hồi. Hệ thống phải nhận diện thao tác cũ. Hai lần đặt có chủ đích với nội dung giống hệt vẫn cần phân biệt được |
| NFR-04 / AT-23 | Lỗi trước khi hoàn tất phải để dữ liệu như cũ. Nếu đã hoàn tất nhưng mất phản hồi, áp dụng NFR-03. Không đảo giao dịch thành công |
| NFR-05 / AT-12, AT-22, AT-26 | Thử đọc và ghi khi không đủ quyền. Kết quả phải thể hiện cả dữ liệu trả về lẫn dữ liệu lưu trong hệ thống |
| NFR-06 / AT-32 | 95/100 lượt không quá 2 giây là mục tiêu tham khảo đến khi chốt máy đo. Số liệu đúng trong mọi lượt vẫn là yêu cầu bắt buộc |

**Đã chốt tại QD-17** — Cùng nội dung có thể là hai lần mua khác nhau. Một lần đặt có thể được gửi lại qua nhiều lần truyền. Sau khi xác thực đúng khách, nếu phiếu đã tạo thì trả phiếu cũ trước khi kiểm tra giỏ mới. Cơ chế nhận diện lần đặt sẽ được chọn khi thiết kế.

## 5 · Dữ liệu, giao diện và giới hạn tích hợp

**Cách viết** — Với mỗi thao tác quan trọng, ghi đầu vào, đầu ra, dữ liệu nào thay đổi, dữ liệu nào phải bất biến. Tránh ấn định bảng, khóa hoặc API khi yêu cầu chưa rõ.

| Thành phần | Ví dụ nên ghi rõ |
| --- | --- |
| Đầu vào của khách | Mã hàng, số lượng, ý định xác nhận, giá khách vừa xem |
| Dữ liệu của shop | Giá đang bán, số còn có thể bán và trạng thái bán của từng SKU |
| Dữ liệu phiếu cũ | Chốt tại QD-16 gồm tên, mã SKU, màu và size nếu có, số lượng, đơn giá khi tạo. Không lưu ảnh lịch sử |
| Kết quả | Mã phiếu cùng trạng thái hoặc thông tin giúp khách sửa dòng chưa hợp lệ |
| Giới hạn | Không thu tiền, không gửi lệnh cho kho thật, không cần địa chỉ giao hàng thật |

**Lịch sử mã** — Theo QD-20, admin có thể đổi mã SKU và phải giữ lịch sử mã. Kho và giỏ tiếp tục theo cùng biến thể. Theo QD-16, ticket cũ giữ nguyên mã lúc đặt.

## 6 · Ví dụ xuyên suốt

**Cách viết** — Dùng dữ liệu có thể tính bằng tay. So sánh con số trước và sau mỗi bước. Các nhánh kết thúc là các phương án độc lập.

A đặt 2 G41 giá 500.000 ₫ và 1 K giá 20.000 ₫. Kho ban đầu có 5 G41 và 8 K. Mỗi cặp số dưới đây ghi **hiện có / đang giữ**.

| Bước | G41 | K | Tổng phiếu | Doanh số từ phiếu |
| --- | --- | --- | ---: | ---: |
| Mới thêm giỏ | 5 / 0 | 8 / 0 | Chưa tạo | 0 ₫ |
| Tạo phiếu | 5 / 2 | 8 / 1 | 1.020.000 ₫ | 0 ₫ |
| Giá danh mục G41 tăng lên 550.000 ₫ | 5 / 2 | 8 / 1 | 1.020.000 ₫ | 0 ₫ |
| Nhánh A · Admin xác nhận | 3 / 0 | 7 / 0 | 1.020.000 ₫ | 1.020.000 ₫ |
| Nhánh B · Khách hủy hoặc admin từ chối | 5 / 0 | 8 / 0 | 1.020.000 ₫ | 0 ₫ |

Nếu mất phản hồi ngay sau nhánh A, khi gửi lại không được giảm tiếp kho hay tăng tiếp doanh số. Một ca “bấm nút thành công” sẽ không phát hiện được lỗi này.

## 7 · Truy vết và quyết định trước thiết kế

**Cách viết** — Đọc xuôi để biết yêu cầu được kiểm tra ở đâu. Đọc ngược để biết một test đang dựa trên quyết định nào. Khi test dựa trên đề xuất, đánh dấu chờ duyệt.

- YC-05 → QD-08 → BR-015 → FR-10 → AT-08. Khi thiếu G42, kiểm tra cả giỏ và lượng K được giữ.
- YC-09 → QD-09 → BR-016 → FR-24 → AT-30. Kiểm tra giá trên phiếu cũ và số tiền thực sự đi vào báo cáo.
- YC-02 → NFR-01 → AT-24. Bao phủ khả năng sử dụng cơ bản. Phần thẩm mỹ vẫn cần người duyệt giao diện.

### Vòng 2 · Đã chốt

| Quyết định | Quy tắc áp dụng | Ca nghiệm thu |
| --- | --- | --- |
| QD-13 · Một vai trò mỗi tài khoản | Tách quyền mua của khách và quyền xử lý phiếu của admin | AT-22, AT-37 |
| QD-14 · Giỏ gắn tài khoản | Đăng xuất kết thúc phiên, không xóa giỏ. Tài khoản khác không đọc, sửa được | AT-26, AT-38, AT-42 |
| QD-15 · Chọn dòng để mua | Chọn theo SKU, chỉ xử lý các dòng được chọn. Giữ nguyên phần còn lại | AT-08, AT-39 đến AT-42 |

### Vòng 3 · Đã chốt

| Quyết định | Hành vi có thể kiểm chứng | Ca nghiệm thu |
| --- | --- | --- |
| QD-16 · Dữ liệu lịch sử | Tên, mã SKU, màu và size nếu có, số lượng, đơn giá theo lúc đặt. Không sao lưu ảnh. Trạng thái vẫn thay đổi theo quá trình xử lý | AT-19, AT-30, AT-43 |
| QD-17 · Thử lại và mua mới | Gửi lại cùng lần đặt nhận đúng phiếu cũ, kể cả khi giỏ đã đổi. Lần mới đủ điều kiện có mã mới | AT-10, AT-44 đến AT-46 |
| QD-18 · Cạnh tranh | Thao tác hợp lệ ghi thành công trước quyết định kết quả. Bấm trước nhưng thất bại không giành quyền xử lý | AT-14, AT-17, AT-47, AT-48 |

### Final Review · Đã chốt

Xem [QD-19 đến QD-24 và các tình huống kiểm chứng](07-final-review.md). Các quyết định này hoàn tất phạm vi SRS 1.0 cho bản học.
