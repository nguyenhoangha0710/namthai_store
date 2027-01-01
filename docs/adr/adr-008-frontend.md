# ADR-008 · Frontend Architecture và State Management

**Trạng thái** · Chấp nhận (Accepted)  
**Review** · Người học chọn 1B, 2C, 3B. Câu 4 do người hướng dẫn chọn C theo yêu cầu chốt ADR.  
**Căn cứ** · [SRS 1.1](../requirements/05-srs.md) · [C4](../architecture/11-c4-model.md) · [ADR-004](adr-004-transaction-concurrency-idempotency.md) · [ADR-006](adr-006-authentication-authorization.md) · [Bài frontend](../architecture/19-frontend-architecture-state.md)

## Bối cảnh

Một ứng dụng React + TypeScript phục vụ khách và admin. Danh mục, giỏ, lịch sử và báo cáo là dữ liệu máy chủ. Giao diện cần nhớ một số thao tác tại thiết bị ngay cả khi server vừa trả về giỏ mới. Chọn giải pháp theo nguồn dữ liệu, phạm vi dùng chung và thời gian cần giữ.

## Quyết định 4C

Tổ chức theo tính năng (Feature-based). Dùng React Hooks, Context, TanStack Query và React Router. Giữ một ứng dụng trình duyệt như C4. Chưa thêm Redux Toolkit hoặc Zustand.

- `app` ghép router và provider. `pages` ghép các tính năng. Ví dụ CartPage nhận lựa chọn từ CartList và truyền chúng tới CheckoutPanel. ProductPage có thể mở cùng CheckoutPanel cho BUY_NOW mà không ghi giỏ.
- `features` gồm catalog, auth, cart, checkout, tickets và admin. Trong từng tính năng, tách UI, logic và truy cập API khi cần. Qua biên tính năng, dùng đầu vào và sự kiện công khai. Tránh import vào nội bộ của nhau.
- `shared` chứa UI dùng chung, HTTP và adapter WebSocket. Không phụ thuộc ngược vào features. Trao đổi theo [OpenAPI](../api/15-tickets.openapi.yaml). Không đưa entity TypeORM vào frontend.

## Quyền quản lý dữ liệu

| Dữ liệu | Nơi quản lý | Kiểm chứng |
| --- | --- | --- |
| 1B · Tìm kiếm, bộ lọc đã áp dụng và phân trang | React Router đọc, ghi query string. Đổi lọc về trang 1. Khóa truy vấn chứa đủ tham số ảnh hưởng kết quả | Chia sẻ URL, dùng Back và tải lại vẫn cho cùng điều kiện tìm. AT-01, AT-25 |
| Sản phẩm, giỏ tài khoản, lịch sử, báo cáo | Backend quyết định dữ liệu. TanStack Query giữ bản đọc và trạng thái tải, lỗi. Phân tách dữ liệu riêng theo tài khoản | Không đọc nhầm giỏ giữa hai tài khoản. Giỏ thật vẫn còn sau đăng xuất |
| 2C · Tổng tiền đang chọn | Tính khi render từ lượng đã chọn và giá đang hiển thị. Không duy trì biến tổng độc lập | Đổi checkbox hoặc giá làm đổi tổng. Ticket cũ giữ giá chốt. AT-39, AT-66 |
| 3B · Ý định mua tại thiết bị | Cha chung gần nhất giữ skuId, quantity và expectedPrice theo dòng. useState cho tương tác nhỏ, useReducer cho luồng nhiều sự kiện | Máy khác đổi giỏ từ 1 lên 3, điện thoại vẫn yêu cầu 1. Dòng bị xóa cũng không tự mất lựa chọn. AT-54 đến AT-57 |
| Phiên đăng nhập | Context cung cấp danh tính, vai trò và thao tác phiên. Lớp auth giữ access token trong bộ nhớ theo ADR-006 | Đổi phiên hủy truy vấn riêng, loại phản hồi muộn, xóa cache riêng, lựa chọn và lần gửi cũ. Backend xác minh quyền |
| Lần đặt đã gửi | Checkout giữ bản chụp bất biến của khóa, nguồn mua và body trong phiên đang chạy, qua thay đổi màn hình đến khi rõ kết quả hoặc kết thúc phiên | Timeout thì thử lại đúng khóa và body. Không tự cấp mã mới. AT-44, AT-46 |

## Quy tắc đồng bộ

1. Khóa danh mục chứa các tham số đã chuẩn hóa như `q, sportId, categoryId, maxPrice, page, limit`. Ví dụ size ở bài tập 1B chỉ minh họa URL. Hợp đồng hiện tại cho chọn size ở chi tiết, chưa có lọc size toàn danh mục.
2. Sự kiện SKU mang giá trị tuyệt đối. So sánh revision trong từng kết nối và từng skuId. Chỉ nhận bản mới. Dùng cùng giá mới ở danh sách, chi tiết, giỏ và tóm tắt. Khi HTTP về muộn, giữ cập nhật mới đã nhận thay vì ghi đè bằng dữ liệu cũ. Mất kết nối thì cảnh báo, nối lại thì đăng ký và nhận bản hiện hành, bỏ dữ liệu từ kết nối cũ.
3. Giá được hiển thị, giá khách đã đồng ý và giá trong lần gửi có thể khác nhau. Trước khi gửi, nếu giá đổi, yêu cầu duyệt đúng mức giá khách nhìn thấy. Không tự sửa lượng khi thiếu hàng. Server kiểm tra lại mọi yêu cầu mới.
4. Phân biệt lỗi giá đã biết với mất phản hồi. Khi nhận ticket thành công hoặc được trả lại, hiển thị theo phản hồi và làm mới dữ liệu liên quan. Không trừ giỏ lần hai. Mua ngay giữ nguyên giỏ. Khả năng khôi phục yêu cầu chưa rõ kết quả sau khi tải lại toàn trang chưa được quyết định.

## Đánh đổi và thời điểm xem xét lại

A gom file theo loại, khiến một thay đổi ở giỏ trải trên nhiều thư mục chung. B thêm Zustand, hữu ích nếu nhiều màn hình độc lập phải chia sẻ và cập nhật thường xuyên cùng một state phía client. D thêm quy ước phân tầng cùng Redux Toolkit, phù hợp khi cần theo dõi nhiều chuỗi sự kiện liên tính năng. Hiện phần lớn dữ liệu chung đã có cache máy chủ, phần chọn nằm tại một luồng mua. C có ít công cụ phải học hơn B và D nhưng đòi hỏi giữ rõ biên giữa cache, Context và state cục bộ.

Xem xét lại khi có ví dụ cụ thể về state phía client khó chia sẻ hoặc cần theo dõi sự kiện tập trung. Ghi lại vấn đề và so sánh chi phí trước khi thêm store.

## Bằng chứng cần có

[Bài TypeScript](../labs/19-cart-state.test.mts) kiểm tra logic lựa chọn, báo giá và retry. Khi triển khai cần thêm kiểm thử điều hướng, cache theo phiên, đồng bộ nhiều màn hình, kết nối lại và bàn phím theo [bộ nghiệm thu](../requirements/04-kiem-thu-nghiem-thu.md). Việc chốt ADR chưa cài thư viện hay triển khai UI.

Bước kế tiếp · [Viết đặc tả UC-01](../../specs/02-catalog/features/20-uc01-feature-spec.md).
