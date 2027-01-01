# ADR-010 · Package manager và workspace

**Trạng thái** · Chấp nhận (Accepted) · 1B, 2C, 3B, 4A

**Căn cứ** · [ADR-009 về Monorepo](adr-009-repository.md) · [Bài 22](../learning/22-package-manager-workspace.md) · [Lab npm](../labs/22-workspace-lab.py)

## Bối cảnh và lựa chọn

Chọn npm Workspaces cho NT Store. npm đã có trên máy, thiết lập gọn và đáp ứng nhu cầu quản lý một API NestJS trước, một web React sau. Bài lab đã kiểm chứng cách chọn từng ứng dụng và cài lại từ một lockfile. pnpm và Yarn đều hỗ trợ nhiều workspace. Hiện chưa có yêu cầu cụ thể về kho lưu trữ chia sẻ hay quy tắc liên package để bổ sung công cụ khác.

## Quy ước khi triển khai

1. Đặt package.json ở gốc với `private: true` và `workspaces: ["apps/*"]`. Mỗi ứng dụng có package.json riêng, cũng khai báo private. Khởi đầu với `apps/api` mang tên `@nt/api`. Thêm `apps/web` mang tên `@nt/web` khi làm giao diện.
2. Package dùng trực tiếp thư viện nào thì khai báo thư viện đó. Ví dụ pg là dependencies của API (1B). Công cụ build hoặc test thuộc devDependencies của nơi dùng. Chỉ đưa công cụ thực sự dùng chung về gốc.
3. Dùng một package-lock.json ở gốc, đưa vào Git cùng manifest. Không commit node_modules, không tạo lockfile riêng cho từng app trong workspace. Khi lockfile lệch, kiểm tra ý định, cập nhật bằng npm tại máy phát triển và review diff của cả hai trước khi commit (2C).
4. CI cài đặt bằng `npm ci` tại gốc sau khi có manifest và lockfile. Gọi riêng các bước test và build. `npm run test --workspace=@nt/api` chạy riêng API (3B). `npm run test --workspaces` chạy ở các workspace con. Cấu hình CI cần tính tới thay đổi lockfile và hợp đồng API.
5. Giữ ranh giới theo ADR-008, ADR-009. Dù có thể phân giải một thư viện qua thư mục gốc, ứng dụng vẫn phải khai báo phụ thuộc trực tiếp. Khi tạo NestJS bên trong repo, tránh tạo Git lồng hoặc lockfile phụ.

## Kiểm chứng và giới hạn

Bài lab tạo hai package mẫu trong thư mục tạm. Khi dựng ứng dụng thật, kiểm tra cài sạch trên checkout mới, test từng app, kiểm tra Git chỉ theo dõi lockfile gốc và không có thay đổi ngoài dự kiến sau cài đặt. Chốt phiên bản Node và npm khi dựng môi trường ứng dụng. ADR này quyết định công cụ, chưa dựng project NestJS hoặc React.

Xem lại nếu có số đo về chi phí cài đặt, lỗi phụ thuộc không khai báo hoặc nhu cầu liên kết package nội bộ mà cấu hình hiện tại khó giải quyết.
