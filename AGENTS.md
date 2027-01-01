# NT Store · Làm việc với AI

Trao đổi bằng tiếng Việt. Với yêu cầu học hoặc review, giữ đúng phạm vi. Trước khi code, nói ngắn gọn hành vi, mã yêu cầu, phần sửa và cách kiểm tra.

## Đọc đúng phạm vi

1. Kiểm tra `git rev-parse --show-toplevel` và `git status -sb`. Giữ thay đổi của người dùng.
2. Đọc [SPEC](specs/SPEC.md) → `specs/<module>/MODULE.md` → đúng file tính năng, rồi đọc source và test liên quan. Ví dụ IDN-05 thuộc `identity`. Không tải cả thư mục docs, specs hoặc mọi ADR.
3. Khi thiếu chi tiết, chỉ tra mục liên quan theo mã FR, BR, AT, ADR hoặc operationId. Đổi HTTP hay WebSocket phải đối chiếu hợp đồng. Nếu thiếu spec, đề xuất phạm vi nhỏ từ nguồn đã duyệt. Khi mâu thuẫn, nêu hai nguồn và tác động, hỏi trước phần phụ thuộc, tiếp tục phần độc lập.

## Triển khai và bàn giao

- Với việc đã giao, tự làm, test và commit trên nhánh riêng phù hợp theo [ADR-011](docs/adr/adr-011-github-flow.md). Hỏi trước khi thêm dependency ngoài phạm vi. Không đưa secret hay .env vào Git.
- Theo quy tắc và lệnh kiểm tra ở SPEC. Khi sửa lỗi, tái hiện trước nếu có thể. Giữ kỳ vọng đã duyệt, không nới test để qua CI. Cập nhật nguồn, spec và test cùng thay đổi đã chốt.
- Đọc `git diff` và `git diff --cached`. Review theo nhánh bằng `git diff main...HEAD`. Ưu tiên sai nghiệp vụ, lộ dữ liệu, ghi lặp và thiếu rollback hoặc test. Nêu vị trí, cách tái hiện và ảnh hưởng.
- Stage đúng tệp, dùng Conventional Commits. Báo lệnh đã chạy, kết quả, phần chưa kiểm tra và giả định còn lại. Tách kết quả local khỏi CI. Chủ dự án review trước khi merge. Chỉ push, mở PR, merge đúng nhánh hoặc triển khai khi có chỉ định tương ứng.
