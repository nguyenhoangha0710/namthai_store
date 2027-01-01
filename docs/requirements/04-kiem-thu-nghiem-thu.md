# 04 • Kịch bản kiểm thử nghiệm thu

**Bản 1.1 · Chưa thực thi**. Đối chiếu [ca sử dụng](02-ca-su-dung.md), [dữ liệu](03-mo-hinh-du-lieu.md) và [SRS](05-srs.md). Ngưỡng tốc độ của AT-32 là tham khảo, kết quả tính tiền vẫn bắt buộc đúng.

## Bộ dữ liệu thử

Mỗi ca bắt đầu độc lập. Dùng hai khách A, B và một admin. Giày trắng size 41 có mã G41, 5 đôi, 500.000 ₫/đôi. Size 42 có mã G42, 1 đôi, 500.000 ₫/đôi. Băng keo K có 8 cuộn, 20.000 ₫/cuộn, không có size. Ban đầu chưa giữ hàng và doanh số bằng 0, trừ khi tình huống ghi khác.

Trong các ca tạo ticket, mặc định khách đã chọn các dòng nêu trong yêu cầu mua, trừ khi ca thử quy định khác. Dòng không chọn không thuộc phiếu.

## Khách hàng

| Mã / Ca sử dụng | Giả sử và hành động | Kết quả mong đợi |
| --- | --- | --- |
| AT-01 / UC-01 | Khách vãng lai mở danh sách và chi tiết, lọc theo môn Đá bóng | Xem được hàng đang bán, không yêu cầu đăng nhập chỉ để xem. Hàng ngừng bán không xuất hiện |
| AT-02 / UC-01 | Riêng ca này, G42 giá 550.000 ₫ và đã được giữ hết. Mở mẫu nhiều size, thử mua trước khi chọn. Chọn G41 → G42 → G41 rồi mở K | Ban đầu chưa chọn size, chặn thêm giỏ và Mua ngay. Giá lần lượt 500.000 ₫ → 550.000 ₫ → 500.000 ₫. G42 không mua được, G41 vẫn mua được. K không yêu cầu size |
| AT-03 / UC-02 | Chưa đăng nhập, bấm thêm giỏ hoặc gửi yêu cầu thêm trực tiếp | Mời đăng nhập, không thêm hàng và không có lượt giữ |
| AT-04 / UC-02 | A tự đăng ký email và mật khẩu, thử đăng nhập sai rồi đăng nhập đúng từ trang G41 | Sai mật khẩu không mở phiên. Đăng nhập đúng bằng tài khoản vừa tạo nhận vai trò khách, trở về trang sản phẩm, chọn lại từ đầu và chưa thêm giỏ |
| AT-05 / UC-03 | A thêm G41 hai lần, mỗi lần một đôi, rồi thêm G42 | Hai dòng, tổng ba đôi và 1.500.000 ₫. Tồn có thể bán của G41 vẫn là 5 và G42 vẫn là 1 |
| AT-06 / UC-03 | A đổi số lượng sang 0, số âm, số lẻ hoặc quá tồn, rồi thử xóa bằng nút xóa | Không lưu số lượng sai. Xóa dòng thành công, tổng tính lại |
| AT-07 / UC-04 | A tạo phiếu với 2 G41 và 1 K | Một phiếu chờ, tổng 1.020.000 ₫. Giữ 2 G41 và 1 K. Tồn hiện có không đổi, doanh số 0, giỏ đã đặt rỗng |
| AT-08 / UC-04 | A chọn G42 và K trong giỏ. B giữ G42 trước khi A gửi | Báo thiếu G42, không giữ K, không tạo phiếu cho A, giỏ A còn nguyên |
| AT-09 / UC-04 | A và B đồng thời gửi hai yêu cầu độc lập cho G42, lặp theo NFR-02 | Chỉ một yêu cầu thành công. G42 có tồn 1, giữ 1, có thể bán 0 |
| AT-10 / UC-04 | A nhấn hai lần hoặc gửi lại cùng yêu cầu mua 1 G41 khi lần đầu đã tạo phiếu nhưng phản hồi bị mất | Một mã phiếu duy nhất, chỉ giữ 1 G41 |
| AT-11 / UC-04 | Giỏ A có 2 G41 và 1 K. G41 tăng từ 500.000 ₫ lên 550.000 ₫ trước khi gửi. A chưa đồng ý, sau đó xác nhận lại | Hiển thị giá cũ, giá mới và tổng 1.120.000 ₫. Trước đồng ý, giỏ nguyên, không có phiếu hay lượt giữ. Sau đồng ý và kiểm tra lại thành công, một phiếu 1.120.000 ₫ giữ 2 G41 và 1 K |
| AT-12 / UC-05 | B biết mã phiếu của A và cố xem hoặc hủy. Thử riêng khi phiếu chờ và khi phiếu đã hoàn tất | B không thấy trạng thái hay chi tiết phiếu A. Phiếu, kho và doanh số không thay đổi |

## Quản trị và kho

| Mã / Ca sử dụng | Giả sử và hành động | Kết quả mong đợi |
| --- | --- | --- |
| AT-13 / UC-05 | Admin xác nhận phiếu đang giữ 2 G41 | Phiếu Hoàn tất, khách thấy đã nhận hàng mô phỏng ngay, không cần xác nhận thêm. G41 từ 5 hiện có, 2 giữ về 3 hiện có, 0 giữ. Doanh số tăng 1.000.000 ₫ |
| AT-14 / UC-05 | Admin nhấn xác nhận lần nữa hoặc hai phiên admin cùng xác nhận | Một lần trừ tồn và một lần tính doanh số |
| AT-15 / UC-05 | Admin thử từ chối phiếu đang giữ 1 G42 khi để trống lý do, sau đó nhập lý do | Lần đầu bị chặn và vẫn giữ hàng. Lần sau lưu lý do, giải phóng đúng 1 G42, doanh số 0. Xác nhận muộn không có tác dụng |
| AT-16 / UC-05 | A hủy phiếu của mình đang giữ 1 G42 rồi gửi yêu cầu hủy lần nữa | Phiếu Đã hủy. G42 còn 1, giữ 0, có thể bán 1. Doanh số 0. Lần hủy lại không đổi số liệu |
| AT-17 / UC-05 | A hủy trong lúc admin xác nhận phiếu giữ 2 G41. Thử hai lượt độc lập, cho từng phía ghi thành công trước | Hủy trước thì Đã hủy, hiện có 5, giữ 0, doanh số 0 ₫. Xác nhận trước thì Hoàn tất, hiện có 3, giữ 0, doanh số 1.000.000 ₫. Bên còn lại có quyền xem nhận trạng thái cuối |
| AT-18 / UC-06 | Admin tạo sản phẩm, tạo SKU, xem, sửa tên và xóa bản nháp chưa dùng | Danh sách và chi tiết phản ánh thao tác. Từ chối tạo mã SKU trùng |
| AT-19 / UC-06 | A có phiếu chờ 1 G41 giá 500.000 ₫. B có G41 trong giỏ. Admin ngừng bán G41, B thử đặt rồi admin xác nhận phiếu A | B không đặt được. Phiếu A vẫn giữ 1 đôi tới khi xác nhận. Sau xác nhận, G41 còn 4, giữ 0, doanh số 500.000 ₫. Theo FR-26, thử xóa hẳn mẫu đã có phiếu và kiểm tra bị từ chối |
| AT-20 / UC-07 | G41 đang giữ 2 đôi. Admin xem tồn và yêu cầu xuất thủ công 4 đôi với lý do “Chuyển sang trưng bày” | Hiển thị 5 hiện có, 2 giữ, 3 có thể bán. Từ chối điều chỉnh sai |
| AT-21 / UC-08 | Phiếu AT-07 tạo hôm qua, xác nhận hôm nay. Một phiếu khác đang chờ | Hôm nay có 1 phiếu xác nhận, 3 đơn vị, 1.020.000 ₫. Hôm qua chưa có doanh số từ phiếu này |
| AT-22 / UC-06–08 | Khách thường gửi yêu cầu sửa giá, xác nhận ticket hoặc xem báo cáo | Mọi yêu cầu bị từ chối, không lộ dữ liệu quản trị, không thay đổi kho |
| AT-23 / UC-04–05 | Giả lập lỗi sau dòng đầu, trước khi hoàn tất thay đổi của phiếu nhiều dòng. Thử khi tạo và khi xác nhận | Không để lại cập nhật một phần. Kho, giỏ, phiếu và báo cáo khớp trạng thái trước thao tác lỗi |
| AT-24 / UC-01–05 | Thử toàn bộ hành trình ở 360 px, 1280 px và với bàn phím, theo NFR-01 | Hoàn tất mà không bị che nút hoặc cuộn ngang, nhận biết được mô phỏng trước và sau khi gửi |

## Ca bổ sung theo SRS 1.0

Các ca dưới đây dùng cùng dữ liệu đầu vào trừ khi nêu riêng. AT-30, AT-31 và AT-33 đến AT-36 kiểm tra quyết định đã chốt cùng các điều kiện biên suy ra từ đó. Ngưỡng tốc độ của AT-32 dùng để tham khảo.

| Mã / Ca sử dụng | Giả sử và hành động | Kết quả mong đợi |
| --- | --- | --- |
| AT-25 / UC-01 | Tìm theo một tên có thật, sau đó nhập chuỗi không khớp và bỏ lọc | Lần đầu hiện mẫu khớp, lần sau báo trống, bỏ lọc khôi phục danh sách |
| AT-26 / UC-02 | A đăng xuất. Thử xem lại phiếu và thay đổi giỏ bằng phiên trước đó | Không hiện dữ liệu cá nhân và không thay đổi giỏ. Cần đăng nhập lại |
| AT-27 / UC-04 | A mở giỏ trống, thử bắt đầu mua từ giỏ mà không chọn dòng nào | Báo giỏ trống, không tạo phiếu và không giữ hàng |
| AT-28 / UC-05 | A mở lịch sử sau khi tạo phiếu AT-07, mở chi tiết trước và sau khi admin xác nhận | Đúng mã, chủ phiếu, hai dòng, đơn giá, tổng 1.020.000 ₫ và thời gian. Trạng thái từ Chờ xác nhận chuyển thành Hoàn tất |
| AT-29 / UC-07 | G41 có 5 đôi, đang giữ 2. Admin tăng 2 với lý do “Nhập bổ sung”, sau đó xuất thủ công 5 với lý do “Chuyển sang trưng bày” | Lần lượt hiện có 7 rồi 2, có thể bán 5 rồi 0. Cả hai lần vẫn giữ 2, lưu lý do, không đổi phiếu hay doanh số |
| AT-30 / UC-08 | Tạo phiếu như AT-07. Sau đó đổi giá G41 lên 550.000 ₫, xác nhận phiếu, xem báo cáo kỳ này và một kỳ trống | Phiếu vẫn ghi 500.000 ₫/đôi. Kỳ có phiếu gồm 1 phiếu, 3 đơn vị, 1.020.000 ₫. Kỳ trống có ba số 0 |
| AT-31 / UC-05 | A tạo phiếu giữ 1 G42. Chuyển đồng hồ thử nghiệm tới 48 giờ sau mà không ai xử lý, sau đó A hủy | Trước khi hủy vẫn chờ, giữ 1, có thể bán 0. Sau hủy, giữ 0, có thể bán 1. Doanh số vẫn 0 |
| AT-32 / UC-08 | Làm theo NFR-06 với 1.000 phiếu hoàn tất, mỗi phiếu có 1 G41 và 1 K. Ghi cấu hình máy và 100 thời gian đo | Mỗi lần trả đúng 1.000 phiếu, 2.000 đơn vị, 520.000.000 ₫. Mục tiêu tham khảo là ít nhất 95 lượt trong 2 giây |
| AT-33 / UC-07 | Admin thử tăng G41 thêm 1 khi lý do trống rồi chỉ có khoảng trắng. Khách thường thử tăng với lý do đầy đủ | Từ chối cả ba lần. G41 vẫn có 5, giữ 0. Không ghi thay đổi tồn, không tạo doanh số |
| AT-34 / UC-04 | A xem 1 G41 giá 500.000 ₫. Giá giảm xuống 480.000 ₫, sau đó lại đổi thành 490.000 ₫ trước khi A đồng ý mức 480.000 ₫. A không chấp nhận mức mới nhất | Hỏi xác nhận cả khi giá giảm. Không dùng lần đồng ý giá 480.000 ₫ cho mức 490.000 ₫. Giỏ vẫn có 1 G41, không tạo phiếu, không giữ hàng |
| AT-35 / UC-05 | G42 đã được A giữ trước khi ngừng bán. Thử hai lượt độc lập, A hủy hoặc admin từ chối có lý do | Đúng trạng thái Đã hủy hoặc Đã từ chối. Hiện có 1, giữ 0, doanh số 0. G42 vẫn ngừng bán dù còn hàng |
| AT-36 / UC-04 | B chọn G41 và K để đặt, admin ngừng bán G41 trước khi B gửi | Báo G41 ngừng bán. Không tạo phiếu hoặc giữ K. Giỏ vẫn có cả hai dòng |

## Vòng 2 · Tài khoản và đặt theo dòng

| Mã / Ca sử dụng | Giả sử và hành động | Kết quả mong đợi |
| --- | --- | --- |
| AT-37 / UC-02 | A tự đăng ký và thử tự cấp quyền admin. Sau đó dùng tài khoản admin riêng để thêm G41 và gửi yêu cầu mua trực tiếp | A chỉ có vai trò khách. Admin không thêm hàng hay tạo ticket mua được. Không giữ hàng hoặc phát sinh doanh số |
| AT-38 / UC-03 | A thêm 2 G41 trên điện thoại, đăng xuất. B đăng nhập trên máy đó và thử đọc, sửa giỏ A. A đăng nhập trên máy tính | B chỉ thấy giỏ B và không sửa được giỏ A. A thấy 2 G41, kho không có lượt giữ mới |
| AT-39 / UC-04 | A có 2 G41, 1 K, 1 G42. Chọn G41 và K. B giữ đôi G42 cuối. A đặt | Phiếu A có đúng 2 dòng, 3 đơn vị, tổng 1.020.000 ₫. A chỉ giữ 2 G41 và 1 K. Giỏ A còn 1 G42, phần giữ G42 của B không đổi |
| AT-40 / UC-04 | Giỏ có 1 G41 và 1 K. Bỏ chọn tất cả rồi thử gửi, kể cả gửi trực tiếp | Tổng chọn bằng 0, yêu cầu chọn ít nhất một dòng. Không tạo phiếu, không giữ hàng, giỏ còn cả hai dòng |
| AT-41 / UC-04 | A có 1 G41 và 2 K. Chọn cả hai rồi bỏ chọn G41. Thử hai lượt độc lập, G41 đổi giá hoặc ngừng bán trước khi A gửi | Tổng chọn giảm từ 540.000 ₫ còn 40.000 ₫. Không cần xác nhận giá G41. Chỉ đặt 2 K, giỏ còn 1 G41 |
| AT-42 / UC-04 | A có 1 G41 và 1 G42 cùng mẫu khác size. Đặt riêng G41 rồi đăng xuất và mở giỏ trên thiết bị khác | Chỉ G41 vào phiếu, G42 không bị giữ. Giỏ còn đúng 1 G42, không khôi phục lại dòng G41 |

## Vòng 3 · Lịch sử và tính nhất quán của ticket

| Mã / Ca sử dụng | Giả sử và hành động | Kết quả mong đợi |
| --- | --- | --- |
| AT-43 / UC-04, UC-05 | A đặt 2 đôi “Giày sân A”, G41 trắng size 41 và 1 K không phân size. Sau khi đặt, admin đổi tên, màu hiển thị, ảnh và giá G41 lên 550.000 ₫. Xem chi tiết trước và sau xác nhận | Dòng giày giữ tên “Giày sân A”, G41, trắng, 41, số lượng 2 và 500.000 ₫/đôi. K không phát sinh size. Tổng 1.020.000 ₫. Kiểm tra dữ liệu dòng phiếu không có bản sao ảnh. Trạng thái vẫn cập nhật |
| AT-44 / UC-04 | A đặt 1 G41 tạo T1 nhưng mất phản hồi. Thử lại khi giỏ trống, sau đó thêm lại 1 G41 và thử lại yêu cầu cũ | Cả hai lần trả T1. Giỏ sau lần thử cuối vẫn có 1 G41. Chỉ một phiếu chờ, giữ 1, có thể bán 4, doanh số 0 ₫ |
| AT-45 / UC-04 | A có T1 chờ giữ 1 G41 rồi chủ động thêm và đặt mới 1 G41 cùng giá | Tạo T2 khác T1. Có 2 phiếu chờ, giữ 2, có thể bán 3, doanh số 0 ₫ |
| AT-46 / UC-04 | A gửi đồng thời hai bản của cùng lần mua 1 G42. Sau đó thử lại khi ticket đã hoàn tất rồi yêu cầu mua mới 1 G42 | Hai lần gửi ban đầu chỉ giữ 1 đôi và trả cùng mã. Sau xác nhận, thử lại trả phiếu cũ đã hoàn tất. Lần mới bị từ chối vì hết hàng. Tổng cộng 1 phiếu, hiện có 0, giữ 0, doanh số 500.000 ₫ |
| AT-47 / UC-05 | Admin yêu cầu từ chối không có lý do trước khi A hủy hợp lệ phiếu đang giữ 1 G42 | Thao tác thiếu lý do không thắng. Phiếu Đã hủy, G42 hiện có 1, giữ 0, doanh số 0 ₫ |
| AT-48 / UC-05 | Admin bắt đầu xác nhận phiếu giữ 2 G41 nhưng gặp lỗi trước khi ghi thành công. A hủy thành công. Admin thử lại | Phiếu Đã hủy. Admin nhận trạng thái cuối. G41 hiện có 5, giữ 0, doanh số 0 ₫. Không còn thay đổi dở dang |

## Final Review · Khởi tạo, lịch sử mã, giỏ nhiều thiết bị và báo cáo

| Mã / Ca sử dụng | Giả sử và hành động | Kết quả mong đợi |
| --- | --- | --- |
| AT-49 / UC-02 | Khởi tạo cửa hàng mới, đăng nhập bằng admin cấp sẵn. Tự đăng ký tài khoản khác | Admin vào được quản trị. Người tự đăng ký chỉ có vai trò khách |
| AT-50 / UC-07 | Tạo SKU mới, thử nhập 5 không lý do, sau đó nhập 5 kèm lý do “Nhập đầu kỳ” | Ba số kho ban đầu đều 0. Lượt đầu bị chặn. Sau lượt hợp lệ, hiện có 5, giữ 0, có thể bán 5, doanh số 0 ₫ |
| AT-51 / UC-06 | A giữ 1 G41 trên T1, B có G41 trong giỏ. Đổi G41 → NT41 → NT41B. B đặt 1 đôi. Admin xác nhận T1 | Lịch sử đủ ba mã trên cùng biến thể. B không mất giỏ. T1 ghi G41, phiếu B ghi NT41B. Cùng kho hiện có 4, giữ 1, có thể bán 3. Doanh số 500.000 ₫ |
| AT-52 / UC-06 | Thiết lập độc lập chuỗi G41 → NT41 → NT41B như AT-51. Sau đó, gán lại G41 cho chính biến thể cũ, dùng NT41 cho biến thể khác và tạo mới trùng NT41B | Từ chối cả ba thao tác, giữ nguyên mã hiện hành, lịch sử và tồn |
| AT-53 / UC-06 | Thử xóa bản nháp chưa sử dụng, bản nháp đã có biến động nhập kho và sản phẩm từng mở bán | Chỉ xóa bản nháp chưa được tham chiếu. Hai trường hợp khác giữ nguyên dữ liệu |
| AT-54 / UC-04 | Điện thoại chọn 1 G41. Máy tính tăng giỏ lên 3. Điện thoại gửi rồi thử lại cùng lần đặt | Một phiếu 1 đôi, 500.000 ₫. Kho giữ 1. Giỏ còn đúng 2 sau cả hai lần gửi |
| AT-55 / UC-04 | Điện thoại chọn 3 G41. Máy tính giảm giỏ còn 1. Điện thoại gửi yêu cầu | Một phiếu 3 đôi, 1.500.000 ₫. Kho hiện có 5, giữ 3, có thể bán 2. Không còn dòng G41 trong giỏ |
| AT-56 / UC-04 | Điện thoại chọn 3 G41. Máy tính xóa G41, thêm K. Điện thoại gửi rồi thử lại | Một phiếu 3 đôi, giữ đúng 3. Không tạo lại dòng G41. K vẫn trong giỏ, không bị giữ |
| AT-57 / UC-04 | Điện thoại chọn 3 G41, máy tính giảm còn 1. Khách khác đã giữ 3 trong 5 đôi. Điện thoại gửi | Chỉ còn 2 có thể bán. Báo thiếu, không đặt thay bằng 1 hay 2. Giỏ còn 1, phần giữ của khách khác không đổi |
| AT-58 / UC-02 | Đăng ký lại lần lượt bằng email khách và admin đã có, thử cả khác hoa thường và khoảng trắng hai đầu | Không tạo tài khoản mới, không thay đổi thông tin hay vai trò tài khoản gốc |
| AT-59 / UC-03 | Kho còn 5 G41, giỏ đã có 3. Thử thêm 3 rồi thử thêm 2 | Lần đầu bị chặn, giữ 3. Lần sau giỏ có 5. Kho chưa giữ đôi nào |
| AT-60 / UC-08 | Dùng giờ Việt Nam. Xác nhận ba phiếu mỗi phiếu 1 G41 vào 23:59 ngày 1, 00:00 và 23:59 ngày 2, thêm một phiếu 1 G41 lúc 00:00 ngày 3. Lọc riêng ngày 2 | Báo cáo ngày 2 chỉ có 2 phiếu, 2 đơn vị, 1.000.000 ₫. Không tính hai phiếu ngoài ngày |

## SRS 1.1 · Hai nguồn mua và cập nhật trực tiếp

| Mã / Ca sử dụng | Giả sử và hành động | Kết quả mong đợi |
| --- | --- | --- |
| AT-61 / UC-04 | Khách A chưa có giỏ, bấm Mua ngay 2 G41, xem tóm tắt rồi xác nhận | 1 phiếu BUY_NOW của A, 1.000.000 ₫, giữ 2, không tạo giỏ, doanh số 0 ₫ |
| AT-62 / UC-04 | Giỏ A có 3 G41 và 1 K. A Mua ngay 1 G41 | Chỉ giữ 1 G41. Giỏ vẫn có 3 G41 và 1 K. Gửi lại cùng lần đặt không tạo thêm phiếu |
| AT-63 / UC-03 | Bật tắt checkbox nhiều lần rồi xem tóm tắt, thoát trước khi gửi. Đổi tài khoản | Tính tổng cục bộ, không có yêu cầu ghi lựa chọn, không lưu bản nháp, không giữ hàng. Tài khoản khác không thấy lựa chọn của A |
| AT-64 / UC-04 | Khách vãng lai bấm Mua ngay. Admin gửi yêu cầu mua trực tiếp | Mời khách đăng nhập, từ chối admin. Không thay đổi giỏ, phiếu hoặc kho |
| AT-65 / UC-04 | Thử nguồn lạ, BUY_NOW hai SKU, CART trống, trùng dòng, số lượng 0 hoặc lẻ. Thử mua ngay SKU ngừng bán | Từ chối từng yêu cầu, không có tác động một phần |
| AT-66 / UC-01 | Mở hai giao diện đang xem G41. Admin đổi giá từ 500.000 lên 550.000 ₫. A đã chọn 2 đôi và 1 K | Không cần tải lại. Cả hai thấy giá mới. Tổng mới 1.120.000 ₫, phải đồng ý lại. Không tự gửi đơn, không đổi giá ticket cũ |
| AT-67 / UC-04 | A xem G42 còn 1. B giữ đôi cuối, sau đó hủy. Lượt khác B xác nhận | Lần lượt hiển thị 0 rồi 1 sau hủy. Nếu xác nhận thì khả dụng vẫn 0. Không tự giảm lượng A chọn |
| AT-68 / UC-04 | Ngắt WebSocket khi đang Mua ngay, đổi giá hoặc để khách khác giữ đôi cuối. A gửi dữ liệu cũ | Có cảnh báo. Máy chủ yêu cầu duyệt lại giá hoặc báo thiếu. Không ghi phiếu sai. Kết nối lại đồng bộ giá và tồn |
| AT-69 / UC-01 | Phát lại sự kiện trùng, gửi phiên bản cũ sau bản mới, đổi tồn SKU khác | Giá và tồn đúng từng SKU, không lùi phiên bản, không cộng dồn trùng. SKU không chọn không chặn đặt |
| AT-70 / UC-04 | Hai thiết bị cùng gửi một lần Mua ngay G42. A và B dùng cùng chuỗi mã ở hai lần mua độc lập với đủ G41 | G42 có một phiếu, giữ đúng 1. Hai khách mua G41 có hai phiếu riêng, không lộ thông tin chéo |
| AT-71 / UC-04 | Sau khi M1 thành công, gửi lại đúng nội dung rồi đổi số lượng hoặc nguồn nhưng vẫn dùng M1 | Lần đúng nhận phiếu cũ. Lần khác nội dung báo xung đột, giỏ và kho không đổi |
| AT-72 / UC-07 | Admin nhập thêm 2 G41 có lý do. Sau đó gây lỗi khi ghi lịch sử một lần giảm khác. Kiểm tra dữ liệu WebSocket | Chỉ thấy số có thể bán tăng lên 7 sau commit. Không phát số liệu từ giao dịch rollback. Không có thông tin khách, giỏ hoặc phiếu trên kênh SKU |

## Xác thực theo ADR-006 · thử với đồng hồ server kiểm soát được

| Mã | Thao tác | Kết quả |
| --- | --- | --- |
| AT-73 / UC-02 | A có hai phiên độc lập. Logout điện thoại và gọi lại bằng JWT còn hạn, thử làm mới bằng mã cũ. Sau đó mở giỏ trên máy tính | Hai lần thử ở điện thoại trả 401. Máy tính vẫn đọc giỏ A. Không mất giỏ |
| AT-74 / UC-02 | Khách thử refresh trước và đúng 168 giờ từ đăng nhập | Trước hạn, nếu còn hợp lệ thì làm mới được. Đúng hạn từ chối cả refresh và truy cập. Không kéo dài hạn phiên |
| AT-75 / UC-02 | Admin vừa hoạt động lúc 09:20. Hệ thống tự làm mới lúc 09:40. Thử độc lập tại 09:49:59 và 09:50 | Trước hạn còn phiên. Đúng 09:50, từ chối cả access và refresh. Không tính tải nền là hoạt động |
| AT-76 / UC-02 | Admin đăng nhập 09:00 và hoạt động đến 16:55. Gửi lúc 17:00 | Đã đủ 8 giờ, từ chối dù chưa đủ 30 phút nhàn rỗi |
| AT-77 / UC-02 | Phiên 1 làm mới R1 sang R2, sau đó gửi lại R1 đã dùng. Thử R2, JWT cũ và phiên 2 độc lập | 401 cho R1 và mọi credential của phiên 1 sau thu hồi. Phiên 2 giữ nguyên. Thử thêm giao nhau giữa refresh và logout, kết thúc không còn credential dùng được của phiên đã logout |
| AT-78 / UC-05 | T1 của A đã COMPLETED. B thử xem hoặc hủy T1 và mã không có. A thử hủy T1 | B luôn nhận cùng 404 TICKET_NOT_FOUND. A nhận 409 TICKET_ALREADY_COMPLETED. Kho và phiếu không đổi |

## Điều kiện kết thúc buổi duyệt

Chọn một sản phẩm có size và một sản phẩm không có size. Đi từ AT-03 đến AT-07 rồi thử ba nhánh độc lập là admin xác nhận, admin từ chối hoặc khách tự hủy. Người duyệt phải giải thích được khi nào có thể bán lại hàng và khi nào số tiền xuất hiện trong báo cáo.
