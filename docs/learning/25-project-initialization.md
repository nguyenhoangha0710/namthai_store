# Bài 25 · Project Initialization

**Mục tiêu** · Từ một bản checkout sạch, người học cài được phụ thuộc, biên dịch API, gọi HTTP và xem test chứng minh điều vừa chạy. Áp dụng [ADR-003](../adr/adr-003-to-chuc-ma-nguon.md), [ADR-009](../adr/adr-009-repository.md), [ADR-010](../adr/adr-010-npm-workspaces.md) và [ADR-011](../adr/adr-011-github-flow.md).

## 1. Khởi động dự án giải quyết điều gì?

Một máy vừa nhận source cần trả lời được ba câu. Dùng phiên bản công cụ nào? Lệnh nào tạo ra chương trình chạy được? Đâu là bằng chứng server nhận request? Chúng ta làm rõ cả ba trước khi thêm nghiệp vụ đầu tiên.

Bản này có một workspace NestJS chạy cục bộ. Chưa tạo web, database, migration hoặc API nghiệp vụ UC-01 đến UC-08. GET /health là đường dẫn kỹ thuật tại máy phát triển, nằm ngoài 32 thao tác HTTP của hợp đồng bán hàng. Nó trả 200 và JSON `{"status":"ok"}` khi tiến trình nhận request. Không suy ra PostgreSQL sẵn sàng hay khách đã có thể đặt hàng.

## 2. Chạy thử từ gốc NT Store

Môi trường đã dùng là Node 26.15.1 và npm 11.21.3. [Tệp phiên bản Node](../../.node-version) và [manifest gốc](../../package.json) ghi các phiên bản tham chiếu. Không cần Nest CLI toàn cục. PowerShell có thể gọi npm.cmd nếu npm.ps1 không chạy được.

**Lần đầu trên máy mới** · Chạy `npm ci` tại gốc để cài lại theo lockfile. Lệnh này thay node_modules hiện tại, không cần lặp lại mỗi lần bật server.

**Terminal 1** · Kiểm tra toàn bộ phần mã đã có rồi khởi động API.

```powershell
npm run check
npm run start:api
```

**Terminal 2** · Gọi API trong lúc terminal 1 vẫn chạy.

```powershell
$r = Invoke-WebRequest -Uri http://127.0.0.1:3000/health -UseBasicParsing
$r.StatusCode
$r.Content
```

Kỳ vọng HTTP 200 và `{"status":"ok"}`. Dùng Ctrl+C ở terminal 1 để dừng. Nếu cổng 3000 đang bận, đặt `$env:PORT = '4100'` trong terminal 1, chạy lại startup và đổi URL tương ứng. Để quay lại mặc định, mở terminal mới. Server chỉ nghe trên 127.0.0.1. Cần thiết kế cấu hình mạng riêng khi chạy trong container.

## 3. Lần theo một request

Đọc theo thứ tự sau trước khi nhìn vào tất cả dependency trong lockfile.

| Điểm dừng | Trách nhiệm |
| --- | --- |
| [package.json gốc](../../package.json) | npm run start:api chọn đúng workspace @nt/api |
| [apps/api/package.json](../../apps/api/package.json) | Script start biên dịch bằng tsc rồi chạy node dist/main.js |
| [tsconfig.json](../../apps/api/tsconfig.json) | Bật strict, decorator và metadata cho NestJS. Mã nguồn trong src được biên dịch tới dist. Git bỏ qua dist |
| [main.ts](../../apps/api/src/main.ts) | Đọc PORT, tạo ứng dụng, bật xử lý tín hiệu dừng, mở cổng |
| [bootstrap.ts](../../apps/api/src/bootstrap.ts) | parsePort kiểm tra cấu hình. createApp tạo Nest từ AppModule, để test cũng dùng đúng cách tạo ứng dụng |
| [app.module.ts](../../apps/api/src/app.module.ts) | Đăng ký HealthController với Nest. Đây là nơi ghép ứng dụng, sau này import các module nghiệp vụ khi cần |
| [health.controller.ts](../../apps/api/src/health.controller.ts) | @Controller('health') định tuyến, @Get() chọn HTTP GET. Nest chuyển đối tượng trả về thành JSON |

Vì sao không tạo sẵn hàng loạt interface, service, repository và thư mục rỗng? Kiểm tra tiến trình chưa cần truy cập dữ liệu hay quy tắc bán hàng. ADR-003 cho phép bổ sung tầng tương ứng khi có trách nhiệm thực tế.

## 4. Cách đọc kết quả test

[Mở unit test](../../apps/api/test/unit/bootstrap/port.test.mjs) và [test HTTP](../../apps/api/test/bootstrap.test.mjs). Hai unit test gọi trực tiếp parsePort, gồm cổng mặc định, cổng hợp lệ và đầu vào sai. Test HTTP tạo Nest, gọi listen với cổng 0 để hệ điều hành chọn cổng rảnh, gửi request thật bằng fetch rồi đóng server kể cả khi assertion thất bại. Dùng cổng 0 bên trong test khác với cấu hình PORT do người vận hành cung cấp, vốn phải từ 1 đến 65535.

| Từ thư mục gốc | Phát hiện vấn đề gì? |
| --- | --- |
| `npm run format:check` | Prettier kiểm tra định dạng mã và cấu hình. Tài liệu, lockfile và đầu ra được loại khỏi phạm vi |
| `npm run lint` | ESLint kiểm tra mẫu code trong apps, như biến khai báo thừa |
| `npm run typecheck` | TypeScript kiểm tra kiểu mà không ghi tệp JS |
| `npm run build` | Biên dịch từng workspace |
| `npm run test --workspace=@nt/api` | Build API và chạy ba test bằng node:test |
| `npm run check` | Format → lint → typecheck → test. Nếu bước trước lỗi, chuỗi dừng để sửa |

Bộ kiểm tra trên không bao gồm ba bài lab tài liệu trong [AGENTS.md](../../AGENTS.md). Chạy thêm lab tương ứng khi sửa hợp đồng hoặc mô hình bài học.

## 5. Thực hành review

1. Xem `git diff --stat main...HEAD`. Đọc manifest và test trước khi đọc source. Dự đoán phản hồi cho PORT bị bỏ trống hoàn toàn so với biến PORT chứa chuỗi rỗng.
2. Chạy `npm run test --workspace=@nt/api`. Vì sao hai test parsePort vẫn có thể qua nếu quên đăng ký HealthController? Test nào sẽ báo lỗi?
3. Nếu PostgreSQL đang tắt nhưng GET /health vẫn trả 200, có thể kết luận tạo ticket hoạt động được chưa? Hãy đề xuất một phép thử khác khi có database.
4. Chạy `git status -sb` sau khi build. Kiểm tra vì sao dist và node_modules không xuất hiện trong danh sách cần commit.

Tiếp theo · [Bài 26 · GitHub Repository và GitHub Actions](26-github-actions.md). Thực hành CI trước khi mở rộng sang môi trường, Docker Compose và PostgreSQL.

Đọc thêm [NestJS First steps](https://docs.nestjs.com/first-steps), [npm Workspaces](https://docs.npmjs.com/cli/v11/using-npm/workspaces/), [TypeScript ESLint](https://typescript-eslint.io/getting-started/) và [Prettier](https://prettier.io/docs/install).
