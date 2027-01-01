# Bài 28 · Viết Module Specification

[Mẫu dùng chung](../../specs/templates/module.template.md) · [Bản thực hành Identity](28-identity-example.md) · [Bài 27](27-design-requirements.md)

## 1. Bắt đầu từ một câu hỏi về trách nhiệm

Khách A đăng nhập trên điện thoại và máy tính. A đăng xuất trên điện thoại, B đăng nhập trên chính điện thoại đó. Máy tính của A vẫn dùng được và giỏ của A vẫn còn. **Ai cần làm gì để cả ba điều cùng đúng?**

| Thành phần | Việc phải làm | Dấu hiệu thiết kế sai |
| --- | --- | --- |
| Identity | Thu hồi phiên điện thoại của A, từ chối dùng lại phiên đó | Máy tính của A cũng bị đăng xuất |
| Cart | Đọc giỏ theo tài khoản đã xác thực, duy trì giỏ A | Xóa giỏ A khi đăng xuất hoặc B đọc được giỏ A |
| Web | Dọn dữ liệu riêng của A, bỏ phản hồi đến muộn của A | Giỏ A hiện thoáng qua trên màn hình B dù API trả đúng |

**Module Specification** mô tả trách nhiệm của một phần hệ thống, hợp đồng nó cung cấp, dữ liệu nó sở hữu, các bên phối hợp và cách chứng minh kết quả. Trong NT Store, một module có thể gồm nhiều tính năng trong cùng backend. Viết spec riêng không buộc tách thành dịch vụ triển khai độc lập.

## 2. Chọn đúng mức chi tiết

| Câu hỏi về tình huống trên | Nơi trả lời |
| --- | --- |
| Khách được phép kết thúc những phiên nào? | [SRS · FR-07](../requirements/05-srs.md) |
| Vì sao phải kiểm tra trạng thái phiên trên server? | [ADR-006](../adr/adr-006-authentication-authorization.md) |
| Khi thu hồi, thao tác nào phải cùng thành công? | [DR-IDN-LG-02.03](../architecture/design-requirements.md) |
| Giữa Identity, Cart và web, bên nào chịu trách nhiệm cho từng kết quả? | [Module Specification](28-identity-example.md) |
| Người dùng thấy gì khi bấm Đăng xuất và gặp lỗi? | Feature Spec của đăng xuất, cần làm rõ khi thiết kế tính năng |
| Viết migration nào, sửa file nào, kiểm thử bằng lệnh gì? | Task Specification và kế hoạch triển khai |
| Làm sao phát hiện xóa nhầm phiên? | [AT-73](../requirements/04-kiem-thu-nghiem-thu.md) với hai phiên độc lập |

## 3. Điền tám phần của mẫu

1. **Mục tiêu và phạm vi.** Viết một câu về kết quả người dùng cần. Thử kết thúc câu “Sau khi Identity trả danh tính tin cậy, việc kiểm tra chủ phiếu thuộc …”. Đáp án là Orders.
2. **Căn cứ.** Lấy mã từ SRS, DR, ADR và ca nghiệm thu. Ghi trạng thái từng nguồn. Một con số chỉ xuất hiện trong ví dụ phản hồi chưa đủ để thành chính sách.
3. **Tính năng.** Với từng hành động, ghi ai khởi tạo, đầu vào, đầu ra và điều giữ nguyên khi bị từ chối. Dùng tên tính năng ổn định trước khi chia task.
4. **Giao tiếp.** Đi theo từng chiều gọi. Tìm operationId trong OpenAPI, chỉ rõ bên nào cần cookie, bên nào cần JWT. Nếu chưa có tên hàm nội bộ, mô tả ý nghĩa và kiểu dữ liệu cần trao đổi.
5. **Dữ liệu.** Hỏi “một dòng đại diện cho gì?”. Một tài khoản có nhiều phiên, một phiên có thể có nhiều lần cấp refresh token. Vì thế chọn tài khoản làm điều kiện duy nhất khi logout sẽ xóa nhầm phiên.
6. **Luồng khó và chất lượng.** Chọn ca mà hai thao tác cạnh tranh hoặc có thể làm lộ dữ liệu. Viết rõ thứ tự và kết quả cuối dù thứ tự đến đổi khác.
7. **Bàn giao và nghiệm thu.** Ghi sản phẩm và cách người review kiểm tra. “Bàn giao API logout” cần thêm bằng chứng về 204, cookie đã xóa, phiên cũ trả 401, phiên khác vẫn đọc được giỏ.
8. **Quyết định mở.** Ghi rõ điểm chờ, người quyết định và tài liệu bị ảnh hưởng. Câu hỏi về email thuộc đăng ký và đăng nhập. Vẫn có thể phân tích thời hạn phiên trong lúc chờ.

### Ba nghĩa thường bị nhầm của đầu vào và đầu ra

| Loại | Ví dụ với đăng ký |
| --- | --- |
| Đầu vào cho người triển khai | FR-04, FR-27, FR-37, DR-IDN-API-01.01, DR-IDN-DB-01.01 và hợp đồng register |
| Đầu vào và kết quả lúc chạy | Người dùng gửi email và mật khẩu, nhận tài khoản CUSTOMER khi thành công |
| Sản phẩm phải bàn giao | API, ràng buộc duy nhất, migration, bộ kiểm thử và bằng chứng hai request đồng thời chỉ tạo được một tài khoản |

Cách lập danh sách nguồn và sản phẩm bàn giao kế thừa mẫu giao việc WMS. NT Store dùng mã DR, operationId và AT có sẵn. Chỉ đưa tính năng đã chốt vào phạm vi bắt buộc. Tránh sao chép schema hoặc đặt thêm ngưỡng độ phủ từ dự án khác.

## 4. Thử tự viết một dòng trước khi xem mẫu

**Câu ban đầu** · “Đăng xuất an toàn.”

**Câu có thể nghiệm thu** · “Với cookie refresh hợp lệ, Identity thu hồi đúng phiên hiện tại ngay cả khi access JWT đã hết hạn. Sau khi thu hồi thành công, API trả 204 và xóa cookie. Một yêu cầu tiếp theo dùng phiên vừa thu hồi nhận 401. Phiên độc lập trên máy tính và giỏ của A còn nguyên.”

Khi đọc câu này, hãy gạch dưới danh tính phiên, điều kiện đầu vào, thao tác, thời điểm và dữ liệu phải giữ nguyên. Nếu bỏ chữ “đúng phiên”, một triển khai đăng xuất mọi thiết bị vẫn có thể qua bài thử một thiết bị.

## 5. Review chéo trước bài 29

1. A dùng JWT hợp lệ để hủy phiếu của B. **A** Identity đọc bảng tickets. **B** Orders lọc theo chủ từ phiên rồi mới xét trạng thái. **C** Web chỉ cần ẩn nút. Chọn và giải thích kết quả HTTP.
2. Đăng ký thành công trả 201. Trong hợp đồng hiện tại, web có thể lấy access JWT từ phản hồi đó không? Tra RegisteredCustomer và Login để giải thích.
3. Viết một tiêu chí Given / When / Then cho hai request cùng đăng ký một email. Kiểm tra cả hai phản hồi lẫn dữ liệu lưu sau cùng.

Đối chiếu với mục 3, 4 và 7 của bản Identity. Khi code, xem [Identity rút gọn](../../specs/identity/MODULE.md) và [bản nháp đăng ký](../../specs/identity/IDN-01-register.md). Giữ các hành vi liên tính năng ở Module Specification, đưa luồng form và từng tình huống lỗi vào Feature Spec.
