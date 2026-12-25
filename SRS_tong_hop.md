# SRS tổng hợp — App Khiếu nại 3T ("Tiếp nhận phản ánh")

> Đặc tả yêu cầu **đã chốt** (theo code tới 17/11/2026 + quyết định 28/10/2026 trong `BAO-CAO-KE-HOACH-TON-VI-PHAM-DOI-MAY.md`).
> Logic chi tiết: `TONG_HOP_LOGIC.md`.

## 1. Mục tiêu

Mọi phản ánh / khiếu nại của khách được ghi nhận 1 chỗ, có người phụ trách, giải trình đúng hạn, đánh giá lỗi rõ ràng (nhà sản xuất,
lắp đặt, thái độ KTV, quy trình) và được quản lý chốt; số liệu báo cáo phản ánh đúng tốc độ xử lý và tồn đọng.

## 2. Người dùng

NV Sale, Tổng đài viên, CSKH, TN CSKH, QL, Admin, Viewer (quyền ở `TONG_HOP_LOGIC.md` §2). Đăng nhập Google, Admin duyệt tài khoản.

## 3. Màn hình

| Màn | Yêu cầu chính |
|---|---|
| Trang chủ | Số ca theo trạng thái, việc của tôi |
| Phản ánh (danh sách) | Menu cột 2 chỉ góc nhìn hay dùng (Tất cả, Ca của tôi, trạng thái tồn kèm số, Đã kết thúc, Hủy); góc nhìn "Cần chú ý" là tab trên thanh trên kèm số; mọi bộ lọc (nguồn, loại khách, trạng thái, mức độ, nhóm, địa bàn, lỗi, CRM, người tạo…) trong tấm ≡ Bộ lọc, chọn nhiều; tên bảng + số dòng + ☆ Bộ lọc / Cột / Excel trên thanh trên; chip đang lọc chỉ hiện khi có lọc; bảng kéo đổi độ rộng cột (lưu trên máy), mỗi dòng gọn 1 dòng; icon theo loại lỗi; thanh việc ghim đáy (Tạo phản ánh / Đóng ca hàng loạt) |
| Tạo phản ánh | Chọn **Tạo nhanh** bằng 1 trong 4 cách **ảnh hóa đơn / biên bản có ID ca · mã P · ID Lada · ID truy xuất** (khối nhận diện ở đầu form: loại + mã + ảnh; đã có ảnh thì mã không bắt buộc) (chọn loại mã + 1 mã + Phân loại vấn đề — mặc định Direct sale, chọn lại được, nhớ lựa chọn gần nhất của người tạo — + mô tả + ≤ 10 ảnh / ≤ 3 video, còn lại tự điền) hoặc **Tạo đầy đủ** (tra ID CRM / ID Lada / ID truy xuất / mã P để điền sẵn; nhớ Nguồn chọn gần nhất; đính kèm ảnh / video) |
| Chi tiết phản ánh | Trang trong cột nội dung (‹ quay lại, ‹ › chuyển ca), dải luồng 6 mốc C1–C6 có ngày/người/hạn (bấm mốc lọc tiến trình), thanh việc ghim đáy theo bước hiện tại: thông tin ca + CRM, tiến trình / giải trình, đánh giá 4 lỗi + kết luận, đánh giá QL, đính kèm, lịch sử; nút theo vai trò (Tiếp nhận, Đóng ca, Chốt, Hủy, Mở lại, Đồng bộ CRM) |
| Báo cáo | Tổng quan tháng, Vận hành hằng ngày, Tốc độ xử lý, SLA, trùng lặp, chốt lỗi; bấm số → danh sách ca. Lọc theo nhân viên xử lý (chọn nhiều, cùng dòng thanh trên) + bảng hiệu suất từng nhân viên, dòng cộng khớp thẻ số, xuất Excel; Người tiếp nhận chọn nhiều; link giữ bộ lọc (MAY-00996) |
| Cấu hình | Danh mục lựa chọn, kết nối Google Drive, App Nhiệm vụ eOffice (số ca đang chờ, Đẩy ngay), ngày nghỉ |
| Người dùng | Duyệt tài khoản, vai trò, "xem tất cả" cho NV Sale / Tổng đài viên, đồng bộ ETX |

## 4. Quy tắc nghiệp vụ

- Nhóm yêu cầu / Phân loại vấn đề có loại **KHIẾU NẠI CẤP CAO** cho mọi pháp nhân — dành cho bên tố giác, khiếu nại các ca có vi phạm nội bộ.
- Đóng ca / chốt khi đủ 4 lỗi + kết luận và đã phân loại vấn đề (không còn "Chờ đánh giá"); chốt cần đánh giá QL.
- Tạo nhanh phải có ít nhất 1 trong: mã (P / ID Lada / ID truy xuất) hoặc ảnh hóa đơn / biên bản. Ca chỉ có ảnh lưu không mã, CSKH tiếp nhận đọc ảnh và bổ sung.
- Ca tạo nhanh bằng ID Lada / ID truy xuất không tìm thấy dữ liệu vẫn lưu (cảnh báo lúc tạo, CSKH bổ sung thông tin khách sau).
- Ca tạo nhanh: mã P sai vẫn lưu, cảnh báo hiện liên tục tới khi đồng bộ mã P thành công; CSKH tiếp nhận phải phân loại lại Nhóm / Vấn đề đầu vào.
- Giải trình lý do chậm mỗi 24 giờ; quá hạn khoá thao tác tới khi giải trình (dòng giải trình quá hạn bắt buộc có lý do + nội dung).
- Mốc 48 giờ của lỗi vi phạm tính bỏ Chủ nhật + ngày lễ (không theo khung giờ trong ngày).
- Lỗi vi phạm (giai đoạn sau): L1a quá 48h chưa xử lý, L1b quá 48h chưa xử lý tiếp (lặp mỗi 48h), L2 chậm đóng ca sau khi CRM / Lada đóng.

- Ca chờ xử lý phải hiện thành việc của đúng người trên App Nhiệm vụ eOffice (tiếp nhận: CSKH; xử lý / giải trình: người phụ trách; đóng ca: TN CSKH hoặc QL; chốt: QL),
  tự mất khi xong; bấm việc mở đúng ca; không gửi tên / SĐT khách (3TNV-2601315).

## 5. Yêu cầu chung

- Đa ngôn ngữ VI / EN / ID; mọi thời gian giờ Việt Nam.
- Mọi bảng dữ liệu: lọc + sắp xếp theo từng cột, ẩn/hiện cột, xuất Excel đủ cột; điện thoại hiện dạng thẻ (v1.093: mọi bảng danh sách — Phản ánh, Báo cáo, Người dùng, Cấu hình; bảng tổng hợp có dòng nhóm giữ dạng pivot). Hộp xác nhận / sửa người dùng / hết phiên là tấm trượt bên phải (điện thoại: từ dưới lên), không dùng hộp thoại trình duyệt (v1.095). Trang chủ (v1.094): hero + chọn nguồn + 10 KPI + Việc của tôi + nhóm vấn đề + Đang xử lý; thanh việc đáy gợi ý ca cũ nhất cần xử lý. Phản ánh có dải Mốc tồn M1 (<1 ngày) … M9 (>30 ngày) trên bảng, bấm để lọc (v1.096). Menu Phản ánh có các góc nhìn: Chờ tiếp nhận, Đang xử lý, Chờ chốt, Tất cả tồn, Quá hạn giải trình, Chờ TN CSKH, Chờ đồng bộ CRM, ID CRM sai, Mã P chưa lấy dữ liệu, Chờ đánh giá phân loại, Cắm cờ, VIP > 6h, Ca của tôi, Đã kết thúc, Hủy, Tất cả.
- Giao diện kiểu Apple, khung 3 cột (nav tím thương hiệu · menu phụ · nội dung); điện thoại 1 cột, popup thành tấm trượt từ đáy, không tràn ngang.
- Dữ liệu CRM / Lada tự đồng bộ theo giờ cho ca tồn (không phụ thuộc người bấm).
- Báo cáo đọc khối lượng lớn phải có index phù hợp (lịch sử ca hàng triệu dòng).

## Bổ sung 25/12/2026 — Tự động hoá (TDH-048)

- Admin đổi chế độ Tắt / Chạy thử / Bật từng quy tắc (bắt buộc lý do), chọn CSKH đang nhận ca. Admin và QL xem nhật ký 7 ngày.
- CSKH có nút "Xử lý xong" khi quy tắc đang Bật; hộp xác nhận liệt kê 5 mục đánh giá sẽ ghi.
- Ca không lỗi chờ chốt hiện giờ máy sẽ tự chốt (2 ngày làm việc). QL có nút "Mở lại ca" với ca máy chốt trong 7 ngày làm việc.
