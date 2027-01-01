# ADR-011 · GitHub Flow và Conventional Commits

**Trạng thái** · Chấp nhận (Accepted) · Review 1B, 2B, 3C, 4A

**Căn cứ** · [ADR-009](adr-009-repository.md) · [Bài 23](../learning/23-git-strategy.md) · [GitHub Flow](https://docs.github.com/en/get-started/using-github/github-flow) · [Conventional Commits](https://www.conventionalcommits.org/en/v1.0.0/)

## Bối cảnh

Một người học fullstack cùng AI trên Monorepo. Người phụ trách cần xem được cả yêu cầu, diff và bằng chứng kiểm thử trước khi tích hợp thay đổi vào main. Chưa cần quản lý nhiều dòng phát hành song song.

## Quyết định

Dùng GitHub Flow với main ổn định và các nhánh ngắn theo mục tiêu (4A). Áp dụng Conventional Commits. Không cần nhánh develop dài hạn. Môi trường staging và production được cấu hình riêng khi triển khai.

1. Bắt đầu từ main đã cập nhật hoặc tiếp tục nhánh phù hợp. Kiểm tra working tree và giữ nguyên thay đổi ngoài phạm vi. Tên gợi ý gồm `feat/identity-register`, `fix/orders-cancellation` và `docs/ai-assisted-development`.
2. Đối chiếu spec và ca nghiệm thu trước khi sửa. Chia commit theo mục đích. Stage đúng tệp hoặc phần thay đổi. Xem `git diff --cached` trước khi commit. Phần sửa sau lần stage gần nhất chưa vào commit thông thường (1B).
3. Viết `<type>(<scope>): <mô tả>`. Scope tùy chọn. Dùng feat cho khả năng mới, fix cho lỗi, docs cho tài liệu. Ví dụ 2B dùng `fix(orders): prevent duplicate stock release`. Dùng dấu ! hoặc footer BREAKING CHANGE khi phá vỡ tương thích.
4. Trình bày mục tiêu, tham chiếu yêu cầu, thay đổi, kiểm tra đã chạy và rủi ro. Nếu đã có GitHub và được phép chia sẻ, mở PR vào main. Khi chỉ có Git cục bộ, chủ dự án review `git diff main...HEAD` và kết quả test trên nhánh.
5. Nếu kiểm tra liên quan thất bại, xác định nguyên nhân, sửa đúng code, test hoặc môi trường rồi chạy lại (3C). Nếu còn lỗi hoặc thiếu bằng chứng cần thiết, nêu rõ giới hạn và để nhánh chờ review. Không xóa hay làm yếu kiểm tra để đổi lấy kết quả xanh.
6. Chủ dự án quyết định merge sau review. AI không tự duyệt thay đổi của mình. Khi có sửa đổi sau review, nêu lại phần thay đổi và kiểm tra liên quan. Chỉ dọn nhánh đã tích hợp. Merge và phát hành là hai quyết định riêng.

## Hệ quả và giới hạn

Có thể kiểm tra thay đổi nhỏ của AI trước khi ảnh hưởng main. Đổi lại, cần giữ nhánh ngắn và dành thời gian review. Xem xét lại nếu phải duy trì nhiều phiên bản hoặc có giai đoạn ổn định release riêng. Có thể dùng các thực hành tích hợp thường xuyên của trunk-based development ngay trong quy trình này.

ADR quy định quy trình làm việc. Nó không tự tạo remote, cấu hình bảo vệ main, bật CI, yêu cầu số lượng reviewer cụ thể hay bắt buộc một kiểu merge. Lần khởi tạo lịch sử Git ở bài 23 là mốc trước quyết định này.
