# BRD — MAY-00996: Bổ sung bộ lọc tách nhân viên xử lý trong Báo cáo hiệu suất

| | |
|---|---|
| Mã việc | MAY-00996 · Khiếu nại 3T · Tiếp nhận phản ánh |
| Loại | 3 — cần Giám đốc duyệt BRD trước khi làm |
| Ngày lập | 23/12/2026 |
| Trạng thái | **Chờ Giám đốc duyệt** — chưa sửa code |
| Phản hồi nhận việc | **Nhận** |

## 1. Hiện trạng

Màn **Báo cáo** (`tiepnhan.dichvu3t.workers.dev` → Báo cáo) có 3 tab:

| Tab | Bộ lọc đang có | Lọc theo nhân viên? |
|---|---|---|
| Tổng quan tháng (ảnh MAY-00996) | Công ty · Nhóm yêu cầu · Tháng | **Không** |
| Vận hành hằng ngày | Từ–đến ngày · Người tiếp nhận · Người tạo · Nguồn · Nhóm yêu cầu · Mức độ · Phân loại KH | Có, nhưng **chọn 1 người** (`<select>`) |
| Tốc độ xử lý | Kỳ (ngày/tuần/tháng) · Từ–đến · Phân loại | **Không** |

→ Quản lý không xem được các số trên Tổng quan tháng và Tốc độ xử lý (tổng ca phát sinh, đã kết thúc, đang tồn, thời gian
xử lý trung bình, tỷ lệ hoàn thành 48h, tỷ lệ ca có lỗi, SLA, cơ cấu lỗi, tái phát…) **của từng nhân viên**.

Dữ liệu (D1 thật, từ 01/11/2026): 2.511 ca không huỷ, 2.502 ca đã có người phụ trách, 7 nhân viên xử lý; chỉ 11 ca có người phụ trách khác người
tiếp nhận (do giao lại).

## 2. Đề xuất (phạm vi)

### 2.1 Bộ lọc "Nhân viên xử lý" — chọn nhiều
- Thêm ô **Nhân viên xử lý** vào thanh trên của tab **Tổng quan tháng** (cạnh Công ty / Nhóm yêu cầu / Tháng) và tab **Tốc độ xử lý**.
- Ô chọn nhiều có checkbox (component `ChonNhieu` sẵn có): tìm không dấu, Chọn tất cả / Bỏ chọn, số ca cạnh tên, không tick = tất cả,
  có tóm tắt "Nguyễn A +2" + nút × xoá nhanh. Có lựa chọn **"(Chưa có người xử lý)"** cho ca chờ tiếp nhận.
- Tab **Vận hành hằng ngày**: đổi ô Người tiếp nhận từ chọn 1 sang chọn nhiều cho đồng bộ (link / bộ lọc cũ 1 giá trị vẫn chạy).
- Lọc chạy **phía server** (gửi nhiều giá trị, backend lọc `IN (...)`), áp cho mọi số và biểu đồ trong tab, kể cả bấm số → danh sách ca.
- Nhiều nhân viên = HOẶC; kết hợp với Công ty / Nhóm yêu cầu / Tháng = VÀ.

### 2.2 Bảng "Hiệu suất theo nhân viên xử lý" (tách từng người)
Thêm 1 bảng trong tab Tổng quan tháng, mỗi dòng 1 nhân viên (theo bộ lọc tháng / công ty / nhóm yêu cầu đang chọn):

| Cột | Cách tính (giữ đúng công thức đang dùng cho số tổng) |
|---|---|
| Ca phát sinh | Ca tiếp nhận trong tháng mà người đó là người xử lý |
| Đã kết thúc | Ca kết thúc trong tháng |
| Đang tồn | Ca chưa kết thúc |
| TB thời gian xử lý (ngày) | Trung bình (kết thúc − tiếp nhận) của ca đã kết thúc |
| Tỷ lệ hoàn thành 48h | Ca kết thúc ≤ 48h / ca đã kết thúc |
| Tỷ lệ ca có lỗi | Ca có lỗi / ca đã chốt |
| Ca quá hạn giải trình | Ca đang bị khoá vì quá 24h chưa giải trình |

Bảng theo kiểu Excel (lọc + sắp xếp trên tiêu đề cột, xuất Excel); dòng **Tổng** khớp với các thẻ số phía trên; bấm số → danh sách ca.

## 3. Quy tắc nghiệp vụ cần Giám đốc chốt

| # | Câu hỏi | Đề xuất |
|---|---|---|
| Q1 | "Nhân viên xử lý" là ai? | **Người phụ trách hiện tại** của ca (`nguoi_phu_trach`) — người đang chịu trách nhiệm, đổi khi giao lại. Phương án khác: người bấm Tiếp nhận ban đầu (CSKH tiếp nhận). Hai cách chỉ lệch 11/2.511 ca. |
| Q2 | Ca đã giao lại cho người khác thì tính cho ai? | Tính hết cho người phụ trách hiện tại (không chia đôi). |
| Q3 | Ai được xem số của người khác? | Giữ phân quyền xem báo cáo hiện tại (CSKH, TN CSKH, QL, Admin, Viewer xem được tất cả). Nếu muốn CSKH chỉ xem số của mình → nêu trong lúc duyệt. |
| Q4 | Có làm bảng 2.2 hay chỉ bộ lọc 2.1? | Làm cả hai (bộ lọc để soi 1 người, bảng để so sánh nhiều người). |

**Không đổi công thức nào** đang dùng (48h, SLA, tỷ lệ lỗi, cách gom tháng) — chỉ thêm điều kiện lọc / gom nhóm theo nhân viên.

## 4. 5W1H

| | |
|---|---|
| **Who** | Dùng: QL, TN CSKH, Admin (đánh giá hiệu suất); Giám đốc / Viewer xem. Bị ảnh hưởng: CSKH được đo theo từng người. |
| **When** | Họp giao ban / đánh giá tháng, theo dõi tồn đọng và tốc độ xử lý trong tháng. |
| **Where** | Web + điện thoại: Báo cáo → Tổng quan tháng / Tốc độ xử lý / Vận hành hằng ngày — ô "Nhân viên xử lý" trên thanh trên; bảng mới trong Tổng quan tháng. |
| **What** | Lọc toàn bộ số / biểu đồ theo 1 hoặc nhiều nhân viên; bảng so sánh hiệu suất từng người. Không đổi công thức, không đổi dữ liệu. |
| **Why** | Hiện chỉ có số tổng cả nhóm, không biết ai đang chậm, tồn nhiều hay có nhiều lỗi → khó giao việc, khó đánh giá, không có số liệu để thưởng / nhắc nhở. |
| **How** | Mở Báo cáo → chọn tháng / công ty → bấm "Nhân viên xử lý" → tick 1 hay nhiều người → mọi số tự lọc. Hoặc xem bảng theo nhân viên, sắp theo cột cần so sánh, bấm số để mở danh sách ca. Không có ca nào → hiện "Không có dữ liệu". |

## 5. Ảnh hưởng & rủi ro

- Backend: thêm tham số lọc nhân viên cho các API `bao-cao/sla`, `bao-cao/chot-loi`, `bao-cao/trung-lap`, `bao-cao/toc-do-xu-ly`, `bao-cao/theo-ngay`,
  `bao-cao/theo-nguoi-tiep-nhan`; thêm 1 API bảng theo nhân viên. Đã có chỉ mục `idx_kn_nguoi_phu_trach` → không cần migration.
- Tương thích: không truyền tham số = giữ nguyên kết quả cũ; API cho DVBH / App Mục tiêu không đổi.
- Rủi ro: số "Tái phát" khi lọc theo người chỉ tính các nhóm có ít nhất 1 ca của người đó (ghi chú ngay dưới thẻ số).

## 6. Kế hoạch & thời gian (sau khi duyệt)

| Bước | Thời gian |
|---|---|
| Backend lọc + API bảng theo nhân viên | 0,5 ngày |
| Giao diện (ô chọn nhiều 3 tab + bảng Excel) | 0,5 ngày |
| Kiểm thử đối chiếu (tổng các dòng = số tổng; lọc 1 người = bảng dòng đó), điện thoại 375px, deploy, cập nhật tài liệu | 0,5 ngày |
| **Tổng** | **~1,5 ngày làm việc** |

## 7. Nghiệm thu

1. Không chọn nhân viên → mọi số giống hệt trước khi sửa.
2. Chọn 1 người → thẻ số = dòng của người đó trong bảng 2.2; bấm số → danh sách đúng các ca của người đó.
3. Chọn nhiều người → số = tổng các dòng đã chọn (trừ các tỷ lệ / trung bình, tính lại trên tập đã lọc).
4. Tổng các dòng bảng 2.2 = số tổng tháng.
5. Bộ lọc nằm trên 1 dòng thanh trên, không thêm dòng thứ 2; điện thoại dùng tấm trượt.
