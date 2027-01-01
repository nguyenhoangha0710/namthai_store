# Frontend Architecture và State Management · NT Store

**Đã duyệt theo [ADR-008](../adr/adr-008-frontend.md)** · 1B lưu bộ lọc trong URL, 2C tính tổng từ lựa chọn, 3B giữ lượng và giá theo thiết bị. Phương án 4C do người hướng dẫn chọn. Bước tiếp theo là [đặc tả UC-01](../../specs/02-catalog/features/20-uc01-feature-spec.md). [Chạy bài thực hành](../labs/19-cart-state.test.mts) · [SRS](../requirements/05-srs.md) · [API Contract](../api/15-api-design-contract.md)

## 1. Bắt đầu bằng một màn hình

Giỏ của A có 2 đôi G41 giá 500.000 ₫ mỗi đôi, 1 cuộn K giá 20.000 ₫ và 1 đôi G42 giá 500.000 ₫. A chỉ chọn G41 và K. Giỏ đầy đủ trị giá 1.520.000 ₫. Số tiền hiển thị ở nút đặt hàng là 1.020.000 ₫. Nếu đổi checkbox, số thứ hai thay đổi mà không cần gọi API.

**Frontend Architecture** phân chia trách nhiệm giữa trang, component, logic tương tác và lớp giao tiếp với backend. **State Management** quyết định dữ liệu nào cần nhớ, ai sở hữu, cách cập nhật và khi nào bỏ đi. Với mỗi giá trị, hãy hỏi ai có quyền thay đổi, ai cần đọc và giá trị cần sống bao lâu.

## 2. Chia theo tính năng

Dùng một ứng dụng trình duyệt cho khách và admin theo [C4](11-c4-model.md). Bắt đầu nhỏ, chỉ tạo thư mục khi có tính năng.

```text
src/
  app/                    router, providers, ghép các thành phần
  pages/                  ProductPage, CartPage, AdminTicketsPage
  features/
    catalog/              tìm kiếm, chọn SKU, đọc mẫu
    cart/                 xem giỏ, sửa lượng, chọn dòng
    checkout/             tóm tắt, đồng ý giá, gửi và thử lại
    tickets/              lịch sử và hủy phiếu
    auth/                 phiên người dùng, phối hợp refresh
    admin/                quản trị danh mục, phiếu, kho, báo cáo
  shared/
    api/                  HTTP client, kiểu sinh từ OpenAPI
    realtime/             kết nối và đăng ký WebSocket
    ui/                   Button, Dialog, Price
```

Trang ghép các tính năng. Trong một tính năng, tách ui, model và api khi có đủ logic. UI nhận props và phát sự kiện. Model xử lý lựa chọn và quy tắc hiển thị. Adapter gọi HTTP hoặc nhận sự kiện. shared không nhập mã nghiệp vụ của features. Không dùng TicketEntity của TypeORM ở React. Lớp biên frontend làm việc với DTO của [OpenAPI](../api/15-tickets.openapi.yaml).

Ví dụ CartPage truyền các dòng được chọn cho CheckoutPanel qua dữ liệu đầu vào. Mua ngay có thể dùng cùng CheckoutPanel với một SKU và nguồn BUY_NOW. Không cần thêm SKU đó vào giỏ. Trang quản trị có thể ẩn chức năng theo vai trò, backend vẫn kiểm tra ở mọi request theo [ADR-006](../adr/adr-006-authentication-authorization.md).

## 3. Ai sở hữu từng giá trị?

| Dữ liệu | Nguồn và thời gian sống | Cách xử lý đã chọn |
| --- | --- | --- |
| Sản phẩm, giá hiện tại, giỏ theo tài khoản, ticket | Server state, được backend xác nhận | TanStack Query lưu bản đọc gần nhất. Cập nhật hoặc tải lại khi thay đổi |
| Từ khóa, môn, danh mục, trang hiện tại | URL state, cần giữ khi quay lại hoặc chia sẻ link | Query string như `?sportId=1&page=2`. Thay bộ lọc thì về trang 1 |
| SKU đang xem, hộp thoại đang mở | Local UI state của trang | useState ở component gần nhất cần dữ liệu |
| Những dòng được chọn và lượng tại thiết bị | Client state tạm của luồng mua | Cha chung của danh sách và tóm tắt, dùng useState hoặc useReducer. Không ghi checkbox vào database |
| Tổng tiền đang chọn, số đơn vị, có thiếu hàng không | Derived state, tính được từ lựa chọn và dữ liệu đang hiển thị | Tính trong lúc render hoặc qua hàm thuần. Không tạo thêm nguồn lưu tổng tạm |
| Nguồn mua, giá đã đồng ý, số lượng, mã lần đặt | Bản chụp của một lần gửi cụ thể | Cố định khi khách xác nhận. Giữ đến khi biết kết quả hoặc kết thúc phiên. Không lấy lại từ giá vừa cập nhật |
| Tài khoản, vai trò, trạng thái khôi phục đăng nhập | Dùng chung trong một phiên | Provider của auth cho thông tin hiển thị. JWT trong bộ nhớ ở lớp xác thực, refresh cookie do trình duyệt quản lý |
| revision theo SKU và kết nối | Metadata giúp loại sự kiện cũ | Adapter realtime theo dõi riêng mỗi SKU, bỏ dữ liệu kết nối trước |

**Cục bộ hay dùng chung** mô tả phạm vi sử dụng. **Server hay client** mô tả nguồn sự thật. Một giỏ vừa được nhiều component đọc vừa thuộc tài khoản trên server. Chỉ cần một cache có chủ rõ ràng.

## 4. Lifting state up · đưa state lên cha chung

```mermaid
flowchart TD
    P[CartPage giữ lựa chọn]
    P -->|items, selected, onToggle| L[CartList]
    L --> R[CartRow]
    R -->|toggle skuId| P
    P -->|dòng đã chọn và tổng| S[CartSummary]
    S -->|yêu cầu xem lại| P
```

Bài tập React đơn giản bên dưới dùng các dòng cố định của một lần xem để tập trung vào checkbox. Hàm cập nhật tạo mảng mới. Khi giỏ được làm mới giữa chừng, dùng bản chọn có lượng và giá như mục 6.

```tsx
type Line = { skuId: number; code: string; priceVnd: number; quantity: number };

function CartPage({ items }: { items: Line[] }) {
  const [selectedIds, setSelectedIds] = useState<number[]>([]);

  function toggle(id: number) {
    setSelectedIds(ids => ids.includes(id)
      ? ids.filter(x => x !== id)
      : [...ids, id]);
  }

  const selected = items.filter(row => selectedIds.includes(row.skuId));
  const totalVnd = selected.reduce((sum, row) => sum + row.priceVnd * row.quantity, 0);

  return (
    <section>
      {items.map(row => (
        <label key={row.skuId}>
          <input type="checkbox" checked={selectedIds.includes(row.skuId)}
                 onChange={() => toggle(row.skuId)} />
          {row.code} × {row.quantity}
        </label>
      ))}
      <output aria-live="polite">{totalVnd.toLocaleString("vi-VN")} ₫</output>
    </section>
  );
}
```

Không cần effect để đồng bộ tổng với checkbox. Chỉ dùng effect cho kết nối ngoài React như đăng ký và hủy đăng ký WebSocket. Không tự tạo ticket trong effect chạy khi component render. Gửi mua là hành động xác nhận của khách.

## 5. Nên dùng công cụ nào?

| Công cụ | Chọn khi | Ví dụ |
| --- | --- | --- |
| useState | Một vài giá trị độc lập | Mở hộp thoại, chọn size |
| useReducer | Nhiều sự kiện cùng làm thay đổi một luồng | Xem lại → gửi → chưa rõ kết quả → thử lại hoặc thành công |
| Context | Nhiều component lồng sâu cùng cần một dependency hoặc dữ liệu có phạm vi rõ | Cung cấp danh tính hiện hành và hàm đăng xuất |
| TanStack Query | Cần cache, trạng thái tải, xử lý lỗi và tải lại dữ liệu từ server | Danh mục, giỏ, lịch sử của tôi |
| Zustand | State do client quản lý cần chia sẻ qua nhiều màn hình độc lập | Xem xét khi luồng chọn và tóm tắt tách trang, state cục bộ chung không còn thuận tiện |
| Redux Toolkit | Nhiều miền state phía client cùng cần quy ước action, reducer và theo dõi sự kiện tập trung | Đánh giá khi luồng nghiệp vụ phía trình duyệt đủ phức tạp |

**Quyết định 4C** · React Router cho URL, TanStack Query cho dữ liệu máy chủ, state React cho tương tác, Context cho phiên. Chưa cần chọn Zustand hoặc Redux Toolkit. Chỉ bổ sung nếu có vấn đề cụ thể. Vite vẫn là đề xuất công cụ build.

Ví dụ khóa cache gồm `['products', { sportId, q, page, limit }]`, `['cart', accountId]` và `['ticket', accountId, ticketId]`. Thêm các bộ lọc khác nếu truy vấn dùng chúng. Câu 1B minh họa cách lưu điều kiện tìm kiếm bằng URL. API hiện tại hỗ trợ chọn size tại chi tiết, chưa có bộ lọc size toàn danh mục. accountId ở đây dùng tách cache, không gửi để tự khai chủ giỏ. Không dùng JWT làm khóa. Khi đổi tài khoản, hủy truy vấn riêng đang chạy, bỏ kết quả về muộn từ phiên cũ, xóa cache riêng, lựa chọn và lần gửi chưa rõ kết quả. Không xóa giỏ thật.

## 6. Trường hợp khó nhất · ba giá trị ở ba thời điểm

| Bước | Giá G41 và tổng đang hiển thị | Ý định đặt mua |
| --- | --- | --- |
| A chọn 2 G41 và 1 K | 500.000 → 1.020.000 ₫ | Ghi nhận lượng và giá A đang xem. Chưa gọi POST |
| WebSocket cập nhật G41 trước khi gửi | 550.000 → 1.120.000 ₫ | Yêu cầu đồng ý lại, không tự đổi giá đã xác nhận |
| A đồng ý mức 550.000 nhưng đã có giá mới 560.000 | 560.000 → 1.140.000 ₫ | Phải hỏi lại. Không lấy giá mới hơn để thay cho mức vừa đồng ý |
| A đồng ý 560.000, bấm đặt | 1.140.000 ₫ | Đóng băng M1, CART, SKU, lượng và expectedPrice. Khóa nút trong khi gửi |
| Mất phản hồi, kho vừa hết hoặc giá vừa đổi | Có thể hiện dữ liệu mới ở danh mục | Trạng thái chưa rõ kết quả. Nếu thử lại, dùng M1 và nguyên body. Server có thể đã tạo phiếu |
| Nhận 201 hoặc 200 cho M1 | Hiển thị ticket theo phản hồi server | Xóa lựa chọn của lần mua và làm mới giỏ, lịch sử, giá và tồn liên quan. Không trừ giỏ cục bộ lần hai |

Nếu server trả 409 PRICE_CHANGED cho lần chưa tạo phiếu, hiển thị changes và newTotalVnd, chờ khách xác nhận. Phân biệt rõ với timeout. Nếu INSUFFICIENT_STOCK thì đánh dấu dòng thiếu, giữ giỏ. Với IDEMPOTENCY_CONFLICT, không tự cấp khóa mới để gửi lại. Mua ngay không thay đổi giỏ.

**Hai thiết bị** · Điện thoại chọn 1 đôi. Máy tính tăng giỏ lên 3. Tải lại giỏ có thể cho thấy 3, nhưng lần mua trên điện thoại vẫn là 1. Cần lưu skuId, quantity và mốc giá của lựa chọn độc lập với bản giỏ mới nhất. Khách chủ động sửa lượng trên chính thiết bị thì cập nhật rõ ràng lựa chọn đó. Nếu trên máy khác đã xóa dòng, yêu cầu đặt vẫn theo số đã chọn khi đủ kho (AT-54 đến AT-57). Xem lại số lượng trên màn hình xác nhận trước khi gửi.

**WebSocket** · Sự kiện là giá trị tuyệt đối. Bỏ revision trùng hoặc thấp hơn trong cùng luồng cho từng SKU. Đồng bộ các màn hình từ cùng nguồn giá. Khi kết nối lại, đăng ký lại, đọc ảnh chụp mới và bỏ sự kiện của kết nối cũ. Nếu HTTP về muộn có nguy cơ ghi đè giá mới, giữ bản cập nhật realtime trong lúc đồng bộ lại. Backend vẫn quyết định giá, tồn và khả năng mua.

## 7. Thực hành

Từ thư mục NT Store, với Node.js 26 đang có, chạy:

```powershell
node --test docs/labs/19-cart-state.test.mts
```

Mở [file TypeScript](../labs/19-cart-state.test.mts). Đọc toggle → summary → update → acknowledge → begin → request. Dự đoán kết quả từng test trước khi chạy. Đây là mô hình logic thuần của luồng CART trong một kết nối. Không có HTTP, React, lưu trữ sau khi tải lại, xác thực thật, hoặc thay đổi database. Cache thư viện, luồng BUY_NOW, xử lý phản hồi, đổi phiên thật và kiểm thử bàn phím còn thuộc triển khai.

**Bài review** · Bộ lọc môn nên nằm ở URL hay component? Nếu giỏ vừa tải lại, cần giữ gì để đặt đúng lượng cũ? Tổng chọn có cần lưu vào state riêng? Khi M1 mất phản hồi, nên dựng lại body theo giá mới hay dùng yêu cầu đã gửi? Đối chiếu [AT-39, AT-44, AT-54, AT-66 và AT-69](../requirements/04-kiem-thu-nghiem-thu.md).

Đọc thêm [cấu trúc state](https://react.dev/learn/choosing-the-state-structure), [chia sẻ state](https://react.dev/learn/sharing-state-between-components), [reducer](https://react.dev/learn/extracting-state-logic-into-a-reducer) và [khóa cache của TanStack Query](https://tanstack.com/query/latest/docs/framework/react/guides/query-keys).
