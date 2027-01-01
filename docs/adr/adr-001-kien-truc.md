# ADR-001 · Chọn kiến trúc cho NT Store

**Trạng thái** · Chấp nhận (Accepted) · Modular Monolith và nguyên tắc tính doanh số  
**Căn cứ** · [SRS 1.0](../requirements/05-srs.md) · [Final Review](../requirements/archive/07-final-review.md) · [Thiết kế hệ thống](../architecture/08-system-design.md)

ADR (Architecture Decision Record) là bản ghi một quyết định kiến trúc. Người đọc cần hiểu vấn đề, các phương án đã cân nhắc, lý do chọn và điều gì có thể khiến nhóm đổi quyết định.

## Bối cảnh

NT Store bán hàng mô phỏng tại một kho. NFR-02 đến NFR-04 yêu cầu giữ hàng đúng khi cạnh tranh, xử lý gửi lặp và hoàn tác toàn bộ nếu lỗi giữa chừng. AT-23 còn yêu cầu giỏ, phiếu, kho và báo cáo đều khớp trạng thái trước lỗi. Dự án hướng đến học từng tính năng, viết đặc tả và kiểm chứng từng bước. Chưa có yêu cầu phát hành độc lập từng nghiệp vụ hay số liệu tải thực tế.

## So sánh trên cùng tiêu chí

Modular Monolith là một cách tổ chức Monolith. Phương án đầu tiên dưới đây chia toàn bộ ứng dụng theo tầng kỹ thuật, phương án thứ hai ưu tiên chia theo nghiệp vụ rồi mới chia tầng bên trong từng module.

| Tiêu chí | Monolith chia chủ yếu theo tầng | Modular Monolith | Microservices có dữ liệu riêng |
| --- | --- | --- | --- |
| Phiếu, kho và giỏ cùng thành công | Một giao dịch cục bộ | Một giao dịch cục bộ xuyên các module | Cần phối hợp nhiều giao dịch nếu tách ba nghiệp vụ thành ba dịch vụ |
| Giới hạn thay đổi khi giao AI một tính năng | Cần chỉ rõ phạm vi giữa các tầng dùng chung | Có thể giao theo module, giao diện gọi và ca nghiệm thu | Có hợp đồng dịch vụ riêng nhưng thêm lỗi truyền nhận và xử lý thử lại |
| Kiểm thử và vận hành | Một ứng dụng, một cơ sở dữ liệu | Như cột trước, thêm kiểm tra quy tắc phụ thuộc giữa module | Thêm môi trường tích hợp, theo dõi liên dịch vụ và xử lý lỗi từng phần |
| Phát hành từng nghiệp vụ | Phát hành chung | Phát hành chung | Có thể phát hành độc lập nếu hợp đồng tương thích |
| Chi phí chính | Khi nghiệp vụ tăng, dễ để nhiều nơi cùng sửa dữ liệu | Phải duy trì ranh giới module và phối hợp thay đổi dữ liệu chung | Chi phí triển khai, giám sát và nhất quán dữ liệu phân tán cao hơn |

**Thử thách phương án được ưu tiên** — Monolith theo tầng cũng xử lý được AT-23. Lý do ưu tiên chia module là nhu cầu bảo vệ trách nhiệm của Catalog, Cart, Inventory và Orders khi từng tính năng được viết theo spec. Nếu dùng Microservices, có thể giữ các nghiệp vụ cần giao dịch chung trong một dịch vụ. Hiện chưa có nhu cầu đủ rõ để trả chi phí tách các phần còn lại.

## Quyết định đã chốt

1. **Modular Monolith** cho backend. Các module nghiệp vụ chạy trong cùng ứng dụng và phát hành cùng nhau. Ranh giới module được thể hiện qua quyền quản lý dữ liệu và các giao diện nội bộ.
2. **Tính doanh số khi đọc (phương án C)**. Orders lưu phiếu, trạng thái, thời điểm xác nhận và bản chụp từng dòng. Reporting đọc các phiếu hoàn tất qua giao diện của Orders rồi tính doanh số theo kỳ. Khi xác nhận, Orders không gọi Reporting để cộng tiền và không duy trì thêm một bảng tổng doanh số. Cách này giữ một nguồn dữ liệu bán hàng để đối soát và tránh ghi nhận doanh số hai lần do gửi lại yêu cầu. Orders và Inventory vẫn phải bảo vệ việc xác nhận và xuất kho đúng một lần.

[ADR-002](adr-002-module-boundaries.md) chốt sáu module, quyền quản lý dữ liệu và hướng phụ thuộc giữa các module.

## Thiết kế đề xuất để thực hiện quyết định

- Dùng chung một cơ sở dữ liệu quan hệ có giao dịch và ràng buộc duy nhất. Tạo phiếu và kết thúc phiếu là hai giao dịch riêng. Chưa chốt hệ quản trị cụ thể.
- Có thể phát hành giao diện cùng hoặc riêng với backend. Chưa chốt cách phát hành frontend.

## Hệ quả và cách xem xét lại

- Một lần phát hành có thể ảnh hưởng nhiều module. Cần kiểm thử luồng đặt hàng và phân quyền khi thay đổi phần dùng chung. Các module không tự sửa dữ liệu của nhau dù dùng chung cơ sở dữ liệu.
- Nếu báo cáo chậm, đo thời gian và kiểm tra truy vấn trước. Nếu truy vấn báo cáo thực sự làm chậm đặt hàng sau tối ưu, cân nhắc tách phần đọc và xác định độ trễ dữ liệu có thể chấp nhận.
- Xem lại quyết định nếu xuất hiện nhóm cần phát hành độc lập, nhu cầu mở rộng riêng có số đo hoặc tích hợp thanh toán và kho thật. Cần rà lại giả định giao dịch cục bộ khi có hệ thống bên ngoài tham gia.
- Chưa chọn ngôn ngữ, framework, hệ quản trị cụ thể, giao thức API hoặc nhà cung cấp hạ tầng. Các lựa chọn này cần căn cứ riêng.
