# Từ một câu của chủ shop đến yêu cầu kiểm thử được

Tài liệu học kèm [SRS của Nam Thái Store](../requirements/05-srs.md). Những ví dụ và bài tập ở đây dùng để luyện phân tích. Đối chiếu trạng thái phê duyệt trong SRS trước khi triển khai.

## 1. Phân biệt tài liệu với nội dung

**BRD** (Business Requirements Document) ghi vấn đề kinh doanh, mục tiêu, người liên quan, phạm vi và kết quả mong đợi. Ở NT Store, [tài liệu 01](../requirements/01-yeu-cau-nghiep-vu.md) đóng vai trò BRD rút gọn. Một mục tiêu là giúp shop tiếp nhận yêu cầu đúng mẫu và size, đồng thời tránh hứa cùng đôi giày cho hai người.

**SRS** (Software Requirements Specification) mô tả những gì phần mềm phải làm, giới hạn nào phải tuân thủ và cách đánh giá kết quả. Một mục tiêu trong BRD có thể dẫn tới nhiều yêu cầu trong SRS.

| Khi đọc một câu, hãy hỏi | Phân loại | Ví dụ tại NT Store |
| --- | --- | --- |
| Vì sao shop cần việc này? Kết quả nào có giá trị? | Nhu cầu kinh doanh, ghi trong BRD | Tránh nhận hai yêu cầu mua thành công cho cùng đôi cuối |
| Shop áp dụng chính sách nào dù nhân viên ghi sổ bằng tay? | Business Rule, quy tắc nghiệp vụ (BR) | Thêm vào giỏ chưa giữ hàng. Chỉ giữ khi tạo phiếu thành công |
| Khi ai đó làm gì, phần mềm phải trả kết quả gì? | Functional Requirement, yêu cầu chức năng (FR) | Khi G42 không đủ, chỉ rõ G42 là dòng thiếu để khách sửa giỏ |
| Ở điều kiện nào, phần mềm phải đạt chất lượng nào và đo ra sao? | Non-functional Requirement, yêu cầu phi chức năng (NFR) | Dù hai yêu cầu hợp lệ đến đồng thời, không lần thử nào được giữ quá một đôi G42 cuối cùng |
| Dùng dữ liệu nào để chỉ ra yêu cầu đạt hay trượt? | Acceptance Test, ca nghiệm thu (AT) | Tạo kho G42 còn 1, đồng thời đặt từ A và B, đối chiếu phiếu, kho và doanh số |

Một BR có thể sinh ra nhiều FR. Giới hạn tồn là quy tắc nghiệp vụ. Khả năng duy trì giới hạn đó khi có cạnh tranh là thuộc tính độ tin cậy. Một ca nghiệm thu có thể kiểm tra cả hai. Khi phân loại, hãy tách ý trong câu trước khi gắn nhãn.

## 2. Viết lại yêu cầu mơ hồ

**Lời chủ shop** — “Khách đặt hàng xong thì kho phải đúng, trang phải dễ dùng.”

- Hỏi “đặt hàng xong” tính ở lúc bấm thêm giỏ, tạo phiếu hay lúc admin xác nhận. Ở NT Store, ba thời điểm này có ba tác động khác nhau.
- Hỏi “kho đúng” là số nào. Với 1 đôi G42 vừa được giữ, tồn hiện có vẫn là 1, đang giữ 1, có thể bán 0.
- Hỏi “dễ dùng” đối với ai, trên thiết bị nào, làm việc gì. Đề xuất kiểm tra ở chiều rộng 360 px, từ chọn G42 đến xem mã phiếu không cần cuộn ngang và nút chính không bị che. Thử nghiệm này chỉ đo một phần khả năng sử dụng. Thẩm mỹ vẫn cần duyệt thiết kế.

### Tự viết theo bốn mẫu

| Nội dung | Khung viết |
| --- | --- |
| Mục tiêu BRD | [Đối tượng] cần [kết quả] để [giá trị] |
| BR | [Điều kiện] thì [được phép, bị cấm, hoặc công thức áp dụng] |
| FR | Khi [tác nhân và sự kiện], hệ thống phải [hành vi quan sát được]. Nếu [ngoại lệ], hệ thống phải [kết quả thay thế] |
| NFR | Trong [điều kiện đo], [đối tượng đo] phải đạt [ngưỡng]. Kiểm chứng bằng [phép thử] |

Câu “dùng PostgreSQL và khóa dòng SKU” là một phương án thiết kế. Nhu cầu cần kiểm chứng trước tiên là không giữ vượt tồn. Nếu chủ dự án bắt buộc dùng một nền tảng cụ thể, ghi nhận nó là ràng buộc kỹ thuật.

## 3. Tự luyện trên cùng một case

Thử tự phân loại từng ý trước khi đọc lời giải.

1. Shop muốn biết giá trị các giao dịch mô phỏng đã hoàn tất trong ngày.
2. Chỉ phiếu hoàn tất mới được tính vào doanh số.
3. Khi admin chọn một ngày, hệ thống hiển thị số phiếu hoàn tất và tổng giá trị trong ngày đó.
4. Trên bộ dữ liệu thử gồm 1.000 phiếu, ít nhất 95 trong 100 lần mở báo cáo phải hiện kết quả trong 2 giây.

<details>
<summary>Xem cách phân loại</summary>

1. Mục tiêu nghiệp vụ trong BRD. Hỏi vì sao admin cần báo cáo.
2. BR. Đây là điều kiện để một phiếu được cộng vào tổng.
3. FR. Có tác nhân, thao tác và đầu ra có thể quan sát.
4. NFR hiệu năng. Đây là ví dụ luyện tập. Muốn đưa vào SRS phải thống nhất thêm máy đo, mạng, mức tải và thời điểm bắt đầu, kết thúc phép đo. NT Store chưa cam kết ngưỡng 2 giây.

</details>

## 4. Từ yêu cầu tới ca nghiệm thu

Ví dụ [AT-09 trong bộ kiểm thử](../requirements/04-kiem-thu-nghiem-thu.md) được viết lại theo Given / When / Then.

- **Given** — A và B đã đăng nhập, mỗi giỏ có 1 G42. Kho có đúng 1 G42 chưa được giữ, hai yêu cầu độc lập đều hợp lệ và hệ thống hoạt động bình thường.
- **When** — Hai khách gửi yêu cầu tạo phiếu đồng thời.
- **Then** — Chỉ một phiếu chờ được tạo. Khách còn lại biết G42 đã hết. Tồn hiện có 1, đang giữ 1, có thể bán 0 và doanh số 0 ₫.

Đổi đề một chút. Nếu A nhấn hai lần cho **cùng một lần đặt**, đó là AT-10. Lúc này mục tiêu là trả lại cùng một mã phiếu, tránh tạo trùng. AT-09 và AT-10 có thể cùng cho kết quả một phiếu nhưng kiểm tra hai lỗi khác nhau.
