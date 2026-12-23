# Spec BRD MAY-00996 — dựng: python ~/.claude/mau-BRD/dung_brd.py thiet-ke/MAY-00996-loc-nhan-vien-xu-ly.spec.py thiet-ke/MAY-00996-loc-nhan-vien-xu-ly.html
RAIL = ('<div class="rail" style="background:linear-gradient(#8b5cf6,#5b21b6)"><div class="lg"></div>'
        '<div class="it">Trang chủ</div><div class="it on">Báo cáo</div><div class="it">Phản ánh</div></div>')


def menu(on):
    m = lambda t: f'<div class="m sub{" on" if t == on else ""}">{t}</div>'
    return ('<div class="menu2"><h4>Báo cáo</h4><div class="mo-ta">Hiệu suất xử lý phản ánh</div><div class="nh">Báo cáo</div>'
            + m("Tổng quan tháng") + m("Vận hành hằng ngày") + m("Tốc độ xử lý")
            + '<div class="nh">Chuyên đề</div>' + m("SLA theo thời gian xử lý") + m("Cơ cấu lỗi đã chốt") + m("Theo người tiếp nhận") + '</div>')


def hdr(tab, loc):
    t = lambda x: f'<span class="{"on" if x == tab else ""}">{x}</span>'
    return (f'<div class="hdr"><h2>Báo cáo</h2><div>{loc}</div></div>'
            f'<div class="tabs">{t("Tổng quan tháng")}{t("Vận hành hằng ngày")}{t("Tốc độ xử lý")}</div>')


LOC_THANG = ('<span class="chip">3T ▾</span><span class="chip">Mọi nhóm yêu cầu ▾</span>'
             '<span class="chip on">👤 Nhân viên xử lý: Nguyễn A +1 ×</span><span class="chip">Tháng 11/2026 ▾</span>')

KPI = ('<div class="kv4" style="display:grid;grid-template-columns:repeat(4,1fr)"><div><small>Tổng ca phát sinh</small><b>71</b></div><div><small>Đã kết thúc</small><b>76</b></div>'
       '<div><small>TB thời gian xử lý</small><b>3,1 ngày</b></div><div><small>Tỷ lệ hoàn thành 48h</small><b>38,2%</b></div></div>')

BANG_NV = ('<table class="lon"><tr><th>Nhân viên xử lý</th><th class="r">Ca phát sinh</th><th class="r">Đã kết thúc</th><th class="r">Đang tồn</th>'
           '<th class="r">TB xử lý (ngày)</th><th class="r">HT 48h</th><th class="r">Tỷ lệ có lỗi</th><th class="r">Quá hạn giải trình</th></tr>'
           '<tr><td><b>Nguyễn A</b></td><td class="r">42</td><td class="r">45</td><td class="r">0</td><td class="r">2,8</td><td class="r">41,0%</td><td class="r">60,0%</td><td class="r">0</td></tr>'
           '<tr><td><b>Trần B</b></td><td class="r">29</td><td class="r">31</td><td class="r">0</td><td class="r">3,5</td><td class="r">33,9%</td><td class="r">64,5%</td><td class="r">0</td></tr>'
           '<tr><td>Lê C</td><td class="r">58</td><td class="r">60</td><td class="r">0</td><td class="r">4,2</td><td class="r">25,0%</td><td class="r">63,3%</td><td class="r">0</td></tr>'
           '<tr><td>(Chưa có người xử lý)</td><td class="r">0</td><td class="r">—</td><td class="r">0</td><td class="r">—</td><td class="r">—</td><td class="r">—</td><td class="r">—</td></tr>'
           '<tr><td><b>Tổng (khớp thẻ số tháng)</b></td><td class="r"><b>279</b></td><td class="r"><b>294</b></td><td class="r"><b>0</b></td><td class="r"><b>3,6</b></td><td class="r"><b>33,7%</b></td><td class="r"><b>62,6%</b></td><td class="r"><b>0</b></td></tr></table>')

POP_CHON = ('<div class="fs"><div class="pop" style="max-width:360px;margin:0 auto"><div class="ph"><b>Nhân viên xử lý</b><span>×</span></div><div class="pb">'
            '<div class="in">🔍 Tìm tên (không dấu)…</div><p class="lu">Chọn tất cả · Bỏ chọn · không tick = mọi nhân viên</p>'
            '<div>☑ Nguyễn A <span class="n">42</span></div><div>☑ Trần B <span class="n">29</span></div><div>☐ Lê C <span class="n">58</span></div>'
            '<div>☐ … 4 người khác</div><div>☐ (Chưa có người xử lý) <span class="n">0</span></div></div>'
            '<div class="pf"><span class="btn">Bỏ chọn</span><span class="btn p">Áp dụng (2 người)</span></div></div></div>')

MB_THANG = ('<div class="mb"><div class="top"><span>Báo cáo · 11/2026</span><span class="chip on">👤 2 ×</span></div>'
            '<div style="padding:8px">' + KPI + '<div class="dg"><span><b>Nguyễn A</b><br><small>42 ca · HT 48h 41,0% · lỗi 60,0%</small></span><span class="st da">2,8 ngày</span></div>'
            '<div class="dg"><span><b>Trần B</b><br><small>29 ca · HT 48h 33,9% · lỗi 64,5%</small></span><span class="st toi">3,5 ngày</span></div></div>'
            '<div class="ft"><span>Trang chủ</span><span class="on">Báo cáo</span><span>Phản ánh</span></div></div>')

BRD = {
    "ten": "Báo cáo hiệu suất — lọc & tách theo nhân viên xử lý",
    "ban": 2, "ngay": "23/12/2026", "lan": "đầy đủ", "ma_may": "MAY-00996",
    "thay": "Thay bản 1 (chữ)", "trang_thai": "Chờ Giám đốc duyệt",
    "phu": "App Khiếu nại 3T (Tiếp nhận phản ánh) › Báo cáo. Mỗi bước: thẻ đầu (ai · ở đâu · khi nào · kết quả · app ghi), thao tác theo thứ tự, "
           "màn hình máy tính và điện thoại. Số minh hoạ tháng 11/2026 (thẻ tổng là số thật, tên nhân viên minh hoạ).",
    "hien_trang": [
        "Báo cáo có 3 tab: <b>Tổng quan tháng</b> (lọc Công ty · Nhóm yêu cầu · Tháng), <b>Vận hành hằng ngày</b> (lọc Người tiếp nhận nhưng chỉ chọn 1 người), "
        "<b>Tốc độ xử lý</b> (lọc kỳ · khoảng ngày · phân loại).",
        "Tổng quan tháng và Tốc độ xử lý <b>không lọc được theo nhân viên</b>: tổng ca, đã kết thúc, đang tồn, thời gian xử lý, tỷ lệ 48h, tỷ lệ lỗi, SLA, "
        "cơ cấu lỗi, tái phát chỉ có số chung → không biết ai chậm, ai tồn nhiều, ai nhiều lỗi.",
        "Số thật từ 01/11/2026: 2.511 ca (không tính huỷ), <b>7 nhân viên xử lý</b>; chỉ 11 ca có người phụ trách khác người tiếp nhận ban đầu (do giao lại).",
    ],
    "khung_chung": "<b>Khung chung:</b> Báo cáo › 3 tab trên thanh trên. Ô <b>👤 Nhân viên xử lý</b> nằm <b>cùng 1 dòng</b> thanh trên với Công ty / Nhóm yêu cầu / Tháng "
                   "(không thêm dòng 2); hẹp thì rút nhãn thành “👤 2”. Ô <b>chọn nhiều</b> có checkbox: tìm không dấu, Chọn tất cả / Bỏ chọn, số ca cạnh tên, "
                   "không tick = mọi người; đang lọc có viền màu + nút × xoá nhanh.<br><b>Lọc tính trên toàn bộ dữ liệu</b> (máy chủ), áp cho mọi thẻ số, biểu đồ "
                   "và danh sách ca mở ra khi bấm số. Nhiều người = cộng gộp; kết hợp bộ lọc khác = phải thoả tất cả. <b>Không đổi công thức nào.</b>",
    "cot_buoc": ["#", "Bước", "Ai", "Ở đâu", "Khi nào", "Kết quả"],
    "buoc": [
        {"so": 1, "ten": "Lọc theo nhân viên", "mo_ta": "chọn 1 hoặc nhiều người, mọi số của tháng lọc theo",
         "ai": "<b>QL · TN CSKH · Admin</b> (Giám đốc / Viewer xem)", "o_dau_ngan": "Tổng quan tháng · thanh trên", "han": "họp giao ban, đánh giá tháng",
         "o_dau": "Báo cáo › <b>Tổng quan tháng</b> › ô <kbd>👤 Nhân viên xử lý</kbd>", "khi_nao": "Bất kỳ lúc nào; thường cuối tháng / họp giao ban",
         "trang_thai": "Số đã lọc theo người", "app_ghi": "Không ghi dữ liệu — chỉ đọc; nhớ lựa chọn trên đường dẫn để gửi link cho người khác",
         "thao_tac": ["Mở <kbd>Báo cáo</kbd> › <kbd>Tổng quan tháng</kbd>, chọn tháng / công ty như hiện nay.",
                      "Bấm <kbd>👤 Nhân viên xử lý</kbd> ⇒ popup (điện thoại: tấm trượt) ⇒ tìm tên, tick 1 hoặc nhiều người ⇒ <kbd>Áp dụng</kbd>.",
                      "Mọi thẻ số (tổng ca, đã kết thúc, đang tồn, TB xử lý, 48h, tỷ lệ lỗi, tái phát), SLA, cơ cấu lỗi tính lại cho người đã chọn.",
                      "Bấm vào số bất kỳ ⇒ danh sách đúng các ca của người đó. Bấm <kbd>×</kbd> trên ô ⇒ bỏ lọc, về số cả nhóm."],
         "ghi_lai": ["Không thêm dữ liệu. Nhân viên xử lý = <b>người phụ trách hiện tại</b> của ca (chờ Giám đốc chốt, câu 1 — đề xuất B).",
                     "“Tái phát” khi lọc theo người chỉ tính nhóm tái phát có ít nhất 1 ca của người đó (ghi chú dưới thẻ số)."],
         "man_hinh": [
             {"tieu_de": "Màn hình bước 1 — máy tính",
              "html": '<div class="mk">' + RAIL + menu("Tổng quan tháng") + '<div class="main">' + hdr("Tổng quan tháng", LOC_THANG) + KPI
                      + '<p class="lu">Đang lọc 2 nhân viên · 71 / 279 ca phát sinh trong tháng</p></div></div>',
              "chu_thich": "Ô Nhân viên xử lý cùng dòng với các bộ lọc cũ; đang lọc thì viền xanh + ×, thẻ số chỉ còn số của 2 người."},
             {"tieu_de": "Popup chọn nhân viên — máy tính", "html": POP_CHON,
              "chu_thich": "Chọn nhiều có checkbox, tìm không dấu, số ca cạnh tên, có mục “(Chưa có người xử lý)” cho ca chờ tiếp nhận."},
         ]},
        {"so": 2, "ten": "Bảng hiệu suất theo nhân viên", "mo_ta": "so sánh từng người, dòng Tổng khớp số tháng",
         "ai": "<b>QL · TN CSKH · Admin</b>", "o_dau_ngan": "Tổng quan tháng · bảng mới", "han": "cuối tháng",
         "o_dau": "Báo cáo › Tổng quan tháng › khối <b>Hiệu suất theo nhân viên xử lý</b> (dưới thẻ số)", "khi_nao": "Đánh giá tháng, giao việc, thưởng / nhắc nhở",
         "trang_thai": "Đã so sánh từng người", "app_ghi": "Không ghi — chỉ đọc; xuất Excel đủ cột",
         "thao_tac": ["Kéo xuống khối <b>Hiệu suất theo nhân viên xử lý</b>: mỗi dòng 1 người, theo tháng / công ty / nhóm yêu cầu đang chọn.",
                      "Bấm tiêu đề cột để sắp xếp (vd TB xử lý giảm dần ⇒ người chậm nhất lên đầu); lọc trên tiêu đề cột kiểu Excel.",
                      "Bấm số trong ô ⇒ danh sách ca tương ứng của người đó (vd 0 ca quá hạn giải trình).",
                      "<kbd>Excel</kbd> trên thanh trên ⇒ tải bảng đủ cột."],
         "ghi_lai": ["Cột: Ca phát sinh · Đã kết thúc · Đang tồn · TB thời gian xử lý · Tỷ lệ hoàn thành 48h · Tỷ lệ ca có lỗi · Ca quá hạn giải trình.",
                     "Cách tính giữ đúng công thức thẻ số tổng; dòng <b>Tổng</b> = số tháng (kiểm tra chéo)."],
         "man_hinh": [
             {"tieu_de": "Màn hình bước 2 — máy tính",
              "html": '<div class="mk">' + RAIL + menu("Tổng quan tháng") + '<div class="main">'
                      + hdr("Tổng quan tháng", '<span class="chip">3T ▾</span><span class="chip">👤 Nhân viên xử lý ▾</span><span class="chip">Tháng 11/2026 ▾</span><span class="btn">Excel</span>')
                      + '<b>Hiệu suất theo nhân viên xử lý</b> <span class="lu">7 người · bấm tiêu đề để sắp xếp</span>' + BANG_NV + '</div></div>',
              "chu_thich": "Bảng kiểu Excel; dòng Tổng khớp thẻ số tháng (279 · 294 · 3,6 ngày · 33,7% · 62,6% là số thật 11/2026)."},
             {"tieu_de": "Màn hình bước 1–2 — điện thoại", "html": MB_THANG,
              "chu_thich": "Điện thoại: chip 👤 trên thanh trên, bảng hiện dạng thẻ từng người; bấm thẻ ⇒ danh sách ca."},
         ]},
        {"so": 3, "ten": "Tốc độ xử lý theo nhân viên", "mo_ta": "cùng ô lọc, áp cho bảng tốc độ theo mốc",
         "ai": "<b>QL · TN CSKH · Admin</b>", "o_dau_ngan": "Tốc độ xử lý · thanh trên", "han": "theo dõi theo ngày / tuần / tháng",
         "o_dau": "Báo cáo › <b>Tốc độ xử lý</b> › ô <kbd>👤 Nhân viên xử lý</kbd>", "khi_nao": "Theo dõi xu hướng tốc độ của 1 người / nhóm người",
         "trang_thai": "Tốc độ đã lọc theo người", "app_ghi": "Không ghi — chỉ đọc",
         "thao_tac": ["Mở tab <kbd>Tốc độ xử lý</kbd>, chọn kỳ (ngày / tuần / tháng), khoảng ngày như hiện nay.",
                      "Tick nhân viên ở ô <kbd>👤 Nhân viên xử lý</kbd> ⇒ số lượng và thời gian trung bình từng mốc tính lại cho người đã chọn.",
                      "Bỏ lọc bằng <kbd>×</kbd>."],
         "ghi_lai": ["Không thêm dữ liệu; mốc thời gian giữ nguyên cách tính hiện tại."]},
        {"so": 4, "ten": "Vận hành hằng ngày chọn nhiều người", "mo_ta": "đổi ô Người tiếp nhận từ chọn 1 sang chọn nhiều",
         "ai": "<b>QL · TN CSKH · CSKH</b>", "o_dau_ngan": "Vận hành hằng ngày · thanh trên", "han": "hằng ngày",
         "o_dau": "Báo cáo › <b>Vận hành hằng ngày</b> › ô <kbd>Người tiếp nhận</kbd>", "khi_nao": "Xem nhanh việc trong ngày của 1 nhóm người",
         "trang_thai": "Số trong ngày lọc theo nhóm người", "app_ghi": "Không ghi — chỉ đọc; link cũ chọn 1 người vẫn mở đúng",
         "thao_tac": ["Ô <kbd>Người tiếp nhận</kbd> đổi sang kiểu chọn nhiều giống bước 1.",
                      "Link / bộ lọc đã lưu chọn 1 người vẫn mở đúng người đó."],
         "ghi_lai": ["Không thêm dữ liệu."]},
    ],
    "phan_quyen": {"tieu_de": "Phân quyền (giữ như hiện nay)", "cot": ["Vai", "Làm gì", "Thấy số của người khác", "Cài thế nào"],
                   "dong": [["<b>QL · Admin</b>", "Lọc, xem bảng, xuất Excel", "✓", "Không đổi"],
                            ["<b>TN CSKH · CSKH</b>", "Lọc, xem bảng", "✓ (chờ chốt câu 3)", "Không đổi"],
                            ["<b>Viewer · Giám đốc</b>", "Xem", "✓", "Không đổi"],
                            ["NV Sale · Tổng đài viên", "Không vào Báo cáo", "—", "Không đổi"]]},
    "anh_huong": [
        ("Không thay đổi", "Luồng trạng thái ca, phân quyền thao tác, cách tính 24h / 48h / SLA / tỷ lệ lỗi, dữ liệu ca. Không chọn nhân viên ⇒ mọi số giữ nguyên."),
        ("Hệ thống liên quan", "Không đổi phần gửi số sang DVBH và App Mục tiêu. Không đổi cơ sở dữ liệu (đã có sẵn chỉ mục theo người phụ trách)."),
        ("Chi phí", "Không phát sinh chi phí dịch vụ ngoài; 1 người làm (Chuyên gia AI)."),
        ("Thời gian", "~1,5 ngày làm việc sau khi duyệt: 0,5 tính số · 0,5 giao diện · 0,5 kiểm thử, triển khai, tài liệu."),
        ("Cách kiểm", "Không chọn ⇒ số giống hệt trước · chọn 1 người ⇒ thẻ số = dòng người đó trong bảng, bấm số ra đúng ca · chọn nhiều ⇒ cộng đúng, "
                      "tỷ lệ tính lại · tổng các dòng = số tháng · thanh trên vẫn 1 dòng, điện thoại 375px không tràn ngang."),
    ],
    "xin_chot": [
        "<b>“Nhân viên xử lý” là ai?</b>" + ab("A · Người bấm Tiếp nhận ban đầu", "Ca giao lại từ Lê C sang Nguyễn A ⇒ vẫn tính cho <b>Lê C</b>.",
                                                "Người đã giao ca đi vẫn bị tính chậm / lỗi của ca.",
                                                "B · Người phụ trách hiện tại", "Ca giao lại ⇒ tính cho <b>Nguyễn A</b>.",
                                                "Đúng người đang chịu trách nhiệm ca tới lúc đóng.")
        + "Hai cách chỉ lệch 11 / 2.511 ca. Em đề xuất <b>B</b>. Chị chọn A hay B?",
        "<b>Ca đã giao lại</b> tính hết cho người hiện tại hay chia đôi? Em đề xuất tính hết cho người phụ trách hiện tại (đơn giản, không ra số lẻ).",
        "<b>CSKH có xem được số của đồng nghiệp?</b> Em đề xuất giữ như hiện nay (ai vào được Báo cáo thì xem tất cả) — minh bạch để tự so sánh.",
        "<b>Làm cả bộ lọc và bảng hiệu suất</b>, hay chỉ bộ lọc? Em đề xuất làm cả hai: bộ lọc để soi 1 người, bảng để so sánh nhiều người.",
    ],
    "ban_cu": ['bản 1 (dạng chữ, 23/12/2026 — file BRD_MAY-00996_loc_nhan_vien_xu_ly.md, xem lịch sử Git commit d3d2917)'],
}
