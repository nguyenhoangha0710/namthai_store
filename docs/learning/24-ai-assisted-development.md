# Bài 24 · AI-Assisted Development và AGENTS.md

**Đã duyệt AGENTS.md** · [AGENTS.md ở gốc dự án](../../AGENTS.md) · [ADR-011](../adr/adr-011-github-flow.md) · [Bộ nghiệm thu](../requirements/04-kiem-thu-nghiem-thu.md)

**Kết quả review** · 1B đề xuất thay đổi nghiệp vụ trước khi thực hiện. 2C trình bày nhu cầu, phương án thay thế và tác động của dependency ngoài phạm vi. 3B khôi phục kỳ vọng theo hợp đồng và sửa implementation. 4B AI tự triển khai và commit trên nhánh riêng, chủ dự án review trước khi merge.

## 1. Giao việc cho AI như thế nào?

AI-Assisted Development là cách dùng AI để hỗ trợ phân tích, viết đặc tả, triển khai, kiểm thử và review. Người phụ trách quyết định hành vi sản phẩm và xét bằng chứng trước khi tích hợp. Một bài test do cùng AI viết có thể lặp lại chính giả định sai trong code. Vì vậy, hãy lấy kết quả mong đợi từ ví dụ đã duyệt trước khi đọc lời giải.

| Thứ cần biết | Nguồn của NT Store | Ví dụ hủy ticket |
| --- | --- | --- |
| Cần làm gì, khi nào được phép? | [SRS](../requirements/05-srs.md) và spec đã duyệt | FR-12, FR-15 về chủ phiếu và xử lý đồng thời |
| Giới hạn thiết kế nào đã chốt? | ADR-002, ADR-004, ADR-006, ADR-007 | Orders điều phối, Inventory đổi lượng giữ trong cùng giao dịch |
| Client gửi và nhận gì? | [OpenAPI](../api/15-tickets.openapi.yaml), operationId cancelTicket | POST, không body, phân biệt 200, 404 và 409 |
| Làm sao biết đúng? | AT-12, AT-16, AT-17, AT-78 | Thử hai lần hủy và tình huống sai chủ |
| AI làm việc trong repo theo cách nào? | [AGENTS.md](../../AGENTS.md) | Đọc tài liệu liên quan, chọn lệnh, báo bằng chứng và chờ review |
| Phiên này cần giao kết quả gì? | Yêu cầu cụ thể của người giao việc | Chỉ lập ma trận test, chưa triển khai API |

## 2. Cách Codex đọc hướng dẫn

Theo [hướng dẫn chính thức về AGENTS.md](https://developers.openai.com/codex/guides/agents-md/), Codex đọc chỉ dẫn khi bắt đầu làm việc. Sau hướng dẫn cá nhân, Codex xét các thư mục từ gốc dự án tới thư mục làm việc. Trong mỗi thư mục, AGENTS.override.md được xét trước AGENTS.md. Khi có xung đột, chỉ dẫn gần thư mục làm việc hơn có ưu tiên trong chuỗi hướng dẫn dự án.

Ví dụ nếu mở ở NT Store, quy ước chung nằm tại NT Store/AGENTS.md. Sau này nếu mở từ apps/api, có thể bổ sung apps/api/AGENTS.md cho lệnh test PostgreSQL riêng. Mở từ gốc không bảo đảm tệp trong mọi thư mục con được tự động đọc. Khi mới tạo hoặc đổi hướng dẫn, thử trong phiên mới mở đúng repo và yêu cầu AI nêu tên các tệp hướng dẫn đang áp dụng.

Chỉ giữ quy trình ổn định và đường dẫn nguồn trong AGENTS.md. Tránh sao chép toàn bộ SRS, lời giải riêng một nhiệm vụ, thông tin đăng nhập hoặc báo cáo test cũ. Tệp này hướng dẫn hành vi AI. Việc bắt buộc kiểm tra trên máy chủ cần cấu hình CI và quy tắc bảo vệ nhánh riêng.

## 3. Viết chỉ dẫn có thể kiểm tra

| Câu mơ hồ | Câu cụ thể | Bằng chứng để review |
| --- | --- | --- |
| Tuân thủ Clean Code | Domain không import NestJS hoặc TypeORM. Gọi module khác qua hợp đồng công khai | Kiểm tra import và diff theo ADR-002, ADR-003 |
| Viết test đầy đủ | Dùng AT-16 gửi hủy hai lần. Kiểm tra cả hai phản hồi và số dư sau từng lần | Test có assertion về trạng thái, lượng giữ và số lượng hiện có |
| Chạy test trước khi báo xong | Ghi lệnh, kết quả, môi trường và ca chưa chạy | Phân biệt test mô hình với API chạy thật |
| Cẩn thận khi merge | Giữ thay đổi trên nhánh riêng. Trình bày diff và kiểm tra để người phụ trách duyệt | main không đổi trong lúc review |

Bài học khi viết quy ước là dùng một động từ cụ thể, nói rõ khi nào áp dụng và xác định dấu hiệu để người khác kiểm tra.

## 4. Bài thực hành · review cách AI xử lý hủy phiếu

Thử đưa yêu cầu sau cho AI trong một phiên mở tại NT Store.

```text
Chỉ phân tích UC-05, chưa sửa tệp hay tạo branch.
Đọc AGENTS.md, FR-12, FR-15 và operationId cancelTicket.
Dùng AT-12, AT-16, AT-17, AT-78 để lập bảng Given / When / Then.
Mỗi dòng ghi HTTP status, thay đổi ticket và tồn kho.
Chỉ ra điều chưa kiểm chứng được nếu chưa có Backend và PostgreSQL.
```

### Tự dự đoán rồi đối chiếu

Giả sử các phiên và điều kiện ghi hợp lệ. Dữ liệu mỗi ca độc lập, riêng hai lần hủy trong AT-16 dùng cùng phiếu.

| Ca | Given / When | Then theo spec và contract |
| --- | --- | --- |
| AT-12 | Khách B hủy phiếu đang chờ của A | 404 như ID không tồn tại. Không đổi phiếu, tồn hoặc doanh số |
| AT-16 lần 1 | A hủy phiếu đang giữ 1 G42. Hiện có 1, giữ 1 | 200, CANCELLED. Hiện có 1, giữ 0, có thể bán 1. Doanh số 0. Không khôi phục giỏ |
| AT-16 lần 2 | A gửi lại lệnh hủy cùng phiếu | 200 với kết quả đã lưu. Không thêm lịch sử, không giải phóng lần nữa. Hiện có 1, giữ 0 |
| AT-17 | A hủy và admin xác nhận phiếu 2 G41 cùng lúc | Thao tác hợp lệ ghi thành công trước nhận 200. Phía có quyền còn lại nhận 409. Hủy thắng thì hiện có 5, giữ 0, doanh số 0. Xác nhận thắng thì hiện có 3, giữ 0, doanh số 1.000.000 ₫ |
| AT-78 | A và B lần lượt hủy phiếu đã hoàn tất của A | A nhận 409 TICKET_ALREADY_COMPLETED. B nhận 404 TICKET_NOT_FOUND như phiếu không có. Kho và phiếu giữ nguyên |

Đây là kết quả **mong đợi**. Chạy kiểm tra schema chỉ cho biết cấu trúc hợp đồng và ví dụ có qua bộ kiểm tra hay không. Bằng chứng cho AT-17 cần ứng dụng thực và hai giao dịch độc lập cạnh tranh trên PostgreSQL.

### Phát hiện lỗi khi review

Một AI đề xuất đoạn giả mã sau, với danh tính đã được xác thực.

```text
ticket = findById(ticketId)
if ticket is missing: return 404
if ticket.status != PENDING: return 409
if ticket.customerId != currentUser.id: return 404
releaseReserved(ticket.items)
saveCancelled(ticket)
return 200
```

Thử trả lời trước khi xem gợi ý. Dòng nào làm lộ trạng thái? Thử lại lệnh hủy thành công sẽ nhận gì? Nếu hai yêu cầu cùng đọc PENDING thì điều gì bảo vệ số dư?

<details>
<summary>Gợi ý đối chiếu</summary>

- AT-78 phát hiện kiểm tra trạng thái trước chủ. Truy vấn theo cả ticketId và chủ từ phiên cho tài nguyên cá nhân.
- AT-16 phát hiện việc gom mọi trạng thái cuối thành 409. Hủy đã thành công bởi chủ phải trả kết quả đã lưu.
- AT-17 và AT-48 đòi hỏi kiểm tra quyền chuyển trạng thái ngay lúc ghi và cùng transaction cho phiếu, lịch sử, lượng giữ. Chỉ thao tác thắng mới thay đổi tồn. Nếu có lỗi, rollback mọi thay đổi. Đọc trước rồi ghi riêng lẻ không đủ.
</details>

## 5. Review nhánh của chính bài này

Nhánh của bài này đã được duyệt và tích hợp tại `77c1fd3`. Xem lại bằng `git diff 6475ba6..77c1fd3 -- AGENTS.md`. Tiếp theo · [Bài 25 · Project Initialization](25-project-initialization.md).

Từ thư mục NT Store, khi đang đứng trên nhánh `docs/ai-assisted-development`, chạy các lệnh chỉ đọc sau trước khi merge.

```powershell
git status -sb
git log --oneline main..HEAD
git diff --stat main...HEAD
git diff main...HEAD -- AGENTS.md
```

Kiểm tra xem hướng dẫn có trỏ tới tài liệu thật, có ghi lệnh chạy được, có phân biệt test mẫu với ứng dụng và có giữ quyền merge cho người phụ trách không. Sau khi merge, diff so với main có thể trống. Khi đó dùng git log và git show để đọc lại commit.

**Câu hỏi review** · Điều kiện hủy phiếu thuộc SRS hay AGENTS.md? Khi AI báo AT-17 đã qua chỉ dựa trên kiểm tra OpenAPI, ông cần yêu cầu thêm bằng chứng nào? Có quy tắc nào trong AGENTS.md dễ hiểu sai hoặc còn thiếu cho cách hai bên làm việc không?
