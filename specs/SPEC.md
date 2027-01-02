# NT Store · Quy tắc chung khi code

**Cấp 1 · v1.0 · Đã review quy tắc chung**. Tóm lược quyết định hiện hành của bản học. Đọc tiếp MODULE của đúng module và một file tính năng. Các liên kết nguồn dùng để tra cứu có chọn lọc.

## 1. Phạm vi và ranh giới

Shop đồ thể thao, một kho mô phỏng. Khách xem hàng công khai. Chỉ CUSTOMER dùng giỏ và đặt mua. Chỉ ADMIN quản trị. Mỗi tài khoản có một vai trò. Chưa có thanh toán, kết nối kho thật hoặc vận chuyển.

Một backend NestJS + TypeScript theo Modular Monolith. PostgreSQL dùng chung. Web React + TypeScript dùng hợp đồng công khai. Monorepo npm Workspaces, một lockfile gốc. Các module backend cùng build và chạy trong `apps/api`.

| Module · mã | Sở hữu | Được gọi trực tiếp trong nghiệp vụ |
| --- | --- | --- |
| [Identity](identity/MODULE.md) · IDN | Tài khoản, xác thực, phiên và vai trò | Không gọi module nghiệp vụ khác |
| [Catalog](catalog/MODULE.md) · CAT | Sản phẩm, SKU, lịch sử mã, giá, trạng thái bán | Không gọi module nghiệp vụ khác |
| [Inventory](inventory/MODULE.md) · INV | Số dư, giữ hàng, biến động kho | Không gọi module nghiệp vụ khác |
| [Cart](cart/MODULE.md) · CART | Giỏ tài khoản và số lượng từng SKU | Không gọi module nghiệp vụ khác |
| [Orders](orders/MODULE.md) · ORD | Lần đặt, ticket, dòng chụp, chủ và trạng thái | Catalog, Cart, Inventory |
| [Reporting](reporting/MODULE.md) · RPT | Báo cáo từ phiếu hoàn tất | Cổng đọc của Orders |

Giao diện web ở `apps/web` theo [đặc tả Web](web/MODULE.md), mã WEB.

Application chung phối hợp tạo SKU và thêm giỏ. Ví dụ, lấy thông tin bán từ Catalog và khả dụng từ Inventory rồi chuyển cho Cart kiểm tra tổng. Từng module ghi bảng của mình. Chỉ gọi hợp đồng công khai, không import repository hay entity nội bộ của module khác.

## 2. Tổ chức mã và dữ liệu

Trong `apps/api/src/modules/<module>/`, tạo phần cần dùng. Ca sử dụng chung nằm ở `apps/api/src/application/`.

- **Presentation** nhận DTO, kiểm tra đầu vào, xác thực và ánh xạ phản hồi. Danh tính tin cậy đến từ Identity. Ca sử dụng kiểm tra quyền trên tài nguyên. Orders kiểm tra chủ trước trạng thái, sai chủ trả cùng 404 như phiếu không tồn tại.
- **Application** điều phối ca sử dụng, khai báo cổng phụ thuộc và xác định phạm vi giao dịch. **Domain** giữ quy tắc nghiệp vụ thuần, không nhập NestJS, TypeORM, HTTP hay kết nối DB.
- **Infrastructure** hiện thực cổng, ánh xạ Domain và persistence riêng. TypeORM + pg, migration có lịch sử, truy vấn tham số hóa. Không dùng entity lưu trữ làm DTO. Định danh SKU ổn định dù mã thay đổi.
- Một ca sử dụng nguyên tử dùng một giao dịch xuyên các bước ghi, kể cả lịch sử. Kiểm tra điều kiện ngay lúc ghi. Lỗi trước commit thì rollback toàn bộ. Chỉ báo thành công và phát cập nhật sau commit. Không giữ giao dịch khi chờ người dùng.

## 3. Hợp đồng giữa các phần

- [OpenAPI 0.4.0-review](../docs/api/15-tickets.openapi.yaml) là bản giao tiếp hiện hành đang review. Tra operationId, schema và response liên quan hoặc x-websocket. HTTPS cùng origin, tiền VND nguyên, thời điểm UTC, báo cáo theo ngày Việt Nam. Mọi lệnh ghi từ web kiểm tra Origin và header `X-NT-Request` bằng `1`.
- Xác thực JWT kèm trạng thái phiên tại server. Web giữ access token trong bộ nhớ. Cookie refresh dùng trong Identity. Không lưu bí mật trong log, URL hoặc dữ liệu mẫu. Tách dữ liệu riêng theo tài khoản, bỏ phản hồi muộn khi đổi phiên.
- Tồn có thể bán bằng hiện có trừ đang giữ. Giỏ và checkbox không giữ hàng. Tạo ticket giữ đủ mọi dòng hoặc không giữ gì. Xác nhận trừ cả tồn và lượng giữ. Hủy hay từ chối chỉ nhả lượng giữ. Reporting chỉ đọc phiếu hoàn tất theo giá chốt.
- Gửi lại cùng lần mua giữ nguyên tài khoản, khóa và nội dung. Tra kết quả cũ trước khi xét giá và kho. Không tự phát lại lệnh cộng giỏ hoặc điều chỉnh tồn khi mất phản hồi. WebSocket chỉ mang giá trị công khai tuyệt đối theo SKU và revision. Backend kiểm tra lại khi đặt mới.

## 4. Hoàn thành và kiểm chứng

Viết test theo hành vi. Unit test Domain và Application bằng dữ liệu cố định hoặc cổng giả. Dùng PostgreSQL thử cho ràng buộc, migration, giao dịch và cạnh tranh. Kiểm tra HTTP thật cho guard và hợp đồng. Kiểm tra tích hợp hoặc E2E cho luồng xuyên module. Báo rõ phần chưa chạy. Module có thể phát triển và kiểm thử riêng qua cổng công khai. Các module vẫn cùng triển khai trong một API.

Từ gốc repo dùng Node 26, npm 11. Cài sạch bằng `npm ci`. Chọn kiểm tra theo thay đổi.

| Phạm vi | Cách kiểm tra |
| --- | --- |
| Một tính năng | Nhánh `feat/<slug>` hoặc `feature/<slug>` dùng chữ thường, số và gạch ngang. Test ở `apps/api/test/unit/<slug>/**/*.test.mjs`. Chạy `npm run test:feature --workspace=@nt/api -- <slug>`. Giữ test HTTP và tích hợp ngoài test/unit |
| Backend | `npm run check` kiểm tra định dạng, lint, kiểu, build và test workspace. Riêng API dùng `npm run test --workspace=@nt/api`. Cần `NT_TEST_DATABASE_URL` trỏ vào PostgreSQL thử để chạy tích hợp, nếu thiếu thì test PostgreSQL bị bỏ qua |
| Hợp đồng | `python docs/api/15-check-contract.py` kiểm tra tĩnh, cần PyYAML và jsonschema |
| Workflow, lab hoặc tài liệu | Xem [lệnh lab](../docs/README.md), [CI](../.github/workflows/ci.yml) và [bài 26](../docs/learning/26-github-actions.md) khi liên quan. Giữ tên NT Store CI. Kiểm tra đường dẫn, ví dụ lệnh và diff |

Khi thêm workspace, migration hoặc test, xác minh workflow thực sự gọi đúng phần đó. Cập nhật CI và hướng dẫn nếu cần. Không suy ra tích hợp đã đạt từ test giả hoặc lab.

## 5. Tra cứu khi cần

Hành vi theo [SRS 1.1](../docs/requirements/05-srs.md) và [AT](../docs/requirements/04-kiem-thu-nghiem-thu.md). Kiến trúc theo [ADR-002](../docs/adr/adr-002-module-boundaries.md), [003](../docs/adr/adr-003-to-chuc-ma-nguon.md), [004](../docs/adr/adr-004-transaction-concurrency-idempotency.md), [006](../docs/adr/adr-006-authentication-authorization.md), [007](../docs/adr/adr-007-typeorm.md), [008](../docs/adr/adr-008-frontend.md). [DR chi tiết](../docs/architecture/design-requirements.md) đang review. Dùng [mẫu module](templates/module.template.md) hoặc [mẫu tính năng](templates/feature.template.md) khi có công việc mới. Đánh dấu giả định và câu hỏi mở, giữ quyết định chung ở cấp cao nhất phù hợp.
