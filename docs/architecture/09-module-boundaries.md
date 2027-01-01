# Bài 2 · Module Boundaries và Dependency

[Kiến trúc đã chọn](../adr/adr-001-kien-truc.md) · [Thiết kế hệ thống](08-system-design.md) · [SRS 1.1](../requirements/05-srs.md) · [Ca nghiệm thu](../requirements/04-kiem-thu-nghiem-thu.md)

**Đã chốt** — Backend dùng Modular Monolith. Reporting tính doanh số khi đọc phiếu hoàn tất.  
**Đã duyệt [ADR-002](../adr/adr-002-module-boundaries.md)** — Sáu module, quyền sở hữu dữ liệu và hướng phụ thuộc. Tên và chữ ký các hàm là ví dụ. Xem tiếp [Bài 3 · Layered Architecture, Clean Architecture và SOLID](10-layered-clean-solid.md).

## 1. Bắt đầu bằng một thay đổi của shop

Hôm qua A đặt hai đôi G41 giá 500.000 ₫ mỗi đôi và một cuộn K giá 20.000 ₫. Hôm nay shop tăng giá G41 lên 550.000 ₫ rồi admin xác nhận phiếu. Admin bấm xác nhận lại vì mạng chậm. Báo cáo hôm nay phải hiện bao nhiêu?

Theo BR-008, BR-016 và FR-21, có **1 phiếu, 3 đơn vị, 1.020.000 ₫**. Hôm qua chưa ghi nhận doanh số từ phiếu này. Hai lần xác nhận không làm tăng số phiếu. Giá 550.000 ₫ chỉ ảnh hưởng đến lần mua mới.

Từ một ví dụ ta xác định được ba trách nhiệm.

- **Catalog** trả lời “Giá đang bán là bao nhiêu?”.
- **Orders** trả lời “Lúc mua khách đã chốt giá nào, phiếu đã hoàn tất chưa và hoàn tất lúc nào?”.
- **Reporting** trả lời “Trong khoảng ngày này, có bao nhiêu phiếu, bao nhiêu đơn vị và tổng bao nhiêu tiền?”.

Bản chụp đơn giá trên dòng phiếu và giá hiện tại mô tả hai sự kiện khác nhau. Cần lưu cả hai. Tổng doanh số có thể tính lại từ các phiếu hoàn tất nên bản học chưa cần thêm một số tổng phải đồng bộ sau mỗi lần xác nhận.

## 2. Đọc và vẽ ranh giới

**Module boundary** là ranh giới trách nhiệm. Xác định module bằng bốn câu hỏi. Nó quyết định quy tắc nào? Nó được ghi dữ liệu nào? Bên ngoài được yêu cầu nó làm gì? Nó có thể thay đổi chi tiết nào mà bên gọi vẫn hoạt động?

**Dependency** là sự phụ thuộc. Trong sơ đồ này, A → B nghĩa là mã của A cần biết hợp đồng công khai của B để thực hiện công việc. Kết quả trả từ B về A không tự tạo thêm phụ thuộc B → A. Đây là sơ đồ phụ thuộc giữa các module nghiệp vụ. Thứ tự gửi và trả dữ liệu theo thời gian được thể hiện bằng sơ đồ tuần tự ở bài trước.

**Hợp đồng công khai** là phần module cam kết cung cấp cho bên gọi trong ứng dụng, gồm đầu vào, đầu ra, điều kiện, tác động và lỗi. Một hàm nội bộ có thể đáp ứng hợp đồng này mà không cần thêm HTTP endpoint. Bảng dữ liệu, đối tượng lưu trữ và thuật toán bên trong vẫn là chi tiết riêng.

- **Cohesion** đo mức độ các trách nhiệm trong cùng một module gắn với nhau. Giữ, giải phóng và xuất phần đã giữ đều phải bảo vệ cùng quy tắc số dư, nên để chung trong Inventory.
- **Coupling** mô tả mức độ module này bị ảnh hưởng khi module khác thay đổi. Nếu Reporting biết tên cột lưu trạng thái phiếu, một lần Orders đổi cột có thể làm hỏng báo cáo. Hợp đồng đọc ổn định giúp giới hạn tác động đó.

## 3. Ai sở hữu quyết định nào?

| Module | Dữ liệu và quy tắc do module quản lý | Giao diện nội bộ minh họa | Điều module khác không được tự làm |
| --- | --- | --- | --- |
| Identity | Tài khoản, email duy nhất, vai trò, hiệu lực phiên | `getCurrentActor` | Tự suy ra vai trò từ trường dữ liệu trình duyệt gửi |
| Catalog | Sản phẩm, định danh biến thể, lịch sử mã, giá hiện hành, trạng thái bán | `getOffer`, `changeSkuCode` | Gán lại mã đã dùng hoặc sửa giá bằng cách ghi thẳng vào bảng |
| Cart | Giỏ theo chủ tài khoản, số lượng mỗi dòng, cách trừ phần đã mua | `getCart`, `consumePurchased` | Xóa sạch giỏ sau khi chỉ mua một phần |
| Inventory | Hiện có, đang giữ và lịch sử điều chỉnh. Bảo vệ 0 ≤ đang giữ ≤ hiện có | `getAvailability`, `reserve`, `release`, `fulfill` | Tự tăng giảm số dư từ Orders hoặc Cart |
| Orders | Mã lần đặt, lựa chọn đã chốt, phiếu, bản chụp, chuyển trạng thái và thời điểm xác nhận | `placeOrder`, `confirm`, `readCompletedSales` | Tự chuyển phiếu sang Hoàn tất từ trang admin |
| Reporting | Cách chọn kỳ và tính ba chỉ số. Không cần bảng ghi doanh số riêng | `getSalesSummary` | Tự cộng tiền vào một biến tổng khi xác nhận |

**Phép thử khi phân vân** — Nếu sau này đổi công thức “có thể bán”, module nào phải sửa quy tắc đó? Inventory. Trang chi tiết và giỏ có thể cùng hiển thị số này nhưng nên lấy kết quả qua Inventory. Cách phân chia này giúp quy tắc có một nơi chịu trách nhiệm.

## 4. Hướng phụ thuộc đã chốt

```mermaid
flowchart LR
    Reporting -->|Đọc doanh số từ phiếu hoàn tất| Orders
    Orders -->|Kiểm tra giá và trạng thái bán| Catalog
    Orders -->|Trừ phần đã mua khi mua từ giỏ| Cart
    Orders -->|Giữ, giải phóng, xuất hàng| Inventory
    Identity[Identity · tài khoản và phiên]
```

Sơ đồ chỉ vẽ phụ thuộc trực tiếp **giữa sáu module**. Phần tiếp nhận yêu cầu của ứng dụng gọi Identity để lấy danh tính đã xác thực rồi truyền ngữ cảnh người thao tác cho ca sử dụng. Mỗi ca kiểm tra quyền và chủ sở hữu cần thiết. Ví dụ, khách B đăng nhập hợp lệ vẫn không thể hủy phiếu của A (AT-12). Reporting chỉ phục vụ admin (AT-22). Phiên cũ sau đăng xuất bị từ chối (AT-26).

| Bên gọi | Được phụ thuộc trực tiếp vào | Lý do |
| --- | --- | --- |
| Reporting | Giao diện đọc của Orders | Chỉ cần các dòng của phiếu hoàn tất trong kỳ |
| Orders | Catalog, Cart, Inventory | Điều phối giao dịch tạo và xử lý phiếu |
| Identity, Catalog, Cart, Inventory | Không gọi trực tiếp module nghiệp vụ khác | Cung cấp các thao tác chuyên biệt. Ca sử dụng phối hợp khi cần dữ liệu từ nhiều nơi |

**Phạm vi của bảng** — Các ca sử dụng chung của ứng dụng cũng có thể phối hợp nhiều module. Ví dụ UC-03 lấy trạng thái bán từ Catalog, lấy lượng có thể bán từ Inventory rồi yêu cầu Cart kiểm tra số lượng cộng dồn và ghi giỏ. Nếu đang có 3, thêm 3 khi chỉ bán được 5 thì Cart từ chối, giữ nguyên 3 (AT-59). Đến lúc tạo phiếu vẫn phải kiểm tra kho lại. UC-06 khi tạo SKU mới phối hợp Catalog với Inventory để khởi tạo số dư 0 (AT-50). Hai luồng này không đòi hỏi một module nghiệp vụ thứ bảy.

**Dùng chung database** — Thiết kế này cho mỗi module quyền ghi dữ liệu của nó và cung cấp cách đọc cho các module cần dùng. Orders có thể dùng truy vấn tối ưu bên trong `readCompletedSales`. Reporting không cần biết tên bảng, định dạng cột hoặc thư viện truy vấn của Orders.

## 5. Hai hợp đồng mẫu để giao AI triển khai

### Hợp đồng đọc · Orders.readCompletedSales

| Thành phần | Cam kết |
| --- | --- |
| Bên gọi | Reporting, trong ca xem báo cáo đã kiểm tra quyền admin |
| Đầu vào | Hai mốc thời gian. Reporting chuyển khoảng ngày Việt Nam thành khoảng từ đầu ngày đầu, gồm mốc này, đến đầu ngày sau ngày cuối, loại mốc này |
| Kết quả | Mỗi dòng hàng của mỗi phiếu Hoàn tất trong kỳ xuất hiện đúng một lần. Mỗi dòng có mã phiếu, số lượng và đơn giá đã chốt. Orders lọc theo thời điểm xác nhận |
| Tác động | Chỉ đọc. Không đổi phiếu, kho hoặc giỏ. Không cần email, mật khẩu, ảnh hay giá hiện hành |
| Kỳ trống và lỗi | Kỳ trống trả tập rỗng để Reporting hiển thị ba số 0. Lỗi truy vấn phải được báo lỗi, tránh hiển thị nhầm thành kỳ không có doanh số |
| Kiểm chứng | AT-14, AT-21, AT-22, AT-30, AT-32, AT-60 |

Reporting đếm số **mã phiếu khác nhau**, cộng số lượng từng dòng, sau đó cộng từng tích số lượng × đơn giá đã chốt. Trong ví dụ đầu bài, đếm số dòng sẽ ra 2 phiếu, sai với kết quả cần là 1. Báo cáo chỉ đọc một lần mỗi khi người dùng yêu cầu xem. Có thể tối ưu cách truy vấn sau khi đo.

### Hợp đồng ghi · Inventory.reserve

| Thành phần | Cam kết |
| --- | --- |
| Bên gọi | Orders trong giao dịch tạo phiếu mới, sau khi kiểm tra quyền, mã lần đặt và giá |
| Đầu vào | Định danh biến thể ổn định và số lượng nguyên dương cho từng dòng đã chọn. Mỗi biến thể xuất hiện một lần |
| Thành công | Chỉ tăng lượng đang giữ nếu đủ số có thể bán lúc ghi. Tồn hiện có không đổi. Không tự commit |
| Thất bại | Báo biến thể thiếu cùng lượng có thể bán để Orders hiển thị đúng mã. Giao dịch tạo phiếu phải hoàn tác mọi thay đổi trước đó, kể cả khi đã giữ được dòng đầu |
| Kiểm chứng | AT-08, AT-09, AT-23, AT-46, AT-57 |

**Ai chịu trách nhiệm khi mất mạng?** Orders nhận diện cùng lần mua đã thành công và trả lại phiếu trước khi gọi Inventory. Nếu gọi `reserve` hai lần độc lập thì đây có thể là hai nhu cầu giữ hàng thực sự. Inventory không thể suy ra hai lần mua có trùng nhau chỉ từ mã biến thể và số lượng.

## 6. Nhận ra và gỡ phụ thuộc vòng

Giả sử Orders gọi Inventory để giữ hàng. Inventory lại gọi Orders để lấy số lượng từ phiếu. Ta có vòng `Orders → Inventory → Orders`. Trong luồng tạo đơn, Inventory thậm chí có thể cần đọc một phiếu chưa được tạo.

Cách gỡ ở đây là để Orders truyền danh sách biến thể và số lượng đã chọn vào `reserve`. Inventory kiểm tra số dư và trả kết quả. Nhận được lỗi thiếu hàng, Orders yêu cầu hoàn tác giao dịch và trả lỗi cho khách. Inventory có thể được kiểm thử bằng vài số dư kho, không cần dựng cả quy trình đặt mua.

Tương tự, Reporting đã đọc từ Orders. Nếu thêm lời gọi `Orders → Reporting.addRevenue` thì xuất hiện vòng thứ hai và thêm một nơi phải đồng bộ doanh số. Phương án C loại bỏ nhu cầu gọi ngược đó.

**Ranh giới module và ranh giới giao dịch** — Mỗi module quản lý quy tắc của mình. Một giao dịch vẫn có thể đi qua nhiều module. Khi mua từ giỏ, Orders tạo phiếu, Inventory giữ hàng và Cart trừ phần đã mua. Tất cả cùng commit hoặc cùng rollback (NFR-04). Khi admin xác nhận ở thời điểm khác, Orders và Inventory tham gia giao dịch mới. Reporting chỉ đọc sau khi giao dịch đã thành công.

## 7. Thực hành review một thay đổi

**Đề bài** — Admin đổi mã G41 thành NT41, giá mới 550.000 ₫. A có phiếu chờ ghi G41 giá 500.000 ₫. B có cùng biến thể trong giỏ. Hãy xác định module nào được ghi dữ liệu lúc đổi mã, lúc xác nhận A và lúc B bắt đầu đặt mới. Nếu B đã xem giá cũ trước đó thì cần thêm bước gì?

<details>
<summary>Đối chiếu sau khi tự làm</summary>

1. Catalog ghi mã mới, lịch sử và giá mới. Định danh biến thể giữ nguyên. Cart và Inventory không cần chuyển dữ liệu sang biến thể khác. Phiếu A vẫn ghi G41 và đơn giá 500.000 ₫ (AT-51).
2. Khi admin xác nhận A, Orders chuyển phiếu sang Hoàn tất, Inventory xuất phần đã giữ trong cùng giao dịch. Reporting đọc phiếu hoàn tất và tính 500.000 ₫ cho một đôi. Không tra giá Catalog để tính lại (AT-30).
3. Khi B bắt đầu lần đặt mới, Orders nhận lựa chọn từ Web và lấy mã, giá hiện tại từ Catalog. Chưa giữ kho ở bước xem tóm tắt. Nếu giá B đồng ý trước đó đã thay đổi, cần xác nhận lại rồi kiểm tra giá, trạng thái bán và kho trước khi tạo phiếu (AT-11, AT-34). Khi đặt thành công, ghi phiếu với mã NT41 và giữ hàng. Chỉ đơn CART trừ giỏ.

</details>

**Checklist khi review code sau này**

- [ ] Mỗi quy tắc và mỗi thao tác ghi có một module chịu trách nhiệm.
- [ ] Bên gọi chỉ dùng giao diện công khai, không nhập repository hoặc đối tượng lưu trữ nội bộ của module khác.
- [ ] Có thể giải thích từng mũi tên bằng một ca sử dụng. Không có vòng phụ thuộc giữa module.
- [ ] Có ca kiểm thử cho hợp đồng thành công và thất bại. Thử đồng thời và rollback cần kiểm tra tích hợp với cơ sở dữ liệu.
- [ ] Khi đã chọn ngôn ngữ và công cụ build, bổ sung kiểm tra tự động để phát hiện phụ thuộc cấm, ví dụ Orders nhập mã của Reporting.

## 8. Kết quả review bài 2

| Tình huống | Chốt | Cách kiểm tra |
| --- | --- | --- |
| 1B · Thêm vào giỏ | Cart kiểm tra lượng cộng dồn với số có thể bán do Inventory cung cấp qua ca sử dụng AddToCart | Giỏ có 2, thêm 3 khi chỉ bán được 4 thì từ chối và giữ nguyên 2. Không giữ hàng. Đây là biến thể của AT-59 |
| 2B · Tạo SKU | CreateSKU điều phối Catalog và Inventory trong một giao dịch | Thành công có SKU và ba số kho bằng 0 (AT-50). Nếu tạo số dư thất bại, không để lại SKU hoặc lịch sử mã dở dang. Đây là kiểm tra tích hợp bổ sung |
| 3C · Hủy phiếu | Orders kiểm tra đúng chủ, trạng thái Chờ và điều phối Inventory giải phóng hàng | Không lộ phiếu người khác. Hủy lặp không trả hàng lần hai. Nếu tranh chấp với xác nhận, thao tác hợp lệ ghi thành công trước thắng (AT-12, AT-16, AT-17) |

**Bổ sung theo SRS 1.1** — Frontend tự quản lý checkbox. Chỉ đơn CART cần gọi Cart để trừ phần đã mua. BUY_NOW không phụ thuộc giỏ. WebSocket truyền giá và lượng có thể bán sau commit, không thay đổi quyền sở hữu dữ liệu của module.
