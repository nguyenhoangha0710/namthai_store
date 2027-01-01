# Bài 26 · Tạo repository GitHub và chạy CI cho NT Store

**Phạm vi** · Cấu hình [workflow](../../.github/workflows/ci.yml), [phụ thuộc Python](../../.github/requirements-ci.txt) và [mẫu PR](../../.github/pull_request_template.md) nằm trong Git cục bộ. Chủ dự án tự tạo repo, kết nối và mở PR đầu tiên. GitHub Actions chỉ có kết quả sau khi GitHub nhận workflow và có sự kiện phù hợp.

## 1. Đọc lịch sử trước khi push

```text
main                           77c1fd3  tài liệu và AGENTS.md đã duyệt
                                  |
chore/project-initialization   e03f9bf  workspace và API NestJS
                                  |
ci/github-actions              HEAD     bổ sung kiểm tra CI
```

Nhánh CI kế thừa cả API. Bài này dùng **một PR đầu tiên từ ci/github-actions vào main**, review cả API và CI trước khi merge. Không cần merge riêng nhánh khởi tạo lần nữa. Đây là cách giữ nguyên main đã duyệt và cho CI thử ngay trên mã thật.

Trong PowerShell tại thư mục NT Store, kiểm tra trước khi đưa dữ liệu ra ngoài máy.

```powershell
git rev-parse --show-toplevel
git status -sb
git remote -v
git log --oneline main..ci/github-actions
git diff --stat main...ci/github-actions
git ls-files
```

Kiểm tra tên, email tác giả trong lịch sử, quyền sử dụng ảnh và nội dung tài liệu. Đảm bảo không có mật khẩu, token hoặc dữ liệu thật trong các commit. .gitignore chỉ ảnh hưởng tệp chưa được theo dõi. Nếu phát hiện dữ liệu nhạy cảm, dừng trước khi push. Không gửi token qua chat.

## 2. Tạo repository trống

1. Đăng nhập đúng tài khoản trên [GitHub New repository](https://github.com/new). Kiểm tra **Owner** rồi chọn tên còn trống, ví dụ `nt-store-learning`. Lấy đúng URL HTTPS từ trang repo vừa tạo. Không suy ra URL theo tên thư mục trên máy. Tên `nt-store` ở tài khoản đã thử trong bài trỏ tới một website Astro khác.
2. Đề xuất **Private** vì có tài liệu dự án và hình ảnh. Để trống template, README, .gitignore và license. Dự án đã có lịch sử cục bộ. Tạo thêm commit trên máy chủ có thể gây xung đột ngay lần đẩy đầu.
3. Bấm **Create repository**. Trong Quick setup, chọn HTTPS và sao chép URL. Tham khảo [hướng dẫn nhập mã nguồn đang có của GitHub](https://docs.github.com/en/migrations/importing-source-code/using-the-command-line-to-import-source-code/adding-locally-hosted-code-to-github).

## 3. Kết nối một lần, sau đó đẩy hai nhánh

Đầu tiên, kiểm tra trực tiếp URL vừa sao chép. Các lệnh này chỉ đọc GitHub.

```powershell
$repoUrl = (Read-Host 'Dan URL HTTPS cua repo moi tu GitHub').Trim()
if ($repoUrl -notmatch '^https://github\.com/[a-zA-Z0-9-]+/[a-zA-Z0-9._-]+/?$') {
    throw 'Can URL HTTPS GitHub cua repo, khong kem token'
}
$refs = @(git ls-remote --refs $repoUrl)
if ($LASTEXITCODE -ne 0) { throw 'Khong doc duoc repo. Kiem tra URL va quyen truy cap' }
if ($refs.Count -gt 0) { throw 'Repo da co du lieu. Dung lai de kiem tra' }
git remote -v
```

Nếu có lỗi, **dừng tại đây**. Chỉ tiếp tục khi truy vấn thành công và không có ref nào. Nếu Git Credential Manager mở trình duyệt, đăng nhập trực tiếp ở đó.

Trong cùng cửa sổ PowerShell, chọn đúng một cách cấu hình theo kết quả `git remote -v`.

- Chưa có origin thì chạy `git remote add origin $repoUrl`.
- origin đã trỏ đúng repo trống thì giữ nguyên.
- origin đang trỏ nhầm website cũ thì chạy `git remote rename origin legacy` để giữ lịch sử theo dõi của repo cũ, rồi `git remote add origin $repoUrl`. Nếu tên legacy đã có, chọn tên khác còn trống. Đổi tên remote chỉ tác động tới cấu hình Git trên máy.

Đối chiếu cả địa chỉ fetch và push của origin với URL vừa kiểm tra bằng `git remote -v`. Sau khi xác nhận, chạy từng lệnh, dừng nếu có lỗi.

```powershell
git push -u origin main
git push -u origin ci/github-actions
```

`-u` đặt nhánh theo dõi cho các lần push tiếp theo. Nếu gặp `fetch first`, kiểm tra `git fetch origin main`, `git log --oneline --graph --all` và `git merge-base main origin/main`. Nếu hai bên là hai dự án riêng, giữ chúng tách biệt. Không force push, pull hoặc ghép lịch sử của hai dự án. Đặc biệt, git pull khi đang trên ci/github-actions có thể đưa thay đổi vào nhánh công việc thay vì main.

**Điểm dễ nhầm** · Lần push main đầu tiên chỉ đưa tài liệu đã duyệt lên mạng. Main lúc này chưa có workflow. Push nhánh CI khi chưa có PR cũng chưa kích hoạt quy tắc push chỉ dành cho main. Tạo PR ở bước 4 để chạy lần đầu.

## 4. Mở PR và xem kết quả

1. Kiểm tra nhánh mặc định là main. Vào **Pull requests → New pull request**. Chọn **base = main** và **compare = ci/github-actions**. Xem Files changed, đặc biệt package.json, src, test và .github/workflows/ci.yml.
2. Đặt tiêu đề gợi ý `chore: bootstrap NT Store API and continuous integration`. Nếu mẫu chưa hiện do chưa có trên nhánh mặc định, chép [mẫu PR](../../.github/pull_request_template.md) vào mô tả. Ghi rõ API mới có /health, chưa triển khai nghiệp vụ. Bấm **Create pull request**.
3. Vào **Checks** trên PR hoặc **Actions → NT Store → lần chạy → NT Store CI**. Mở bước đỏ đầu tiên để đọc lệnh, thông báo và mã lỗi. Nếu lỗi, sửa trên chính nhánh PR, chạy lại local, commit và `git push`. GitHub sẽ cập nhật PR và chạy lại.
4. Nếu chưa có lần chạy, kiểm tra PR thực sự nhắm main, khả năng merge, tệp YAML trong nhánh PR, quyền Actions tại **Settings → Actions → General** và các giới hạn tài khoản. Không chuyển sang pull_request_target để chạy code của PR.
5. Sau khi CI xanh, chủ dự án vẫn review diff mới nhất. Nếu đồng ý, có thể dùng **Create a merge commit** cho PR đầu để giữ lịch sử hai nhánh. Sau merge, push trên main không tự chạy lại bộ kiểm tra. Đồng bộ máy bằng `git switch main` rồi `git pull --ff-only origin main`. Chỉ dọn các nhánh sau khi kiểm tra thay đổi đã nằm trong main.

## 5. Đọc workflow như một chương trình

**Workflow** là quy trình lưu trong YAML. **Event** kích hoạt quy trình. **Runner** là máy chạy. **Job** là nhóm công việc trên runner. **Step** là một lệnh run hoặc một action tái sử dụng qua uses. Mỗi lần thực thi gọi là một run.

| Sự kiện | Khi nào chạy |
| --- | --- |
| pull_request vào main | Mở, mở lại hoặc đẩy commit mới lên nhánh PR. Với PR có thể merge, checkout mặc định kiểm tra bản ghép thử với main |
| push lên feat/* hoặc feature/* | [Feature units](../../.github/workflows/feature-unit.yml) chọn unit test theo tên nhánh. Khi có PR mở vào main, bỏ qua lượt test riêng |
| push vào main | Không chạy CI tổng lần nữa |
| workflow_dispatch | Chạy bằng tay từ Actions → NT Store → Run workflow sau khi workflow có trên nhánh mặc định |

### Push trước khi mở PR

Quy ước cho API là một tính năng trên mỗi nhánh. Tên sau `feat/` hoặc `feature/` gồm chữ thường, số và dấu gạch ngang. [Script chọn test](../../apps/api/scripts/test-feature.mjs) dùng đúng tên đó, không suy đoán từ diff.

- Ví dụ thật · `feat/bootstrap` chạy `apps/api/test/unit/bootstrap/port.test.mjs` với hai unit test. Không gọi HTTP.
- Ví dụ tương lai · `feat/register` chạy `apps/api/test/unit/register/**/*.test.mjs`. Không chạy test của login. Tên sai hoặc thiếu tệp test sẽ báo lỗi.
- Thử từ gốc bằng `npm run test:feature --workspace=@nt/api -- bootstrap`. Chế độ này chuyển TypeScript sang JS với --noCheck để test đọc dist. Kiểm tra kiểu đầy đủ, lint, HTTP và các bài lab dành cho CI tổng.
- Khi push, GitHub CLI kiểm tra PR đang mở từ đúng nhánh vào main. Nếu có, lượt Feature units chỉ ghi chú và bỏ qua các bước chạy test. Không dùng Feature units làm check bắt buộc của main. Khi thêm web, mở rộng quy ước cho workspace đó.

### PR vào main

Một job duy nhất **NT Store CI** chạy tuần tự trên Ubuntu 24.04, tối đa 15 phút. Đầu tiên checkout với quyền đọc, thiết lập Node theo .node-version và Python 3.12, cache gói tải về theo lockfile và requirements. Cache giúp tiết kiệm thời gian tải. Mỗi lượt vẫn chạy npm ci ở gốc workspace.

| Bước | Điều được kiểm chứng |
| --- | --- |
| python docs/api/15-check-contract.py | Cấu trúc, ví dụ và dữ liệu sai của hợp đồng. Không gọi API bán hàng thật |
| npm run check | Prettier → ESLint → TypeScript → test các workspace. Script test của @nt/api build bằng tsc rồi chạy unit test cấu hình và HTTP /health thật |
| node --test docs/labs/19-cart-state.test.mts | Mô hình chọn giỏ, thay đổi giá, thử lại. Chưa có UI React |
| python docs/labs/14-index-lab.py | Tính đúng đắn của ví dụ chỉ mục SQLite trong bộ nhớ. Số đo thời gian chỉ để tham khảo |
| python docs/labs/22-workspace-lab.py | Cài đặt và chọn workspace mẫu trong thư mục tạm |
| git diff --exit-code HEAD -- | Phát hiện thay đổi ngoài ý muốn ở các tệp Git đang theo dõi |

Nếu một bước kiểm tra trả mã lỗi, job thất bại và các bước kiểm tra sau thường bị bỏ qua. Khi có commit mới của cùng PR, workflow hủy lượt cũ đang chạy. Cấu hình không dùng secret production và không có bước deploy. Mỗi action được cố định theo commit của kho chính thức, phiên bản để ở chú thích. Khi nâng cấp action, review cả commit, đầu vào và kết quả CI.

## 6. Chặn merge khi CI đỏ

CI báo lỗi và GitHub bắt buộc CI thành công là hai cấu hình riêng. Sau khi đã có check trên repo, vào **Settings → Branches → Add classic branch protection rule** nếu tài khoản hỗ trợ. Chọn pattern `main`, yêu cầu PR trước merge và **Require status checks to pass before merging**. Tìm và chọn đúng check **NT Store CI** do GitHub Actions cung cấp. Cân nhắc yêu cầu cập nhật nhánh theo main và áp dụng cả với quản trị viên. Giữ tùy chọn force push và xóa main ở trạng thái tắt.

Nếu chỉ làm một mình, tránh yêu cầu một người khác approve khi chưa có collaborator. Vẫn tự review diff. GitHub Free hỗ trợ bảo vệ nhánh cho repo public. Với repo private, kiểm tra gói theo [tài liệu protected branches](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-protected-branches/about-protected-branches). Khi chưa có tính năng này, có thể dùng CI và tự tuân thủ quy trình review. Giữ nguyên mức riêng tư phù hợp với dữ liệu.

## 7. Bài tập kiểm chứng

Sau khi lần đầu xanh, thử ở **bản sao tạm**, đổi kỳ vọng status trong test HTTP từ ok thành giá trị sai. Chạy `npm run check`, đọc lỗi và kiểm tra mã thoát bằng `$LASTEXITCODE` ngay sau lệnh. Khôi phục kỳ vọng đúng trong bản sao rồi chạy lại. Không đưa test cố tình sai lên main.

Để chạy đủ các lệnh như runner, từ gốc repo đã cài Node và Python 3.12, dùng môi trường Python cục bộ. npm ci thay node_modules hiện tại nên dùng trên bản checkout sạch.

```powershell
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r .github/requirements-ci.txt
npm ci
.\.venv\Scripts\python.exe docs/api/15-check-contract.py
npm run check
node --test docs/labs/19-cart-state.test.mts
.\.venv\Scripts\python.exe docs/labs/14-index-lab.py
.\.venv\Scripts\python.exe docs/labs/22-workspace-lab.py
git diff --exit-code HEAD --
```

## 8. Mở rộng cùng dự án

- **Khi có PostgreSQL và TypeORM** · Dùng database tạm cho từng job, kiểm tra sẵn sàng, chạy migration từ trống, fixture độc lập, test transaction, rollback và cạnh tranh theo AT-09, AT-17, AT-23, AT-46. Không trỏ CI về database thật.
- **Khi thêm web** · Bổ sung typecheck, test và build trong workspace web. Đảm bảo build web được gọi rõ ràng nếu script test của web không build. Thêm E2E hành trình chọn SKU đến tạo phiếu và kiểm tra màn hình theo AT-24.
- **Khi thời gian tăng** · Đo trước khi chia job. Nếu tách job, giữ một check kết luận cùng tên NT Store CI, phụ thuộc tất cả job bắt buộc và thất bại nếu bất kỳ job bắt buộc nào lỗi hoặc bị bỏ qua. Khi bật merge queue, thêm sự kiện merge_group. Không bỏ qua toàn workflow bắt buộc chỉ theo đường dẫn.
- **Khi phát hành** · Tách CD, chỉ cho phép phát hành từ phiên bản đã qua kiểm tra và được duyệt. Cập nhật tài liệu cùng PR khi thay đổi lệnh, phiên bản Node, công cụ hoặc phạm vi test.

**Câu hỏi review** · Vì sao hai lần push đầu có thể chưa hiện CI? Test /health xanh đã đủ kết luận checkout đúng chưa? Nếu CI đỏ nhưng GitHub vẫn cho merge, cần kiểm tra cấu hình nào?

Tham khảo [GitHub Actions events](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows), [workflow syntax](https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-syntax) và [concurrency](https://docs.github.com/en/actions/how-tos/write-workflows/choose-when-workflows-run/control-workflow-concurrency).
