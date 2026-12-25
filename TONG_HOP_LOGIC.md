# Tổng hợp logic — App Khiếu nại 3T ("Tiếp nhận phản ánh", Worker `tiepnhan`)

> Mô tả logic **đang chạy thật** (theo code tới 17/11/2026). Kế hoạch các giai đoạn tiếp theo: `BAO-CAO-KE-HOACH-TON-VI-PHAM-DOI-MAY.md`.
> Logic đổi thì sửa đè đúng mục; lịch sử ở `nhat_ky_lam_viec.md`. Không ghi tài khoản, mật khẩu, khoá.

## 1. Hệ thống là gì

- Ghi nhận và xử lý **phản ánh / khiếu nại của khách hàng** (nguồn CRM 3T, Lada NSKX, PLP) tới khi chốt kết luận lỗi.
- 1 Worker (Hono) + D1 + giao diện React (VI / EN / ID). Google OAuth, tài khoản mới chờ Admin duyệt. Ảnh / video đính kèm lưu Google Drive.

## 2. Vai trò

| Vai trò | Quyền chính |
|---|---|
| NV Sale, Tổng đài viên | Tạo phản ánh, theo dõi ca mình tạo (Admin bật "xem tất cả" thì xem — chỉ đọc — mọi ca) |
| CSKH | Tạo, tiếp nhận, cập nhật tiến trình / giải trình, đánh giá lỗi, hủy ca |
| TN CSKH | Như CSKH + **Đóng ca** (gửi QL chốt) |
| QL | Như TN CSKH + **Chốt kết thúc** (cả chốt thẳng, chốt hàng loạt ≤ 100 ca) |
| Admin | Toàn quyền, mở lại ca đã kết thúc (QL chỉ mở lại ca do máy chốt — mục 3b) |
| Viewer | Chỉ xem + báo cáo |

Mỗi người chọn công ty mặc định (Lada / CRM / PLP) → nguồn mặc định khi tạo và lọc.

## 3. Luồng trạng thái ca

`Cho tiep nhan` → (CSKH tiếp nhận, thành người phụ trách) → `Dang xu ly` → (TN CSKH "Đóng ca") → `Cho chot ket thuc` →
(QL chốt + đánh giá QL) → `Da ket thuc`. `Huy` từ các bước mở. Admin mở lại ca đã kết thúc.

- **Đóng ca / chốt** bắt buộc đã đánh giá đủ 4 lỗi (nhà sản xuất, lắp đặt, thái độ KTV, quy trình NSKX) + kết luận khiếu nại
  (`CAN_DANH_GIA_DAY_DU`); nút "Xác nhận không lỗi" đặt cả 5 mục = Không. Chốt cần "Đánh giá QL" (mặc định "Đã hoàn thành" khi chốt hàng loạt).
- QL / Admin được chốt thẳng từ `Dang xu ly`. Chốt ghi giờ xử lý hệ thống (từ tiếp nhận tới kết thúc).
- **Giải trình lý do chậm mỗi 24 giờ**: tính từ lần giải trình gần nhất (chưa có thì từ lúc tiếp nhận); quá hạn thì ca bị khoá sửa /
  đóng / chốt (`QUA_HAN_GIAI_TRINH`) tới khi thêm dòng tiến trình có lý do + nội dung giải trình.
- Mọi thay đổi trường / trạng thái ghi `khieu_nai_lich_su`.

## 3b. Máy làm việc chuẩn (TDH-048) — Cài đặt › Tự động hoá, mặc định TẮT

- 3 nấc Tắt · Chạy thử (chỉ ghi `tu_dong_hoa_log`) · Bật. Người ghi `may-tu-lam@khieunai.internal`.
- **Tự chia ca**: ca "Chờ tiếp nhận" trong giờ làm việc → CSKH đang có ít ca mở nhất (Admin bỏ tick người nghỉ); ca ngoài giờ chia khi cron đầu giờ làm việc. Lịch sử ghi `tu_dong_giao`;
  mốc `tiep_nhan` (báo cáo, App Mục tiêu) chỉ ghi khi CSKH thao tác lần đầu.
- **Xử lý xong** (CSKH / TN CSKH / QL / Admin): mục chưa đánh giá = Không. Ca sang "Chờ chốt". Vẫn chặn khi quá hạn giải trình 24 giờ hoặc chưa phân loại vấn đề.
- **Tự chốt ca không lỗi** (chủ hệ thống chốt 25/12/2026): ca "Chờ chốt" không lỗi, không VIP, không phải Khiếu nại cấp cao, quá **2 ngày làm việc** kể từ lúc CSKH xong mà QL chưa chốt → máy chốt
  (`danh_gia_ql` = Đã hoàn thành, `ql_nguoi_danh_gia` = máy), gửi kết quả sang DVBH. Áp dụng cả ca TN CSKH bấm Đóng ca và ca đang chờ từ trước khi bật. QL chốt sớm lúc nào cũng được.
  Ngày làm việc = bỏ Chủ nhật + ngày nghỉ khai ở Cài đặt, thứ Bảy tính đủ ngày. Mốc hẹn ở `khieu_nai.cho_may_chot`; trong lúc chờ không tính quá hạn giải trình 24 giờ, không đẩy việc "Chốt" sang App Nhiệm vụ. Tắt quy tắc → xoá hẹn.
- **Mở lại**: QL mở lại ca do máy chốt trong **7 ngày làm việc** (bắt buộc lý do, lý do ghi thành 1 dòng giải trình nên có 24 giờ để sửa và chốt lại). Ca đã mở lại thì máy không chốt nữa. Admin mở mọi ca như cũ.
  5% ca máy chốt đánh dấu mẫu để QL xem lại.

## 4. Tra cứu & nhận diện ca

- Tạo ca: tra theo **ID CRM** (gọi DVBH qua Service Binding, lấy thông tin ca + lịch sử giải trình), **ID Lada** (API Ecolada),
  **ID truy xuất** (chỉ tra nội bộ — hệ ngoài không nhận mã này).
  Gõ **mã phiếu bán hàng** (`P…`) vào ô ID Lada → đổi sang ID Lada thật qua API `traIdEcodeal` của app Gọi phiếu (`lib/maPhieuClient.ts`) rồi tra như ID Lada. Điền sẵn thông tin khách, cảnh báo ca gần đây cùng khách.
- **Tạo nhanh bằng ảnh hóa đơn / mã P / ID Lada / ID truy xuất** (v1.089, mở rộng v1.106, v1.108): bấm "Tạo phản ánh" → chọn *Tạo nhanh* hoặc *Tạo đầy đủ* (form cũ).
  **Nhận diện ca — 1 trong 4 cách (v1.108):** khối đầu form gồm nút chọn 📷 Ảnh · Mã P · ID Lada · ID truy xuất + ô mã + ô **ảnh** (ảnh nằm ngay dưới ô mã).
  Cách *Ảnh*: không có ô mã, bắt buộc ≥ 1 ảnh hóa đơn / biên bản có ID ca. Cách còn lại: đã có ảnh thì mã không bắt buộc. Không có mã + không có ảnh → nút Tạo khoá.
  Không có mã → gửi `loai_ma = "anh"`: ca không có mã / thông tin khách (không cảnh báo), ảnh tải lên ngay sau khi tạo; CSKH tiếp nhận đọc ảnh, bổ sung mã + khách.
  Chưa có đọc ảnh tự động (OCR) — kiểm 18/12/2026: ảnh đính kèm gần đây hầu hết là ảnh máy / nhà / tin nhắn, phiếu giấy chỉ có mã yêu cầu viết tay.
  Tạo nhanh: chọn **Tạo bằng** (nút chọn Mã P · ID Lada · ID truy xuất, nhớ lựa chọn gần nhất trên máy) + nhập 1 mã + **Phân loại vấn đề**
  (= Nhóm yêu cầu, mặc định `Direct sale`, chọn lại được trong danh mục; lần sau tự điền lựa chọn gần nhất của người tạo — lưu `localStorage`
  theo email) + mô tả + ảnh (≤ 10) / video (≤ 3) — `POST /api/khieu-nai/tao-nhanh` body `loai_ma` (`p` | `lada` | `truy_van` | `anh`, thiếu = `p`, vẫn nhận
  `ma_phieu` kiểu cũ) + `ma` + `nhom_yeu_cau` (ngoài danh mục → 400 `NHOM_YEU_CAU_KHONG_HOP_LE`).
  **ID Lada:** ghi `id_lada`, tra phản ánh cũ + Ecolada như form đầy đủ. **ID truy xuất:** ghi `id_truy_van`; chỉ có dữ liệu nội bộ (Ecolada không
  tra theo ID truy xuất) — nếu phản ánh cũ cùng ID truy xuất có ID Lada thì ghi luôn ID Lada đó và tra tiếp Ecolada (`GET /tra-cuu?id_truy_van=`
  cũng trả thêm `idLada` + dữ liệu Ecolada theo cách này). Không tìm thấy → vẫn lưu, báo `KHONG_THAY_LADA` / `KHONG_THAY_TRUY_VAN` (không có
  cảnh báo đồng bộ lại như mã P). Tự điền: Nguồn NSKX (`Lada`), Người báo = người tạo,
  Nhóm vấn đề + Vấn đề đầu vào `Chờ đánh giá`, Mức độ Trung bình; với mã P: khách / địa chỉ / sản phẩm theo mã P → ID Lada
  → Ecolada (sản phẩm tách từ "Ghi chú lắp đặt" khi cột Model trống, khớp danh mục Model). Mã P sai / chưa lên Lada / lỗi kết nối **vẫn lưu**,
  cột `ma_phieu_tra_cuu` ≠ `OK` → cảnh báo đỏ ở chi tiết + nhãn ở danh sách tới khi bấm "Đồng bộ mã P" (`POST /:id/dong-bo-ma-phieu`, sửa được
  mã) lấy được dữ liệu; đồng bộ chỉ điền ô đang trống. Còn `Chờ đánh giá` → không Đóng ca / Chốt / chốt hàng loạt (`CAN_PHAN_LOAI_VAN_DE`).
- Phân loại KH Thường / VIP / VIP > 6H; nhóm yêu cầu, vấn đề đầu vào theo danh mục `settings_option`.
- Danh mục **Nhóm yêu cầu** (= Phân loại vấn đề) dùng chung cho mọi pháp nhân / nguồn (Lada, CRM, PLP), gồm loại **KHIẾU NẠI CẤP CAO** (v1.107,
  migration 0027) dành cho bên tố giác / khiếu nại các ca có vi phạm nội bộ — chọn được ở Tạo nhanh, Tạo đầy đủ, sửa chi tiết, lọc danh sách và báo cáo
  như mọi nhóm khác (đã chốt: quyền xem / luồng xử lý như mọi ca, không giới hạn riêng).
- Báo cáo "trùng lặp" phát hiện ca lặp của cùng khách / sản phẩm.

## 5. Đồng bộ & nền tảng lỗi vi phạm (giai đoạn 1 — đã chạy)

- Lịch ngày nghỉ (Chủ nhật + lễ Việt Nam) và cách tính **48 giờ bỏ CN / lễ** (`lib/gioTinh.ts`).
- Cron mỗi giờ (`15 0-15,23 * * *` UTC): đồng bộ CRM cho tối đa 35 ca tồn / lần (bỏ ca vừa đồng bộ trong 50 phút) + mốc chốt đơn
  "ID Lada phát sinh" cho ca đang mở. Có nút "đồng bộ các ca tồn" bấm tay.
- Quy tắc lỗi đã chốt (L1a quá 48h chưa xử lý, L1b quá 48h chưa xử lý tiếp, L2 chậm đóng ca sau khi CRM / Lada đóng) — **chưa sinh lỗi**,
  đang ở kế hoạch giai đoạn sau (xem file báo cáo kế hoạch).

## 6. Báo cáo

3 tab: Tổng quan tháng · Vận hành hằng ngày · Tốc độ xử lý; thêm báo cáo SLA, chốt lỗi, theo người dùng, theo người tiếp nhận, theo
ngày (dùng ảnh chụp tồn đọng hằng ngày). Bấm số liệu → xem danh sách ca tương ứng. Lọc theo tỉnh / huyện / nhóm yêu cầu / loại lỗi đã chốt.

**Lọc theo nhân viên xử lý (v1.110, MAY-00996):** nhân viên xử lý = **người phụ trách hiện tại** của ca (`nguoi_phu_trach`); ca giao lại tính hết cho người đang phụ trách.
- Ô 👤 *Nhân viên xử lý* (chọn nhiều, nối `|`, `__rong__` = ca chưa có người xử lý) trên thanh trên, dùng chung cho tab Tổng quan tháng và Tốc độ xử lý; tham số `nguoi_phu_trach`
  áp cho `/bao-cao/sla`, `/chot-loi`, `/trung-lap`, `/toc-do-xu-ly` và danh sách ca khi bấm số. Tái phát: vẫn gộp nhóm trên mọi ca, chỉ giữ nhóm có ≥ 1 ca của người được chọn.
- Bảng **Hiệu suất theo nhân viên xử lý** (`/bao-cao/theo-nhan-vien`): ca phát sinh, đã kết thúc, đang tồn, TB ngày, HT 48h, tỷ lệ lỗi, quá hạn giải trình. Mỗi cột cùng phạm vi + công thức
  với thẻ số nên dòng Cộng = thẻ số (tỷ lệ lỗi khi không chọn tháng = 12 tháng gần nhất, như thẻ số).
- Vận hành hằng ngày: ô Người tiếp nhận (`cskh_tiep_nhan`) chọn nhiều. Quyền xem như Báo cáo hiện có (CSKH xem được số của mọi người).
- Bộ lọc ghi lên địa chỉ trang (`/?bao-cao=tong-quan&thang=&nguon=&nhom=&nv=` · `toc-do&nv=` · `van-hanh&tn=`) để gửi link; giữ được qua đăng nhập (`lib/linkCa.ts`).

## 7. Lịch chạy tự động

| Lịch (UTC) | Việc |
|---|---|
| `15 0-15,23 * * *` | Đồng bộ CRM + Lada phát sinh cho ca tồn, rồi gửi toàn bộ việc đang chờ lên App Nhiệm vụ eOffice |
| `0 20 * * *` (03:00 VN) | Đồng bộ ETX nhân sự + chụp tồn đọng hằng ngày cho báo cáo |

## 8. Kết nối hệ khác

- **Gửi khiếu nại sang DVBH (v1.099, 05/12/2026):** sau MỌI thao tác ghi thành công trên khiếu nại (tạo, tạo nhanh, sửa, tiếp nhận, đóng, chốt, đóng hàng loạt,
  mở lại, huỷ, đồng bộ CRM, tiến trình, đính kèm…) middleware ở `routes/khieuNai.ts` bắn trạng thái + kết quả hiện tại (`lib/dvbhKhieuNai.ts` `COT_GUI_DVBH`,
  không gửi tên / SĐT khách) sang `POST <DVBH>/api/partner/khieu-nai` qua Service Binding `DVBH_SERVICE` + khoá `DVBH_PARTNER_API_KEY`. Chạy nền, lỗi chỉ
  ghi log — không ảnh hưởng thao tác. DVBH dùng để tính "Tỷ lệ khiếu nại xong trong 48h" và hiện khối Khiếu nại trong chi tiết ca.
- **API chỉ đọc cho DVBH:** `GET /api/ngoai/khieu-nai?id_crm=` | `?thang=YYYY-MM` (`routes/ngoai.ts`), header `X-API-Key` so khớp thời gian hằng số với
  secret `DVBH_DOC_API_KEY` (tạo bằng `dat-khoa tiepnhan DVBH_DOC_API_KEY`, kho `etx87-khoa`). Theo tháng = tiếp nhận / kết thúc / huỷ trong tháng +
  (tháng hiện tại) ca còn mở, tối đa 5.000 dòng. Không cần đăng nhập.

DVBH (tra ca CRM, Service Binding `DVBH_SERVICE`) · Ecolada (tra ID Lada) · App Gọi phiếu bán hàng (`traIdEcodeal`, mã P → ID Lada, secret `TRA_ID_ECODEAL_KEY`) · ETX nhân sự · Google Drive · Web Push (chuông thông báo theo vai trò).

- **Cổng trả số cho App Mục tiêu (v1.100, 06/12/2026; v1.101 thêm khoá đúng mẫu `tinh_luc`, `giao_viec_30p`, `svip_khao_sat`; v1.102 giao việc 30 phút tính theo GIỜ LÀM VIỆC — T2–T6 8–12h + 13–17h, T7 8–12h, CN nghỉ; v1.104 tháng chưa chốt tự chốt khi gọi; v1.105 thêm `GET /api/partner/muc-tieu/khieu-nai` = full danh sách phản ánh (mọi cột như tải dữ liệu) lọc theo khoảng ngày tiếp nhận / kết thúc / huỷ / cập nhật hoặc trạng thái, chia trang ≤ 1.000, cùng khoá):** `GET /api/partner/muc-tieu/phan-anh?tu=&den=` (`routes/mucTieu.ts`), khoá `MUC_TIEU_API_KEY`
  (cùng khoá "App Mục tiêu" bên DVBH). Trả `hoan_thanh_48h` (theo ngày kết thúc: 'Da ket thuc', ≤ 2 ngày giờ lịch — như nhãn "Tỷ lệ hoàn thành 48h"),
  `giao_viec_30_phut` (theo ngày tạo, không huỷ: lần "tiep_nhan" đầu tiên trong lịch sử ≤ 30 phút; không có mốc = không đạt), `svip_duoc_khao_sat` = null.
  Chốt 0h VN (giờ 17 UTC thêm vào trigger "0 17,20 * * *") vào `mt_phan_anh_ngay` (migration 0026), tính lại cả tháng.

- **App Nhiệm vụ eOffice (v1.109, 24/12/2026, mã 3TNV-2601315 / TDH-061):** ca đang chờ ai xử lý thì hiện thành việc của người đó (tab Liên kết).
  `lib/congNhiemVu.ts` → cổng `taskFeedNhan`, mã app `cskh-khieu-nai`, secret `TASK_FEED_KEY` (đặt bằng `dat-khoa tiepnhan TASK_FEED_KEY`, bản gốc kho `etx87-khoa`; chưa đặt → không gửi). Mỗi ca chỉ có 1 việc, id = `<mã ca>:<bước>`:

  | Bước | Khi nào | Ai nhận | Gấp (đỏ) |
  |---|---|---|---|
  | `TN` Tiếp nhận | Chờ tiếp nhận | Mọi CSKH đang hoạt động | Quá 24h hoặc khách VIP |
  | `XL` Xử lý ca / Giải trình quá hạn | Đang xử lý | Người phụ trách; ca chưa có người phụ trách (hoặc bị khoá) → TN CSKH, không có thì QL | Quá hạn giải trình 24h |
  | `DC` Đóng ca | Đang xử lý, đủ 4 lỗi + kết luận, không quá hạn giải trình | TN CSKH; không ai giữ vai này → QL | Không |
  | `CC` Chốt kết thúc | Chờ chốt kết thúc | QL; không có → Admin | Quá hạn giải trình |

  Hạn = hạn giải trình kế tiếp. Gửi 2 đường: ngay sau mỗi thao tác ghi trên ca (chạy nền, lỗi không ảnh hưởng thao tác; đính kèm không gửi; trên 5 ca thì gửi toàn bộ)
  và gửi lại toàn bộ mỗi giờ 6h–22h sau khi đồng bộ CRM. Đã kết thúc / hủy → gỡ việc. Không gửi tên / SĐT khách.
  Cấu hình › thẻ **App Nhiệm vụ eOffice** (Admin): xem số ca, bấm **Đẩy ngay** (`GET /api/settings/app-nhiem-vu`, `POST …/day`).
  Link việc `/?ca=<mã ca>` mở thẳng chi tiết ca, giữ được qua bước đăng nhập (`frontend/src/lib/linkCa.ts`).

## 9. Tài liệu liên quan

`huong-dan/index.html` (hướng dẫn sử dụng theo vai trò; app mở tại `/huong-dan/` qua nút Hướng dẫn, chép vào dist lúc build, chỉ nhân viên đã đăng nhập xem được — `routes/huongDan.ts`; đổi màn hình / quy tắc thì sửa `huong-dan/noi_dung/`, chụp lại bằng `huong-dan/cong-cu/`), `SRS_tong_hop.md`, `nhat_ky_lam_viec.md`, `DESIGN_SYSTEM.md`, `KE-HOACH-SUA-UX.md`, `BAO-CAO-KE-HOACH-TON-VI-PHAM-DOI-MAY.md`.

## Cửa sổ thông tin eOffice (popup Giám đốc)

`GET /api/cua-so` (không cần đăng nhập) → Worker gọi `csApi` eOffice bằng secret `CUA_SO_KHOA`, đệm 60 giây, kèm tranh SVG. Frontend `CuaSoThongTin` hiện mỗi lần mở app (và khi quay lại sau ≥ 10 phút ẩn), nút "Vào app" khoá theo `khoaNutGiay`. Lỗi / chậm / chưa có khoá → không hiện, vào app bình thường. Cùng 1 bộ mã ở mọi app hệ DVBH (bản gốc ở linh-kien-app).

## Giao diện (v1.090 — khung Apple 3 cột)

Khung `layout/AppShell.tsx` (kit `khung-giao-dien-3t`, CSS `gd/demo.css` màu tím + `gd/app.css`): cột 1 module, cột 2 menu phụ do module đăng ký (`useMenuPhu`), thanh trên (`useThanhTren`: tiêu đề, tab, ô tìm, ≡ Bộ lọc), thanh việc ghim đáy (`ThanhViec`). Điều hướng vẫn theo state module (`khieunai_active_module`), không router. Ô tìm trên thanh trên + Enter → danh sách Phản ánh lọc `q`. Bộ lọc danh sách vẫn lưu `khieunai_list_filter`. Menu phụ Phản ánh (v1.098) chỉ giữ góc nhìn hay dùng: Tất cả phản ánh · Ca của tôi · ĐANG TỒN (4) · ĐÃ ĐÓNG (Đã kết thúc, Hủy). Các góc nhìn "Cần chú ý" là tab trên thanh trên (chỉ hiện tab có ca + tab đang chọn; tab "Danh sách" = bỏ góc nhìn cần chú ý, giữ góc nhìn menu). Nguồn / Loại khách và mọi bộ lọc theo danh sách nằm trong ≡ Bộ lọc, chọn nhiều (giá trị nối "|", backend `IN`, HOẶC trong 1 ô · VÀ giữa các ô). Bảng chính đưa tên + số dòng + ☆ Bộ lọc / Cột / Excel lên ô `#tb-tren` của thanh trên (trang có tab: dải thứ 2). Nút tạo phản ánh chỉ ở thanh việc đáy.

**Danh sách Phản ánh (v1.092):** bảng `BangDemo` (gd/Bang.tsx) lọc/sắp xếp theo cột trên các ca đã tải (server tối đa 500 ca/trang, `pageSize` cap 500); bộ lọc server (menu cột 2, ≡ Bộ lọc, ô tìm Enter) vẫn chạy trước. Menu cột 2 = góc nhìn (`VIEW0`: trangThai / chuaDongBo / choTnCskh / quaHanGiaiTrinh / caCuaToi); `/khieu-nai/stats?nguon=` để số khớp nguồn. v1.093: góc nhìn `goc` (map / cdg / co, chỉ ca tồn) — điều kiện SQL dùng chung `GOC_SQL` cho danh sách và thống kê. Bảng Người dùng / Cấu hình / Báo cáo (theo ngày, theo người TN, danh sách ca) cũng dùng BangDemo. v1.094 Trang chủ: "Việc của tôi" theo vai trò (QL: chờ chốt; TN CSKH: đang xử lý đủ đánh giá; CSKH/Admin: chờ tiếp nhận; khác: ca mình phụ trách còn tồn) — vừa là bảng trên Trang chủ vừa là trang riêng ở menu cột 2; bảng Đang xử lý lọc theo nguồn đang chọn. v1.096: dải Mốc tồn = `dem_moc=1` trên cùng bộ lọc danh sách (bỏ `moc_ton`), mốc theo `MOC_TON` + `SO_NGAY_TON_SQL`; góc nhìn `vip` = ca tồn có phan_loai_kh chứa "vip" và > 6 giờ từ tiếp nhận. v1.095: mọi xác nhận dùng `useHoiXacNhan()` (tấm trượt, z 70 — nằm trên Modal z 50), không còn hộp thoại trình duyệt.

**Chi tiết phản ánh (v1.091):** trang trong cột 3 (không popup). Module mở chi tiết thì ẩn nội dung danh sách (giữ state) và gọi `useThanhTren(cfg, deps, !detailId)` để nhường thanh trên. Dải luồng 6 mốc C1–C6; mỗi sự kiện lịch sử gắn mốc qua `mocCuaLichSu` (tao_moi→C1, tiep_nhan/phu_trach→C2, ghi chú/cập nhật→C3, danh_gia_loi→C4, chuyển sang Chờ chốt→C5, danh_gia_ql/chốt/hủy/mở lại→C6); bấm mốc lọc tiến trình. Thanh việc chọn nút chính theo trạng thái + quyền (cùng điều kiện quyền như trước, logic ở `useHanhDong`).
