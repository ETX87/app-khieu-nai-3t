from chung import *
H = dict(vai="Viewer (chỉ xem)", ban=BAN, ngay=NGAY, tieu_de="Xem tình hình phản ánh và báo cáo",
 phu="Dành cho Giám đốc và người theo dõi. Bạn xem được mọi ca, mọi báo cáo, và không thể làm thay đổi dữ liệu.",
 nho=["Cứ yên tâm bấm thử: vai này không có nút nào làm thay đổi ca.", "Con số gạch chân chấm là bấm được, để xem đúng các ca đứng sau nó."],
 viec=[dang_nhap("Viewer"),
  dict(ten="Xem nhanh tình hình", nhanh="1 phút", vi_sao="Biết ngay có gì cần hỏi cấp dưới.", ai="Viewer", khi="Bất cứ lúc nào", o_dau="Trang chủ", ket_qua="Nắm được số ca và điểm nóng",
   buoc=[("Mở <b>Trang chủ</b>. Nhìn trước hai ô <b>Chờ tiếp nhận</b> và <b>Quá hạn giải trình</b>. Đổi nguồn NSKX, 3T, PLP ở hàng nút phía trên.", ("xem-trang-chu", "Trang chủ, bấm Báo cáo để xem sâu hơn"))]),
  dict(ten="Đọc báo cáo", nhanh="tuần, tháng", vi_sao="So sánh theo tháng, theo người, theo loại lỗi.", ai="Viewer", khi="Họp tuần, họp tháng", o_dau="Báo cáo", ket_qua="Có số và danh sách ca kèm theo",
   buoc=[("Chọn tháng và nhân viên ở hàng trên cùng.", ("ql-bao-cao", "Tổng quan tháng")), ("Xem bảng hiệu suất, bấm số để xem ca. Ý nghĩa từng thẻ và từng cột ở <a href=\"4-ql.html#v5\">hướng dẫn QL, mục 5 và 6</a>.", ("ql-hieu-suat", "Hiệu suất từng nhân viên"))],
   canh="Khi để <b>Tháng này</b>, Tỷ lệ ca có lỗi tính 12 tháng gần nhất. Chọn đúng một tháng để xem lỗi tháng đó."),
  dict(ten="Xem một ca", nhanh="khi cần chi tiết", vi_sao="Tìm hiểu một khiếu nại cụ thể mà không phải hỏi nhiều người.", ai="Viewer", khi="Khách phản ánh trực tiếp lên lãnh đạo", o_dau="Phản ánh › tìm theo tên, số điện thoại, mã ca", ket_qua="Biết ca ở đâu, ai giữ, vì sao chậm",
   buoc=[("Mở ca, nhìn dải 6 mốc: xanh là xong, cam là đang chờ. Tên người giữ ca ở dòng <b>Phụ trách</b>.", ("xem-chi-tiet", "Chi tiết ca ở chế độ chỉ xem")), ("Mở tab <b>Tiến trình &amp; lịch sử</b> để đọc toàn bộ quá trình, kể cả các lần giải trình chậm.",)])])
