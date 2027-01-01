# Bài 23 · Git Strategy, GitHub Flow và Conventional Commits

**Thực hành tại NT Store** · Đã khởi tạo Git cục bộ trên main theo [ADR-009](../adr/adr-009-repository.md). Hai mốc có thể xem lại là `2e059aa` (tài liệu và lab ban đầu) và `e2262a6` (chốt [ADR-010](../adr/adr-010-npm-workspaces.md)). Đã chọn GitHub Flow và Conventional Commits theo [ADR-011](../adr/adr-011-github-flow.md). Chưa có remote, Pull Request hay pipeline từ xa.

## 1. Git đang theo dõi gì?

Git lưu các phiên bản của dự án ở máy mình. GitHub là một dịch vụ lưu repository từ xa có giao diện review, Pull Request (PR) và tích hợp CI. Có thể tạo commit và gộp nhánh ngay cả khi chưa có GitHub.

```text
Tệp đang sửa  ── git add ──►  Staging  ── git commit ──►  Lịch sử Git cục bộ
                                                              │
                                                     git push khi có remote
                                                              ▼
                                                      Repository từ xa
```

**Working tree** là bản đang làm việc. **Staging** giữ nội dung đã chọn cho commit kế tiếp. **Commit** lưu một phiên bản cùng thông tin tác giả, thông điệp và liên kết tới cha nếu có. **Branch** là tên trỏ tới commit và di chuyển khi tạo thêm commit trên nhánh. **HEAD** thường trỏ tới nhánh đang làm việc.

Ví dụ, ông sửa giá trong ví dụ AT-02 rồi chạy git add. Sau đó sửa thêm mô tả size trong cùng tệp. Bản sửa sau vẫn ở working tree, chưa nằm trong staging. Dùng `git diff` để đọc phần chưa stage và `git diff --cached` để đọc phần sẽ commit. Nếu muốn commit cả hai, phải stage phiên bản mới của tệp.

## 2. Thử ngay mà không thay đổi dữ liệu

Mở PowerShell tại thư mục NT Store sau khi hoàn thành bài.

```powershell
git rev-parse --show-toplevel
git status --short --branch
git log --oneline --decorate --graph --all -5
git show --stat e2262a6
git diff 2e059aa e2262a6 -- docs/22-package-manager-workspace.md
git check-ignore -v apps/api/.env apps/web/node_modules/react/index.js
git remote -v
```

Lệnh show cho thấy commit ADR-010 đã sửa những tệp nào. Lệnh diff cho thấy phần đổi từ đề xuất sang quyết định. Đường dẫn trong lệnh diff thuộc hai commit cũ. Bản hiện hành nằm ở [bài 22](22-package-manager-workspace.md). Hai đường dẫn thử bên trên giúp kiểm chứng .gitignore dù ứng dụng chưa tồn tại. Chưa kết nối máy chủ thì lệnh cuối không in dòng nào. Không chạy lại git init.

## 3. Chọn Git Strategy

Git Strategy là thỏa thuận về lúc nào tạo nhánh, khi nào tích hợp, ai xem thay đổi và điều kiện để phát hành.

| Hướng | Cách tổ chức thường gặp | Khi nào cân nhắc |
| --- | --- | --- |
| GitHub Flow | Một main ổn định, nhánh ngắn theo thay đổi, PR, kiểm tra và merge | Nhóm nhỏ muốn review spec, code và test theo từng thay đổi |
| Git Flow | main và develop tồn tại dài hạn, thêm nhánh feature, release, hotfix khi cần | Có nhiều đợt phát hành cần giai đoạn ổn định và bảo trì riêng |
| Trunk-based Development | Tích hợp thường xuyên vào một nhánh chính, trực tiếp hoặc qua nhánh rất ngắn | Nhóm chia nhỏ công việc tốt và có kiểm tra tự động nhanh |

Các cách làm có thể giao nhau. Một nhóm dùng GitHub Flow với PR nhỏ, tích hợp hằng ngày cũng có thể làm việc theo tinh thần trunk-based. NT Store dùng GitHub Flow với main và nhánh ngắn. Một người vẫn có thể tự review diff và kết quả test. Chưa cần nhánh develop. Staging và production là các môi trường triển khai.

## 4. Áp dụng vào NT Store

**Lần khởi tạo trước ADR-011** · Tạo mốc gốc trên main. Tạo nhánh docs/project-setup và ghi riêng quyết định npm, sau đó thêm bài Git. Kiểm tra diff, liên kết và lab rồi đưa main tiến tới commit cuối bằng fast-forward. Git chỉ có thể fast-forward nếu main là tổ tiên của đầu nhánh. Gộp cục bộ không tạo PR, kiểm tra thủ công không phải một lần chạy CI.

**Khi có GitHub** · Ví dụ với nhánh `feat/identity-register` sau khi duyệt spec đăng ký.

1. Từ main đã đồng bộ và working tree sạch, chạy `git switch -c feat/identity-register`.
2. Viết test và triển khai đúng phạm vi. Chạy test phù hợp. Xem `git status`, `git diff`, chọn các tệp liên quan bằng `git add -- <đường-dẫn>`, đọc `git diff --cached` trước khi commit. Thay phần trong ngoặc bằng đường dẫn thật.
3. Tạo commit nhỏ có ý nghĩa. Trước khi chia sẻ, xem `git diff main...HEAD` để review toàn bộ phần thay đổi của nhánh kể từ điểm chung.
4. Sau khi có remote và được phép chia sẻ, push nhánh rồi mở PR vào main. Mô tả mục tiêu, mã yêu cầu, thay đổi contract, test đã chạy, phần chưa kiểm tra và cách hoàn tác nếu cần.
5. Xử lý góp ý, chạy lại kiểm tra, chỉ merge khi đạt điều kiện review. Xóa nhánh đã tích hợp và cập nhật main cục bộ. Đưa code vào main và đưa lên production là hai thao tác có thể cấu hình độc lập.

**Ví dụ tên nhánh** · `feat/identity-register`, `fix/orders-duplicate-reservation`, `docs/project-setup`. Prefix của nhánh là quy ước của dự án. GitHub Flow và Conventional Commits không bắt buộc các tên nhánh này.

## 5. Cách viết Conventional Commits

```text
<type>(<scope>): <mô tả ngắn>

<nội dung giải thích nếu cần>

<footer nếu cần>
```

Type mô tả mục đích, scope khoanh vùng ảnh hưởng và có thể bỏ. Chọn type theo thay đổi thực tế. Một ADR về tính năng tương lai dùng docs vì commit đó chỉ sửa tài liệu.

| Dạng | Ví dụ cho NT Store |
| --- | --- |
| feat · thêm khả năng mới | `feat(identity): register customers by email` |
| fix · sửa lỗi | `fix(orders): prevent releasing reserved stock twice` |
| docs · tài liệu | `docs(adr): adopt npm workspaces for NT Store` |
| test · kiểm thử | `test(cart): cover cumulative quantity checks` |
| refactor · giữ hành vi | `refactor(orders): extract ticket mapper` |
| chore · bảo trì | `chore(repo): initialize NT Store with existing specs and labs` |
| ci · pipeline | `ci(api): run integration tests on pull requests` |

Ví dụ giả định về thay đổi phá vỡ tương thích. Không sửa hợp đồng thật trong bài này.

```text
feat(api)!: rename expectedPrice to expectedPriceVnd

BREAKING CHANGE: checkout clients must send expectedPriceVnd instead of expectedPrice.
```

Dấu ! trước dấu hai chấm hoặc footer BREAKING CHANGE báo cho người đọc rằng bên gọi cần thích ứng. Theo quy ước SemVer, feat tương ứng MINOR, fix tương ứng PATCH và thay đổi phá vỡ tương thích tương ứng MAJOR. Git không tự tăng phiên bản hoặc triển khai chỉ vì một tiêu đề commit.

## 6. Bài review

1. Sau khi đã stage một tệp rồi sửa tiếp, lệnh nào cho biết chính xác bản sắp commit? Phần sửa sau xuất hiện ở đâu?
2. Chỉ sửa tài liệu để ghi nhận npm Workspaces. Chọn type nào? Nếu sau đó sửa lỗi giữ tồn hai lần thì chọn type nào?
3. Một nhánh đã push, PR chưa merge. main có tự nhận thay đổi không? Một lần merge có bảo đảm ứng dụng đã chạy trên production không?
4. Ông muốn chọn GitHub Flow với main và nhánh ngắn hay cần thêm develop? Nêu một nhu cầu thực tế làm căn cứ.

**Kết quả review** · 1B commit thông thường lấy bản đã stage. 2B dùng fix cho lỗi giải phóng tồn lặp. 3C tìm nguyên nhân và kiểm tra lại trước khi merge. 4A GitHub Flow giữ thay đổi của AI trên nhánh để chủ dự án review.

Tiếp theo · [Bài 24 · AI-Assisted Development và AGENTS.md](24-ai-assisted-development.md).

Nguồn tham khảo · [Git init](https://git-scm.com/docs/git-init) · [Git diff](https://git-scm.com/docs/git-diff) · [GitHub Flow](https://docs.github.com/en/get-started/using-github/github-flow) · [Conventional Commits 1.0.0](https://www.conventionalcommits.org/en/v1.0.0/).
