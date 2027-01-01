# Bài 22 · Package Manager và Workspace

**Đã duyệt theo [ADR-010](../adr/adr-010-npm-workspaces.md)** · npm Workspaces cho [Monorepo](../adr/adr-009-repository.md). Các tệp cấu hình dưới đây là ví dụ cho bước dựng ứng dụng. [Bài thực hành ngoại tuyến](../labs/22-workspace-lab.py).

## 1. Từ một repo đến nhiều package

Git theo dõi thay đổi của cả NT Store. Backend dùng TypeORM, web dùng React. Nếu dùng một tệp duy nhất cho mọi thư viện, rất khó biết phần nào cần React và phần nào cần driver PostgreSQL.

- **Package** là đơn vị có tên và tệp package.json. Một ứng dụng nội bộ cũng có thể là package. Không cần phát hành nó lên registry.
- **Dependency** là package mà mã của mình phụ thuộc. Ví dụ API sử dụng TypeORM, TypeORM có thể phụ thuộc tiếp vào các thư viện khác. Đó là các phụ thuộc gián tiếp của API.
- **Package manager** như npm, pnpm và Yarn đọc khai báo, giải quyết phiên bản, cài đặt các phụ thuộc và cung cấp lệnh chạy script. Registry là nơi cung cấp các package đã phát hành.
- **Workspace** cho phép quản lý nhiều package cục bộ từ gốc dự án. Theo cách gọi của npm, mỗi package con do gốc khai báo là một workspace. Mỗi package vẫn tự khai báo những thư viện và lệnh mình dùng.

| Câu hỏi | Nơi tìm câu trả lời |
| --- | --- |
| Thay đổi API và web có thể chung một commit? | Monorepo, phạm vi Git |
| Chạy test cho mỗi API từ thư mục gốc? | Package manager và cấu hình workspace |
| React được phép import TicketEntity không? | [ADR-008](../adr/adr-008-frontend.md) và ADR-009, giữ ranh giới ứng dụng |
| Có cần phát hành web cùng API không? | Kế hoạch phát hành và tính tương thích của hợp đồng |

## 2. Đọc một cấu hình mẫu

Ví dụ dưới đây dùng npm, bắt đầu với API. Web chỉ cần thêm khi làm giao diện. Tên thư mục và tên package có thể khác nhau.

```text
nt-store/
  package.json              khai báo workspace
  package-lock.json         khóa phụ thuộc của toàn dự án
  node_modules/             thư viện và liên kết do npm quản lý
  apps/
    api/package.json        @nt/api
    web/package.json        @nt/web, bổ sung sau
```

Tệp gốc mẫu.

```json
{
  "name": "nt-store",
  "private": true,
  "workspaces": ["apps/*"],
  "scripts": {
    "test:api": "npm run test --workspace=@nt/api",
    "test:apps": "npm run test --workspaces"
  }
}
```

Tệp apps/api/package.json tối giản trong bài thực hành, dùng trình chạy test có sẵn của Node.

```json
{
  "name": "@nt/api",
  "version": "1.0.0",
  "private": true,
  "scripts": {
    "test": "node --test --test-reporter=tap sample.test.mjs"
  }
}
```

- `private: true` ngăn npm publish nhầm package này. Quyền đọc Git được cấu hình riêng.
- `apps/*` tìm các package ngay dưới apps. `@nt/api` là tên package dùng khi chọn đích. Tên có phần phạm vi `@nt` không cấp quyền đọc repo.
- Script gốc là lối tắt tùy chọn. Bài lab gọi lệnh trực tiếp để thấy npm chọn workspace nào. Khi dùng NestJS, script test thực tế có thể thay đổi.
- `dependencies` chứa các thư viện ứng dụng cần khi chạy, ví dụ typeorm và pg ở API. `devDependencies` chứa công cụ phát triển như trình biên dịch hoặc kiểm thử. Công cụ dùng chung cho cả repo có thể khai báo ở gốc.
- React thuộc web. Không cài nó ở gốc chỉ vì hai app cùng dùng TypeScript. Dù npm có thể đặt một thư viện trong node_modules ở gốc, package dùng trực tiếp thư viện đó vẫn cần khai báo phụ thuộc.

## 3. Phiên bản, lockfile và CI

Giả sử một package minh họa có khai báo `^1.4.0`. Với các bản phát hành ổn định, dải này nhận từ 1.4.0 đến dưới 2.0.0. Nếu lần đầu giải quyết ra 1.4.2, lockfile ghi lại phiên bản cụ thể đó cùng cây phụ thuộc. Một bản 1.5.0 vừa ra không phải lý do để CI tự đổi bản.

| Thành phần | Vai trò | Đưa vào Git? |
| --- | --- | --- |
| package.json ở gốc và trong mỗi app | Khai báo ý định, tập lệnh, phụ thuộc và dải phiên bản | Có |
| package-lock.json ở gốc | Lưu cây đã giải quyết cho npm Workspaces | Có |
| node_modules/ | Tệp cài đặt và liên kết cục bộ, có thể tái tạo | Bỏ qua bằng .gitignore |

Trong lúc phát triển, dùng `npm install` để thêm hoặc đồng bộ phụ thuộc, xem lại diff của manifest và lockfile. Dùng `npm ci` để cài sạch theo lockfile đã commit. Lệnh này cần lockfile, dọn node_modules hiện có trong phạm vi cài đặt và báo lỗi khi cây khóa không đáp ứng khai báo. Khi đó kiểm tra thay đổi dự kiến, cập nhật lockfile tại môi trường phát triển rồi commit cùng manifest. Không sửa lockfile bằng tay để ép CI qua.

`npm ci` chỉ thực hiện bước cài đặt. Pipeline vẫn cần các bước rõ ràng để kiểm tra contract, lint, test và build. Cố định phiên bản Node, công cụ và cấu hình cài đặt khi thiết lập CI thật.

## 4. Lệnh theo tình huống

Các ví dụ sau dành cho lúc workspace đã có đủ package tương ứng. Đã có workspace API theo [bài 25](25-project-initialization.md). Workspace web sẽ được bổ sung sau.

| Mục đích | Lệnh minh họa từ gốc |
| --- | --- |
| Thêm driver PostgreSQL vào API | `npm install pg --workspace=@nt/api` |
| Thêm TypeScript cho bước phát triển API | `npm install -D typescript --workspace=@nt/api` |
| Thêm React vào web khi đã tạo app | `npm install react --workspace=@nt/web` |
| Chạy script test riêng của API | `npm run test --workspace=@nt/api` |
| Chạy script test của mọi workspace con | `npm run test --workspaces` |
| Chạy công cụ đã cài, ví dụ xem phiên bản TypeScript | `npm exec --workspace=@nt/api -- tsc --version` |

**npm, npm run và npx** · npm là trình quản lý package. npm run gọi một script có tên trong package.json. npx dùng npm exec để thực thi lệnh của package. Nếu thiếu công cụ cục bộ, npx có thể đề nghị tải package. Với CI, khai báo công cụ cần dùng trong dự án và gọi qua script. Tránh phụ thuộc vào CLI toàn cục có sẵn trên máy cá nhân.

## 5. Thực hành có thể chạy ngay

Trong PowerShell tại thư mục NT Store, dùng Python, Node và npm có sẵn.

```powershell
python docs/labs/22-workspace-lab.py
```

Python tạo thư mục tạm, ghi hai package mẫu, gọi npm ngoại tuyến rồi dọn thư mục tạm. Lệnh không yêu cầu tải React, NestJS hay thay đổi package của dự án. Bài tập kiểm tra cách chạy script. Hai hàm tính mẫu chưa phải mã ứng dụng.

1. `npm install --offline --ignore-scripts` tạo lockfile có hai workspace cục bộ. Dự đoán vì sao npm có thể báo thêm hai package dù không có mạng.
2. `npm run test --workspace=@nt/api` chỉ xuất hiện API_STOCK. Với hiện có 5 và giữ 2, có thể bán 3.
3. `npm ci --offline --ignore-scripts` cài lại. So sánh nội dung lockfile trước và sau, phải giống nhau.
4. `npm run test --workspaces` có cả API_STOCK và WEB_TOTAL. Web tính 2 × 500.000 = 1.000.000 ₫.
5. Kết thúc thành công có dòng PASS. Mở [mã lab](../labs/22-workspace-lab.py) để xem cách tạo từng tệp và xác nhận kết quả.

## 6. Đánh giá cho NT Store

| Công cụ | Khai báo workspace | Lockfile | Điều đáng cân nhắc |
| --- | --- | --- | --- |
| [npm](https://docs.npmjs.com/cli/v11/using-npm/workspaces/) | workspaces trong package.json gốc | package-lock.json | Có sẵn trên máy, chạy được lab và chọn từng app |
| [pnpm](https://pnpm.io/workspaces) | pnpm-workspace.yaml | pnpm-lock.yaml | Hữu ích nếu muốn quy định rõ phụ thuộc nội bộ qua workspace: và dùng bộ lưu trữ chia sẻ |
| [Yarn](https://yarnpkg.com/features/workspaces) | workspaces trong package.json gốc | yarn.lock | Có cơ chế quản lý quy tắc giữa nhiều workspace, phù hợp khi nhóm đã dùng hệ công cụ Yarn |

**Quyết định 4A** · Chọn npm Workspaces vì hiện bắt đầu với một API, thêm một web sau và đã kiểm chứng được cách chạy từng app. Dùng một package manager và một lockfile gốc cho workspace. Chưa cần thêm công cụ điều phối build. Bước setup dùng Node 26 và npm 11.

## 7. Review

1. API cần pg để chạy. Khai báo pg ở đâu và thuộc nhóm phụ thuộc nào?
2. Một PR sửa package.json khiến lockfile thiếu thư viện cần thiết. CI nên làm gì?
3. Script test gốc, test riêng API và test mọi workspace khác nhau thế nào?
4. Chọn npm, pnpm hay Yarn cho dự án? Nêu một lợi ích thực tế của lựa chọn này.

**Kết quả review** · 1B pg thuộc dependencies của API. 2C cập nhật và commit manifest cùng lockfile khi thay đổi phụ thuộc. 3B chọn đúng @nt/api. 4A npm Workspaces đã đáp ứng hai ứng dụng dự kiến.

Tiếp theo · [Bài 23 · Git Strategy, GitHub Flow và Conventional Commits](23-git-strategy.md).

Đọc thêm [package-lock.json](https://docs.npmjs.com/cli/v11/configuring-npm/package-lock-json/), [npm ci](https://docs.npmjs.com/cli/v11/commands/npm-ci/) và [npx](https://docs.npmjs.com/cli/v11/commands/npx/).
