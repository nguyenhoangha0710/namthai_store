# ADR-009 · Phạm vi Git repository của NT Store

**Trạng thái** · Chấp nhận (Accepted) · Monorepo · Review 1B, 2C, 3B, 4A  
**Căn cứ** · [Bài 21](../learning/21-repository-architecture.md) · [C4](../architecture/11-c4-model.md) · [ADR-003](adr-003-to-chuc-ma-nguon.md) · [ADR-008](adr-008-frontend.md)

## Bối cảnh

NT Store được phát triển theo từng tính năng, backend trước, giao diện sau. Một thay đổi có thể tác động tới SRS, đặc tả tính năng, hợp đồng OpenAPI, API, web và kiểm thử. Chưa có yêu cầu chia quyền đọc mã nguồn giữa các nhóm. Mục tiêu là dễ học, dễ review thay đổi và giữ tài liệu tương ứng với mã nguồn.

## Quyết định

Chọn Monorepo vì dự án được phát triển fullstack, cần quản lý cùng mã nguồn và đối chiếu thay đổi với spec trong một lần review. Đồng bộ spec và code vẫn cần bước kiểm tra trong từng PR.

Dùng một Git repository tại thư mục NT Store. Giữ README và docs ở gốc. Bắt đầu với apps/api cho NestJS. Thêm apps/web cho React khi làm UI. Mỗi ứng dụng có cấu hình phụ thuộc, lệnh kiểm thử và đầu ra build riêng. Không tạo repo Git lồng trong từng app.

Giữ docs/api/15-tickets.openapi.yaml là nguồn hợp đồng HTTP và mô tả WebSocket hiện hành. Web chỉ sử dụng hợp đồng công khai. Không cho phép import mã nội bộ của API từ web dù có thể truy cập tệp trong cùng repo. Kiểm tra biên import khi cấu hình lint. Không tạo package dùng chung khi chưa có nhu cầu cụ thể.

## So sánh và hệ quả

| Tiêu chí | Một repo | Repo riêng cho API và web |
| --- | --- | --- |
| Đưa thay đổi hợp đồng qua review | Xem spec, API và web cùng một phiên bản Git | Liên kết các PR và quản lý phiên bản hợp đồng giữa các repo |
| Quyền đọc | Người được cấp quyền đọc repo thường xem được cả hai ứng dụng | Có thể cấp quyền theo từng repo |
| CI | Có thể chạy chung, cần kiểm soát chi phí khi mã tăng | Pipeline theo repo, cần phối hợp kiểm thử liên ứng dụng |
| Phát hành | Có thể build và phát hành riêng | Cũng có thể phát hành riêng |

Một repo giúp người học và AI đối chiếu tài liệu với mã trong cùng thay đổi. Chi phí là phải giữ kỷ luật phụ thuộc và tránh để CI làm việc thừa. Chọn Polyrepo khi cần tách quyền đọc là một phương án đáng cân nhắc. Xem lại quyết định nếu có ranh giới quyền truy cập mới hoặc nhóm độc lập gặp chi phí phối hợp đáng kể. Việc phát hành riêng tự nó chưa buộc tách repo.

## Phạm vi

Quyết định giới hạn ở cách quản lý mã nguồn. Nhà cung cấp Git, [package manager và workspace](../learning/22-package-manager-workspace.md), công cụ chạy tác vụ, CI và cách phát hành được quyết định riêng. Không thay đổi SRS, kiến trúc backend, thứ tự nghiệp vụ hay API. Khởi tạo Git là một bước triển khai riêng.
