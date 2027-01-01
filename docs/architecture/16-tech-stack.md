# NT Store · Lựa chọn Tech Stack

**Đã chốt phương án C · React + TypeScript, NestJS, PostgreSQL**

| Thành phần [C4](11-c4-model.md) | Công nghệ đã chọn | Phạm vi |
| --- | --- | --- |
| C1 · Ứng dụng trình duyệt | React + TypeScript | Khách và admin dùng chung một ứng dụng. Checkbox thuộc frontend. Lấy dữ liệu qua HTTP và nhận thay đổi giá, tồn qua WebSocket |
| C2 · Backend API | NestJS trên Node.js, viết bằng TypeScript | Modular Monolith gồm Identity, Catalog, Cart, Orders, Inventory, Reporting. Giữ bốn tầng và giới hạn phụ thuộc theo ADR-002 và ADR-003 |
| C3 · Database | PostgreSQL | Một cơ sở dữ liệu quan hệ cho ứng dụng và kiểm thử tích hợp. Mỗi lần đặt dùng một transaction chung cho phiếu, giỏ và kho theo ADR-004 |

**Lý do** · Frontend và backend dùng cùng TypeScript. Hai phía giao tiếp qua [OpenAPI đang review](../api/15-tickets.openapi.yaml) và vẫn kiểm tra JSON lúc chạy. Giữ các kiểu dữ liệu trao đổi tách khỏi entity lưu trữ. PostgreSQL hỗ trợ kiểm chứng khóa duy nhất, ghi có điều kiện và rollback với nhiều kết nối. Chi phí chuyển từ bài lab là viết migration riêng và kiểm thử lại trên PostgreSQL.

**Quyết định bổ sung** · [ADR-007](../adr/adr-007-typeorm.md) chốt TypeORM với PostgreSQL và TypeORM Migrations. [ADR-008](../adr/adr-008-frontend.md) chốt tổ chức frontend theo tính năng, React Router, Hooks, Context và TanStack Query. Giữ nguyên phạm vi đặt mua mô phỏng. Đã [khởi tạo khung API](../learning/25-project-initialization.md) theo ADR-009 đến ADR-011.

**Căn cứ** · [SRS 1.1](../requirements/05-srs.md) xác định hành vi. [ADR-001](../adr/adr-001-kien-truc.md) đến [ADR-004](../adr/adr-004-transaction-concurrency-idempotency.md) xác định kiến trúc và ranh giới giao dịch. Công nghệ là cách hiện thực các quyết định đó. Tài liệu này chưa thay đổi trạng thái các ADR hay hợp đồng đang review.

## 1. Từ nhu cầu đến tiêu chí chọn

| NT Store cần gì? | Công nghệ và cách tổ chức phải hỗ trợ gì? |
| --- | --- |
| Một web cho khách và admin, dùng được ở 360 px, 1280 px và bằng bàn phím | Ứng dụng trình duyệt với route theo vai trò, kiểm thử trình duyệt thật. Backend vẫn kiểm tra quyền |
| Modular Monolith với sáu module và bốn tầng | Một API triển khai chung, hợp đồng module rõ ràng, kiểm tra phụ thuộc trong CI |
| Hai khách tranh G42, tạo phiếu rồi mất phản hồi, lỗi giữa nhiều dòng | Ghi có điều kiện, khóa duy nhất và một giao dịch cho các thay đổi phiếu, giỏ, kho. Kiểm thử bằng nhiều kết nối |
| Spec-driven với AI | OpenAPI làm nguồn mô tả HTTP, kiểm tra dữ liệu thật tại runtime, ca nghiệm thu truy vết theo mã AT |
| Giá và tồn cập nhật trực tiếp | Kết nối WebSocket nhận JSON theo hợp đồng hiện có, phát sau commit, đồng bộ lại sau khi mất mạng |
| Học từ tính năng đến phát hành | Có thể chạy cục bộ, lặp lại trên CI và phát hành một phiên bản nhỏ có kiểm thử |

## 2. Các phương án backend đã cân nhắc

Giữ cùng React, PostgreSQL và bộ tình huống kiểm thử. Cả bốn phương án đều có thể hiện thực ADR-004. Chi phí học và cách kiểm soát ranh giới module là tiêu chí phân biệt.

| Phương án | Cách tổ chức module | Cách học giao dịch | Chi phí cần chấp nhận |
| --- | --- | --- | --- |
| A · Java và Spring Boot | Package theo nghiệp vụ, có thể kiểm tra bằng [Spring Modulith](https://spring.io/projects/spring-modulith/) | Đặt ranh giới giao dịch ở application service, dùng JDBC cho cập nhật có điều kiện | Quản lý hai ngôn ngữ, công cụ build và cơ chế giao dịch của Spring khi làm cả frontend |
| B · C# và ASP.NET Core | Tách module bằng project hoặc namespace, dùng [DI của ASP.NET Core](https://learn.microsoft.com/en-us/aspnet/core/fundamentals/dependency-injection) | Dùng Npgsql với giao dịch chung, hoặc EF Core cùng câu lệnh có điều kiện | Quản lý thêm SDK .NET, vòng đời dịch vụ và hai bộ công cụ build |
| C · TypeScript và NestJS | Mỗi module chỉ export các cổng công khai. Kiểm tra import chéo trong CI | TypeORM, Query Builder và SQL có tham số trong cùng ngữ cảnh giao dịch | Phải thiết kế cách truyền giao dịch và kiểm tra JSON ở runtime. Kiểu TypeScript không tự xác thực request |
| D · Python và FastAPI | Router theo module, kiểm tra JSON bằng Pydantic, thêm kiểm tra kiểu và phụ thuộc khi chạy CI | Một [SQLAlchemy Session](https://docs.sqlalchemy.org/en/20/orm/session_transaction.html) với một transaction cho mỗi lần thực hiện use case | Phải chủ động giữ cấu trúc module và đối chiếu schema do framework tạo với bản OpenAPI gốc |

**Nếu mục tiêu là học sâu backend**, ưu tiên xem Java và Spring Boot. Spring Modulith có thể kiểm tra ranh giới đã chốt trong [ADR-002](../adr/adr-002-module-boundaries.md). Nếu ưu tiên hoàn thành cả giao diện và backend trong một hệ công cụ, thử TypeScript và NestJS. C# đáng chọn khi muốn quản lý module bằng các project .NET, còn Python thuận tiện để thử nhanh contract và tái sử dụng kỹ năng kiểm thử Python. Đây là đánh giá về chi phí học, chưa có số đo tốc độ hoặc chi phí vận hành để xếp hạng framework.

### Một phép thử chung cho cả bốn

Khách A và B đều thấy còn một đôi G42. Khi xác nhận, Inventory thực hiện phép ghi dưới đây trong cùng giao dịch tạo phiếu. Ví dụ dùng tham số PostgreSQL, $1 là lượng nguyên dương đã kiểm tra, $2 là ID SKU.

```sql
UPDATE inventory
SET reserved = reserved + $1
WHERE sku_id = $2 AND on_hand - reserved >= $1
RETURNING sku_id, on_hand - reserved AS available;
```

Một dòng trả về cho phép xử lý tiếp. Không có dòng thì dừng và rollback. Nếu lỗi khóa, xử lý như lỗi giao dịch, không suy ra thiếu hàng. Trước bước này phải kiểm tra lần đặt đã thành công theo cặp khách và mã yêu cầu, xử lý cạnh tranh cùng khóa, kiểm tra giá và trạng thái bán theo ADR-004. Không có repository nào tự commit.

| Backend | Cách giữ cùng giao dịch | Kiểm tra rủi ro |
| --- | --- | --- |
| NestJS | Bộ chạy giao dịch trong Infrastructure dùng [TypeORM transaction manager](https://typeorm.io/docs/transactions/) và cung cấp các cổng trong phạm vi giao dịch | Không gọi repository toàn cục hoặc pool riêng trong giao dịch |
| Spring Boot | Bọc ca sử dụng bằng [giao dịch Spring](https://docs.spring.io/spring-framework/reference/data-access/transaction/declarative/annotations.html) và cùng nguồn dữ liệu | Kiểm tra rollback cho đúng loại ngoại lệ và đường gọi qua proxy |
| ASP.NET Core | Một [NpgsqlConnection và transaction](https://www.npgsql.org/doc/basic-usage.html) chung cho các lệnh | Kiểm tra không mở kết nối riêng giữa bước giữ hàng và lưu phiếu |
| FastAPI | Bọc bằng Session.begin và truyền cùng session cho adapter lưu trữ | Kiểm tra session chỉ thuộc lần xử lý hiện tại và lỗi không bị nuốt |

Các đối tượng kết nối chỉ nằm ở Infrastructure. Application kiểm soát phạm vi qua hợp đồng giao dịch, Domain giữ quy tắc độc lập theo [ADR-003](../adr/adr-003-to-chuc-ma-nguon.md).

## 3. Những phần có thể lựa chọn riêng

| Thành phần | Ưu tiên thử | Khi nào cân nhắc hướng khác? |
| --- | --- | --- |
| Web | React + TypeScript + Vite, một SPA cho khách và admin. Giữ lựa chọn tạm trong giao diện | Đánh giá [Next.js](https://nextjs.org/docs/app/getting-started/server-and-client-components) nếu cần HTML sản phẩm dựng sẵn để phục vụ tìm kiếm hoặc chia sẻ đường dẫn. Khi đó review lại sơ đồ C4 và cách phát hành |
| Giao diện | CSS Modules cho tính năng đầu, chốt màu, khoảng cách, trạng thái focus và lỗi qua wireframe | Tailwind CSS nếu muốn chuẩn hóa bằng lớp tiện ích. Chọn một cách chính |
| Dữ liệu | PostgreSQL cho ứng dụng, kiểm thử tích hợp và staging. Migration SQL có phiên bản ngay từ đầu | SQLite giữ vai trò bài thực hành. MySQL với InnoDB cũng là ứng viên nếu môi trường triển khai đã chuẩn hóa theo MySQL |
| Contract | Dùng [OpenAPI 3.1.1](../api/15-tickets.openapi.yaml) đang review. Có thể sinh kiểu cho frontend bằng [openapi-typescript](https://openapi-ts.dev/introduction). Backend kiểm tra đầu vào lúc chạy | So sánh contract gốc với API chạy thật trong CI. Không tự thay đổi contract theo tài liệu sinh từ controller |
| Realtime | WebSocket JSON trên cùng backend, một instance cho bản học. Kiểm tra đăng ký lại và bỏ revision cũ | Nếu chạy nhiều instance, cần thiết kế truyền sự kiện giữa các instance và phục hồi khi mất thông báo trước khi chọn broker |
| Kiểm thử | Vitest cho frontend, Playwright cho hành trình, PostgreSQL thực cho transaction. Backend dùng Jest, JUnit, xUnit hoặc pytest tùy lựa chọn | Bổ sung kiểm thử tải khi đã xác định môi trường đo. Không dùng thời gian chạy SQLite để kết luận NFR-06 |
| CI/CD | Git và [GitHub Actions](../learning/26-github-actions.md). CI kiểm tra contract, lint, kiểu, build, unit, HTTP /health và bài lab. Bổ sung migration, PostgreSQL và E2E khi đã triển khai | Đưa cùng artifact đã kiểm thử lên staging, kiểm tra nhanh rồi duyệt production. Chọn nhà cung cấp triển khai theo ngân sách |

### Những điểm dễ lệch spec

- PostgreSQL có thể đánh giá lại điều kiện WHERE khi gặp dòng vừa được giao dịch khác cập nhật ở [Read Committed](https://www.postgresql.org/docs/current/transaction-iso.html). Vẫn cần xử lý đồng thời trên nhiều SKU, giá và cùng mã lần đặt. [SQLite tuần tự hóa việc ghi](https://www.sqlite.org/isolation.html). Giữ nguyên hai bài SQL SQLite. Viết migration PostgreSQL riêng cho 16 bảng, khóa, trigger, thời điểm UTC và chỉ mục, không chạy trực tiếp PRAGMA hay STRICT trên PostgreSQL.
- WebSocket của NT Store dùng trường type với giá trị sku.subscribe, sku.updated hoặc sku.error. Với NestJS, [WsAdapter](https://docs.nestjs.com/websockets/adapter) mặc định đọc event và data. Cần bộ chuyển đổi cho đúng JSON đã đặc tả và kiểm thử cả hai hướng. Không tự thay giao thức của frontend.
- [ADR-006](../adr/adr-006-authentication-authorization.md) chốt JWT, refresh token và thu hồi theo phiên PostgreSQL. Các phản hồi 404 khi sai chủ, 409 khi admin đã xác nhận và quyền từng vai trò phải giống nhau trên cả bốn hướng.

## 4. Đường đi từ học tới triển khai

1. **Từ stack đến đặc tả**. Dùng React + TypeScript, NestJS và PostgreSQL làm ràng buộc khi viết spec. Nếu có thay đổi lớn về SEO, mô hình triển khai hoặc điều kiện giao dịch, đối chiếu lại với tiêu chí ở mục 1.
2. **[Tính năng đầu UC-01](../../specs/02-catalog/features/20-uc01-feature-spec.md)**. Viết spec cho một mẫu giày hai size và một phụ kiện không size. Chốt wireframe, kiểm tra AT-01, AT-02, AT-25, thử bằng bàn phím và hai độ rộng màn hình. Chạy build và test trong CI.
3. **Kiểm tra rủi ro dữ liệu trước khi mở rộng**. Dùng PostgreSQL thật, hai kết nối độc lập. Thử tranh đôi cuối 20 lượt (AT-09), cùng mã gửi hai lần (AT-46), rollback khi lỗi giữa các dòng (AT-23), admin xác nhận trong lúc khách hủy (AT-17). Kiểm tra cả kết quả HTTP và số dư. Dùng [bộ nghiệm thu](../requirements/04-kiem-thu-nghiem-thu.md).
4. **Staging rồi production**. Frontend tĩnh và một API sau một tên miền HTTPS, chuyển tiếp cả HTTP và WebSocket. Database có lưu trữ bền vững. Đặt cấu hình theo môi trường, kiểm tra log, health check, sao lưu và thử phục hồi. Phát hành API và migration tương thích với phiên bản trước để có thể quay lại khi cần. Vẫn là giao dịch mua mô phỏng.

## 5. Môi trường đã kiểm tra

Máy hiện có [Node.js 26](https://nodejs.org/en/about/previous-releases), npm, JDK 17, .NET SDK 6 và 9, Python 3.12, Git, Docker CLI và Compose. JDK 17 đáp ứng mức tối thiểu của [Spring Boot 4.2](https://docs.spring.io/spring-boot/system-requirements.html). Nếu chọn C# cho dự án mới, ưu tiên [.NET 10 LTS](https://dotnet.microsoft.com/en-us/platform/support/policy/dotnet-core) và cài thêm SDK phù hợp. Lệnh Docker báo không đọc được cấu hình trong môi trường kiểm tra. Chưa xác nhận Docker Engine hoặc kết nối PostgreSQL.

**Còn mở** · Công cụ build frontend (đề xuất Vite), kiểm thử nghiệp vụ, nơi triển khai và ngân sách. Khung API dùng Node 26, npm 11, NestJS 12, TypeScript 6 và node:test. Các phiên bản cài đặt được ghi tại [lockfile](../../package-lock.json).
