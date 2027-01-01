# Nam Thái Store

**Phiên bản 1.1 · Mua ngay hoặc mua từ giỏ**
Website bán đồ thể thao với quy trình đặt mua và kho mô phỏng. Đã có khung API NestJS và tài liệu đặc tả. Các chức năng bán hàng chưa được triển khai.

## Chạy API cục bộ

Tại thư mục gốc, dùng Node.js 26 và npm 11. Chạy npm ci cho lần cài sạch. Làm theo [bài 25](docs/25-project-initialization.md) để hiểu luồng khởi động và cách kiểm tra.

```powershell
npm ci
npm run check
npm run start:api
```

Mở [GET /health](http://127.0.0.1:3000/health) khi server đang chạy. Phản hồi mong đợi là `{"status":"ok"}`. Đây là kiểm tra tiến trình. Dùng Ctrl+C để dừng.

## Continuous Integration

Đọc [bài 26](docs/26-github-actions.md) để tự tạo repo GitHub và mở PR đầu tiên. [Feature units](.github/workflows/feature-unit.yml) chỉ chạy unit test API trong `apps/api/test/unit/<tên>/` khi push `feat/<tên>` hoặc `feature/<tên>` trước khi có PR. [NT Store CI](.github/workflows/ci.yml) tự chạy toàn bộ khi mở hoặc cập nhật PR vào main. Vẫn có thể chạy thủ công sau khi có workflow trên nhánh mặc định. Xem [mẫu PR](.github/pull_request_template.md) và phân biệt kết quả cục bộ với lần chạy GitHub Actions. Chưa thiết lập deploy.

## Cách đọc

| Tài liệu | Câu hỏi cần trả lời |
| --- | --- |
| [01 · Yêu cầu nghiệp vụ](docs/01-yeu-cau-nghiep-vu.md) | Cửa hàng bán gì, ai sử dụng, phạm vi đến đâu? |
| [02 · Ca sử dụng](docs/02-ca-su-dung.md) | Khách và admin làm những gì, trường hợp nào phải từ chối? |
| [03 · Mô hình dữ liệu](docs/03-mo-hinh-du-lieu.md) | Mẫu hàng, SKU, tồn, giỏ và phiếu liên kết thế nào? |
| [04 · Kịch bản nghiệm thu](docs/04-kiem-thu-nghiem-thu.md) | Làm sao biết tính năng đúng, kể cả khi hai khách đặt đôi cuối? |
| [05 · SRS](docs/05-srs.md) | Yêu cầu phần mềm, quy tắc và tiêu chí nghiệm thu đã chốt |
| [06 · Review SRS](docs/06-review-srs.md) | Cách viết từng mục, điểm dễ hiểu sai và câu hỏi cần chốt trước thiết kế |
| [07 · Final Review](docs/07-final-review.md) | Quyết định cuối cùng và ví dụ kiểm chứng trước thiết kế |
| [08 · System Design](docs/08-system-design.md) | Các module phối hợp ra sao khi đặt hàng, gửi lặp và xử lý lỗi? |
| [09 · Module Boundaries và Dependency](docs/09-module-boundaries.md) | Module nào sở hữu dữ liệu, được gọi ai và làm sao tránh phụ thuộc vòng? |
| [10 · Layered Architecture, Clean Architecture và SOLID](docs/10-layered-clean-solid.md) | Chia tầng trong CreateSKU, CancelTicket và AdjustInventory thế nào? |
| [11 · C4 Model đã duyệt](docs/11-c4-model.md) | Ai dùng NT Store và ứng dụng trình duyệt, backend, cơ sở dữ liệu phối hợp ra sao? [L1](docs/assets/nt-store-c4-context.png) · [L2](docs/assets/nt-store-c4-containers.png) |
| [12 · Sequence và State Machine đã duyệt](docs/12-sequence-state-machine.md) | [Checkout](docs/assets/nt-store-checkout.png) diễn ra thế nào và [ticket](docs/assets/nt-store-ticket-lifecycle.png) chuyển trạng thái khi nào? |
| [13 · Database Design, ERD và Normalization](docs/13-database-design.md) | Từ quy tắc nghiệp vụ đến bảng, khóa và [ERD](docs/assets/nt-store-erd.png) như thế nào? |
| [14 · Index, B-tree và tối ưu truy vấn](docs/14-index-query-optimization.md) | Làm sao lấy 10 phiếu mới nhất của khách và kiểm tra bằng [bài thực hành SQLite](docs/14-index-lab.py)? |
| [15 · API Design và API Contract](docs/15-api-design-contract.md) | [OpenAPI cho UC-01 đến UC-08](docs/15-tickets.openapi.yaml) · 32 thao tác HTTP, WebSocket, review hủy phiếu và [kiểm tra contract](docs/15-check-contract.py) |
| [16 · Tech Stack đã chốt](docs/16-tech-stack.md) | Phương án C · React + TypeScript, NestJS và PostgreSQL. So sánh các hướng và những công cụ còn mở |
| [17 · Authentication và Authorization](docs/17-authentication-authorization.md) | Bài 10 · So sánh Session và JWT, phân quyền theo vai trò và chủ phiếu. Đã chốt theo ADR-006 |
| [18 · ORM, Query Builder, Raw SQL và Migration](docs/18-data-access-migrations.md) | Cùng truy vấn quyền sở hữu và [bài lab PostgreSQL](docs/18-session-migration-lab.sql) |
| [19 · Frontend Architecture và State Management](docs/19-frontend-architecture-state.md) | Phân chia state trên React và [bài TypeScript về giỏ hàng](docs/19-cart-state.test.mts) |
| [20 · Đặc tả tính năng UC-01](docs/20-uc01-feature-spec.md) | Bản nháp tìm sản phẩm, chọn SKU, wireframe và tiêu chí Given / When / Then |
| [21 · Project Setup và Repository Architecture](docs/21-repository-architecture.md) | Monorepo và Polyrepo, ví dụ thay đổi bộ lọc và cấu trúc dự kiến khi làm API trước |
| [22 · Package Manager và Workspace](docs/22-package-manager-workspace.md) | So sánh npm, pnpm, Yarn và [chạy lab npm Workspaces ngoại tuyến](docs/22-workspace-lab.py) |
| [23 · Git Strategy, GitHub Flow và Conventional Commits](docs/23-git-strategy.md) | Xem lịch sử thật, phân biệt staging, commit, nhánh và PR |
| [24 · AI-Assisted Development và AGENTS.md](docs/24-ai-assisted-development.md) | Thử review luồng hủy phiếu theo spec và [hướng dẫn cho AI](AGENTS.md) |
| [25 · Project Initialization](docs/25-project-initialization.md) | Cài sạch npm Workspaces, build NestJS, kiểm tra mã và gọi thử HTTP |
| [26 · GitHub Repository và GitHub Actions](docs/26-github-actions.md) | Tự tạo remote, mở PR, đọc kết quả, bảo vệ main và mở rộng CI |
| [ADR-011 · Git Strategy và Commit Convention](docs/adr-011-github-flow.md) | Đã chốt GitHub Flow, Conventional Commits và review trước khi merge vào main |
| [ADR-010 · Package manager và workspace](docs/adr-010-npm-workspaces.md) | Đã chốt npm Workspaces, phụ thuộc theo ứng dụng và một lockfile gốc |
| [ADR-009 · Phạm vi Git repository](docs/adr-009-repository.md) | Đã chốt Monorepo cho tài liệu, API và web. API trước, giao diện sau |
| [ADR-008 · Frontend Architecture và State Management](docs/adr-008-frontend.md) | Tổ chức theo tính năng, React Router, Hooks, Context và TanStack Query |
| [ADR-007 · TypeORM và migration](docs/adr-007-typeorm.md) | Tách Domain và Persistence Entity, kiểm soát N+1, giao dịch và nâng cấp schema |
| [ADR-006 · Xác thực và phân quyền](docs/adr-006-authentication-authorization.md) | JWT, refresh token, đăng xuất từng phiên và thời hạn theo vai trò |
| [ADR-004 · Transaction, Concurrency và Idempotency](docs/adr-004-transaction-concurrency-idempotency.md) | Giữ đủ hàng, ngăn xử lý phiếu hai lần và nhận diện yêu cầu gửi lại thế nào? |
| [ADR-003 · Tổ chức mã nguồn](docs/adr-003-to-chuc-ma-nguon.md) | Phân tầng, quản lý phụ thuộc và kiểm tra giao dịch ra sao? |
| [ADR-002 · Ranh giới module](docs/adr-002-module-boundaries.md) | Sáu module sở hữu dữ liệu nào và được phụ thuộc vào ai? |
| [ADR-001 · Kiến trúc](docs/adr-001-kien-truc.md) | Vì sao chọn Modular Monolith và tính doanh số từ phiếu hoàn tất? |
| [Bài học BRD, FR, NFR và BR](docs/huong-dan-phan-biet-yeu-cau.md) | Từ một câu của shop, làm thế nào viết thành yêu cầu kiểm thử được? |
| [Logo gốc do chủ dự án cung cấp](docs/assets/nam-thai-store.png) | Nhận diện thương hiệu dùng để thảo luận giao diện |

## Tóm tắt nghiệp vụ

Số thứ tự dưới đây dùng để dễ đọc. Tra mã QD trong [sổ quyết định](docs/01-yeu-cau-nghiep-vu.md).

1. Khách vãng lai được xem sản phẩm. Đăng nhập mới được thêm giỏ.
2. Thêm giỏ chưa giữ hàng. Tạo ticket giữ hàng. Admin xác nhận mới trừ tồn và ghi nhận doanh số mô phỏng.
3. Một kho mô phỏng quản lý theo SKU. Màu và size dùng khi có.
4. Không thu tiền hay gửi lệnh đến kho thật trong bản này.
5. **Admin xác nhận là hoàn tất**. Coi như khách đã nhận hàng ngay, không có bước giao hoặc xác nhận nhận hàng riêng.
6. Chỉ khi phiếu còn chờ, khách được hủy phiếu của mình và admin được từ chối kèm lý do. Cả hai nhánh đều giải phóng hàng.
7. Khách tự đăng ký và đăng nhập bằng email, mật khẩu.
8. Phiếu chờ không tự hết hạn. Hàng tiếp tục được giữ đến khi admin xử lý hoặc khách hủy.
9. Khi thiếu một SKU đã chọn, báo dòng thiếu, giữ nguyên giỏ, không tạo phiếu hoặc giữ hàng một phần.
10. Giá ghi nhận doanh số là giá chốt lúc tạo phiếu, kể cả khi giá danh mục đổi sau đó.
11. Admin được điều chỉnh tồn theo SKU và phải ghi lý do. Không được giảm tồn xuống dưới lượng đang giữ.
12. Khi giá đổi trước lúc tạo phiếu, khách phải xác nhận lại giá mới. Chưa xác nhận thì chưa giữ hàng.
13. Ngừng bán chặn yêu cầu mua mới. Các phiếu chờ đã giữ hàng vẫn được xử lý theo giá đã chốt.
14. Mỗi tài khoản có đúng một vai trò, khách hàng hoặc admin. Admin muốn mua hàng dùng tài khoản khách riêng.
15. Giỏ thuộc tài khoản khách và còn nguyên khi đăng xuất, đăng nhập lại trên thiết bị khác. Giỏ không giữ hàng.
16. Mua từ giỏ chỉ trừ phần đã mua. Mua ngay một SKU không cần có giỏ và giữ nguyên giỏ kể cả khi trùng SKU.
17. Mỗi dòng ticket giữ nguyên tên, mã SKU, màu và size nếu có, số lượng và đơn giá khi đặt. Không lưu ảnh lịch sử.
18. Thử lại cùng lần đặt trả ticket đã tạo. Lần mua mới hợp lệ tạo ticket mới dù nội dung giống nhau.
19. Khi nhiều người xử lý cùng phiếu chờ, thao tác hợp lệ được ghi thành công trước quyết định kết quả.
20. Tạo sẵn admin đầu tiên. SKU mới có tồn 0, nhập tồn lần đầu bằng thao tác điều chỉnh có lý do.
21. Admin được đổi mã SKU. Giữ lịch sử, cấm tái sử dụng mã cũ. Chỉ xóa hẳn bản nháp chưa được tham chiếu.
22. Khi giỏ tăng từ 1 lên 3 trên máy khác, yêu cầu mua 1 vẫn chỉ đặt 1 và để lại 2 nếu đủ điều kiện.
23. Nếu giỏ đã giảm hoặc dòng đã bị xóa, vẫn đặt đủ số khách đã chọn nếu hợp lệ. Giỏ không âm và không tạo lại dòng đã xóa.
24. Giữ tìm kiếm, lọc, đăng xuất, chặn email trùng, kiểm tra tổng số lượng, tóm tắt mua mô phỏng, lịch sử cá nhân và báo cáo theo ngày Việt Nam.
25. Duyệt NFR-01 đến NFR-05. NFR-06 là mục tiêu tham khảo tới khi chốt máy đo.
26. Dấu chọn chỉ nằm ở frontend. Hai luồng dùng chung ticket và mã lần đặt theo tài khoản. Lab SQLite có 16 bảng. Thiết kế PostgreSQL bổ sung lịch sử refresh token theo ADR-006.
27. Giao diện nhận giá và tồn qua WebSocket. Backend kiểm tra lại khi đặt. Giá thay đổi vẫn phải được khách đồng ý lại.

28. JWT và refresh token gắn với phiên có thể thu hồi. Đăng xuất chỉ kết thúc phiên hiện tại. Khách tối đa 7 ngày. Admin tối đa 8 giờ và hết phiên sau 30 phút không hoạt động.
29. Kiểm tra chủ trước trạng thái phiếu. Sai chủ nhận 404 như phiếu không tồn tại.

## Phạm vi hiện hành

[SRS 1.1](docs/05-srs.md) áp dụng QD-25 đến QD-27 và bổ sung QD-28 đến QD-30 về xác thực sau [Final Review 1.0](docs/07-final-review.md). Xem [thiết kế hai luồng và WebSocket](docs/08-system-design.md), [ERD và SQL](docs/13-database-design.md) và [ca nghiệm thu](docs/04-kiem-thu-nghiem-thu.md). Đã có khung API cục bộ, chưa nối database hoặc dựng giao diện.

## Truy vết yêu cầu

| Nhu cầu | Ca sử dụng | Tình huống kiểm tra chính |
| --- | --- | --- |
| YC-01, YC-02 · Danh mục và trải nghiệm | UC-01 | AT-01, AT-02, AT-24 |
| YC-03 · Tài khoản | UC-02 | AT-03, AT-04, AT-12, AT-22 |
| YC-04 · Giỏ | UC-03 | AT-05, AT-06 |
| YC-05 · Tạo phiếu | UC-04 | AT-07 đến AT-11, AT-23, AT-61 đến AT-72 |
| YC-07 · Xử lý phiếu | UC-05 | AT-12 đến AT-17, AT-23 |
| YC-06 · Sản phẩm | UC-06 | AT-18, AT-19, AT-22 |
| YC-08 · Tồn kho | UC-07 | AT-09, AT-13 đến AT-17, AT-20 |
| YC-09 · Doanh số | UC-08 | AT-13, AT-14, AT-21, AT-22 |

Các ca bổ sung AT-25 đến AT-78 được nối với từng yêu cầu trong SRS, mục 3 và 4.

## Bài 27 · Yêu cầu thiết kế

[Học cách viết DR](docs/27-design-requirements.md) · [DR v0.1 cho sáu module](specs/00-common/design-requirements.md). Bản nháp dựa trên SRS 1.1. Đã làm rõ phạm vi nhập xuất thủ công và cách chọn size. Xem mục 10 của DR để phân biệt quyết định với câu hỏi còn mở.

## Bài 28 · Đặc tả module

[Bài học và bài tập](docs/28-module-specification.md) · [Mẫu dùng chung](specs/templates/module-spec.template.md) · [Identity v0.1](specs/01-identity/module-spec.md). Xem mục 4 để tra năm API và mục 8 để review chính sách còn mở trước khi viết đặc tả đăng ký.

## Trước khi giao AI triển khai

Xem [AGENTS.md](AGENTS.md) cùng [ADR-011](docs/adr-011-github-flow.md). Đối chiếu spec, ca nghiệm thu và diff trên nhánh riêng trước khi tích hợp vào main.

Lấy SRS 1.1 làm căn cứ cho thiết kế và đặc tả từng tính năng. [ADR-001](docs/adr-001-kien-truc.md) đã chốt Modular Monolith và tính doanh số từ phiếu hoàn tất khi xem báo cáo. [ADR-002](docs/adr-002-module-boundaries.md) chốt ranh giới và hướng phụ thuộc giữa sáu module. [ADR-003](docs/adr-003-to-chuc-ma-nguon.md) chốt cách tổ chức mã theo module, trách nhiệm bốn tầng và quy tắc phụ thuộc. [ADR-004](docs/adr-004-transaction-concurrency-idempotency.md) chốt phạm vi giao dịch, ghi có điều kiện và cách trả lại phiếu khi gửi lặp. Khi thay đổi quy tắc, cập nhật đồng thời quyết định, yêu cầu, luồng xử lý và ca nghiệm thu liên quan.

Đề xuất tính năng đầu tiên là **xem danh mục và chọn đúng SKU** (UC-01). Viết đặc tả chi tiết cho một mẫu giày nhiều size và một phụ kiện không có size, duyệt wireframe, điều kiện chấp nhận, rồi mới lập kế hoạch code. Áp dụng [React + TypeScript, NestJS và PostgreSQL](docs/16-tech-stack.md). Xem [ADR-006 đã chốt](docs/adr-006-authentication-authorization.md). Dùng [TypeORM và migration theo ADR-007](docs/adr-007-typeorm.md). Áp dụng [ADR-008](docs/adr-008-frontend.md) cho frontend. Bắt đầu review [bản nháp UC-01](docs/20-uc01-feature-spec.md). Công cụ build và nơi triển khai còn mở.
