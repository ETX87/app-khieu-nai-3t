# Nhật ký làm việc — App Khiếu nại 3T

> Mỗi đợt làm việc 1 mục, **mới nhất ở trên**: ngày, phiên bản, yêu cầu, đã làm gì, kiểm thử gì, việc còn dở. Chỉ ghi thêm, không xoá mục cũ.
> Không ghi tài khoản, mật khẩu, khoá hay mô tả lỗ hổng bảo mật vào file này (repo có thể công khai).

## 25/12/2026 (lần 4) — TDH-048 · 3TNV-2601274: Gộp nhánh chính v1.112 vào nhánh `tdh-048` (CHƯA lên bản thật)

**Yêu cầu nguyên văn:** "Làm việc 1 và 2 — Gộp nhánh chính Khiếu nại, thêm nút Báo lệch SL cho Kho; không deploy"
**Đã làm:** gộp 4 commit (v1.111 nút Hướng dẫn, v1.112 hướng dẫn chỉ cho người đăng nhập). Chỉ xung đột ở nhật ký, giữ cả hai bên. Migration 0028 không trùng số.
**Kiểm thử:** `scripts/kiem-tra-tdh048.mjs` 39/39; typecheck, build.

## 25/12/2026 (lần 3) — TDH-048 · 3TNV-2601274: Xem cỡ điện thoại, sửa lỗi hiển thị (nhánh `tdh-048`, CHƯA lên bản thật)

**Yêu cầu nguyên văn:** "Xem cỡ điện thoại — Xem cả 4 app và màn chốt ca Khiếu nại, sửa lỗi hiển thị, không deploy"
**Đã xem (375px và 1280px, dữ liệu giả):** Xử lý xong, chờ chốt, máy đã chốt, QL mở lại, Cài đặt › Tự động hoá.
**Đã sửa:** giờ máy chốt trên thanh đáy bị cắt mất → câu ngắn hơn, được xuống 2 dòng; nút chế độ đang chọn bị mờ như đang khoá; ngày giờ kiểu Việt Nam; ô "Căn cứ" dùng hết bề ngang thẻ.
**Kiểm thử:** `scripts/kiem-tra-tdh048.mjs` 39/39; typecheck, build.

## 25/12/2026 (lần 2) — TDH-048 · 3TNV-2601274: Máy chốt ca không lỗi sau 2 ngày làm việc, QL mở lại trong 7 ngày (nhánh `tdh-048`, CHƯA lên bản thật)

**Yêu cầu nguyên văn:** "Auto chốt các trường hợp không lỗi sau 2 ngày làm việc. QL vẫn có thể mở ra chốt lại trong 7 ngày làm việc."
**Đã làm:** bỏ cách "CSKH bấm Xử lý xong là kết thúc luôn"; thêm `tuChot` (cron mỗi giờ), cột `cho_may_chot` (migration 0028), quyền QL mở lại ca máy chốt, dòng báo giờ máy chốt ở chi tiết ca.
**Phát hiện:** ca chờ chốt vẫn bị tính quá hạn giải trình 24 giờ → chờ 2 ngày sẽ quá hạn oan (sai cả bảng hiệu suất nhân viên) → ca đang chờ máy không tính quá hạn.
**Kiểm thử:** `node scripts/kiem-tra-tdh048.mjs` đạt 39/39; typecheck, build. Chưa xem lại trên trình duyệt sau lần sửa này.
**Khi lên bản thật:** như mục trước; khi bật, ca không lỗi đang chờ quá 2 ngày làm việc sẽ được chốt ngay lượt đầu → xem danh sách ở Chạy thử trước.

## 25/12/2026 — TDH-048 · 3TNV-2601274: Máy chia ca, CSKH "Xử lý xong" kết thúc ca không lỗi (nhánh `tdh-048`, CHƯA lên bản thật)

**Yêu cầu:** BRD "Giảm 50% bước" (kế hoạch tự động hoá), chủ hệ thống xác nhận dự án đã duyệt, dừng trước khi đưa lên bản thật.
**Đã làm:** migration 0028; `lib/tuDongHoa.ts`, `routes/tuDongHoa.ts`; `POST /khieu-nai/:id/xu-ly-xong`; nút "Xử lý xong"; thẻ Tự động hoá ở Cài đặt. Hai quy tắc mặc định TẮT.
**Quyết định:** chỉ số "giao việc 30 phút" tính từ lúc CSKH thao tác lần đầu trên ca máy giao, không tính lúc máy chia. Khiếu nại cấp cao luôn qua QL (bổ sung ngoài BRD vì có thể liên quan vi phạm nội bộ).
**Kiểm thử:** `node scripts/kiem-tra-tdh048.mjs` đạt 20/20 (SQLite trong bộ nhớ); typecheck, build. Đã chạy app trên máy với dữ liệu giả: bấm "Xử lý xong" → ca kết thúc, thẻ Tự động hoá hiện đúng; chưa xem ở cỡ điện thoại.
**Khi lên bản thật:** tăng `APP_VERSION`, chạy migration 0028, để Chạy thử trước.

## 25/12/2026 — v1.112 (không cần mã Mây: không đổi luồng, quy trình): Hướng dẫn chỉ nhân viên đăng nhập mới xem được

**Yêu cầu (nguyên văn):** "chỉ cho nhân viên đăng nhập xem được, tránh hao phí tài nguyên. khi commit luôn gửi note rõ trông tiêu đề commit (không cần mã mây vì không thay đổi luồng quy trình hay
cách làm việc) không để trống nếu dự án được xác định là không thay đổi luồng công việc".

**Đã làm:** `/huong-dan/*` đi qua Worker (`routes/huongDan.ts`): trang + PDF kiểm phiên và tài khoản, chưa đăng nhập / chờ duyệt / bị khoá → về trang đăng nhập; ảnh chỉ kiểm phiên, trình duyệt giữ 1 ngày;
trang và PDF không đổi thì không tải lại (304). Từ nay commit không có mã Mây phải ghi lý do ngay ở tiêu đề.

**5W1H:** *Who* — nhân viên có tài khoản đang hoạt động. *When* — mở hướng dẫn. *Where* — nút Hướng dẫn, `/huong-dan/`. *What* — người ngoài không xem được. *Why* — giữ quy trình nội bộ, đỡ tốn lượt gọi.
*How* — đăng nhập app rồi bấm Hướng dẫn như cũ.

**Kiểm thử (local):** khách lạ, tài khoản khoá, chờ duyệt → không xem được trang / PDF / ảnh; nhân viên xem bình thường trên máy tính + điện thoại; mở lại trả 304.

**Đã lên bản thật** 25/12/2026 · v1.112 · commit `edb3ab7` (Version ID ceba6d07). Mở khi chưa đăng nhập trên bản thật → về trang đăng nhập.

## 25/12/2026 — v1.111: Nút Hướng dẫn trong app

**Yêu cầu (nguyên văn):** "Có, gắn nút" (trả lời câu hỏi có gắn nút Hướng dẫn vào trong app không) · "không thay đổi luồng và quy trình, không cần mã, chỉ cần commit."

**Đã làm:** nút **Hướng dẫn** ở cột trái (máy tính), trong ⊞ Chuyển mục (điện thoại) và trong tấm Tài khoản; mở tài liệu đúng vai ở thẻ mới. `npm run build` chép `huong-dan/` (trang, PDF, ảnh) vào
`dist/huong-dan` (`frontend/scripts/chep-huong-dan.mjs`) nên app phục vụ tại `/huong-dan/`. Trang hướng dẫn thêm liên kết "Vai trò khác" và "Bản PDF". Không đổi máy chủ, dữ liệu, phân quyền.

**5W1H:** *Who* — mọi vai. *When* — khi quên cách làm. *Where* — như trên. *What* — mở hướng dẫn của vai mình. *Why* — không phải tìm lại tệp đã gửi. *How* — bấm Hướng dẫn → đọc, hoặc tải PDF.

**Kiểm thử (local):** 7 vai × máy tính + điện thoại mở đúng tài liệu, ảnh đủ; mục lục 6 vai; PDF tải được. Typecheck + build.

**Lưu ý:** trang `/huong-dan/` mở được không cần đăng nhập (chỉ có ảnh dữ liệu bịa, đã đặt noindex).

**Đã lên bản thật** 25/12/2026 · v1.111 · commit `0ad13c5` (Version ID a5b469b8), theo yêu cầu "Đưa lên luôn". Mở trang hướng dẫn trên bản thật: hiện đúng.

## 25/12/2026 — (tài liệu, không đổi mã) Hướng dẫn sử dụng theo vai trò

**Yêu cầu (nguyên văn):** "tài liệu hướng dẫn này chia ra làm các vai trò riêng để tạo, chi tiết mô tả theo luồng công việc thực tế của họ. rồi lần lượt chia mốc thời gian định kỳ commit và push
theo nguyên tắc đã lưu" · "chia ra để commit và push theo kỳ, không push liên tục (kiểm tra nguyên tắc)" · "hướng dẫn cần làm chi tiết có ảnh minh họa và tham khảo thêm (BRD)".

**Cách làm:** mỗi vai 1 trang `huong-dan/<vai>.html` + `.pdf`; trình bày theo mẫu BRD (ai · khi nào · ở đâu · kết quả → bấm gì theo thứ tự, ảnh từng bước → app ghi lại gì → app báo lỗi thì làm gì).
Ảnh chụp tự động từ app chạy local với dữ liệu bịa (`huong-dan/cong-cu/`: `du_lieu_mau.py` → `chup.py` → `dung.py`); app đổi giao diện thì chạy lại là có ảnh mới. Commit gộp theo 3 mốc.

- Mốc 1: NV Sale / Tổng đài viên, CSKH.
- Mốc 2: TN CSKH, QL.
- Mốc 3: Admin, Viewer, trang mục lục `huong-dan/index.html`.

**Kiểm:** kịch bản chụp bấm thật từng bước trên app local (tạo, tiếp nhận, giải trình, đánh giá, đóng, chốt, đóng hàng loạt) nên các bước đã chạy được; liên kết và ảnh không hỏng; trang không tràn ngang ở 1100 / 390px.
Mọi tên, SĐT, mã trong ảnh là dữ liệu bịa. Thay cho PDF / video tạo phản ánh cũ trong `demo/` (03/12, chưa đưa lên Git).

**Còn dở:** chưa gắn nút Hướng dẫn trong app; người dùng thật chưa đọc thử.

## 25/12/2026 — v1.110 · MAY-00996: Báo cáo lọc theo nhân viên xử lý + bảng hiệu suất từng nhân viên

**Yêu cầu (nguyên văn):** "MAY-00996 đã duyệt, làm theo đề xuất" (BRD `thiet-ke/MAY-00996-loc-nhan-vien-xu-ly.html`).

**Đã chốt:** nhân viên xử lý = người phụ trách hiện tại; ca giao lại tính hết cho người đang phụ trách; CSKH xem được số của đồng nghiệp như hiện nay; làm cả bộ lọc và bảng.

**Đã làm:**
- `routes/khieuNai.ts`: tham số `nguoi_phu_trach` (nhiều giá trị) cho SLA / chốt lỗi / trùng lặp / tốc độ / danh sách ca; `nguoi_tiep_nhan` nhiều giá trị; API mới `/bao-cao/theo-nhan-vien`. Không migration.
- `BaoCaoModule.tsx`: ô lọc cùng dòng thanh trên (điện thoại: đầu trang), bảng hiệu suất, link giữ bộ lọc. `ChonNhieu` thêm chế độ khung xổ nổi. Ô chọn tháng đổi sang danh sách 24 tháng cho gọn.
- Sửa kèm: biểu đồ nhỏ báo lỗi vẽ khi một mốc không có số liệu.

**5W1H:** *Who* — QL, TN CSKH, CSKH, Admin, Viewer (ai vào được Báo cáo). *When* — họp giao ban, đánh giá tháng, theo dõi tốc độ. *Where* — Báo cáo › Tổng quan tháng / Tốc độ xử lý › ô 👤;
bảng "Hiệu suất theo nhân viên xử lý" dưới thẻ số; Vận hành hằng ngày › ô Người tiếp nhận. *What* — mọi thẻ số, biểu đồ, danh sách ca tính theo người đã chọn; bảng so sánh từng người.
*Why* — trước chỉ có số chung, không biết ai chậm, ai tồn nhiều. *How* — bấm 👤 → tick 1 hoặc nhiều người (đổi ngay khi tick) → × để bỏ lọc; bấm tiêu đề cột để sắp xếp, bấm số để xem ca, ↓ Excel để tải.

**Kiểm thử (local, 1.500 ca giả lập):** không chọn ai → 45 báo cáo giống hệt bản v1.109 chạy song song; từng người / nhiều người / ca chưa có người × 2 tháng × 2 bộ lọc: bảng = thẻ số = số ca trong danh sách;
tổng các dòng = dòng Cộng; tốc độ cộng từng người = toàn hệ thống. Giao diện 1440 / 1280 / 375px: thanh trên 1 dòng, không tràn ngang. Typecheck + build.

**Đã lên bản thật** 25/12/2026 · v1.110 · commit `885a4a2`; `npm run deploy` (Version ID 05b5ea60). Kiểm thật: trang chủ 200, API mới khi chưa đăng nhập → 401; dữ liệu tháng 12 có 1.103 ca đã kết thúc, 142 ca tồn. Chưa mở màn Báo cáo thật bằng tài khoản đăng nhập.

## 25/12/2026 — 3TNV-2601315 (TDH-061, không đổi mã): cất bản gốc khoá TASK_FEED_KEY vào kho etx87-khoa

**Yêu cầu:** Trợ lý Mây báo 03:30 25/12: khoá `TASK_FEED_KEY` của `tiepnhan` và `ccdc` trên Cloudflare chưa có bản gốc trong kho `etx87-khoa`.

**Nguyên nhân:** hôm 24/12 cài thẳng bằng `wrangler secret put`, bỏ qua `dat-khoa`.

**Đã làm:** `dat-khoa … --chi-kho` cho cả hai app (`tiepnhan__TASK_FEED_KEY`, `ccdc__TASK_FEED_KEY`); không đổi khoá trên Cloudflare. Sửa hướng dẫn dùng chung trên máy (ngoài repo) sang `dat-khoa`.

**Kiểm:** cổng nhận cả hai khoá trước khi cất; đọc lại từ kho, mã băm khớp.

## 24/12/2026 — 3TNV-2601315 (TDH-061): v1.109 lên bản thật, bật kết nối App Nhiệm vụ eOffice

**Yêu cầu (nguyên văn):** "nhiệm vụ này không cần mã MAY vì đã có sẵn cổng API theo yêu cầu từ giám đốc" (đã sửa lỗi gõ). → ngoại lệ RIÊNG cho việc này, thay phần "chờ mã MAY" ở mục ngay dưới.

**Đã làm:** `npm run deploy` v1.109 (Version ID 4f3aa18e) → gửi toàn bộ danh sách lần đầu → đặt secret `TASK_FEED_KEY`.

**Kiểm thật:** cổng nhận 137 ca / 9 người (4 chờ tiếp nhận, 133 xử lý / giải trình), 0 thông báo dồn, 0 người không tra ra; đọc lại cổng thấy đúng việc, link ca trả 200;
gọi nút Admin khi chưa đăng nhập → 401. 3 người có trên 20 ca: App Nhiệm vụ chỉ hiện 20 dòng, ca gấp trước, phần còn lại gộp "+N việc khác" (giới hạn của cổng).

**Bản thật tự gửi:** lượt 16:15 ngày 24/12 đã chạy; cổng đổi từ 9 lên 10 người, số việc từng người đã cập nhật.

**Cần rà:** vai TN CSKH đang trống nên việc Đóng ca chuyển cho QL.

## 24/12/2026 — v1.109 · 3TNV-2601315 (TDH-061): Đẩy ca chờ xử lý sang App Nhiệm vụ eOffice

**Yêu cầu (nguyên văn):** "Tích hợp đẩy ca phản ánh, khiếu nại chờ xử lý sang App Nhiệm vụ eOffice" · "Đã duyệt, làm luôn".

**Đã làm:** `backend/src/lib/congNhiemVu.ts` (tính việc theo bước, gửi theo thao tác + gửi toàn bộ mỗi giờ), móc vào middleware `routes/khieuNai.ts` và cron; `routes/settings.ts`
+ thẻ Cấu hình "App Nhiệm vụ eOffice"; link `/?ca=<mã ca>` mở thẳng ca. Bảng ai nhận việc gì ở `TONG_HOP_LOGIC.md` §8. Không đổi luồng trạng thái, phân quyền hay dữ liệu ca.

**Tự chọn khi làm (chưa có BRD, cần rà):** ca chờ tiếp nhận gửi cho MỌI CSKH; "Đóng ca" chuyển cho QL vì hiện không ai giữ vai TN CSKH; VIP chờ tiếp nhận = gấp; không gửi tên / SĐT khách.

**5W1H:** *Who* — CSKH, người phụ trách, TN CSKH, QL nhận việc; Admin xem / đẩy lại. *When* — ngay khi ca đổi bước, và mỗi giờ 6h–22h. *Where* — App Nhiệm vụ › tab Liên kết;
Cấu hình › App Nhiệm vụ eOffice. *What* — mỗi ca đang chờ = 1 việc, quá hạn giải trình hiện đỏ, xong thì tự mất. *Why* — người xử lý không phải mở app Khiếu nại mới biết có ca chờ,
giảm ca quá hạn. *How* — bấm việc → đăng nhập nếu cần → mở đúng ca → xử lý như thường; cổng lỗi thì thao tác vẫn chạy, giờ sau tự gửi lại.

**Kiểm thử (local, cổng giả lập, dữ liệu tạm):** tạo → tiếp nhận → đổi phụ trách → đánh giá đủ → đóng ca → chốt → mở lại; giải trình hết đỏ; hủy; người bị khoá không nhận; cổng lỗi 1 lần tự thử lại,
lỗi 3 lần thao tác vẫn thành công và lần gửi toàn bộ tự dọn; không lộ tên / SĐT khách; CSKH gọi nút Admin → 403. Link mở đúng ca sau đăng nhập. Typecheck + build.

**Còn dở:** CHƯA lên bản thật — chờ mã `MAY-` (luật 24/12/2026: mã 3TNV / TDH chỉ để xác định việc, deploy cần mã Mây). Khi có mã: deploy trước, gửi toàn bộ danh sách lần đầu
(cổng không báo điện thoại ở lần gửi đầu tiên), rồi mới đặt secret `TASK_FEED_KEY`; làm ngược thứ tự thì ca cũ sẽ bắn thông báo dồn dập. Khoá đã thử bằng lệnh kiểm tra: đúng.

## 24/12/2026 — 3TNV-2601315 (TDH-061): ghi nhận mã việc "Đẩy ca phản ánh, khiếu nại chờ xử lý sang App Nhiệm vụ eOffice" (chưa sửa code)

**Yêu cầu (nguyên văn):** "mã giao việc "3TNV-2601315" thay cho mã MAY-xxxx" · "đây là mã cho nhiệm vụ "TDH-061 · Đang làm · Tích hợp đẩy ca phản ánh, khiếu nại chờ xử lý sang App Nhiệm vụ eOffice"".

**Đã làm:** ghi mã; commit / BRD / nhật ký của việc này dùng 3TNV-2601315. Rà repo: chưa có BRD và chưa có mã nguồn đẩy việc sang App Nhiệm vụ.

**Còn dở:** chưa có BRD; chưa rõ việc đã được duyệt để làm chưa.

## 23/12/2026 — BRD chuyển sang MẪU CHUẨN HTML (bản 2, chờ duyệt, chưa sửa code)

**Yêu cầu (nguyên văn):** "kiểm tra mẫu BRD này: rồi tiến hành thay đổi format BRD theo mẫu chuẩn và lưu lại sau này tất cả BRD theo mẫu chuẩn" + mẫu https://du-lieu-kho-ktv.web.app/thiet-ke/kiem-ke-kho.html

**Đã làm:** viết lại BRD MAY-00996 (lọc nhân viên xử lý trong Báo cáo) thành trang HTML theo mẫu chuẩn (nhãn Bản · Làn · Thay bản → bảng các bước → từng bước: ai · ở đâu · hạn · trạng thái · app ghi, thao tác bấm gì, màn hình máy tính + điện thoại → phân quyền → ảnh hưởng · chi phí · nghiệm thu → còn xin Giám đốc chốt kiểu A / B). File `thiet-ke/MAY-00996-loc-nhan-vien-xu-ly.html` (+ `.spec.py` để dựng lại bằng `~/.claude/mau-BRD/dung_brd.py`). Gỡ bản chữ cũ `BRD_MAY-00996_loc_nhan_vien_xu_ly.md` (còn trong lịch sử Git). Nội dung, số liệu, câu hỏi giữ như bản 1.

**Kiểm thử:** dựng HTML, mở xem từng màn hình (không vỡ khung). Không đổi code / dữ liệu.

**Còn dở:** chờ Giám đốc duyệt trên Mây (MAY-00996).

## 23/12/2026 — MAY-00996: viết lại BRD theo mẫu chuẩn

**Yêu cầu (nguyên văn):** "sửa lại mẫu BRD theo format: [mẫu BRD đẩy ca lên App Nhiệm vụ eOffice] => lưu format này và format BRD chung sau này khi đề xuất mã MAY-xxxxx"

**Đã làm:** viết lại `BRD_MAY-00996_loc_nhan_vien_xu_ly.md` theo mẫu "BẢN NHÁP YÊU CẦU NGHIỆP VỤ (BRD)" (Hiện trạng · Cách làm · Ảnh hưởng · Chi phí · Cách kiểm),
lời văn nghiệp vụ, bỏ tên API / bảng; nội dung đề xuất và 4 câu xin Giám đốc chốt giữ nguyên. Lưu mẫu chung cho mọi BRD MAY sau này (cấu hình Claude của máy, ngoài repo).

**Còn dở:** chờ Giám đốc duyệt BRD trên Mây.

## 23/12/2026 — MAY-00996: BRD bộ lọc tách nhân viên xử lý trong Báo cáo (chờ duyệt, chưa sửa code)

**Yêu cầu (Mây, nguyên văn):** "MAY-00996 · Khiếu nại 3T · Tiếp nhận phản ánh — Bổ sung bộ lọc tách nhân viên xử lý trong Báo cáo hiệu suất.
Loại 3: cần gửi BRD để Giám đốc duyệt. Cần trả lời nhận hay không trong 4 giờ làm việc." (kèm ảnh tab Tổng quan tháng, khoanh vùng bộ lọc).

**Đã làm:** trả lời **Nhận**; soạn `BRD_MAY-00996_loc_nhan_vien_xu_ly.md`: hiện trạng bộ lọc 3 tab, đề xuất ô "Nhân viên xử lý" chọn nhiều (lọc phía
server) cho Tổng quan tháng + Tốc độ xử lý, đổi ô Người tiếp nhận ở Vận hành hằng ngày sang chọn nhiều, bảng hiệu suất theo từng nhân viên; 4 câu hỏi
cần GĐ chốt (định nghĩa nhân viên xử lý = người phụ trách hiện tại hay người tiếp nhận, ca giao lại, quyền xem, phạm vi); 5W1H; ước tính ~1,5 ngày.

**Kiểm thử:** chỉ truy vấn đọc D1 thật để lấy số liệu cho BRD (từ 01/11/2026: 2.511 ca, 7 nhân viên, 11 ca người phụ trách ≠ người tiếp nhận). Không đổi code / dữ liệu.

**Còn dở:** chờ Giám đốc duyệt BRD trên Mây + trả lời Q1–Q4 → mới làm.

## 18/12/2026 — v1.108: Tạo nhanh bằng ảnh hóa đơn / biên bản (1 trong 4 cách) + kiểm khả năng OCR

**Yêu cầu (nguyên văn):** "1. Khi tạo yêu cầu nhanh, sẽ cho 2 lựa chọn 1 là up ảnh hóa đơn hoặc ảnh biên bản có ID case hoặc là điền ID lada, mã P, ID truy xuất.
có thể chọn 1 trong 4 cách. nếu đã up ảnh rồi thì có thể không cần điền mã ID, mã P... 2. => kiểm tra các biên bản nhân viên báo cáo nhanh gần đây để xem
có thể dùng ORC đọc mã ID ca tự động không? 3. Chuyển việc nhập ảnh lên đầu cùng với ID để người dùng hiểu việc mình cần"

**Đã làm:**
- `modules/TaoNhanh.tsx`: khối **Nhận diện ca — chọn 1 trong 4 cách** ở đầu form: nút chọn 📷 Ảnh · Mã P · ID Lada · ID truy xuất, ô mã, ô ảnh (chuyển từ cuối
  form lên). Cách Ảnh: ẩn ô mã, bắt buộc ≥ 1 ảnh. Cách khác: có ảnh thì bỏ dấu * ở ô mã + gợi ý "không bắt buộc nhập mã". Thiếu cả hai → dòng nhắc cam, nút Tạo khoá.
  Video vẫn ở dưới. Không có mã → gửi `loai_ma = "anh"`.
- Backend `POST /khieu-nai/tao-nhanh`: nhận `loai_ma = "anh"` (không cần mã, không tra cứu, không cảnh báo).
- i18n vi / en / id. `vite.config.ts` đọc `API_PORT` (mặc định 8787) + 2 cấu hình chạy song song cổng 8797 / 5183 trong `.claude/launch.json`.

**Kiểm OCR (mục 2):** xem 14 ảnh đính kèm gần nhất (12–18/12) của các ca: hầu hết là ảnh máy / nhà / chụp tin nhắn có dấu Timemark; 1 ảnh hợp đồng trả góp;
chỉ 1 ảnh là "Phiếu xử lý yêu cầu khách hàng" — mã yêu cầu **viết tay**, số in sẵn là số phiếu BH (không phải ID Lada / ID truy xuất). Không ảnh nào có ID Lada
(D…) / ID truy xuất (A…) in sẵn → **chưa đủ điều kiện OCR tự động** đáng tin; chưa làm OCR. Phát hiện thêm: vài ca cũ bị điền ngược ID Lada ↔ ID truy xuất
(ô ID Lada chứa mã A…, ô ID truy xuất chứa mã D…).

**5W1H:** *Who* — người tạo phản ánh (NV Sale, Tổng đài viên, CSKH, TN CSKH, QL, Admin); CSKH tiếp nhận đọc ảnh bổ sung mã. *When* — ghi nhận phản ánh mới khi
khách / KTV chỉ có ảnh hóa đơn / biên bản, không nhớ mã. *Where* — "+ Tạo phản ánh mới" → "Tạo nhanh…" (web + điện thoại). *What* — tạo ca bằng 1 trong 4 cách;
có ảnh thì không cần mã. *Why* — trước bắt buộc nhập mã, người tạo không có mã phải bỏ dở hoặc dùng form đầy đủ; ô ảnh nằm cuối nên không rõ ảnh thay được mã.
*How* — chọn 📷 Ảnh (hoặc loại mã) → thêm ảnh / nhập mã → Phân loại → mô tả → Tạo phản ánh.

**Kiểm thử (local):** form desktop + điện thoại 375px (không tràn ngang); cách Ảnh không ảnh → nút Tạo khoá + dòng nhắc; thêm 1 ảnh → tạo được ca không mã
(ma_phieu / id_lada / id_truy_van rỗng, Direct sale); ảnh không tải lên được ở local vì local chưa kết nối Google Drive (bản thật đã kết nối). Typecheck. Đã xoá ca thử.

**Đã lên bản thật** 18/12/2026 · v1.108 · commit `b6c1b46`; `npm run deploy` (Version ID de198fba). Kiểm thật: trang chủ 200, tạo nhanh khi chưa đăng nhập → 401.

**Còn dở:** OCR tự động — chỉ nên làm khi KTV chụp phiếu có ID in sẵn / mã QR, hoặc dùng AI đọc ảnh làm *gợi ý* để người tạo xác nhận.

## 14/12/2026 — v1.107: Loại khiếu nại KHIẾU NẠI CẤP CAO

**Yêu cầu (nguyên văn):** "Tạo loại khiếu nại KHIẾU NẠI CẤP CAO trên app khiếu nại với tất cả pháp nhân. Dành cho các bên tố giác, khiếu nại các ca có vi phạm nội bộ"

**Đã làm:**
- Migration `0027_khieu_nai_cap_cao.sql`: thêm giá trị `KHIẾU NẠI CẤP CAO` vào danh mục `nhom_yeu_cau` (Nhóm yêu cầu = Phân loại vấn đề). Danh mục này
  không gắn công ty nên 1 dòng áp dụng cho mọi pháp nhân (Lada / CRM / PLP). Chèn có điều kiện + bật lại nếu đã có mà bị ẩn (chạy lại an toàn).
- Không đổi code: mọi ô chọn (Tạo nhanh, Tạo đầy đủ, chi tiết, bộ lọc, báo cáo) và kiểm danh mục ở `POST /tao-nhanh` đều đọc danh mục từ DB.

**5W1H:** *Who* — người tạo phản ánh (NV Sale, Tổng đài viên, CSKH…) ghi nhận tố giác; CSKH / TN CSKH / QL xử lý; QL / Admin xem báo cáo.
*When* — khi có bên tố giác / khiếu nại ca có vi phạm nội bộ. *Where* — ô "Phân loại vấn đề" (Tạo nhanh) / "Nhóm yêu cầu" (Tạo đầy đủ, chi tiết ca),
bộ lọc danh sách, báo cáo; quản lý ở Cấu hình → Danh mục → Nhóm yêu cầu. *What* — 1 loại mới, dùng cho mọi pháp nhân, lọc / thống kê riêng được.
*Why* — tách ca vi phạm nội bộ khỏi khiếu nại sản phẩm / dịch vụ thông thường để theo dõi và báo cáo riêng. *How* — tạo phản ánh → chọn
"KHIẾU NẠI CẤP CAO" ở Phân loại vấn đề / Nhóm yêu cầu → xử lý theo luồng bình thường.

**Kiểm thử (local):** áp migration local → danh mục `nhom_yeu_cau` có dòng mới, active = 1; typecheck qua. Chưa mở giao diện local (cổng dev đang bị phiên khác chiếm).

**Deploy:** đã migrate D1 remote (0027) rồi deploy Worker `tiepnhan` v1.107 ngày 14/12/2026; kiểm tra DB remote có dòng mới, active = 1.

**Đã chốt (14/12/2026):** chủ hệ thống trả lời "Không cần" giới hạn người xem — loại này xử lý và phân quyền xem như mọi ca.

## 10/12/2026 — v1.106: Tạo nhanh bằng ID Lada / ID truy xuất + chọn Phân loại vấn đề

**Yêu cầu (nguyên văn):** "màn hình tạo nhanh khiếu nại bằng mã P, thêm cả tạo nhanh bằng ID truy xuất (hoặc ID lada) => tương tự tạo nhanh bằng mã P nhưng sẽ
truy vấn đề ID lada và ID truy xuất. + bổ sung thêm lựa chọn "Phân loại vấn đề" = "Direct sale" và có thể chọn lại (mặc định điền theo lựa chọn gần nhất của người tạo)".

**Đã làm:**
- Popup tạo nhanh (`modules/TaoNhanh.tsx`): nút chọn **Tạo bằng** Mã P · ID Lada · ID truy xuất (kiểu segmented iOS `.seg`, nhớ loại gần nhất trên máy);
  nhãn / ví dụ / gợi ý / câu "tự điền" đổi theo loại mã; Tra cứu xem trước theo đúng loại; ô **Phân loại vấn đề** (danh mục Nhóm yêu cầu), mặc định
  Direct sale, lưu lựa chọn khi tạo thành công (`localStorage` theo email) để lần sau tự điền. Nút chọn ở popup "Tạo phản ánh" đổi tên
  "Tạo nhanh bằng mã P / ID Lada / ID truy xuất".
- Backend `POST /khieu-nai/tao-nhanh`: nhận `loai_ma` + `ma` + `nhom_yeu_cau` (kiểm danh mục); ID Lada → `traCuuIdLada`; ID truy xuất → hàm mới
  `traCuuIdTruyVan` (nội bộ + ID Lada của ca cũ → Ecolada). Vẫn nhận body cũ chỉ có `ma_phieu`. `GET /tra-cuu?id_truy_van` dùng chung hàm mới.
- i18n vi / en / id.

**5W1H:** *Who* — người tạo phản ánh (NV Sale, Tổng đài viên, CSKH, TN CSKH, QL, Admin). *When* — lúc ghi nhận phản ánh mới mà khách không có mã P
nhưng có ID Lada hoặc ID truy xuất trên máy. *Where* — nút "+ Tạo phản ánh mới" → "Tạo nhanh…" (web + điện thoại, điện thoại hiện dạng tấm trượt).
*What* — tạo ca chỉ với 1 mã + mô tả + ảnh/video, tự kéo thông tin khách; Phân loại vấn đề chọn được, nhớ lựa chọn. *Why* — trước chỉ tạo nhanh được
khi có mã P, ca có ID Lada / ID truy xuất phải nhập form đầy đủ; Phân loại bị gán cứng Direct sale dù có ca thuộc nhóm khác. *How* — chọn loại mã →
nhập mã → Enter / Tra cứu xem trước → chọn Phân loại → mô tả → Tạo; mã không tìm thấy vẫn lưu được (cảnh báo vàng, CSKH bổ sung sau).

**Kiểm thử (local):** tra cứu ID Lada `LADA-1001` → ra khách + sản phẩm + địa chỉ; ID truy xuất `TVSHARED123` → ra khách + ID Lada của ca cũ; ID Lada không
có → cảnh báo đúng câu; tạo thật bằng ID truy xuất + Phân loại "Digital" → ca có `id_truy_van`, `id_lada` lấy từ ca cũ, `nhom_yeu_cau` Digital; mở lại popup
tự chọn "ID truy xuất" + "Digital"; body cũ chỉ `ma_phieu` vẫn tạo được; phân loại ngoài danh mục → 400. Điện thoại 375px: tấm trượt, không tràn ngang.
Typecheck + build. Đã xoá các ca thử khỏi DB local.

**Đã lên bản thật** 10/12/2026 · v1.106 · commit `b6236f3`; `npm run deploy` (Version ID 44a15a5c). Kiểm thật: trang chủ 200, gọi tạo nhanh khi chưa đăng nhập → 401.

## 07/12/2026 — v1.105: API full danh sách phản ánh cho hệ thống Giám đốc (`GET /api/partner/muc-tieu/khieu-nai`)

**Yêu cầu (nguyên văn):** "giám đốc cần api mua hàng, tiếp nhận khiếu nại để lấy full danh sách như thể tải dữ liệu về => vẫn dùng key đó, thêm 1 cách gọi cả danh sách
theo khoảng ngày hoặc trạng thái ở 2 hệ thống".

**Đã làm:** route `/khieu-nai` trong `routes/mucTieu.ts` (CÙNG khoá "App Mục tiêu"): mọi cột bảng `khieu_nai` như nút tải dữ liệu (bỏ 2 cột tra cứu thô `crm_tra_cuu`,
`ma_phieu_tra_cuu`). Lọc `tu` / `den` theo `theo` = tiep_nhan | ket_thuc | huy | cap_nhat; `trang_thai` = cho_tiep_nhan | dang_xu_ly | cho_chot_ket_thuc | da_ket_thuc | huy | ton;
chia trang `trang` / `so_dong` (≤ 1.000). Không truyền gì → đầu tháng hôm qua → hôm qua theo ngày tiếp nhận. Có cả tên, SĐT, địa chỉ khách (như file tải về).

**Kiểm thử local (khoá thử):** thiếu khoá 401; 08–12/2026 = 25 phản ánh (69 cột); `trang_thai=ton` 16; trang 2 / 10 dòng `con_nua` đúng; trạng thái / `theo` sai → 400. Typecheck.

**Đã lên bản thật** 07/12/2026 · v1.105 · commit `4a26f49`; `npm run deploy` (Version ID ea1eae09). Kiểm thật: thiếu khoá → 401.

## 07/12/2026 — v1.104: Cổng phản ánh tự chốt tháng chưa chốt khi được gọi

**Yêu cầu (nguyên văn):** "Cổng Phản ánh (app Tiếp nhận phản ánh): khoá đã được nhận, nhưng tháng 10, 11, 12 đều trả về số 0 và chưa ghi giờ tính số".

**Nguyên nhân:** cron 0h chỉ chốt tháng của hôm qua + tháng trước; lần chốt đầu 0h 07/12 (00:00:49) mới có T11 (48h 773 / 1.455, giao việc 30' 599 / 1.451) và T12
→ gọi trước đó = 0; tháng 10 trở về trước không bao giờ được chốt.

**Đã làm:** `chotThangThieu()` (`lib/mucTieuPhanAnh.ts`) — tháng trong [tu, den] chưa có `mt_chot_thang` thì chốt ngay ở lần gọi đầu (≤ 13 tháng); gọi trong `routes/mucTieu.ts`.

**Kiểm thử:** local (khoá thử) — tháng 08, 09 chưa chốt → gọi là có số + `tinh_luc`; typecheck.

**Đã lên bản thật** 07/12/2026 · v1.104 · commit `543592a`; `npm run deploy` (Version ID 2595b49b).

## 06/12/2026 — v1.103: Cổng App Mục tiêu bỏ khoảng trắng / ký tự xuống dòng khi so khoá

**Yêu cầu (nguyên văn):** "sếp phản hồi là 2 key xong ok rồi, key đầu cho app dvbh + khiếu nại ko được. check giúp tôi".

**Nguyên nhân:** bản gốc khoá "App Mục tiêu" trong kho dính ký tự xuống dòng ẩn ở cuối (dán từ Windows) → secret trên Cloudflare có thể dính theo, khoá đúng 64 ký tự vẫn bị 401;
thêm nữa tài liệu gửi sếp chép thiếu 16 ký tự đầu của khoá.

**Đã làm:** `routes/mucTieu.ts` so khoá sau khi `trim()` cả khoá gửi lên lẫn secret.

**Kiểm thử:** typecheck; kiểm thật sau deploy (thiếu / sai khoá → 401).

**Đã lên bản thật** 06/12/2026 · v1.103 · commit `ee20b0b`; `npm run deploy` (Version ID 2e201448).

## 06/12/2026 — v1.102: Giao việc 30 phút tính theo giờ làm việc

**Yêu cầu (nguyên văn, chủ hệ thống chốt):** "Giao việc 30 phút (từ khi ca được tạo đến khi tiếp nhân - tính theo 8h giờ làm việc - bỏ cn + chiều thứ 7)";
"SVIP được khảo sát: mục này chưa có data sẽ triển khai sau ngày 7/12 khi có data thực tế từ odoo + cơ chế khảo sát sau này sẽ tính, cứ xây để đó đã".

**Đã làm:** `lib/gioLamViec.ts` (T2–T6 8–12h + 13–17h, T7 8–12h, CN nghỉ — cùng khung app Đặt linh kiện; chưa trừ ngày lễ); chốt `giao30` tính từng phản ánh:
đạt = phút làm việc từ lúc tạo đến lần "Tiếp nhận" đầu tiên ≤ 30. SVIP giữ `null` (khung trường đã có).

**Kiểm thử:** 6 ca thử hàm giờ làm việc (qua trưa, qua CN, chiều T7, ngoài giờ) đúng; typecheck. Số tháng 11 / 12 tính theo luật mới ở lần chốt 0h 07/12.

**Đã lên bản thật** 06/12/2026 · v1.102 · commit `662bf26`; `npm run deploy` (Version ID 7072d24d).

## 06/12/2026 — v1.101: Cổng phản ánh trả đúng tên trường mẫu App Mục tiêu

**Yêu cầu (từ phiên DVBH):** "https://muctieu.web.app/thiet-ke/viec-nho-anh-thai.html triển khai api cho giám đốc theo yêu cầu này" — việc 8, mẫu ở trang
`yeu-cau-cong-so-cho-muc-tieu.html`.

**Đã làm:** `GET /api/partner/muc-tieu/phan-anh` trả thêm khoá đúng mẫu `tinh_luc` (ISO +07:00), `giao_viec_30p`, `svip_khao_sat` (null — chưa lưu khảo sát);
giữ khoá v1.100. `tinh_luc` chỉ lấy theo các tháng trong kỳ hỏi; ngày không có thật (vd 2026-02-30) → 400.

**Kiểm thử:** typecheck backend; kiểm thật sau deploy (thiếu khoá 401, ngày sai 400).

**Đã lên bản thật** 06/12/2026 · v1.101 · commit `dccf420`; `npm run deploy` (Version ID c62a49b3). Kiểm thật: thiếu khoá → 401.

## 06/12/2026 — v1.100: Cổng trả số cho App Mục tiêu

**Yêu cầu:** "LƯỢT 3" của trợ lý Giám đốc — `GET /api/partner/muc-tieu/phan-anh?tu=&den=`, cùng khoá với cổng DVBH: hoàn thành 48h, giao việc trong 30 phút,
SVIP được khảo sát. Chủ hệ thống chốt: giao việc 30' = từ lúc tạo đến lúc CSKH bấm Tiếp nhận.

**Đã làm:** bảng `mt_phan_anh_ngay` + `mt_chot_thang` (migration 0026), chốt 0h tính lại cả tháng, cổng chỉ đọc khoá `MUC_TIEU_API_KEY`.

**Kiểm thử (D1 thật, chỉ đọc, tháng 11):** hoàn thành 48h 773 / 1.455 (khớp số trợ lý); giao việc 30' 292 / 1.451 — 278 phản ánh không có mốc "Tiếp nhận"
trong lịch sử (tính không đạt). SVIP khảo sát: app chưa lưu → null.

**Đã lên bản thật** 06/12/2026 · v1.100 · commit `65c8750`; migration 0026 remote; `npm run deploy` (Version ID 33e95473, trigger `0 17,20 * * *`); khoá `MUC_TIEU_API_KEY` qua `dat-khoa` (cùng giá trị khoá App Mục tiêu bên DVBH). Kiểm thật: thiếu khoá 401; khoá thật trả đúng khung, số có sau lần chốt 0h 07/12.

## 05/12/2026 — v1.099: Gửi khiếu nại sang DVBH + API chỉ đọc cho DVBH

**Yêu cầu (từ phiên DVBH):** "App khiếu nại tự động bắn API nếu ghi nhận 1 khiếu nại liên quan đến 1 ID CRM … Khi mở UI chi tiết ca bị khiếu nại thì sẽ
đồng bộ để xin kết quả hiện tại và thời gian tồn." · "khiếu nại có ID CRM liên kết thành công đóng thì phản hồi kết quả về app dvbh, để app dvbh luôn có
kết quả khiếu nại mới nhất".

**Đã làm:**
- Middleware `routes/khieuNai.ts`: sau mọi thao tác ghi thành công → bắn khiếu nại vừa đổi sang DVBH (`lib/dvbhKhieuNai.ts`), chạy nền.
- `routes/ngoai.ts`: `GET /api/ngoai/khieu-nai?id_crm=|thang=` cho DVBH, khoá riêng `DVBH_DOC_API_KEY` (tạo qua `dat-khoa`).

**Kiểm thử:** wrangler dev trên máy với khoá thử: thiếu / sai khoá → 401, thiếu tham số → 400, theo tháng trả đúng cột (không có tên / SĐT khách);
DVBH local kéo về 16 khiếu nại. Typecheck. Chưa thử bắn thật trên máy (binding DVBH_SERVICE trỏ bản thật) — kiểm sau deploy.

**Đã lên bản thật** 05/12/2026 · v1.099 · commit `b2afedd`; `npm run deploy` (Version ID 30fb8cd5); khoá `DVBH_DOC_API_KEY` qua `dat-khoa` (kho etx87-khoa trước, Cloudflare sau). Kiểm thật: thiếu khoá → 401; khoá thật → 333 khiếu nại T12 (233 có ID CRM).

## 05/12/2026 — v1.098: Bộ lọc chọn nhiều, công cụ lọc lên thanh trên, "Cần chú ý" thành tab

**Yêu cầu:** "kiểm tra lại skill giao diện: 1. các dạng filter sang dạng bộ lọc. 2. Các bộ lọc đẩy hết lên topbaner. 3. menu phụ chỉ cần các menu hay dùng, còn lại chuyển sang tab trên topbaner cho phù hợp".

**Đã làm:**
- Menu phụ Phản ánh chỉ giữ mục hay dùng: Tất cả phản ánh · Ca của tôi · ĐANG TỒN (Chờ tiếp nhận, Đang xử lý, Chờ chốt kết thúc, Tất cả tồn) · ĐÃ ĐÓNG (Đã kết thúc, Hủy). Bỏ nhóm gấp của v1.097.
- 8 góc nhìn "Cần chú ý" (Quá hạn giải trình, Chờ TN CSKH, Chờ đồng bộ CRM, ID CRM sai, Mã P chưa lấy dữ liệu, Chờ đánh giá phân loại, Cắm cờ, VIP > 6h) → tab chữ trên thanh trên, kèm số ca (đỏ = cần xử lý gấp); tab đầu "Danh sách" = góc nhìn đang chọn ở menu. Chỉ hiện tab có ca (> 0) + tab đang chọn. Điện thoại vẫn hiện hàng tab (cờ `tabRieng`).
- Nguồn, Loại khách chuyển từ menu vào ≡ Bộ lọc. Mọi ô lọc theo danh sách trong ≡ Bộ lọc (trạng thái, nguồn, loại khách, mức độ, nhóm vấn đề, nhóm yêu cầu, tỉnh, quận/xã, loại lỗi, tình trạng CRM, người tạo) = ô chọn nhiều dùng chung `components/ChonNhieu.tsx` (tìm không dấu, Chọn tất cả / Bỏ chọn, × xoá nhanh, tóm tắt "A +2"). Giữ chọn 1: thời gian tồn (ngưỡng), sắp xếp, số dòng (chế độ xem).
- Backend `GET /khieu-nai` + `/stats`: nhận nhiều giá trị nối "|" (HOẶC trong 1 ô, VÀ giữa các ô) → `IN (...)`; link / bộ lọc đã lưu 1 giá trị vẫn chạy.
- Bỏ hàng công cụ giữa trang (≡ Bộ lọc, Sắp xếp, Số dòng); chip đang lọc chỉ hiện khi có lọc. Bảng chính đưa "tên bảng · x / y dòng · ☆ Bộ lọc · Cột · ↓ Excel" lên thanh trên (cập nhật kit `khung-giao-dien-3t`: `useChiemTb` / ô `#tb-tren`; trang có tab → dải mỏng thứ 2 ngay dưới thanh trên). Áp dụng cho mọi màn dùng `BangDemo`.

**Kiểm thử:** tsc frontend + backend sạch; trình duyệt 1440px: bấm tab Quá hạn → 3/3 dòng; ≡ Bộ lọc tick NSKX + 3T → gửi `nguon=Lada|CRM`, ra 8 dòng; các màn Trang chủ / Báo cáo / Cấu hình / Người dùng không tràn ngang; 375px: hàng tab hiện, không tràn ngang.

## 05/12/2026 — v1.097: Gọn menu phụ Phản ánh

**Yêu cầu:** "menu phụ phản ánh đang quá dài, kiểm tra skill apple giao diện, xử lý lại giao diện cho hợp lý".

**Đã làm:**
- Bỏ nút "+ Tạo phản ánh mới" khỏi menu phụ (đã có ở thanh việc đáy — nút tác động để ở đáy theo skill).
- "Tất cả phản ánh" (góc nhìn mặc định) lên đầu menu.
- CẦN CHÚ Ý: chỉ hiện mục có ca (> 0) + mục đang chọn + "Ca của tôi"; các mục = 0 gom vào dòng "+N mục không có ca" (bấm để hiện / ẩn).
- ĐÃ ĐÓNG, NGUỒN, LOẠI KHÁCH thành nhóm gấp (component dùng chung `NhomGon` trong AppShell): mặc định thu gọn, nhớ trạng thái mở theo máy, tự mở khi đang chọn 1 mục trong nhóm, khi thu gọn hiện tóm tắt giá trị đang chọn. Điện thoại: tiêu đề nhóm thành viên "Tên ›" trong hàng cuộn ngang.

**Kiểm thử:** tsc sạch; trình duyệt 1280px: menu từ ~25 dòng còn ~12, bấm "+7 mục không có ca" / "Đã đóng" mở đúng; 375px: hàng viên cuộn ngang có viên nhóm, không tràn ngang.

## 03/12/2026 — v1.096: So ảnh với demo + bù các chỗ còn lệch (bước 5/5)

**So ảnh:** chụp demo ↔ app 5 màn (Trang chủ, Phản ánh, Chi tiết, Báo cáo, Người dùng) ở 1440 / 1280 / 390 — không tràn ngang, không lỗi JS. Bố cục 3 cột, thanh trên, thanh việc, bảng, tấm trượt khớp demo. Các chỗ lệch tìm ra và đã sửa:
- Ô KPI: bỏ icon, lưới 5 ô (≤1280: 3 ô, điện thoại: 2), màu số như demo (chờ tiếp nhận cam, chờ chốt tím, kết thúc xanh, lỗi đỏ, còn lại đen), thêm dòng phụ (tháng, "ID đúng, KTV chưa xong", "cần sửa ID", "sẵn sàng đóng ca", "ca bị khoá sửa").
- Phản ánh: dải "Mốc tồn" M1–M9 trên bảng (số ca mỗi mốc theo đúng bộ lọc đang chọn, chấm đỏ = số ca quá hạn giải trình; bấm 1 mốc để lọc, bấm lại để bỏ; ẩn ở Đã kết thúc / Hủy). API: `GET /khieu-nai?...&dem_moc=1` trả `moc_dem` (quét tối đa 50.000 dòng).
- Menu Phản ánh thêm "VIP > 6h" (góc nhìn `goc=vip`: ca tồn khách VIP quá 6 giờ từ tiếp nhận) + số đếm `ton_vip_6h` trong `/stats`.
- Menu Báo cáo thêm nhóm "Chuyên đề": SLA theo thời gian xử lý, Cơ cấu lỗi, Trùng lặp/tái phát, Theo người tiếp nhận → chuyển tab + cuộn tới thẻ.

**Còn khác demo (cố ý):** nút "Giải thích" / "Điện thoại" và ô "Xem thử vai trò" chỉ có trong demo; app đăng nhập thật nên không cần.

## 03/12/2026 — v1.095: Dọn kiểu giao diện cũ (bước 4/5)

**Đã làm:**
- Bỏ hết `window.confirm`: hook dùng chung `useHoiXacNhan()` (components/HoiXacNhan.tsx) mở tấm trượt Xác nhận; dùng cho: đóng form Tạo phản ánh đầy đủ / Tạo nhanh khi đang nhập dở, xoá ngày nghỉ (Cấu hình).
- Hộp "Phiên đăng nhập đã hết hạn" và "Chỉnh sửa / Duyệt người dùng" chuyển sang tấm trượt (TamTruot); trạng thái duyệt dùng nút seg.
- Bỏ viền 1px kiểu cũ: form tạo phản ánh (nhóm trường dạng thẻ `.nhom-the`, nút chọn tệp `.btn`), Tạo nhanh, Báo cáo (thẻ, nút), Cấu hình; khối thông báo màu → `.bn` (thêm `.bn.xanh`).
- Màn đăng nhập + chọn công ty: thẻ bo tròn không viền, nút bo tròn `.btn` theo demo.

**Kiểm thử:** tsc + build sạch; Playwright: đăng nhập, form tạo (gõ rồi Hủy → hiện tấm Xác nhận nằm trên form), sửa người dùng — 0 lỗi console (2 lỗi 401 ở màn đăng nhập là bình thường khi chưa đăng nhập).

## 03/12/2026 — v1.094: Trang chủ theo demo — "Việc của tôi" + hero + bảng Excel (bước 3/5)

**Đã làm:**
- Cột 2 (menu phụ) Trang chủ: "Trang chủ" / "Việc của tôi" (số ca theo vai trò). "Việc của tôi" là trang riêng: bảng Excel đủ cột, tối đa 500 ca.
- Trang chủ: băng hero tím (tiêu đề + "Tạo phản ánh mới"), nút chọn nguồn dạng seg (Mọi nguồn/NSKX/3T/PLP), 10 KPI, bảng "Việc của tôi" (6 cột: mã, khách, mức độ, trạng thái, số giờ xử lý, chỉ báo; tối đa 8 dòng; nút Đồng bộ ca tồn CRM nằm trên thanh bảng), thanh nhóm vấn đề kiểu demo, bảng "Phản ánh đang xử lý" (lọc theo nguồn đang chọn, khớp KPI).
- Thanh việc ghim đáy theo vai trò: "Việc tôi N · cũ nhất <mã>" → Mở ca đầu tiên; không có việc → Tạo phản ánh; Viewer → Xem báo cáo.
- Việc của tôi tải tối đa 200 ca/vai trò (trước 10–20); vai trò khác: ca mình phụ trách còn tồn (`chua_dong=1`).
- Ô tìm trên thanh trên: gõ là lọc mọi bảng đang mở, Enter mở danh sách Phản ánh đã tìm (đã có từ v1.090, giữ nguyên).

**Kiểm thử:** tsc + build sạch; Playwright 1440/390 Trang chủ + Việc của tôi — 0 lỗi console.

## 03/12/2026 — v1.093: Mọi bảng sang bảng Excel dùng chung + menu "Cần chú ý" đủ mục (bước 2/5 hoàn tất)

**Đã làm:**
- Server: tham số `goc` cho `GET /khieu-nai` (map = mã P chưa lấy dữ liệu, cdg = chờ đánh giá phân loại, co = đang cắm cờ; chỉ ca tồn) + 3 số đếm tương ứng trong `/stats` (`ton_ma_p_loi`, `ton_cho_phan_loai`, `ton_cam_co`). Menu Phản ánh thêm 3 mục này (số = số dòng khi bấm).
- Bộ cột bảng Phản ánh tách thành `taoCotPhanAnh()` dùng chung; bảng danh sách ca trong Báo cáo (drill) dùng BangDemo (tải tối đa 500 ca/trang).
- Người dùng (tài khoản + ETX nhân sự), Cấu hình (danh sách giá trị), Báo cáo (theo ngày, theo người tiếp nhận + dòng tổng toàn hệ thống) sang BangDemo: lọc/sắp xếp theo cột, Cột ▾, ↓ Excel, thẻ trên điện thoại.
- 2 bảng tổng hợp có dòng nhóm (SLA theo khoảng ngày, tốc độ xử lý theo kỳ) giữ cấu trúc, đổi sang khung `.tw/.tbl` (bỏ viền 1px).

**Kiểm thử:** tsc + build sạch; API `goc` khớp số đếm (local); Playwright 1440/390 Báo cáo, Người dùng, Cấu hình — 0 lỗi console.

**Còn dở:** bước 3 (Trang chủ "Việc của tôi" + tìm nhanh), bước 4 (dọn kiểu cũ), bước 5 (so ảnh).

## 03/12/2026 — v1.092: Danh sách Phản ánh = bảng Excel dùng chung + menu theo demo (bước 2/5)

**Đã làm:**
- Danh sách Phản ánh dùng `gd/Bang.tsx` (BangDemo của kit): bấm tên cột = sắp xếp, phễu = lọc theo cột (chữ / chọn nhiều có đếm / số / ngày), "n / tổng dòng", chip lọc + chip "Ô tìm", ☆ Bộ lọc lưu trên máy, Cột ▾ (ẩn/hiện, nhớ trên máy), ↓ Excel đủ cột (kể cả 7 cột ẩn mặc định: ngày tiếp nhận, SĐT, phụ trách, ID CRM, vấn đề, kết luận, ngày kết thúc). Điện thoại tự thành thẻ `.mcard` + hàng nút lọc. Bỏ tô nền dòng theo mức độ (mức độ = nhãn `.md`, VIP = nhãn).
- Server `GET /khieu-nai` cho tối đa 500 ca/trang (trước 100); cỡ trang 50 / 200 (mặc định) / 500. Chọn nhiều chỉ giữ ca đủ điều kiện đóng ca hàng loạt, tối đa 100/lần.
- Menu cột 2: ĐANG TỒN → CẦN CHÚ Ý → ĐÃ ĐÓNG; mỗi mục là 1 góc nhìn (đặt lại các điều kiện góc nhìn khác). Thống kê gọi kèm nguồn đang chọn → số trên menu khớp danh sách; Đã kết thúc / Hủy / Tất cả không ghi số (thống kê chỉ tính tháng hiện tại).
- Thêm thư viện `xlsx` (xuất Excel).

**Kiểm thử:** tsc + build sạch; Playwright 1440 / 390: bảng, popover, thẻ điện thoại, 0 lỗi console.

**Còn dở:** chuyển các bảng Người dùng / Cấu hình / Báo cáo / Trang chủ sang BangDemo; menu chưa có Mã P chưa lấy dữ liệu / Chờ phân loại / Cắm cờ (backend chưa có bộ lọc); bước 3–5.

## 03/12/2026 — v1.091: Màn chi tiết phản ánh theo chuẩn demo Apple (bước 1/5 rà soát "100% chuẩn EO")

**Yêu cầu (nguyên văn):** "check lại toàn bộ xem giao diện đã đạt 100% chuẩn giao diện apple theo mẫu EO mua hàng chưa?" → kết luận chưa đạt (~60–65%), người dùng "ok" làm hết 5 bước, deploy từng bước.

**Đã làm (bước 1 — màn chi tiết):**
- Chi tiết phản ánh không còn là popup 95%: thành trang trong cột 3 ở cả Phản ánh / Trang chủ / Báo cáo (danh sách ẩn, giữ nguyên state; `useThanhTren(..., bat)` nhường thanh trên cho trang chi tiết). Thanh trên: ‹ quay lại, mã ca, tên khách · trạng thái, ‹ › chuyển ca trong trang danh sách đang xem.
- Thẻ đầu: mã (bấm chép), trạng thái, mức độ (.md), cờ, icon lỗi, kết quả · tốc độ, Phụ trách + Nhận/Gỡ, "▾ Xem chi tiết" (danh sách sự kiện gọn). Dải luồng 6 mốc C1–C6 (ngày, người, nhãn Hạn GT / Quá hạn GT / n lỗi / Không lỗi / Chờ đánh giá QL; ca hủy mờ + viền đứt); bấm mốc = lọc Tiến trình & lịch sử.
- Cảnh báo hiện thẳng thành dải `.bn` (bỏ icon ⚠ thu gọn). Bỏ tô nền theo mức độ, bỏ khối có vạch màu trái (Zone).
- Thông tin đầu vào: `.box` nhãn trái – giá trị phải; 4 tab bên phải dạng `.seg`; dòng thời gian kiểu `.ev`.
- Thanh việc ghim đáy theo bước (Tiếp nhận / Giải trình / Phân loại / Đánh giá / Chốt thẳng / Đóng ca / Chờ đóng ca / Chốt kết thúc / Mở lại…), thao tác phụ + ⋯. Hộp sửa, xác nhận Chốt / Hủy, Cắm cờ, Mở lại = tấm trượt; bỏ `window.prompt` (Mở lại) và `window.confirm` (Xác nhận không lỗi).

**Kiểm thử:** tsc + vite build sạch; Playwright local 1440 và 390: màn chi tiết, tấm sửa, thanh việc — 0 lỗi console, không tràn ngang.

**Còn dở (bước 2–5):** bảng kiểu Excel (lọc theo cột, Cột ▾, ↓ Excel) + sắp lại menu Phản ánh / sửa số đếm; Trang chủ "Việc của tôi" + tìm nhanh toàn hệ thống; dọn kiểu cũ ở form tạo, tạo nhanh, Báo cáo, Người dùng, Cấu hình, đăng nhập, hết phiên + 3 `window.confirm` còn lại; so ảnh với demo ở 1440/1280/390.

## 03/12/2026 — v1.090: Chuyển giao diện sang khung Apple 3 cột (theo demo đã duyệt)

**Yêu cầu (nguyên văn):** "ok. chuyển đổi giao diện cho web tiepnhan.dichvu3t.dev. đảm bảo 100% chuyển đổi giao diện mới và các chức năng vẫn đầy đủ".

**Đã làm:**
- Chép kit `khung-giao-dien-3t` vào `frontend/src/gd/` (`demo.css` đổi màu vàng → tím thương hiệu `#6d32e8/#5b21db`, `bo-sung.css`, `ThanhTren.tsx`, `Khoi.tsx`) + `components/ThanhViec.tsx`; phần riêng của app ở `gd/app.css`. Bỏ font web "Plus Jakarta Sans" → font hệ thống; token màu nền/chữ/viền kiểu iOS.
- Khung mới `layout/AppShell.tsx` thay `Sidebar` + `BottomNav` + thanh trên điện thoại: cột 1 tím (module, Thông báo, tài khoản), cột 2 menu phụ (module đăng ký qua `useMenuPhu`), thanh trên (tiêu đề, tab, ↻, ô tìm — Enter mở danh sách Phản ánh lọc theo chuỗi, ≡ Bộ lọc). Điện thoại: thanh tím, menu phụ thành hàng viên thuốc, ⊞ chuyển mục, tấm trượt từ đáy. Tấm "Tài khoản" giữ đủ: đổi công ty, đổi ngôn ngữ, đăng xuất, phiên bản.
- Thành phần dùng chung đổi giao diện, giữ nguyên API: `Btn` (viên thuốc), `Card` (bo 20 + bóng mềm), `Badge`, `Tabs`, `Input/Select`, `KpiCard`, `Table` (.tbl, vẫn kéo đổi độ rộng cột), `Modal` (nền mờ, bo 22; điện thoại = tấm đáy), `Drawer`, `Toast` (viên thuốc giữa đáy), `ThangFilter`.
- Phản ánh: menu phụ = lọc nhanh trạng thái / cần chú ý / nguồn / loại khách (kèm số đếm); chip "đang lọc" bấm × để bỏ; toàn bộ bộ lọc nâng cao chuyển vào tấm trượt ≡ Bộ lọc; thanh việc ghim đáy = "+ Tạo phản ánh" hoặc "Đóng ca (n)" khi tích chọn.
- Chi tiết: thêm dải luồng xử lý (Tạo → CSKH tiếp nhận → Đánh giá lỗi → TN CSKH đóng ca → QL chốt; Hủy đỏ). Mọi nút / quyền / hộp sửa giữ nguyên.
- Trang chủ, Báo cáo (3 tab lên thanh trên), Cấu hình (nhóm danh mục lên menu phụ), Người dùng (2 tab lên thanh trên): chuyển khung mới, KPI kiểu Apple.

**Kiểm thử:** typecheck + build 0 lỗi. Chạy worker + vite cục bộ (dev-login), chụp Playwright 5 màn × 1440 / 390: không tràn ngang trang, 0 lỗi console; đã mở thử popup chọn cách tạo, form tạo đầy đủ, chi tiết (desktop + điện thoại), thông báo, tài khoản, lọc theo menu phụ.

**Còn dở:** nội dung bên trong chi tiết / form vẫn là bố cục cũ (đã đổi màu, ô nhập, nút sang kiểu mới); màn đăng nhập và chọn công ty chỉ đổi token màu.

## 03/12/2026 — v1.089: Tạo nhanh bằng mã P + tra mã phiếu bán hàng

**Yêu cầu (nguyên văn):** dán tài liệu "API tra ID Ecodeal theo mã phiếu — app Gọi phiếu bán hàng"; rồi "anh cần xây dựng khi nhân vật tạo 1 ghi nhận khiếu nại. sẽ có 2 lựa chọn - tạo nhanh bằng mã P hoặc tạo đầy đủ … Ảnh tối đa 10 (không bắt buộc), video tối đa 3 … Nguồn: NSKX … (nếu mã P không đúng, hiện cảnh báo cho người nhập nhưng vẫn cho lưu - đồng thời hiện cảnh báo đó suốt đến khi ấn đồng bộ thủ công mà load được dữ liệu về). "Người báo" = người tạo, "Sản phẩm" theo API kéo về. "Phân loại vấn đề" Direct sale, Nhóm và loại vấn đề = "Chờ đánh giá" …"; "luôn thực hiện theo nguyên tắc tạo file md, đẩy key lên etx, push rồi deploy tự động".

**Đã làm:**
- `lib/maPhieuClient.ts` gọi `traIdEcodeal` (secret `TRA_ID_ECODEAL_KEY`); ô ID Lada ở form đầy đủ nhận luôn mã P (đổi sang ID Lada thật).
- `POST /api/khieu-nai/tao-nhanh`, `POST /:id/dong-bo-ma-phieu`; tách `traCuuIdLada()` + `chenKhieuNai()` dùng chung; sản phẩm tách từ "Ghi chú lắp đặt" của đơn Lada khi cột Model trống.
- Migration `0025`: cột `ma_phieu`, `ma_phieu_tra_cuu`; danh mục `Chờ đánh giá` (Nhóm vấn đề + Vấn đề đầu vào). Chặn Đóng ca / Chốt / chốt hàng loạt khi còn `Chờ đánh giá` (`CAN_PHAN_LOAI_VAN_DE`).
- Giao diện: `modules/TaoNhanh.tsx` (popup chọn cách tạo + form tạo nhanh, xem trước khách theo mã P), dải cảnh báo mã P + nút "Đồng bộ mã P" (sửa được mã) và dải "Chờ đánh giá" + "Phân loại ngay" ở chi tiết, nhãn mã P lỗi ở danh sách / thẻ. Ảnh tối đa 5 → 10 / ca (cả form đầy đủ).

**Kiểm thử:** typecheck + build 0 lỗi. Chạy worker cục bộ: `P10383` → ID Lada `D1469000`, tên khách + Hải Dương + Karofi / GA69, Direct sale, Chờ đánh giá; mã `P99999999` vẫn tạo, `ma_phieu_tra_cuu = SAI`; đồng bộ lại bằng mã đúng → OK + điền ID Lada; chốt ca còn "Chờ đánh giá" → `CAN_PHAN_LOAI_VAN_DE`.

**Còn dở:** tên khách từ Lada có dạng "P10383-TÊN … -Sale" (giữ nguyên như tra ID Lada ở form đầy đủ).

## 24/11/2026 — v1.088: Cửa sổ thông tin eOffice (popup Giám đốc)

**Yêu cầu (nguyên văn):** "làm luôn cho toàn bộ hệ thống app dvbh: đặt lk, đổi trả, ông thợ, vi phạm, tiếp nhận..." (+ "thêm cả muahang", "cả ccdc") — tài liệu "API Cửa sổ thông tin — dành cho app ngoài (ETX87)".

**Đã làm:** chép nguyên bộ mã mẫu từ linh-kien-app v1.556: `backend/src/lib/cuaSoThongTin.ts` + `GET /api/cua-so` (không cần đăng nhập; Worker gọi `csApi` eOffice bằng secret `CUA_SO_KHOA`, đệm 60 giây, kèm tranh SVG) và `frontend/src/components/CuaSoThongTin.tsx` (gắn ở điểm render gốc, ngoài App → hiện cả màn đăng nhập, phủ trên mọi popup). Hiện mỗi lần mở app + khi quay lại sau ≥ 10 phút ẩn; nút "Vào app" khoá `khoaNutGiay` giây; Esc / Back chỉ đóng sau khi hết khoá. API lỗi / chậm / chưa đặt khoá → không hiện, vào app bình thường.

**Kiểm thử:** build 0 lỗi; sau deploy gọi `/api/cua-so` trên production trả đúng cửa sổ đang bật. Giao diện đã xem trên linh-kien-app (cùng 1 component).

**Còn dở:** đang dùng chung mã khoá với các app khác — nên xin mã riêng cho app này ở eOffice › Quản trị › Cửa sổ thông tin › Kết nối app ngoài rồi đặt lại secret `CUA_SO_KHOA`.

## 17/11/2026 — Tạo bộ tài liệu tổng hợp

- Yêu cầu: "dựa theo nguyên tắc tạo 3 file bắt buộc, rà soát toàn bộ các repo và tạo 3 file rồi đẩy lên repo etx87".
- Tạo `nhat_ky_lam_viec.md` (file này), `TONG_HOP_LOGIC.md`, `SRS_tong_hop.md`.
- Phần "Lịch sử dựng lại từ Git" bên dưới sinh tự động từ commit (bỏ commit gộp nhánh + commit tự động Workflow Mây). Từ nay ghi tay mục mới ở trên.

## Lịch sử dựng lại từ Git (129 commit, 2026-09-07 → 2026-10-30)

### 2026-10-30
- feat(bang): keo doi do rong cot, luu localStorage tren may (v1.087) (`c8f68bc`)
- feat(phan-anh): icon rieng cho tung loai loi + popup thong tin ca rong 95% man hinh (v1.086) (`2a8a874`)
- fix(phan-anh): bo trung Chi bao/KTV hoan thanh, moi dong gon 1 dong + cat '...' (v1.085) (`d1b08ff`)

### 2026-10-29
- feat(phan-anh): cot + bo loc nhieu moc ton; ca da dong bo CRM/Lada khong con hien 'Cho dong bo CRM' (v1.084) (`22d4476`)
- feat(bao-cao,phan-anh): loc tinh/huyen/loai loi da chot + bam so lieu bao cao xem danh sach ca (v1.083) (`3387d56`)

### 2026-10-28
- chore: tang phien ban 1.082 (GD1 lich ngay nghi + cron dong bo) (`57f546c`)
- feat(gd1): nen tang loi vi pham - lich ngay nghi, gio tinh 48h bo CN/le, cron dong bo CRM + Lada phat sinh (`28d740a`)
- docs(ke-hoach): cap nhat quyet dinh chot 28/10 - L1a/L1b/L2, 48h bo CN+le, dong bo Lada, hang doi gui vi pham (`fbc1a4e`)
- docs: bao cao phan tich & ke hoach - CRM day du, quan ly ca ton + loi vi pham, bao cao doi may (`33ad50b`)

### 2026-10-19
- feat(danh-gia-loi): nut "Xac nhan khong loi" - dat ca 5 muc = Khong va luu ngay (v1.081) (`439dca8`)

### 2026-10-17
- feat(danh-sach): rut gon ten loc trang thai, thanh loc nhanh gon 1 dong (v1.080) (`40b8e7f`)
- chore: tang phien ban 1.079 (`5168875`)
- feat(danh-sach): them loc nhanh phan loai KH - Thuong / VIP / VIP > 6H (`29d19da`)

### 2026-10-15
- D1: index khieu_nai_lich_su(khieu_nai_id, hanh_dong, thoi_diem) + settings_option(nhom, parent, active) - bao cao toc do xu ly doc 10M dong/lan (migration 0023) (`863e8d0`)

### 2026-10-13
- feat(i18n): dich man Chi tiet phan anh (KhieuNaiDetail) sang VI/EN/ID (`9b65f51`)
- feat(i18n): dich man form Tao phan anh (KhieuNaiForm) sang VI/EN/ID (`f478b00`)
- feat(i18n): dich man Bao cao (BaoCaoModule) sang VI/EN/ID (`82855b9`)
- feat(i18n): dich man Nguoi dung (UsersModule) sang VI/EN/ID (`181e307`)
- feat(i18n): dich man Cau hinh (SettingsModule) sang VI/EN/ID (`ec56fd0`)
- feat(i18n): dich man danh sach Phan anh (KhieuNaiModule) sang VI/EN/ID (`f5a1330`)
- feat(i18n): dich man Trang chu (HomeModule) sang VI/EN/ID (`e9c4eaa`)
- chore: doi lai tieu de app thanh "Tiep nhan phan anh" (`e5d51cc`)
- chore: doi ten tieu de app thanh "Ghi nhan phan anh, khieu nai" (`fdac783`)
- chore: bump version 1.076 cho dot deploy da ngon ngu + cong ty mac dinh (`116c4e8`)
- feat(i18n+cong-ty): them da ngon ngu VI/EN/ID va cong ty mac dinh theo nguoi dung (`0bf75b9`)

### 2026-10-12
- feat(bao-cao): tach man Bao cao thanh 3 tab (Tong quan thang / Van hanh hang ngay / Toc do xu ly) (`cd02645`)
- feat(phan-anh): nho Nguon nguoi dung chon gan nhat khi tao phan anh moi (`b80a674`)
- chore: bump version 1.073 cho dot deploy them nguon PLP (`508a2d4`)
- feat(phan-anh): them lua chon Nguon "PLP" (`b7273c1`)
- feat(phan-anh): them filter Nhom yeu cau cho danh sach chi tiet Phan anh (`27081c9`)
- feat(bao-cao): them filter Nhom yeu cau cho muc Tong quan thang (`d1add26`)

### 2026-10-07
- fix(crm): ho tro ma ID CRM dang SC + yymmdd + STT (`2d107be`)

### 2026-10-02
- feat(bao-cao): them 2 chi so chat luong - tong ca phat sinh/thang va ty le hoan thanh 48h (`46f19de`)
- feat(bao-cao): them filter Nguon (NSKX/3T) cho muc Tong quan thang (`1850a61`)
- feat(bao-cao): bo sung bang ty le % SLA theo khoang ngay xu ly (`467b1af`)

### 2026-09-28
- feat(crm): dong bo hang loat ca ton cho CSKH, TN CSKH - tu chia luot, bo qua ca vua dong bo < 1 phut (`d89fd97`)

### 2026-09-26
- feat(form-mobile): cai tao form tao phan anh cho mobile theo design system (`0d6b68b`)
- feat(bao-cao): thiet ke lai man Bao cao - the KPI, bieu do va mau sac theo design system (`6c0d356`)

### 2026-09-24
- feat(ui): design system gam tim theo icon app + ap dung toan app (`4fda435`)
- feat(crm): chi bao 'ID CRM sai' khi ca da tao qua 4 gio, truoc do la 'Dang cho dong bo' (`5126772`)

### 2026-09-23
- fix(dia-gioi): chuan hoa 'Đak nông' / 'Dak nông' -> 'Đắk Nông' + chan tao tinh sai chinh ta (`f5ddc46`)
- fix(bao-cao): theo nguoi tiep nhan tach tu mo moi / nguon khac / ton cu (`5c1e79c`)
- fix(bao-cao): ty le tiep nhan theo nguoi vuot 100% - mau so thieu ton cu chua tiep nhan (`04d33e2`)
- feat(bao-cao): bao cao theo nguoi tiep nhan + toc do xu ly theo ngay/tuan/thang (`0ae9d31`)
- feat(ui): bo loc co tren 5 lua chon tu dong thanh o go-de-tim (tim khong dau) (`a9dbcf3`)
- chore: gitignore 2 file bi mat o goc repo + settings.local.json truoc khi day len GitHub (`59a0bbd`)
- feat(users): quyen 'Xem tat ca ca' cho NV Sale / Tong dai vien (mac dinh tat) (`df77789`)
- fix(khieu-nai): o tim kiem danh sach tim duoc theo ID Truy xuat (`19824c9`)
- feat(crm): tach ca ton dong bo CRM thanh 'Cho dong bo' va 'ID CRM sai' (`4c84958`)
- feat(khieu-nai): QL dong ca hang loat cac ca San sang dong ca (`4b5de90`)
- feat(users): tach 2 tab Nguoi dung / ETX nhan su, phan trang 20 dong + tim kiem o server (`76dbbc6`)
- fix(mobile): o nhap rong het hang tren dien thoai thay vi kho co dinh (`3ab2d39`)
- feat(mobile): man Tao phan anh chiem tron man hinh tren dien thoai (`192e50f`)
- fix(mobile): form tao PA bi chong cac khoi len nhau tren dien thoai (`3b73c2f`)
- feat(mobile): giao dien mobile chu to, nut/o nhap lon, bo tab cho nguoi dung lon tuoi (`b6ce8b4`)

### 2026-09-22
- feat(khieu-nai): modal chi tiet DVBH hien du toan bo cot API tra ve (`0437f8c`)
- feat(khieu-nai): bam ID CRM de xem chi tiet don DVBH (giong app vi pham) (`7d4e154`)

### 2026-09-21
- perf(khieu-nai): view mac dinh Phan anh chi doc ca ton, khong quet toan bang (`596453d`)
- fix(khieu-nai): tra cuu rieng theo ID Truy xuat (khong dung nham API id_lada) (`0202c12`)
- feat(khieu-nai): chuong thong bao cuon vo han 10 dong/lan + 3 the Tong/Chua doc/Da doc (`d960818`)
- fix(khieu-nai): uu tien gop nhom trung lap theo ID Truy xuat; bo doan dia chinh moi khong co that (`2880a9a`)
- fix(khieu-nai): sua sai dia chinh cu/moi khi tra cuu ID Lada (`82d43fa`)
- fix(khieu-nai): doi ten "ID Truy van" -> "ID Truy xuat"; sua tra cuu ID Lada thieu du lieu (`b39380f`)
- fix(khieu-nai): loc trung-lap/tai-phat theo thang; them so ca vao nut loc nhanh (`d839cf9`)
- fix(khieu-nai): dem du ca tu tiep nhan + loai ca huy khoi tai phat; them dinh kem khi tao moi (`8306a27`)
- feat(khieu-nai): them dinh kem anh/video (Google Drive) khi bao ca (`2e295c2`)
- feat(khieu-nai): them "Bao cao theo ngay" (SL/ty le, loc 6 chieu, mo rong duoc theo tuan/thang) (`0993bb6`)
- fix(khieu-nai): chan COUNT(*) quet toan bang khi danh sach khong loc gi (`2c58fa4`)
- feat(khieu-nai): nhom lai UI "Thong tin dau vao" theo 5 khu vuc de de kiem soat (`918e3ae`)
- feat(khieu-nai): them nut loc nhanh trang thai (Tat ca/Tat ca ton/Cho tiep nhan/...) o danh sach (`4c42e60`)
- feat(khieu-nai): loc Trang chu + Bao cao theo thang, tranh quet toan bo lich su khi du lieu tang (`a89d0b1`)
- fix(khieu-nai): hover dong danh sach tang dam mau theo muc do thay vi xam chung (`2e1b1c0`)
- feat(khieu-nai): gach ngang + mo dong don da Huy trong danh sach de de phan biet (`772f0b5`)
- feat(khieu-nai): luu ID Truy van vao DB, hien/sua duoc o trang chi tiet nhu ID Lada (`2c78353`)
- feat(khieu-nai): cho CSKH/TN CSKH sua thong tin don goc truoc khi chot, du dang qua han giai trinh (`5e8dbda`)
- fix(ui): sua bug con tro nhay khoi textarea khi go, va thieu Tinh moi tren danh sach (`b4f762a`)
- fix(khieu-nai): chan huy don nhieu lan - thieu chan trang thai da la "Huy" (`c0f36a6`)
- feat(khieu-nai): them 3 nut loc nhanh Nguon (Tat ca/NSKX/3T), thu gon 4 o ID ve 1 dong (`6c4ff5d`)
- feat(khieu-nai): doi nhan hien thi Nguon "CRM Karofi/Lada" -> "3T/NSKX" (`ad2a710`)
- feat(khieu-nai): them o "ID Truy van" trong Tra cuu nhanh theo ID (`596849a`)
- feat(nguoi-dung): dong bo danh ba ETX nhan su, tu duyet NV Sale + khoa/mo khoa theo trang thai lam viec (`25fbdc0`)
- feat(trang-chu): sua KPI Ton dong CRM, them the Cho TN CSKH + Qua han giai trinh (`735b77d`)
- fix(chuong): doi popover sang Drawer truot canh phai, tham khao linh-kien-app (`3a25029`)
- feat(khieu-nai): QL chot truc tiep tu "Dang xu ly", bo qua buoc Dong ca (`3d9eaa5`)
- feat(khieu-nai): them truong Nguon (Lada/CRM) cho don khieu nai (`58a10af`)
- fix(trang-chu): them nut Huy/Tao phan anh cho popup tao moi tren Trang chu (`9973b7d`)

### 2026-09-17
- feat(khieu-nai): tich hop tra cuu ID Lada voi he thong Center3T (`a6c81a0`)

### 2026-09-12
- fix(trang-chu): xoa het bo loc cu khi bam KPI "Tong phan anh" (`78fc256`)

### 2026-09-10
- feat(vai-tro): mo rong quyen TN CSKH/QL, chot hang loat, chuong thong bao (`6964239`)
- fix(khieu-nai): tranh trung ID khi tao nhieu don gan nhu dong thoi (`2a0cda4`)
- fix(combobox): sua bug danh sach dropdown bi cat mat trong khung cuon (`9edf998`)
- feat(detail): gop banner canh bao vao icon (!) thu gon, lam noi bat PT tren thanh tieu de (`6c0edc3`)
- feat(bao-cao): them bao cao Chot loi (theo thang/tinh/nhom yeu cau/nhom van de/nguon tao/nguoi tao) (`4f147c8`)
- feat(form): xac nhan truoc khi dien tu ID CRM/Lada, mo rong so sanh + log tien trinh; tab mobile; thu gon filter; sua thu tu trung lap (`6433033`)

### 2026-09-09
- fix(popup): sua loi mau Gap/Xoa diu khong hien tren vien popup (chi Nghiem trong hoat dong) (`2547561`)
- fix(ui): tach mau Trung binh khac Gap (tim/xanh la ro rang) + tra fieldset ve nen trang (`82bc7ee`)
- fix(form): vien mau muc do/VIP ap len khung popup ngoai cung, khong to len vung nhap; sap lai thu tu Muc do (`ab583b1`)
- feat(scale+ui): index cho du lieu tang manh, filter thang dong, sua vien VIP khong tat + mau muc do trung (`3f1d9ee`)
- feat(form): to mau + vien VIP ngay khi chon Muc do / Phan loai KH luc tao phan anh (`13f8adb`)
- feat(phan-anh): them cot So gio xu ly + to mau dong theo muc do, vien vang KH VIP (`31f102f`)
- feat(menu+phan-anh): dua Bao cao len canh Trang chu, them filter thoi gian ton + sort theo cot (`5b4dbfd`)
- feat(bao-cao): them bao cao SLA + ca trung lap/tai phat ID Lada, danh sach don lien quan trong chi tiet (`a623b8b`)
- fix(form): tra cuu ID CRM luon ghi de Model, cac field khac giu nguyen quy tac chi dien khi trong (`94bea4c`)
- feat: bat buoc CSKH tiep nhan truoc khi sua + tach vai tro KTV thanh NV Sale/Tong dai vien (`35297e4`)
- feat(detail): "Tiến trình & lịch sử" dạng timeline + gọn "Đồng bộ CRM Karofi" (`bb99e6b`)
- feat(crm/lada): timeline giải trình + tab UI chi tiết học theo dvbh (`58f3339`)
- fix(crm-lookup): dùng Service Binding thay fetch() thẳng URL sang dvbh (`43cbbbc`)
- Đợt 4: consolidate banner Tạo mới, tách 2 khối form, nút đánh giá lỗi, gộp Thông tin khác, giải trình quá hạn 24h, KTV chỉ xem ca của mình, sidebar thu gọn (`846450e`)
- Nhat ky he thong + mau theo Muc do/cam co + gon form Tao phan anh (`cf61954`)

### 2026-09-08
- Cân đối lại form Tạo phản ánh: gọn, hợp nhập liệu (`9e4182d`)
- Địa chính mới 2025: khối "cũ" + "mới" song song, tra cứu CRM ưu tiên khớp mới (`405f2c8`)
- Phase 11: đổi tên "phản ánh", form tạo mới theo section + tra cứu ID, địa lý cascading (`ea09fea`)
- style(ui): phân biệt vùng dữ liệu bằng màu, ô nhập có viền rõ, thu gọn khoảng cách (`5726550`)
- fix(ui): popup Chi tiết KN và Tạo KN chiếm 95% màn hình (đúng yêu cầu) (`3ddaf89`)
- feat(chi-tiet-kn): cắm cờ thành nút riêng, cố định trên tiêu đề (`9810b9e`)
- redesign(chi-tiet + tạo KN): popup tra cứu + nhập liệu qua nút riêng (`1a7c1f5`)
- redesign(chi-tiet-kn): popup 95% màn hình, chia vùng có màu, action bar cố định top (`e19cb12`)
- docs: nhật ký thực hiện đợt 3 (`815554f`)
- fix(ux): đợt 3 — chống mất dữ liệu Chi tiết, icon điều hướng, nhóm tab Cấu hình (`e19137f`)
- docs: nhật ký thực hiện đợt 2 (`cc1dae9`)
- fix(ux): P1 đợt 2 — Danh sách, Người dùng, Cấu hình, điều hướng KPI (`f7f9caa`)
- docs: nhật ký thực hiện đợt 1 (`01a70ec`)
- fix(ux): P0 rà soát 09/2026 — nhập liệu, phiên, toàn vẹn hồ sơ (`af1caa6`)
- docs: kế hoạch sửa UX theo rà soát 09/2026 + quyết định chủ dự án (`2422e17`)

### 2026-09-07
- Add creatable/searchable comboboxes and mobile bottom nav + card list (`f53b53f`)
- Fix remaining listdown/free-text mismatches vs Ma tran spec (`658c962`)
- Rework role permission matrix per business review (`0df4713`)
- Allow all non-Viewer roles to create new complaints (`c4c2506`)
- Initial commit: independent complaint-tracking app (3T) (`8d65dab`)
