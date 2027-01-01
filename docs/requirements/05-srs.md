# Nam Thái Store • Đặc tả yêu cầu phần mềm (SRS)

**SRS 1.1 · Phương án C + [bổ sung xác thực ADR-006](../adr/adr-006-authentication-authorization.md)** — [Quyết định QD-25 đến QD-27](01-yeu-cau-nghiep-vu.md) bổ sung Mua ngay, lựa chọn tạm trên frontend và cập nhật giá, tồn qua WebSocket. [Bản duyệt 1.0](archive/07-final-review.md) là mốc lịch sử.
[BRD rút gọn](01-yeu-cau-nghiep-vu.md) · [Ca sử dụng](02-ca-su-dung.md) · [Mô hình nghiệp vụ](03-mo-hinh-du-lieu.md) · [Ca nghiệm thu](04-kiem-thu-nghiem-thu.md) · [Hướng dẫn đọc](../learning/huong-dan-phan-biet-yeu-cau.md) · [Review từng mục](archive/06-review-srs.md)

## 1. Mục tiêu và phạm vi

Khách cần chọn đúng mặt hàng thể thao và gửi yêu cầu mua. Shop cần biết hàng nào đã được giữ, còn bán được bao nhiêu và giá trị phiếu đã hoàn tất. Bản học mô phỏng một kho và việc nhận hàng. Admin tự quản lý nhập và xuất thủ công, không có quy trình kiểm kê. Khi admin xác nhận ticket, hệ thống trừ kho theo BR-006. Không thu tiền, gọi kho thật, giao vận hoặc hạch toán kế toán.

**Ranh giới người dùng** — Khách vãng lai xem hàng và tự đăng ký. Mỗi tài khoản có đúng một vai trò. Khách đã đăng nhập quản lý giỏ và phiếu của mình. Admin muốn mua phải dùng một tài khoản khách riêng. Admin quản lý sản phẩm, xem và điều chỉnh tồn có lý do, xử lý phiếu và xem báo cáo. Không có tài khoản nhân viên kho riêng trong bản này.

**Thuật ngữ** — Một sản phẩm có thể có nhiều mã hàng (SKU). Giày trắng size 41 và 42 là hai SKU. Mỗi dòng giỏ hoặc phiếu chỉ trỏ tới một SKU. Phần đặt mua gồm các biến thể và số lượng đã chọn cho lần đặt của khách. Giỏ hiện tại có thể đã thay đổi sau thời điểm chọn. Định danh biến thể giữ nguyên dù admin đổi mã SKU. Ticket và phiếu là một. Một lần đặt là một ý định mua của khách, có thể được gửi nhiều lần nhưng chỉ tạo tối đa một phiếu. “Thử lại” tiếp tục cùng lần đặt. “Mua thêm” bắt đầu lần đặt khác. “Doanh số” trong toàn bộ SRS là giá trị hàng mô phỏng đã hoàn tất.

### Cách duyệt
- **Gốc** chỉ yêu cầu từ YC hoặc quyết định QD. **Suy ra** chỉ hệ quả cần có để đáp ứng đúng nghiệp vụ. Cả hai thuộc phạm vi bản học. NFR-06 là mục tiêu tham khảo. Đây là mốc yêu cầu, chưa phải kết quả triển khai hoặc nghiệm thu.
- Mỗi FR có nguồn và ca kiểm tra. QD-25 đến QD-27 cập nhật phạm vi của QD-15 và giữ nguyên QD-21, QD-22 cho các đơn từ giỏ.
- Bản này mô tả hành vi nhìn thấy được. Xem [lựa chọn công nghệ](../architecture/16-tech-stack.md) và [ADR-004 về giao dịch, cạnh tranh và gửi lặp](../adr/adr-004-transaction-concurrency-idempotency.md) cho quyết định triển khai.

## 2. Quy tắc nghiệp vụ

| Mã | Quy tắc áp dụng | Căn cứ |
| --- | --- | --- |
| BR-001 | Khách vãng lai được xem hàng đang bán. | Gốc · QD-01 |
| BR-002 | Phải đăng nhập bằng tài khoản khách để thêm hàng vào giỏ và đặt mua. | Gốc · QD-01 |
| BR-003 | Thêm, sửa hoặc xóa dòng giỏ không giữ hay giải phóng hàng. | Gốc · QD-02 |
| BR-004 | Chỉ khi tạo phiếu thành công mới giữ số lượng đã đặt cho từng SKU. | Gốc · QD-02 |
| BR-005 | Một kho quản lý tồn riêng cho từng SKU, phân biệt cả màu và size khi có. | Gốc · QD-03 |
| BR-006 | Admin xác nhận phiếu đang chờ thì trừ số đã đặt khỏi cả tồn hiện có và lượng đang giữ. | Gốc · QD-02 |
| BR-007 | Xác nhận kết thúc giao dịch ngay, coi như khách đã nhận hàng mô phỏng. | Gốc · QD-04 |
| BR-008 | Chỉ phiếu hoàn tất được tính doanh số, đúng một lần, tại thời điểm admin xác nhận. | Gốc · QD-02, QD-04 |
| BR-009 | Khách chỉ được hủy phiếu của chính mình khi phiếu còn chờ. | Gốc · QD-05 |
| BR-010 | Admin chỉ được từ chối phiếu còn chờ và phải cung cấp lý do. | Gốc · QD-05 |
| BR-011 | Hủy hoặc từ chối trả lại phần giữ, giữ nguyên tồn hiện có và không ghi nhận doanh số. | Gốc · QD-05 |
| BR-012 | Khách tự đăng ký và đăng nhập bằng email, mật khẩu. | Gốc · QD-06 |
| BR-013 | Có thể bán theo số lượng = hiện có − đang giữ. SKU ngừng bán không nhận đặt mới dù số này dương. Với từng SKU, 0 ≤ đang giữ ≤ hiện có. | Suy ra · BR-004, BR-005 |
| BR-014 | Phiếu chờ giữ hàng đến khi admin xác nhận, admin từ chối hoặc khách hủy. Bản học không tự hết hạn. | Gốc · QD-07 |
| BR-015 | Phải đủ hàng cho tất cả dòng được chọn. Thiếu bất kỳ dòng đã chọn nào thì không tạo phiếu, không giữ dòng nào và giữ nguyên toàn bộ giỏ. | Gốc · QD-08, QD-15 |
| BR-016 | Chốt đơn giá từng SKU tại thời điểm tạo phiếu. Doanh số dùng đơn giá đó dù admin đổi giá trước khi xác nhận. | Gốc · QD-09 |
| BR-017 | Chỉ admin được điều chỉnh tồn hiện có của SKU. Mỗi điều chỉnh cần lý do. Tồn mới phải từ lượng đang giữ trở lên. Lượng giữ và doanh số không đổi. | Gốc · QD-10, BR-013 |
| BR-018 | Bất kỳ đơn giá nào trong phần đặt mua thay đổi trước khi tạo phiếu đều cần khách xác nhận lại, kể cả giảm giá. Chỉ nhận phiếu khi giá hiện hành khớp giá khách vừa đồng ý. | Gốc · QD-11 |
| BR-019 | Ngừng bán chặn tạo phiếu mới cho SKU liên quan, kể cả từ giỏ cũ. Phiếu đã tạo vẫn giữ hàng và được xác nhận, từ chối hoặc hủy theo quy tắc cũ. | Gốc · QD-12, BR-014, BR-016 |
| BR-020 | Một tài khoản có đúng một vai trò. Chỉ tài khoản khách có giỏ và đặt mua. Chỉ tài khoản admin thực hiện thao tác quản trị. | Gốc · QD-13 |
| BR-021 | Giỏ gắn với tài khoản khách. Đăng xuất không xóa các dòng hoặc số lượng. Giỏ không chuyển sang tài khoản khác và không giữ tồn. | Gốc · QD-14, BR-003 |
| BR-022 | Mua ngay chọn một SKU và số lượng dương trực tiếp. Mua từ giỏ chọn ít nhất một dòng trên giao diện giỏ của mình. Chỉ tính và giữ hàng cho các dòng gửi mua. Cả hai cách đều cần đăng nhập bằng vai trò khách. | Gốc · QD-25, QD-15, BR-002 |
| BR-023 | Khi tạo ticket, lưu tên sản phẩm, mã SKU, màu và size nếu có, số lượng, đơn giá của từng dòng. Dữ liệu này không đổi theo danh mục. Không lưu ảnh lịch sử. | Gốc · QD-16 |
| BR-024 | Cùng khách thử lại một lần đặt đã thành công thì nhận lại ticket cũ. Lần đặt mới hợp lệ tạo ticket mới kể cả khi trùng sản phẩm và số lượng. | Gốc · QD-17 |
| BR-025 | Với cùng một phiếu chờ, thao tác hợp lệ được ghi thành công trước quyết định kết quả cuối. Không ưu tiên theo vai trò, giờ bấm hoặc thời điểm nhận phản hồi. | Gốc · QD-18 |
| BR-026 | Tạo sẵn admin đầu tiên. Mỗi SKU mới có tồn và lượng giữ bằng 0. Nhập lần đầu bằng điều chỉnh có lý do, không phát sinh doanh số. | Gốc · QD-19, BR-017 |
| BR-027 | Admin được đổi mã của cùng biến thể. Lưu lịch sử và cấm tái sử dụng mọi mã cũ, kể cả cho chính biến thể đó. Không đổi tồn, lượng giữ hoặc mã đã chốt trên ticket. | Gốc · QD-20, BR-023 |
| BR-028 | Chỉ xóa hẳn bản nháp chưa được tham chiếu. Không xóa hẳn sản phẩm đã mở bán hoặc phát sinh tham chiếu nghiệp vụ. | Gốc · QD-20 |
| BR-029 | Chỉ khi đặt từ giỏ thành công, với mỗi SKU đã mua, giữ lại max(0, lượng hiện tại − lượng đã mua). Không tạo lại dòng đã xóa. Lượng đặt theo lựa chọn trên thiết bị gửi, kể cả khi giỏ đã giảm. | Gốc · QD-21, QD-22, BR-024 |
| BR-030 | Mua ngay không yêu cầu có giỏ, không thêm, trừ hoặc xóa dòng giỏ kể cả khi cùng SKU. | Suy ra · QD-25 |
| BR-031 | Chọn, bỏ chọn và xem tóm tắt chỉ tạo trạng thái giao diện. Không lưu dấu chọn, không giữ hàng và không tạo bản ghi đặt tạm ở máy chủ. | Gốc · QD-26 |
| BR-032 | Giá và tồn trên màn hình chỉ phản ánh thông tin đã nhận. Khi tạo phiếu, máy chủ quyết định theo giá đã được khách đồng ý, tình trạng bán và khả năng giữ đủ hàng lúc ghi. | Gốc · QD-27, BR-013, BR-015, BR-018 |

## 3. Yêu cầu chức năng

### 3.1. Xem hàng, tài khoản và giỏ

| Mã | Hành vi phải quan sát được | Nguồn và trạng thái | Kiểm tra |
| --- | --- | --- | --- |
| FR-01 | Cho phép xem danh sách giày, đồ thể thao và phụ kiện cùng chi tiết từng mẫu mà không cần đăng nhập. | Gốc · YC-01, BR-001 | AT-01 |
| FR-02 | Cho tìm theo tên và lọc theo môn. Khi không có kết quả, hiển thị trạng thái trống và cách bỏ lọc. | Gốc · QD-23, UC-01 | AT-01, AT-25 |
| FR-03 | Khi mở mẫu có nhiều size, chờ khách chọn size trước khi thêm giỏ hoặc Mua ngay. Khi khách đổi màu hoặc size, hiển thị giá và tình trạng theo đúng SKU. Cho xem giá size hết hàng và chặn mua size đó. Không yêu cầu chọn size cho mặt hàng không có size. | BR-005, BR-013, [review bài 27](../../specs/00-common/design-requirements.md) | AT-02 |
| FR-04 | Cho khách tự đăng ký bằng email, mật khẩu, đăng nhập với thông tin hợp lệ và từ chối khi sai. | Gốc · BR-012 | AT-04 |
| FR-37 | Từ chối đăng ký email đã thuộc tài khoản khách hoặc admin. Không tạo thêm tài khoản, không thay đổi quyền hay thông tin đăng nhập cũ. | Gốc · QD-23 | AT-58 |
| FR-05 | Khi người chưa đăng nhập thêm hàng, yêu cầu đăng nhập và không ghi giỏ. Khách đã đăng nhập được thêm SKU đang bán vào giỏ riêng. | Gốc · YC-04, BR-002 | AT-03, AT-05 |
| FR-06 | Cộng dồn cùng SKU, tách dòng khác SKU, sửa số lượng, xóa dòng và tính lại tổng. Từ chối số lượng không nguyên dương hoặc có tổng cộng dồn của SKU vượt số có thể bán. Giữ nguyên lượng cũ khi từ chối. Giỏ không làm đổi kho. | Gốc · QD-23, UC-03, BR-003 | AT-05, AT-06, AT-59 |
| FR-07 | Đăng xuất thu hồi ngay phiên hiện tại, không ảnh hưởng phiên khác hay xóa giỏ. Khách tối đa 7 ngày. Admin tối đa 8 giờ hoặc 30 phút không hoạt động, tùy mốc nào đến trước. Không làm mới được phiên đã hết hạn hoặc bị thu hồi. | Gốc · QD-23, QD-28, QD-29, UC-02 | AT-26, AT-73, AT-74, AT-75, AT-76, AT-77 |
| FR-27 | Đăng ký công khai chỉ tạo tài khoản khách. Từ chối tài khoản admin thêm hàng hay tạo phiếu mua. Khách không tự cấp quyền quản trị. | Gốc · BR-020 | AT-04, AT-22, AT-37 |
| FR-28 | Sau khi khách đăng xuất rồi đăng nhập trên thiết bị khác, hiển thị lại các SKU và số lượng đã lưu trong giỏ tài khoản đó. Tài khoản khác không thể đọc hoặc sửa giỏ này. | Gốc · BR-021 | AT-26, AT-38 |
| FR-29 | Khi mua từ giỏ, chọn và bỏ chọn từng SKU, tính lại tổng trên frontend. Chặn bắt đầu từ giỏ nếu chưa chọn dòng nào. Không gửi yêu cầu ghi khi chỉ đổi checkbox. | Gốc · BR-022, BR-031 | AT-39, AT-40, AT-41, AT-63 |
| FR-39 | Tại chi tiết sản phẩm, cho khách chọn một SKU và số lượng nguyên dương, bấm Mua ngay rồi xem tóm tắt mô phỏng để xác nhận. Không yêu cầu giỏ, không chỉnh giỏ. Mời khách vãng lai đăng nhập. Chặn tài khoản admin mua hàng. | Gốc · BR-022, BR-030, BR-020 | AT-61, AT-62, AT-64, AT-65 |
| FR-40 | Khi một SKU đang hiển thị thay đổi giá hoặc tồn khả dụng, cập nhật qua WebSocket ở danh sách, chi tiết, giỏ và tóm tắt mà không cần tải lại trang. Tính lại tổng theo phần chọn, đánh dấu thiếu hàng và không tự đổi số lượng hoặc coi giá mới đã được chấp nhận. | Gốc · QD-27, BR-032, FR-08 | AT-66, AT-67, AT-68, AT-69 |
| FR-41 | Mất kết nối thì cảnh báo dữ liệu có thể cũ. Khi kết nối lại, đăng ký lại và lấy dữ liệu hiện tại. Sự kiện cũ hoặc trùng không được làm lùi giá hoặc cộng tồn hai lần. Máy chủ vẫn kiểm tra mỗi lần đặt mới dù WebSocket mất kết nối. | Suy ra · BR-032 | AT-68, AT-69 |

### 3.2. Tạo và xử lý phiếu

| Mã | Hành vi phải quan sát được | Nguồn và trạng thái | Kiểm tra |
| --- | --- | --- | --- |
| FR-08 | Khi giá của dòng được chọn thay đổi trước lúc tạo phiếu, hiển thị giá cũ và mới của từng dòng bị ảnh hưởng cùng tổng mới. Trước khi khách đồng ý, không tạo phiếu, không giữ hàng và không xóa dòng. Khi khách đồng ý, kiểm tra lại giá, trạng thái bán và tồn. Nếu giá đổi tiếp, hỏi lại. | Gốc · BR-018, BR-022 | AT-11, AT-34, AT-41 |
| FR-09 | Với cả hai cách mua, kiểm tra danh tính, nguồn mua, số lượng, giá hiện hành, trạng thái bán và tồn. Tạo một phiếu Chờ xác nhận, chốt các dòng, giữ hàng và áp dụng FR-11 trong cùng giao dịch. Trả mã phiếu và đưa vào danh sách chờ của admin. | Gốc · YC-05, BR-004, BR-022, BR-032 | AT-07, AT-09, AT-39, AT-42, AT-61, AT-65, AT-70 |
| FR-10 | Kiểm tra lại từng SKU đã chọn. Nếu thiếu, báo dòng thiếu, giữ nguyên toàn bộ giỏ, không tạo phiếu và không giữ hàng. Dòng không chọn dù hết hàng, ngừng bán hoặc đổi giá cũng không cản trở đặt mua. | Gốc · BR-015, BR-022 | AT-08, AT-09, AT-36, AT-39, AT-41 |
| FR-11 | Đơn từ giỏ thành công chỉ trừ một lần các lượng đã đặt khỏi giỏ mới nhất của chính khách. Xóa dòng về 0, bỏ qua dòng đã mất, giữ nguyên dòng khác. Đơn Mua ngay bỏ qua bước này. | Gốc · BR-029, BR-030 | AT-07, AT-39, AT-42, AT-54, AT-55, AT-56, AT-62 |
| FR-12 | Khách hủy phiếu chờ của mình thì hiển thị Đã hủy và trả lại phần giữ. Kiểm tra chủ trước trạng thái. Phiếu khác chủ được xử lý như phiếu không tồn tại. | Gốc · BR-009, BR-011, QD-30 | AT-12, AT-16, AT-78 |
| FR-13 | Admin mở phiếu chờ và xác nhận. Phiếu chuyển sang Hoàn tất, khách thấy đã nhận hàng mô phỏng, kho và doanh số cập nhật cùng lần xử lý. | Gốc · YC-07, BR-006, BR-007, BR-008 | AT-13, AT-14 |
| FR-14 | Nếu thiếu lý do, chặn từ chối và giữ nguyên phiếu. Khi admin nhập lý do hợp lệ, lưu lý do, chuyển sang Đã từ chối và giải phóng hàng. | Gốc · BR-010, BR-011 | AT-15 |
| FR-15 | Khi các thao tác xác nhận, hủy hoặc từ chối cạnh tranh, chỉ ghi nhận thao tác hợp lệ thành công trước. Thao tác còn lại không đổi phiếu, kho hoặc doanh số. Chỉ người có quyền xem mới nhận trạng thái cuối. | Gốc · BR-025, UC-05 | AT-12, AT-14, AT-15, AT-16, AT-17, AT-47, AT-48 |
| FR-31 | Khi mở chi tiết ticket, hiển thị từng dòng theo dữ liệu lúc đặt, kể cả khi sản phẩm đổi tên, màu, giá, ảnh hoặc ngừng bán. Trạng thái phiếu vẫn phản ánh kết quả xử lý hiện tại. | Gốc · BR-023, BR-016 | AT-19, AT-30, AT-43 |
| FR-32 | Định danh lần đặt theo cặp khách và mã yêu cầu. Gửi lại cùng lần mua trả mã phiếu cũ và trạng thái hiện hành trước khi xét giỏ, giá và kho. Cả hai nguồn mua chỉ thực hiện tác động một lần, kể cả nếu gửi đồng thời. | Gốc · BR-024, QD-26 | AT-10, AT-44, AT-46, AT-70, AT-71 |
| FR-33 | Khi khách chủ động đặt thêm, kiểm tra lại các dòng đã chọn, giá, trạng thái bán và lượng có thể bán theo FR-08 đến FR-10. Nếu hợp lệ, trả mã phiếu mới, không gộp với phiếu trước. | Gốc · BR-024, BR-015 | AT-45, AT-46 |
| FR-38 | Với đơn từ giỏ, khi thiết bị khác tăng, giảm hoặc xóa dòng, xét đủ kho cho đúng số lượng gửi mua. Thiếu thì từ chối toàn bộ, không tự giảm lượng và không sửa giỏ mới nhất. Áp dụng FR-08 khi giá đổi và FR-32 khi gửi lại. | Gốc · BR-029, BR-015, BR-018 | AT-54, AT-55, AT-56, AT-57 |
| FR-42 | Phân biệt nguồn Mua ngay và Giỏ hàng. Từ chối yêu cầu thiếu dòng, trùng SKU, sai nguồn hoặc số lượng không nguyên dương. Không yêu cầu lựa chọn tạm đã lưu ở máy chủ. Chỉ dùng chủ tài khoản từ phiên. Cùng khóa đã thành công nhưng nội dung mua khác phải báo xung đột, không tạo phiếu mới. | Suy ra · BR-024, BR-031, BR-032 | AT-40, AT-65, AT-70, AT-71 |
| FR-43 | Sau khi ghi thành công, phát thay đổi giá hoặc tồn khả dụng theo SKU tới giao diện theo dõi. Không phát thay đổi đã rollback. Không gửi thông tin cá nhân, ticket, lượng giữ riêng hay giỏ qua kênh công khai. | Suy ra · QD-27, NFR-04, NFR-05 | AT-66, AT-67, AT-72 |

### 3.3. Quản trị cửa hàng

| Mã | Hành vi phải quan sát được | Nguồn và trạng thái | Kiểm tra |
| --- | --- | --- | --- |
| FR-16 | Cho admin tạo, xem, cập nhật và xóa sản phẩm. Áp dụng FR-26 khi xóa và FR-36 khi tạo hoặc đổi mã. | Gốc · YC-06, BR-005 | AT-18 |
| FR-17 | Khi admin ngừng bán, chặn đặt mới đối với SKU đó và báo dòng không còn bán trong giỏ cũ. Không chặn đặt các dòng khác nếu khách bỏ chọn SKU này. Giữ nguyên phiếu đã tạo. Phiếu chờ vẫn cho phép admin xác nhận hoặc từ chối và chủ phiếu hủy. Không thay giá cũ hay tự giải phóng hàng. | Gốc · BR-019 | AT-19, AT-35, AT-36, AT-41 |
| FR-18 | Cho admin tra cứu SKU và xem riêng số hiện có, đang giữ, có thể bán. | Gốc · YC-08, BR-005 | AT-20 |
| FR-19 | Khi admin tăng hoặc giảm tồn theo SKU, yêu cầu và lưu lý do. Từ chối nếu lý do trống hoặc chỉ có khoảng trắng, hoặc tồn mới thấp hơn lượng đang giữ. Nếu hợp lệ, cập nhật tồn hiện có và số có thể bán, không thay đổi phiếu, lượng giữ hay doanh số. | Gốc · BR-017 | AT-20, AT-29, AT-33 |
| FR-20 | Cho admin xem báo cáo doanh số mô phỏng của các phiếu hoàn tất theo quy tắc tính giá đã duyệt. | Gốc · YC-09, BR-008, BR-016 | AT-13, AT-21, AT-30 |
| FR-21 | Lọc theo ngày xác nhận tại Việt Nam, gồm cả ngày đầu và cuối. Hiển thị số phiếu, số đơn vị và tổng tiền VND. Kỳ trống trả ba số 0. | Gốc · QD-23, UC-08 | AT-21, AT-30, AT-60 |
| FR-22 | Từ chối mọi yêu cầu quản trị của người không có quyền admin, kể cả yêu cầu gửi ngoài giao diện. | Suy ra · YC-06, YC-07, YC-08, YC-09 | AT-22, AT-33 |
| FR-26 | Cho xóa hẳn bản nháp chưa được tham chiếu. Từ chối xóa hẳn khi đã mở bán hoặc có tham chiếu nghiệp vụ. Giữ nguyên lịch sử mã đã đổi. | Gốc · BR-028, BR-027 | AT-18, AT-19, AT-53 |
| FR-34 | Cấp sẵn admin đầu tiên khi khởi tạo cửa hàng. Đăng ký công khai vẫn chỉ cấp quyền khách. | Gốc · BR-026, BR-020 | AT-49 |
| FR-35 | Khởi tạo mỗi SKU mới với tồn 0, giữ 0, có thể bán 0. Admin nhập số lượng đầu tiên qua FR-19 có lý do. | Gốc · BR-026 | AT-50 |
| FR-36 | Cho admin đổi mã SKU kể cả sau khi mở bán. Lưu được chuỗi mã. Từ chối tạo hoặc đổi sang mã đang dùng hoặc đã từng dùng. Đổi mã không tạo biến thể mới, không mất liên kết giỏ, kho, ticket và không thay mã đã lưu trên phiếu cũ. | Gốc · BR-027 | AT-18, AT-51, AT-52 |
| FR-23 | Duy trì phiếu chờ và lượng giữ qua các ngày cho tới khi một trong ba thao tác kết thúc hợp lệ xảy ra. | Gốc · QD-07, BR-014 | AT-31 |
| FR-24 | Lưu đơn giá từng dòng khi tạo phiếu. Sau khi sửa giá danh mục, chi tiết phiếu vẫn hiển thị giá đã chốt và báo cáo dùng đúng giá đó. | Gốc · QD-09, BR-016 | AT-19, AT-30 |

### 3.4. Tóm tắt đặt hàng và lịch sử cá nhân

| Mã | Hành vi phải quan sát được | Nguồn và trạng thái | Kiểm tra |
| --- | --- | --- | --- |
| FR-25 | Cả hai luồng đều hiển thị SKU, số lượng, đơn giá, tổng và thông báo mua mô phỏng trước khi gửi. Giỏ rỗng chỉ chặn bắt đầu mua từ giỏ. | Gốc · QD-23, QD-25, UC-04 | AT-24, AT-27, AT-61 |
| FR-30 | Cho khách xem lại mã, trạng thái, chi tiết, thời điểm và tổng của các phiếu mình sở hữu. | Gốc · QD-23, UC-05 | AT-12, AT-28 |

## 4. Yêu cầu phi chức năng và phép đo

**QD-24** — NFR-01 đến NFR-05 là điều kiện nghiệm thu bắt buộc. NFR-06 là mục tiêu tham khảo cho đến khi chốt môi trường đo. Độ chính xác số liệu luôn bắt buộc. Chưa thực thi các phép thử.

| Mã và thuộc tính | Điều kiện và cách đo | Tiêu chí đạt | Đối chiếu |
| --- | --- | --- | --- |
| NFR-01 · Khả năng sử dụng | Thử từ xem sản phẩm đến nhận mã phiếu ở chiều rộng 360 px và 1280 px. Thử lại bằng bàn phím. | Hoàn tất được trên cả hai độ rộng, không cuộn ngang toàn trang, không bị che nút chính, thấy vị trí đang nhận phím. | YC-02, AT-24 |
| NFR-02 · Nhất quán khi xử lý đồng thời | Lặp 20 lần AT-09, mỗi lần khôi phục kho còn đúng 1 G42 và đồng bộ thời điểm gửi của hai khách khác nhau. | Cả 20 lần đều tạo đúng 1 phiếu chờ, giữ đúng 1 G42, số có thể bán bằng 0. Không phát sinh doanh số. | BR-013, AT-09 |
| NFR-03 · Chịu được gửi lặp | Gửi trùng cùng lần đặt, thử lại sau khi mất phản hồi và gửi xác nhận lặp. Đối chứng bằng một lần mua mới có cùng nội dung. | Mỗi lần đặt thành công có đúng một mã và một lần giữ. Mỗi phiếu hoàn tất chỉ trừ tồn và tính doanh số một lần. | BR-024, FR-32, FR-33, AT-10, AT-14, AT-44, AT-45, AT-46 |
| NFR-04 · Toàn vẹn khi gặp lỗi | Giả lập lỗi sau dòng đầu tiên nhưng trước khi hoàn tất thay đổi của phiếu nhiều dòng. Thử khi tạo và khi xác nhận. Nếu đã thành công nhưng mất phản hồi, áp dụng NFR-03. | Không có thay đổi dở dang. Phiếu, giỏ, kho và báo cáo giống thời điểm ngay trước thao tác bị lỗi. | FR-09, FR-13, AT-23 |
| NFR-05 · Kiểm soát truy cập | Dùng phiên của khách B, phiên cũ sau đăng xuất và phiên không có quyền quản trị để chạy các ca từ chối. | Không ca nào đọc được dữ liệu riêng trái quyền hoặc ghi thay đổi trái quyền. | FR-07, FR-12, FR-22, AT-12, AT-22, AT-26, AT-37, AT-38, AT-73 đến AT-78 |
| NFR-06 · Hiệu năng báo cáo | Trên môi trường thử nghiệm cục bộ, 1 admin, 1.000 phiếu trong kỳ, mỗi phiếu 2 dòng, không có tải khác. Đo 100 lượt từ bấm Xem tới lúc cả ba số hiển thị, sau 1 lượt làm nóng. | Mục tiêu tham khảo là ít nhất 95/100 lượt trong 2 giây. Cần cố định cấu hình máy trước khi duyệt ngưỡng. Mọi báo cáo phải đúng số liệu. | FR-21, AT-32 |

YC-02 còn có phần thẩm mỹ. Chủ shop sẽ xem và duyệt bố cục trang danh sách, chi tiết và giỏ trên bản thiết kế. NFR-01 chỉ xác nhận một phần khả năng sử dụng. Không suy ra “giao diện đẹp” từ kết quả kiểm tra chiều rộng.

## 5. Dữ liệu, giao diện và giới hạn tích hợp

- **Cửa hàng** nhận lựa chọn sản phẩm, SKU và số lượng. Khách biết mã hàng đang chọn, giá, số lượng, tổng và trạng thái phiếu. Trang kết quả phải ghi rõ đây là mô phỏng. Không yêu cầu thông tin thanh toán hoặc giao hàng thật.
- **Quản trị** nhận mã sản phẩm, mã phiếu, thao tác xử lý và lý do khi từ chối phiếu hoặc điều chỉnh tồn. Hiển thị số lượng kho và doanh số theo trạng thái đã ghi nhận.
- **Dữ liệu dùng chung** gồm tài khoản, sản phẩm, biến thể, lịch sử mã, giỏ, ticket, dòng phiếu và tồn. [Thiết kế PostgreSQL](../architecture/13-database-design.md) lưu khách, nguồn mua và mã yêu cầu trên ticket. Web giữ checkbox và nội dung trước khi xác nhận trong bộ nhớ. Không lưu lựa chọn tạm vào database.
- **WebSocket** truyền trạng thái công khai của SKU. Cập nhật số có thể bán sau giữ, giải phóng hoặc điều chỉnh tồn. Khi xác nhận, cả hiện có và đang giữ cùng giảm nên không tự trừ khả dụng lần hai.
- **Biên tích hợp** chỉ có người dùng và ứng dụng web trong bản học. Không phát lệnh xuất kho, thu tiền hay gửi đơn tới dịch vụ ngoài.

### Chuyển trạng thái và đối soát

Các thay đổi dưới đây tính cho một dòng đặt số lượng q với đơn giá p đã chốt. Cộng các dòng để ra tổng phiếu. Cột kho ghi mức thay đổi, không phải số dư.

| Sự kiện hợp lệ | Trạng thái sau | Hiện có | Đang giữ | Doanh số |
| --- | --- | ---: | ---: | ---: |
| Tạo phiếu khi đủ mọi SKU đã chọn | Chờ xác nhận | 0 | +q | 0 |
| Admin xác nhận phiếu chờ | Hoàn tất | −q | −q | +q × p |
| Khách hủy phiếu chờ của mình | Đã hủy | 0 | −q | 0 |
| Admin từ chối phiếu chờ có lý do | Đã từ chối | 0 | −q | 0 |

Phiếu chờ không tự hết hạn. Nếu shop quên xử lý, hàng sẽ tiếp tục bị giữ. Phiếu đã kết thúc không chuyển sang trạng thái khác. Khi khách hủy cùng lúc admin xác nhận, thao tác hợp lệ được ghi thành công trước quyết định kết quả (AT-17). Thao tác hợp lệ chỉ có hiệu lực sau khi được ghi thành công (AT-48).

## 6. Ví dụ duyệt xuyên suốt

**Ca 1 · Đôi cuối cùng** — A có G42 và băng keo K trong giỏ. B tạo phiếu giữ đôi G42 cuối cùng trước. Khi A chọn cả G42 và K để đặt, hệ thống chỉ rõ G42 đã hết, không tạo ticket cho A và không giữ K. Cả G42 và K vẫn ở trong giỏ A. Nếu B hủy, G42 được bán lại. A phải gửi lại yêu cầu thì hệ thống mới xét đặt hàng.

**Ca 2 · Đổi giá** — A tạo ticket gồm 2 G41 giá 500.000 ₫/đôi và 1 K giá 20.000 ₫. Admin tăng giá G41 lên 550.000 ₫. Khi xác nhận, báo cáo cộng **1.020.000 ₫** và 3 đơn vị. Giá danh mục mới chỉ áp dụng cho giao dịch mới. Nếu giá tăng như trên *trước khi tạo phiếu*, khách phải xác nhận lại tổng 1.120.000 ₫ theo FR-08. Chưa xác nhận thì chưa có phiếu.

**Ca 3 · Đặt một phần giỏ** — A có 2 G41, 1 K và 1 G42. A chỉ chọn G41 và K. G42 vừa hết hàng. Phiếu vẫn được tạo với 2 dòng, 3 đơn vị, tổng **1.020.000 ₫**. Giỏ của A còn 1 G42. Đăng nhập lại trên thiết bị khác, A vẫn thấy dòng G42 và biết mặt hàng hiện đã hết.

**Ca 4 · Thử lại và mua thêm** — A đặt 1 G41. Hệ thống tạo phiếu T1 nhưng mất phản hồi. A thêm lại 1 G41 vào giỏ. Thử lại lần cũ trả T1 và không xóa dòng vừa thêm. Khi A chủ động đặt dòng này và còn đủ hàng, hệ thống tạo T2. Nếu cả hai đang chờ, kho ban đầu 5 đôi vẫn hiện có 5, giữ 2, có thể bán 3, doanh số 0 ₫.

## 7. Truy vết các quyết định

| Nhu cầu gốc | Ca sử dụng | Yêu cầu chính |
| --- | --- | --- |
| YC-01, YC-02 · Danh mục và trải nghiệm | UC-01 | FR-01 đến FR-03, FR-40, FR-41, NFR-01 |
| YC-03 · Tài khoản | UC-02 | FR-04, FR-05, FR-07, FR-27, FR-28, FR-34, FR-37, NFR-05 |
| YC-04 · Giỏ hàng | UC-03 | FR-05, FR-06, FR-11, FR-27 đến FR-29, FR-38, FR-40, FR-41 |
| YC-05 · Mua mô phỏng | UC-04 | FR-08 đến FR-11, FR-17, FR-23, FR-24, FR-25, FR-29, FR-31 đến FR-33, FR-38 đến FR-43, NFR-02 đến NFR-04 |
| YC-06 · Sản phẩm | UC-06 | FR-16, FR-17, FR-22, FR-26, FR-35, FR-36, FR-43 |
| YC-07 · Xử lý phiếu | UC-05 | FR-12 đến FR-15, FR-17, FR-22, FR-23, FR-30, FR-31, FR-43, NFR-03 đến NFR-05 |
| YC-08 · Kiểm tra kho | UC-07 | FR-18, FR-19, FR-22, FR-35, FR-36, FR-43, NFR-02 |
| YC-09 · Doanh số | UC-08 | FR-20 đến FR-22, FR-24, NFR-06 |

**Vòng 1 đã chốt** — QD-10 → BR-017 → FR-19. QD-11 → BR-018 → FR-08. QD-12 → BR-019 → FR-17.

**Vòng 2** — QD-13 → BR-020 → FR-27. QD-14 → BR-021 → FR-28. QD-15 → BR-022 → FR-29. Bản 1.1 giới hạn quy tắc chọn dòng cho đường mua từ giỏ.

**Vòng 3 đã chốt** — QD-16 → BR-023 → FR-31. QD-17 → BR-024 → FR-32 và FR-33. QD-18 → BR-025 → FR-15. Việc lưu dữ liệu lịch sử đã được duyệt.

**Final Review** — [Biên bản chốt yêu cầu](archive/07-final-review.md). QD-19 → BR-026 → FR-34, FR-35. QD-20 → BR-027, BR-028 → FR-26, FR-36. QD-21 và QD-22 → BR-029 → FR-11, FR-38. QD-23 và QD-24 lần lượt xác định phạm vi chức năng và tiêu chí chất lượng.

Mỗi thay đổi chính sách cần được phản ánh trong quyết định QD, quy tắc BR, yêu cầu FR hoặc NFR và ca AT liên quan. Chưa có ca nào được thực thi trên ứng dụng.

**Bản 1.1** — QD-25 → BR-022, BR-030 → FR-09, FR-11, FR-25, FR-39. QD-26 → BR-031, BR-024 → FR-29, FR-32, FR-42. QD-27 → BR-032 → FR-08, FR-40, FR-41, FR-43. Xem [AT-61 đến AT-72](04-kiem-thu-nghiem-thu.md).
