"""Chụp ảnh hướng dẫn: bấm thật từng bước trên app chạy local với du_lieu_mau.py. Khung đỏ = chỗ cần bấm.
Dùng: python huong-dan/cong-cu/chup.py <file.sql.json> [sale] [cskh] [tn] [ql] [admin] [xem]
Máy chủ: wrangler dev --local --port 8797 --persist-to <thư mục tạm> --env-file <SESSION_SECRET=chi-de-chup-anh>"""
import base64, hashlib, hmac, json, os, re, sys, time
from playwright.sync_api import sync_playwright
URL = "http://localhost:8797"; ANH = os.path.join(os.path.dirname(__file__), "..", "anh"); MA = json.load(open(sys.argv[1]))
def tok(e):
    b = lambda x: base64.urlsafe_b64encode(x).rstrip(b"=").decode(); n = int(time.time())
    h = b(b'{"alg":"HS256","typ":"JWT"}') + "." + b(json.dumps({"email": e, "iat": n, "exp": n + 9999}).encode())
    return h + "." + b(hmac.new(b"chi-de-chup-anh", h.encode(), hashlib.sha256).digest())
class May:
    def __init__(s, br, email, dt=False):
        s.dt = dt
        s.ctx = br.new_context(viewport={"width": 390, "height": 780} if dt else {"width": 1280, "height": 780}, device_scale_factor=2 if dt else 1.25, is_mobile=dt, has_touch=dt)
        if email: s.ctx.add_cookies([{"name": "khieunai_session", "value": tok(email), "url": URL}])
        s.p = s.ctx.new_page(); s.p.set_default_timeout(6000)
    def mo(s, duong="/", cho=None):
        s.p.goto(URL + duong); s.p.wait_for_load_state("networkidle")
        if cho: s.p.get_by_text(cho).first.wait_for()
        return s
    def nut(s, ten, exact=False, trong=None):
        return (trong or s.p).get_by_role("button", name=ten, exact=exact).locator("visible=true").first
    def chu(s, t): return s.p.get_by_text(t).locator("visible=true").first
    def chup(s, ten, *khung, cao=None):
        s.p.wait_for_timeout(350)
        if s.p.get_by_text(re.compile("Không thể tải|Đang tải\\.\\.\\.")).locator("visible=true").count(): raise SystemExit(f"TRANG LOI khi chup {ten}")
        for k in khung: k.scroll_into_view_if_needed()
        s.p.wait_for_timeout(150)
        for k in khung:
            b = k.bounding_box()
            s.p.evaluate("""b=>{const d=document.createElement('div');d.className='hd-khung';d.style.cssText=`position:fixed;z-index:99999;pointer-events:none;border:3px solid #ff3b30;border-radius:12px;box-shadow:0 0 0 4px rgba(255,59,48,.22);left:${b.x-5}px;top:${b.y-5}px;width:${b.width+10}px;height:${b.height+10}px;box-sizing:border-box`;document.body.appendChild(d)}""", b)
        kw = {"clip": {"x": 0, "y": 0, "width": s.p.viewport_size["width"], "height": cao}} if cao else {}
        s.p.screenshot(path=os.path.join(ANH, ten + ".jpg"), type="jpeg", quality=80, **kw)
        s.p.evaluate("document.querySelectorAll('.hd-khung').forEach(x=>x.remove())")
        print("  ", ten)
    def ds(s):
        s.mo("/"); s.menu("Phản ánh"); s.p.wait_for_timeout(500); return s
    def ca(s, k): return s.mo("/?ca=" + MA[k], MA[k])
    def chon(s, nhan, v):  # ô gõ tìm (Combobox)
        o = s.p.locator("label:visible, div:visible").filter(has_text=nhan).last.locator("xpath=ancestor-or-self::*[.//input][1]").locator("input").first
        o.click(); o.fill(v); s.p.wait_for_timeout(300); s.p.keyboard.press("Enter"); return o
    def nghi(s, ms=3600): s.p.wait_for_timeout(ms); return s  # đợi thông báo nhanh tắt
    def menu(s, ten): s.p.locator("nav.nav a", has_text=ten).click(); s.p.wait_for_load_state("networkidle")
def anh_hoa_don(p="hoa-don-mau.png"):
    from PIL import Image, ImageDraw, ImageFont
    f = os.path.join(os.path.dirname(sys.argv[1]), p); im = Image.new("RGB", (900, 900), "#fdfcf6"); d = ImageDraw.Draw(im); F = lambda c: ImageFont.truetype("arial.ttf", c)
    d.rectangle((40, 40, 860, 860), outline="#888", width=4)
    for y, t, c in [(90, "HOÁ ĐƠN (ẢNH MẪU)", 52), (220, "Mã phiếu: P10383", 58), (320, "ID Lada: B1391729", 58), (450, "Khách: Nguyễn Văn Mẫu", 40), (520, "Sản phẩm: Karofi KAD-X39", 40)]: d.text((90, y), t, fill="#222", font=F(c))
    im.save(f); return f

def sale(br):
    m = May(br, None, True).mo("/"); m.chup("chung-dang-nhap", m.chu("Đăng nhập với Google"))
    m = May(br, "sale@mau.vn", True).mo("/"); m.chup("sale-trang-chu", m.nut("Tạo phản ánh"))
    m.nut("Tạo phản ánh").click(); m.chup("sale-chon-cach", m.chu("Tạo nhanh bằng ảnh"))
    m.chu("Tạo nhanh bằng ảnh").click(); hop = m.p.get_by_role("dialog").last
    o = m.p.get_by_role("radiogroup"); m.chup("sale-4-cach", o)
    m.p.get_by_role("radio", name="Ảnh").click(); m.p.locator("input[type=file][accept='image/*']").first.set_input_files(anh_hoa_don()); m.p.wait_for_timeout(600)
    m.chup("sale-cach-anh", m.p.get_by_role("radio", name="Ảnh"), m.p.get_by_text("+ Thêm ảnh").first)
    m.p.get_by_role("button", name="Xoá ảnh").first.click()
    m.p.get_by_role("radio", name="ID Lada").click(); m.p.get_by_placeholder("B1391729").fill("B1391003"); m.nut("Tra cứu").click(); m.p.wait_for_timeout(1500)
    m.chup("sale-tra-cuu", m.p.get_by_placeholder("B1391729"), m.nut("Tra cứu"))
    m.p.get_by_role("dialog").last.locator("select").last.scroll_into_view_if_needed(); m.p.locator("textarea").first.fill("Khách báo máy không ra nước từ tối qua, đèn báo đỏ. Khách cần xử lý trong ngày.")
    m.chup("sale-mo-ta", m.p.get_by_role("dialog").last.locator("select").last, m.p.locator("textarea").first)
    nut = m.p.get_by_role("dialog").last.get_by_role("button", name="Tạo phản ánh"); m.chup("sale-bam-tao", nut); nut.click(); m.p.wait_for_timeout(1500); m.chup("sale-tao-xong")
    m.mo("/?ca=" + MA["CHOTN"], MA["CHOTN"]); m.chup("sale-theo-doi", m.p.locator(".luong, .luongc, .tl").first if m.p.locator(".luong, .luongc, .tl").count() else m.chu(MA["CHOTN"]))
    m = May(br, "sale@mau.vn").mo("/?ca=" + MA["CHOT"], MA["CHOT"]); m.chup("sale-chi-tiet-mt")
    m.ds(); m.chup("sale-danh-sach-mt", m.p.locator(".srch input"))
    m.nut("Tạo phản ánh").click(); m.chu("Tạo đầy đủ").click(); m.p.wait_for_timeout(500); m.chup("sale-day-du-mt")
def cskh(br):
    d = May(br, "cskh@mau.vn", True).mo("/"); d.chup("cskh-trang-chu-dt", d.nut("Mở ca đầu tiên"))
    m = May(br, "cskh@mau.vn").mo("/"); m.chup("cskh-trang-chu", m.p.locator("nav.nav a", has_text="Thông báo"), m.nut("Mở ca đầu tiên"))
    m.p.locator("nav.nav a", has_text="Thông báo").click(); m.chup("cskh-thong-bao"); m.p.keyboard.press("Escape")
    m.mo("/?ca=" + MA["VIP"], MA["VIP"]); m.chup("cskh-tiep-nhan", m.nut("Tiếp nhận phản ánh")); m.nut("Tiếp nhận phản ánh").click(); m.nghi(); m.chup("cskh-phan-loai", m.nut("Phân loại ngay"))
    m.nut("Phân loại ngay").click(); m.p.wait_for_timeout(500); m.chup("cskh-sua-thong-tin"); m.p.keyboard.press("Escape")
    m.mo("/?ca=" + MA["CHOTN2"], MA["CHOTN2"]); m.nut("Tiếp nhận phản ánh").click(); m.nghi(); m.chup("cskh-ma-p", m.nut("Đồng bộ mã P"))
    m.ds(); m.chup("cskh-danh-sach", m.p.locator("aside.side"), m.nut("Quá hạn giải trình"))
    m.mo("/?ca=" + MA["QUAHAN"], MA["QUAHAN"]); m.chup("cskh-qua-han", m.nut("Ghi chú giải trình")); m.nut("Ghi chú giải trình").click(); m.p.wait_for_timeout(400)
    m.p.locator("textarea:visible").last.fill("Kỹ thuật viên hết lõi số 2, kho báo 14h có hàng. Đã gọi khách xin lùi sang chiều nay."); s = m.chon("Lý do xử lý chậm", "Do công ty thiếu linh kiện")
    m.chup("cskh-giai-trinh", m.p.locator("textarea:visible").last, s, m.nut("Thêm ghi chú")); m.nut("Thêm ghi chú").click(); m.p.wait_for_timeout(1000); m.chup("cskh-giai-trinh-xong")
    m.mo("/?ca=" + MA["DANHGIA"], MA["DANHGIA"]); m.p.get_by_role("button", name="Đồng bộ CRM Karofi").first.click(); m.chup("cskh-crm", m.p.get_by_role("button", name="Đồng bộ CRM Karofi").first)
    m.nut("Đánh giá lỗi").click(); m.p.wait_for_timeout(500); 
    for i, v in enumerate(["Không", "Có", "Không", "Không", "Không"]): m.p.get_by_role("button", name=v, exact=True).locator("visible=true").nth(i).click()
    m.chup("cskh-danh-gia-loi", m.nut("Lưu đánh giá lỗi")); m.nut("Lưu đánh giá lỗi").click(); m.nghi(); m.chup("cskh-danh-gia-xong"); m.p.locator("button.btn.sm:visible", has_text="⋯").last.click(); m.p.wait_for_timeout(300); m.chup("cskh-thao-tac-khac"); m.p.get_by_text("Hủy phản ánh").last.click(); m.p.wait_for_timeout(400); m.chup("cskh-huy")
    m.ds();
    m.p.locator(".fbtn").click(); m.p.wait_for_timeout(400); m.chup("cskh-bo-loc")
def tn(br):
    d = May(br, "tn@mau.vn", True).ca("DONGCA"); d.chup("tn-dong-ca-dt", d.nut("Đóng ca"))
    m = May(br, "tn@mau.vn").mo("/"); m.chup("tn-trang-chu", m.nut("Mở ca đầu tiên"))
    m.ds(); m.nut("Chờ TN CSKH").click(); m.p.wait_for_timeout(800); m.chup("tn-can-chu-y", m.p.locator("header.top .tabs"))
    m.ca("KHAC"); m.p.get_by_role("button", name="Nhận", exact=True).first.scroll_into_view_if_needed(); m.chup("tn-nhan-ca", m.p.get_by_role("button", name="Nhận", exact=True).first)
    m.ca("DONGCA"); m.p.get_by_role("button", name="Kết luận & đánh giá").first.click(); m.chup("tn-xem-ket-luan", m.p.get_by_role("button", name="Kết luận & đánh giá").first); m.ca("DONGCA"); m.chup("tn-dong-ca", m.nut("Đóng ca")); m.nut("Đóng ca").click(); m.p.wait_for_timeout(1200); m.chup("tn-dong-ca-xong")
    m.ca("DANHGIA"); m.chup("tn-chua-du", m.chu("Chưa đủ điều kiện đóng ca"))
def ql(br):
    d = May(br, "ql@mau.vn", True).ca("CHOT2"); d.chup("ql-chot-dt", d.nut(re.compile("^Chốt kết thúc")))
    m = May(br, "ql@mau.vn").mo("/"); m.chup("ql-trang-chu", m.nut("Mở ca đầu tiên"))
    m.ca("CHOT"); m.chup("ql-can-danh-gia", m.nut("Đánh giá QL")); m.nut("Đánh giá QL").click(); m.p.wait_for_timeout(500); m.p.locator("select:visible").last.select_option(index=1); m.chup("ql-danh-gia", m.p.locator("select:visible").last, m.nut("Lưu đánh giá QL"))
    m.ca("CHOT2"); m.nut(re.compile("^Chốt kết thúc")).click(); m.p.wait_for_timeout(400); m.chup("ql-xac-nhan-chot"); m.p.get_by_role("button", name="Chốt", exact=True).last.click(); m.p.wait_for_timeout(1000); m.chup("ql-chot-xong")
    m.ca("CHOTTHANG"); m.chup("ql-chot-thang", m.nut(re.compile("^Chốt ?›")))
    m.ds(); m.p.locator("aside.side").get_by_text("Tất cả tồn").click(); m.p.wait_for_timeout(700)
    for k in ("CHOTTHANG", "DONGCA"): m.p.locator("tbody tr", has_text=MA[k]).locator("input").click(); m.p.wait_for_timeout(250)
    m.chup("ql-hang-loat", m.p.locator("tbody tr", has_text=MA["CHOTTHANG"]).locator("input"), m.nut("Đóng ca (")); m.nut("Đóng ca (").click(); m.p.wait_for_timeout(400); m.chup("ql-hang-loat-xac-nhan")
    m.mo("/?bao-cao=tong-quan"); m.p.wait_for_timeout(800); m.chup("ql-bao-cao", m.p.locator(".bc-loc")); m.p.locator(".bc-loc .rong button").first.click(); m.p.wait_for_timeout(300); m.chup("ql-loc-nhan-vien"); m.p.keyboard.press("Escape")
    m.p.locator("#cd-nv").scroll_into_view_if_needed(); m.p.evaluate("document.getElementById('cd-nv').scrollIntoView({block:'start'})"); m.chup("ql-hieu-suat"); m.p.locator("#cd-nv tbody tr").first.locator("button").first.click(); m.p.wait_for_timeout(1000); m.chup("ql-bam-so")
    m.mo("/?bao-cao=van-hanh"); m.nut("7 ngày").click(); m.p.wait_for_timeout(900); m.chup("ql-van-hanh", m.nut("7 ngày")); m.mo("/?bao-cao=toc-do"); m.p.wait_for_timeout(700); m.chup("ql-toc-do")
def admin(br):
    m = May(br, "admin@mau.vn").mo("/"); m.menu("Người dùng"); m.chup("admin-nguoi-dung", m.nut("Duyệt & gán vai trò")); m.nut("Duyệt & gán vai trò").click(); m.p.wait_for_timeout(500); m.p.locator("select:visible").last.select_option(label="CSKH"); m.chup("admin-duyet", m.p.locator("select:visible").last, m.nut("Lưu")); m.p.keyboard.press("Escape"); m.p.wait_for_timeout(300)
    m.p.locator("tr", has_text="Lê Thu Sale").get_by_role("button", name="Sửa").click(); m.p.wait_for_timeout(400); m.chup("admin-xem-tat-ca", m.chu("Xem tất cả ca trên hệ thống")); m.p.keyboard.press("Escape"); m.p.wait_for_timeout(300)
    m.p.locator("header.top .tabs").get_by_text("ETX").click(); m.p.wait_for_timeout(800); m.chup("admin-etx", m.nut("Đồng bộ ngay"))
    m.menu("Cấu hình"); m.p.wait_for_timeout(500); m.chup("admin-danh-muc", m.p.locator("aside.side"))
    for t, n in [("Kết nối Google Drive", "admin-drive"), ("App Nhiệm vụ eOffice", "admin-app-nhiem-vu"), ("Ngày nghỉ lễ", "admin-ngay-nghi")]:
        m.p.get_by_text(t).last.evaluate("e=>e.scrollIntoView({block:'center'})"); m.chup(n, m.p.get_by_text(t).last)
    m.ds(); m.p.locator("aside.side").get_by_text("Đã kết thúc").click(); m.p.wait_for_timeout(800); m.p.locator("tbody tr").first.click(); m.p.wait_for_timeout(1200); m.chup("admin-mo-lai", m.nut("Mở lại ca")); m.nut("Mở lại ca").click(); m.p.wait_for_timeout(400); m.chup("admin-ly-do-mo-lai")
def xem(br):
    m = May(br, "xem@mau.vn").mo("/"); m.chup("xem-trang-chu", m.nut("Báo cáo")); m.ca("DANHGIA"); m.chup("xem-chi-tiet")
V = dict(sale=sale, cskh=cskh, tn=tn, ql=ql, admin=admin, xem=xem)
if __name__ == "__main__":
    os.makedirs(ANH, exist_ok=True)
    with sync_playwright() as pw:
        br = pw.chromium.launch(channel="msedge")
        for v in sys.argv[2:] or V:
            print(v)
            try: V[v](br)
            except Exception as e: print("  LOI", v, str(e)[:600])
        br.close()
