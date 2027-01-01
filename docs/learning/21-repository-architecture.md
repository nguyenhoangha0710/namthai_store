# Bài 21 · Project Setup và Repository Architecture

**Đã chốt Monorepo** · Xem [ADR-009](../adr/adr-009-repository.md). Bài này chọn phạm vi của Git. Đã chọn [npm Workspaces](../adr/adr-010-npm-workspaces.md) để quản lý các ứng dụng khi triển khai.

## 1. Một lần thay đổi đi qua những đâu?

Giả sử sau khi duyệt UC-01, shop muốn thêm **lọc size trên toàn danh mục**. Đây là tình huống học, chưa thêm vào [SRS](../requirements/05-srs.md). [Hợp đồng hiện tại](../api/15-tickets.openapi.yaml) có q, sportId, categoryId, maxPrice, page và limit. Chọn size ở trang chi tiết đã có trong đặc tả.

Nếu chỉ lọc 20 sản phẩm trên trang đang xem, có thể bỏ lỡ mẫu phù hợp ở trang thứ hai. Backend cần áp dụng điều kiện trước khi phân trang và tính tổng. Cả tài liệu, API, giao diện và kiểm thử đều liên quan tới một yêu cầu nhỏ.

**Repository (repo)** là nơi Git quản lý phiên bản của các tệp và lịch sử thay đổi. Một thư mục chứa hai ứng dụng có thể nằm trong một repo hoặc chứa hai repo độc lập. Cách phân biệt là xem mỗi bên thuộc lịch sử Git nào.

| Bước | Monorepo · một Git repo cho nhiều dự án | Polyrepo · nhiều Git repo độc lập |
| --- | --- | --- |
| Đặc tả | Sửa UC-01 và hợp đồng trong nt-store | Chẳng hạn sửa UC-01 và hợp đồng tại nt-api, thông báo phiên bản cho nt-web |
| Triển khai | Có thể sửa apps/api và apps/web trong cùng nhánh, review chung một pull request (PR) | Tạo PR ở nt-api và nt-web, ghi rõ chúng tương thích với phiên bản hợp đồng nào |
| Kiểm thử | CI có thể kiểm tra cả hai ứng dụng trên cùng một commit | Mỗi repo có CI riêng, cần chỉ rõ phiên bản đối tác khi chạy kiểm thử kết hợp |
| Phát hành | Có thể đưa API và web lên ở hai thời điểm khác nhau | Cũng có thể phát hành riêng hoặc điều phối cùng đợt |

Ví dụ triển khai tương thích cho cả hai cách tổ chức. Thêm tham số tùy chọn và giữ hành vi cũ khi thiếu tham số. Phát hành API trước, kiểm tra truy vấn cũ và mới rồi mới bật bộ lọc trên web. Một commit chung không đảm bảo hai phiên bản chạy cùng lúc. Trình duyệt cũ vẫn có thể gọi API mới.

## 2. Bốn quyết định dễ nhầm

| Quyết định | Câu hỏi | NT Store |
| --- | --- | --- |
| Git repository | Những tệp nào có chung lịch sử thay đổi? | Một repo cho tài liệu, API và web |
| Workspace | Quản lý dependency và chạy lệnh cho nhiều package thế nào? | npm Workspaces. Mỗi app có package.json riêng |
| Kiến trúc ứng dụng | Mã nguồn phụ thuộc vào nhau ra sao? | [Backend Modular Monolith](../adr/adr-001-kien-truc.md) gồm sáu module. [Web theo tính năng](../adr/adr-008-frontend.md) |
| Phát hành | Thành phần nào được build và triển khai khi nào? | Web và API có thể build riêng. PostgreSQL là dịch vụ dữ liệu |

Hai ứng dụng TypeScript có thể dùng hai bộ thư viện khác nhau dù ở cùng repo. Web nhận dữ liệu qua HTTP và WebSocket theo [C4](../architecture/11-c4-model.md). Web không import trực tiếp TicketEntity, repository hay mã nghiệp vụ từ API.

## 3. Cây thư mục dự kiến

Đã khởi tạo Git tại thư mục NT Store. Sơ đồ là đích đến theo từng giai đoạn. Chỉ tạo thư mục khi có nội dung.

```text
nt-store/                           một Git repo
  README.md                         điểm bắt đầu cho người học
  AGENTS.md                         quy ước làm việc của AI khi đã thống nhất
  docs/
    README.md                       mục lục tài liệu
    requirements/                   SRS và ca nghiệm thu
    architecture/                   thiết kế hệ thống
    adr/                            các quyết định kiến trúc
    api/                            hợp đồng API và kiểm tra tĩnh
    learning/                       bài học và hướng dẫn
    labs/                           mã thực hành
    assets/                         ảnh và sơ đồ
  specs/
    SPEC.md                         quy tắc chung khi code
    identity/
      MODULE.md                     tài khoản và phiên
      IDN-05-session.md             tính năng cụ thể
    catalog/                        MODULE.md và đặc tả UC-01
    templates/                      mẫu đặc tả
  apps/
    api/                            tạo trước
      package.json
      src/
        application/                điều phối liên module
        modules/
          identity/
          catalog/
          inventory/
          cart/
          orders/
          reporting/
      test/
    web/                            thêm khi bắt đầu làm giao diện
      package.json
      src/
        app/
        pages/
        features/
        shared/
  infra/                            cấu hình môi trường khi cần
```

Trong mỗi module API, giữ ranh giới presentation, application, domain và infrastructure theo [ADR-003](../adr/adr-003-to-chuc-ma-nguon.md). Ví dụ repository TypeORM thuộc infrastructure của module sở hữu. WebSocket là cách truyền dữ liệu, không cần tách thành repo nghiệp vụ thứ bảy.

Chưa cần packages/shared. Nếu sau này cần sinh client từ OpenAPI, hãy dùng một nguồn hợp đồng và tái tạo mã từ đó. Đặt client trong web nếu chỉ có một nơi dùng. Tránh giữ hai bản đặc tả phải sửa thủ công.

## 4. Thực hành phân tích thay đổi

Thử lập danh sách những phần bị ảnh hưởng trước khi đọc cột cuối. Các kiểm tra dưới đây là kế hoạch khi có mã tương ứng.

| Thay đổi | Phần bị ảnh hưởng | Kiểm tra tối thiểu gợi ý |
| --- | --- | --- |
| Sửa lỗi chính tả trong bài học | docs | Liên kết tài liệu |
| Chỉnh bố cục nút chọn size | web | Component, bàn phím, hai độ rộng màn hình |
| Sửa truy vấn tồn mà giữ nguyên HTTP | api | Unit và integration với PostgreSQL, nhất là cạnh tranh |
| Thêm bộ lọc size | Spec, OpenAPI, api và web | Contract, API cũ và mới, phân trang, khóa cache, URL và E2E khi có web |

Khởi đầu có thể chạy toàn bộ các kiểm tra hiện có. Chỉ tối ưu CI theo đường dẫn khi cần. Tránh bỏ qua thay đổi OpenAPI chỉ vì nó nằm trong docs.

**Thử ngay** · Từ thư mục dự án, chạy lệnh sau nếu đã có Python, PyYAML và jsonschema như bài API.

```powershell
python docs/api/15-check-contract.py
```

Kiểm tra hợp đồng có thể chạy trước khi có NestJS hay React. Kết quả này chỉ đánh giá tệp hợp đồng cùng ví dụ và ca dữ liệu sai. Cần kiểm thử ứng dụng riêng để kết luận server làm đúng.

**Bài tập sau khi khởi tạo Git** · Chạy `git rev-parse --show-toplevel` từ từng ứng dụng khi cả hai đã có mặt. Nếu hai thư mục cùng thuộc một repo thông thường thì cả hai trả về cùng thư mục gốc. Nếu mỗi ứng dụng là một repo độc lập thì hai kết quả khác nhau.

## 5. Câu hỏi review

1. Nếu sửa riêng nút chọn size, có bắt buộc phát hành lại API chỉ vì dùng Monorepo?
2. Web cần kiểu dữ liệu của một dòng ticket. Nên lấy từ hợp đồng công khai hay import trực tiếp TypeORM entity? Vì sao?
3. Nếu sau này thuê một nhóm chỉ được phép đọc mã web, những gì trong phương án hiện tại cần xem xét lại?

**Kết quả review** · 1B có thể phát hành web riêng. 2C dùng kiểu theo hợp đồng công khai. 3B cân nhắc tách repo khi cần giới hạn quyền đọc. 4A chốt Monorepo để review spec và mã fullstack cùng nhau.

Tiếp theo · [Bài 22 · Package Manager và Workspace](22-package-manager-workspace.md).
