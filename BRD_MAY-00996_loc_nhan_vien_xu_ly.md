# BẢN NHÁP YÊU CẦU NGHIỆP VỤ (BRD)
**Dự án:** Bổ sung bộ lọc tách nhân viên xử lý trong Báo cáo hiệu suất — MAY-00996 · Khiếu nại 3T · Tiếp nhận phản ánh

---

## 1. Hiện trạng
- Màn Báo cáo có 3 tab: **Tổng quan tháng** (lọc theo Công ty, Nhóm yêu cầu, Tháng), **Vận hành hằng ngày** (có lọc Người tiếp nhận nhưng chỉ chọn được 1 người)
  và **Tốc độ xử lý** (lọc theo kỳ, khoảng ngày, phân loại).
- Tab Tổng quan tháng và Tốc độ xử lý **không lọc được theo nhân viên**: các số tổng ca phát sinh, đã kết thúc, đang tồn, thời gian xử lý trung bình,
  tỷ lệ hoàn thành 48h, tỷ lệ ca có lỗi, SLA, cơ cấu lỗi, tái phát chỉ có số chung cả nhóm → không biết ai đang chậm, tồn nhiều hay có nhiều lỗi.
- Số liệu thật từ 01/11/2026: 2.511 ca (không tính ca huỷ), 7 nhân viên xử lý; chỉ 11 ca có người phụ trách khác người tiếp nhận ban đầu (do giao lại).
- Làn triển khai: Đầy đủ — thêm cách đo hiệu suất theo từng nhân viên, số liệu dùng để đánh giá con người.

## 2. Cách làm
- **Các bước kỹ thuật & vận hành:**
  1. Thêm ô **"Nhân viên xử lý"** trên thanh trên của tab Tổng quan tháng và Tốc độ xử lý, đặt cạnh các bộ lọc đang có (không thêm dòng thứ 2).
  2. Ô cho **tick chọn nhiều người**: có ô tìm tên không dấu, Chọn tất cả / Bỏ chọn, số ca cạnh từng tên, mục "(Chưa có người xử lý)"; không tick = tất cả.
  3. Đổi ô Người tiếp nhận ở tab Vận hành hằng ngày sang chọn nhiều cho đồng bộ; các link / bộ lọc cũ chọn 1 người vẫn dùng được.
  4. Lọc tính trên toàn bộ dữ liệu (không chỉ trang đang xem), áp cho mọi thẻ số, biểu đồ và danh sách ca mở ra khi bấm vào số.
  5. Thêm bảng **"Hiệu suất theo nhân viên xử lý"** trong tab Tổng quan tháng, mỗi dòng 1 người: ca phát sinh, đã kết thúc, đang tồn, thời gian xử lý
     trung bình, tỷ lệ hoàn thành 48h, tỷ lệ ca có lỗi, ca quá hạn giải trình; có dòng Tổng, lọc / sắp xếp trên tiêu đề cột, xuất Excel, bấm số → danh sách ca.
- **Quy tắc tính và gắn ca cho nhân viên:**
  - Nhân viên xử lý = **người phụ trách hiện tại** của ca.
  - Ca đã giao lại → tính toàn bộ cho người phụ trách hiện tại (không chia đôi).
  - Chọn nhiều nhân viên = cộng gộp các người đó; kết hợp với Công ty / Nhóm yêu cầu / Tháng thì phải thoả tất cả.
  - Giữ nguyên mọi công thức đang chạy (48h, SLA, tỷ lệ lỗi, cách gom tháng) — chỉ thêm điều kiện lọc / chia theo người.
  - Số "Tái phát" khi lọc theo người chỉ tính các nhóm tái phát có ít nhất 1 ca của người đó (có ghi chú dưới thẻ số).
- **Thời điểm cập nhật:** Số liệu tính lại mỗi khi mở báo cáo hoặc đổi bộ lọc (như hiện nay), không có lịch chạy mới.
- **Vị trí hiển thị:** App Khiếu nại (web + điện thoại) → Báo cáo → thanh trên của 3 tab; bảng hiệu suất nằm trong tab Tổng quan tháng. Trên điện thoại bộ lọc
  mở dạng tấm trượt từ dưới lên.
- **Yêu cầu bảo mật:** Giữ phân quyền xem báo cáo hiện tại (CSKH, TN CSKH, QL, Admin, Viewer). Bảng chỉ hiện tên nhân viên và số liệu, không hiện thông tin khách hàng.
  Ca nhóm "Khiếu nại cấp cao" tính như mọi ca (theo chốt ngày 14/12/2026).
- **Nội dung xin ý kiến Giám đốc chốt:**
  1. "Nhân viên xử lý" là người phụ trách hiện tại hay người bấm tiếp nhận ban đầu? (Đề xuất: Người phụ trách hiện tại — người đang chịu trách nhiệm; hai cách chỉ lệch 11/2.511 ca).
  2. Ca đã giao lại tính cho ai? (Đề xuất: Tính hết cho người phụ trách hiện tại).
  3. CSKH có được xem số của đồng nghiệp không, hay chỉ xem số của mình? (Đề xuất: Giữ như hiện nay — ai xem được báo cáo thì xem được tất cả).
  4. Làm cả bộ lọc và bảng hiệu suất theo nhân viên, hay chỉ bộ lọc? (Đề xuất: Làm cả hai — bộ lọc để soi 1 người, bảng để so sánh nhiều người).

## 3. Ảnh hưởng
- **Phạm vi không can thiệp/không thay đổi:** Luồng trạng thái ca, phân quyền thao tác, cách tính 24 giờ / 48 giờ / SLA / tỷ lệ lỗi, dữ liệu ca. Không chọn nhân viên
  thì mọi số giữ nguyên như hiện nay.
- **Hệ thống liên quan:** Không đổi phần gửi số sang DVBH và App Mục tiêu. Không cần thay đổi cơ sở dữ liệu (đã có sẵn chỉ mục theo người phụ trách).

## 4. Chi phí
- Không phát sinh chi phí hạ tầng / dịch vụ ngoài; 1 người làm (Chuyên gia AI), không cần nhân sự khác ngoài người thử nghiệm.
- Thời gian dự kiến: ~1,5 ngày làm việc sau khi Giám đốc duyệt (0,5 ngày tính số + 0,5 ngày giao diện + 0,5 ngày kiểm thử, triển khai, cập nhật tài liệu).

## 5. Cách kiểm
- Kiểm tra không đổi số cũ: Không chọn nhân viên → mọi thẻ số, biểu đồ giống hệt trước khi sửa.
- Kiểm tra đối soát từng người: Chọn 1 nhân viên → thẻ số khớp dòng của người đó trong bảng hiệu suất; bấm số → danh sách đúng các ca của người đó.
- Kiểm tra cộng gộp: Chọn nhiều người → số ca = tổng các dòng đã chọn; tỷ lệ / trung bình tính lại đúng trên tập đã lọc. Tổng các dòng bảng = số tổng tháng.
- Kiểm tra giao diện: Bộ lọc nằm gọn trên 1 dòng thanh trên; trên điện thoại (màn 375px) mở dạng tấm trượt, không tràn ngang.
