# NT Store · Hướng dẫn làm việc trong repository

Áp dụng cho toàn repo. Trao đổi bằng tiếng Việt. Đây là dự án học theo đặc tả. Trước khi viết code, giải thích ngắn hành vi cần đạt, phạm vi sửa và cách kiểm chứng. Nếu nhiệm vụ chỉ là học, phân tích hoặc review thì giữ đúng phạm vi đó.

## Quyền tự chủ đã duyệt

Với nhiệm vụ triển khai trong phạm vi đã giao, AI tự phân tích, giải thích kế hoạch, sửa tệp, chạy kiểm tra và commit trên nhánh riêng. Không cần hỏi lại cho từng tệp. Chủ dự án review diff và kết quả kiểm tra trước khi quyết định merge vào main. Chỉ merge nhánh được duyệt khi chủ dự án yêu cầu. Quyền merge một nhánh không mở rộng sang nhánh kế tiếp.

## Trước khi sửa

1. Xác nhận đúng repo và nhánh bằng `git rev-parse --show-toplevel` và `git status -sb`. Giữ nguyên thay đổi sẵn có của người dùng. Với công việc mới, dùng nhánh ngắn theo [ADR-011](docs/adr/adr-011-github-flow.md). Nếu đã ở nhánh phù hợp, tiếp tục tại đó.
2. Tra [README](README.md) để tìm [SRS](docs/requirements/05-srs.md), spec tính năng, ADR và [ca nghiệm thu](docs/requirements/04-kiem-thu-nghiem-thu.md) liên quan. Nêu mã FR, BR hoặc AT khi áp dụng. Phân biệt yêu cầu đã duyệt với ví dụ, bản nháp và bài lab.
3. Nếu thay đổi HTTP hoặc WebSocket, đối chiếu [OpenAPI](docs/api/15-tickets.openapi.yaml). Nếu tài liệu mâu thuẫn về hành vi, nêu hai nguồn và tác động. Làm rõ quyết định nghiệp vụ còn thiếu trước khi triển khai phần phụ thuộc. Tiếp tục phần độc lập.

## Khi triển khai

- Giới hạn diff theo yêu cầu. Khi cần thay đổi quy tắc đã duyệt, trình bày tác động và cập nhật spec, contract, ca nghiệm thu liên quan theo quyết định của chủ dự án. Không tự thay đổi tiêu chí để khớp với code.
- Backend theo [ranh giới module](docs/adr/adr-002-module-boundaries.md) và [bốn tầng](docs/adr/adr-003-to-chuc-ma-nguon.md). Module khác gọi hợp đồng công khai. Domain độc lập với NestJS và TypeORM. Mọi ghi thuộc cùng ca sử dụng nguyên tử phải cùng giao dịch theo [ADR-004](docs/adr/adr-004-transaction-concurrency-idempotency.md) và [ADR-007](docs/adr/adr-007-typeorm.md).
- Với ticket cá nhân, lấy danh tính từ phiên và kiểm tra chủ trước trạng thái theo [ADR-006](docs/adr/adr-006-authentication-authorization.md). Với frontend, dùng hợp đồng công khai theo [ADR-008](docs/adr/adr-008-frontend.md). Không import mã nội bộ của API vào web.
- Dùng [npm Workspaces](docs/adr/adr-010-npm-workspaces.md). Với dependency mới ngoài phạm vi đã duyệt, giải thích lý do và đề nghị chủ dự án quyết định trước khi thêm. Giữ một lockfile gốc. Không ghi secret, token thật hoặc tệp .env vào Git.
- Khi sửa lỗi, thêm ca tái hiện nếu có thể, kiểm tra trước và sau sửa. Nếu kỳ vọng của test trái spec đã duyệt, khôi phục kỳ vọng theo spec và sửa implementation tương ứng. Chọn unit test cho quy tắc, integration test cho giao dịch và quyền, E2E cho hành trình người dùng. Giữ kiểm tra kỳ vọng nghiệp vụ khi xử lý test thất bại.

## Kiểm chứng từ gốc repo

Chọn lệnh theo phạm vi và kiểm tra cấu hình thực tế trước khi chạy.

| Thay đổi | Kiểm tra có sẵn |
| --- | --- |
| Nhánh feat hoặc feature | Đặt unit test vào `apps/api/test/unit/<tên>/` theo tên sau dấu /, chữ thường, số và dấu gạch ngang. Chạy `npm run test:feature --workspace=@nt/api -- <tên>`. Giữ test HTTP và integration ngoài test/unit. |
| Mã nguồn API và cấu hình workspace | `npm run check` tại gốc sau khi cài phụ thuộc. Chạy riêng API bằng `npm run test --workspace=@nt/api` |
| Workflow CI | Đọc [ci.yml](.github/workflows/ci.yml) và [bài 26](docs/learning/26-github-actions.md). Giữ tên check NT Store CI, kiểm tra YAML và chạy các bước liên quan trên bản sạch |
| Hợp đồng API | `python docs/api/15-check-contract.py` với PyYAML và jsonschema |
| Mô hình lựa chọn giỏ | `node --test docs/labs/19-cart-state.test.mts` |
| Ví dụ npm Workspaces | `python docs/labs/22-workspace-lab.py` với Node và npm |
| Tài liệu và hướng dẫn | Kiểm tra liên kết, ví dụ lệnh, trạng thái quyết định và diff |

Dùng Node 26 và npm 11 theo [bài 25](docs/learning/25-project-initialization.md). Khi cài sạch, chạy `npm ci` từ gốc. Tách kết quả kiểm tra API với kiểm tra tài liệu và mô hình mẫu. Không suy ra database hoặc CI đã chạy từ kết quả lab.

## Code Review Rules

- Đọc `git diff` và `git diff --cached` cho thay đổi chưa commit. Dùng `git diff main...HEAD` cho các commit của nhánh. Kiểm tra tệp mới qua `git status -sb`.
- Ưu tiên phát hiện sai nghiệp vụ, lộ dữ liệu, ghi lặp, thiếu rollback và thiếu test. Mỗi phát hiện cần vị trí, tình huống tái hiện và ảnh hưởng. Phân biệt lỗi đã xác minh với giả thuyết.
- Khi commit, stage đúng phạm vi và dùng Conventional Commits. Để chủ dự án review trước khi merge. Chỉ push, mở PR, merge hoặc triển khai khi có chỉ định tương ứng.
- Khi thêm workspace, migration hoặc test mới, kiểm tra chúng có thực sự được workflow gọi. Cập nhật CI và hướng dẫn trong cùng PR nếu phạm vi thay đổi. Tách kết quả chạy cục bộ khỏi trạng thái trên GitHub.
- Báo cáo thay đổi, căn cứ, lệnh và kết quả thực tế, phần chưa kiểm tra cùng giả định còn lại. Không ghi PASS cho lệnh chưa chạy.
