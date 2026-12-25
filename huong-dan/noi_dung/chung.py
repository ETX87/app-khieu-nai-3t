BAN, NGAY = "1.110", "25/12/2026"
def dang_nhap(vai, them=""):
    return dict(ten="Đăng nhập", nhanh="lần đầu", vi_sao="App nhận ra bạn qua tài khoản Google, nên mỗi việc bạn làm đều ghi đúng tên bạn.",
        ai=vai, khi="Lần đầu dùng máy, hoặc khi app báo hết phiên", o_dau="tiepnhan.dichvu3t.workers.dev", ket_qua="Vào Trang chủ",
        buoc=[("Mở địa chỉ <b>tiepnhan.dichvu3t.workers.dev</b> trên điện thoại hoặc máy tính, bấm <kbd>Đăng nhập với Google</kbd> và chọn tài khoản Gmail công ty đang ghi trong hồ sơ nhân sự của bạn.", ("chung-dang-nhap", "Màn hình đăng nhập")),
              ("Lần đầu app hỏi <b>Chọn công ty</b> (NSKX, 3T hoặc PLP). Chọn nơi bạn làm việc; đây là nguồn điền sẵn khi tạo và lọc phản ánh. Đổi lại được khi bấm ảnh đại diện của bạn.",)] + ([(them,)] if them else []),
        loi=[["Tài khoản đang chờ Admin duyệt", "Bạn chưa được gán vai trò", "Nhắn Admin duyệt, rồi bấm <kbd>Kiểm tra lại</kbd>"], ["Tài khoản bị khóa / bị từ chối", "Admin đã khoá hoặc từ chối", "Liên hệ Admin; đừng tạo tài khoản khác"], ["Phiên đăng nhập đã hết hạn", "Để máy quá lâu", "Đăng nhập lại; nội dung đang nhập ở form <b>Tạo đầy đủ</b> vẫn được giữ"]])
EO = ["Có ca nào chờ tôi mà không cần mở app này không?", "Có. Mở <b>App Nhiệm vụ eOffice › tab Liên kết</b>, mỗi ca đang chờ bạn là một việc, việc gấp hiện đỏ. Bấm vào là mở đúng ca. App đó hiện tối đa 20 dòng, nhiều hơn thì vào thẳng app Phản ánh."]
