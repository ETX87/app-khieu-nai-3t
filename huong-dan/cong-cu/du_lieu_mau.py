"""Sinh dữ liệu MẪU cho ảnh hướng dẫn (tên, số điện thoại, mã đều bịa). Chỉ nạp vào D1 local tạm, không bao giờ chạy lên bản thật.
Dùng: python huong-dan/cong-cu/du_lieu_mau.py <file.sql>"""
import datetime as T, random, sys
random.seed(3)
NAY = T.datetime.now(T.timezone.utc).replace(tzinfo=None) + T.timedelta(hours=7)
g = lambda gio: NAY - T.timedelta(hours=gio)
f = lambda d: "NULL" if d is None else d.strftime("'%Y-%m-%d %H:%M:%S'")
q = lambda v: "NULL" if v is None else "'" + str(v).replace("'", "''") + "'"
ND = {"sale@mau.vn": ("Lê Thu Sale", "NV Sale"), "tongdai@mau.vn": ("Vũ Hà Tổng Đài", "Tổng đài viên"), "cskh@mau.vn": ("Trần Mai CSKH", "CSKH"),
      "cskh2@mau.vn": ("Ngô Lan CSKH", "CSKH"), "tn@mau.vn": ("Phạm Hoa Trưởng Nhóm", "TN CSKH"), "ql@mau.vn": ("Đỗ Quân Quản Lý", "QL"),
      "admin@mau.vn": ("Bùi An Admin", "Admin"), "xem@mau.vn": ("Hồ Giang Xem", "Viewer")}
sql = [f"DELETE FROM {b};" for b in ("google_drive_oauth", "thong_bao", "khieu_nai_tien_trinh", "khieu_nai_lich_su", "khieu_nai_dinh_kem", "khieu_nai", "login_log", "etx_nhan_su", "users")] + ["INSERT INTO users (email,ten,vai_tro,trang_thai_duyet,bi_khoa,cong_ty) VALUES "
       + ",".join(f"({q(e)},{q(t)},{q(v)},'Da duyet',0,'Lada')" for e, (t, v) in ND.items())
       + ",('nhanvienmoi@mau.vn','Nhân Viên Mới',NULL,'Cho duyet',0,'Lada');"]
KH = ["Nguyễn Văn Mẫu", "Trần Thị Ví Dụ", "Lê Văn Thử", "Phạm Thị Minh Hoạ", "Hoàng Văn Giả Định", "Đặng Thị Tạm", "Bùi Văn Demo", "Vũ Thị Nháp"]
VD = [("Sản phẩm", "Máy không ra nước"), ("Thái độ, tay nghề", "Thái độ KTV"), ("Khiếu nại", "Khiếu nại thời gian xử lý"), ("Thay lõi", "Hẹn thay lõi chậm"), ("Quy trình", "Sai quy trình bảo hành")]
MD = ["KAD-X39", "KAQ-U95", "HC68", "GA59"]; TINH = [("Hà Nội", "Cầu Giấy"), ("Hải Dương", "Chí Linh"), ("Đà Nẵng", "Hải Châu"), ("Đồng Nai", "Biên Hòa")]
CDG = ["Chua danh gia"] * 5; DG = ["Khong", "Co", "Khong", "Khong", "Khong"]; K0 = ["Khong"] * 5
ca = []
def them(gio, tt, pt=None, tao="sale@mau.vn", dg=CDG, xong=None, **k):
    i = len(ca); vd = VD[i % 5]; t = TINH[i % 4]
    ca.append(dict(t=g(gio), trang_thai=tt, nguoi_tao=tao, cskh_tiep_nhan=pt, nguoi_phu_trach=pt, dg=dg, xong=g(xong) if xong is not None else None,
        ten_khach=KH[i % 8], sdt_khach=f"0900 000 {100+i:03d}", hang="Karofi", model=MD[i % 4], tinh=t[0], quan_huyen=t[1], nhom_van_de=vd[0], van_de_dau_vao=vd[1],
        nhom_yeu_cau="Direct sale", muc_do="Trung bình", phan_loai_kh="Thường", nguon="Lada", id_lada=f"B{1391000+i}", nguoi_bao=ND[tao][0],
        thong_tin_ban_dau="Khách phản ánh máy không ra nước từ hôm qua, đã gọi 2 lần chưa có kỹ thuật viên đến.") | k)
for n in range(70):  # ca cu cho bao cao
    x = 24 * random.uniform(1, 45); d = 24 * random.expovariate(1 / 2.2)
    them(x + d, "Da ket thuc", random.choice(["cskh@mau.vn", "cskh@mau.vn", "cskh2@mau.vn", "tn@mau.vn"]), dg=random.choice([DG, K0, ["Co", "Khong", "Khong", "Khong", "Co"], ["Khong", "Khong", "Co", "Khong", "Co"]]), xong=x, danh_gia_ql="Đã hoàn thành")
them(90, "Huy", "cskh@mau.vn", ly_do_huy="Trùng lặp với đơn khác", ngay_huy=g(80))
them(52, "Dang xu ly", "cskh@mau.vn", ma="QUAHAN", phan_loai_kh="Thường", muc_do="Gấp")
them(30, "Dang xu ly", "cskh2@mau.vn", ma="KHAC", gt=20)
them(26, "Dang xu ly", "cskh@mau.vn", ma="DANHGIA", gt=5)
them(25, "Dang xu ly", "cskh@mau.vn", ma="DONGCA", dg=DG, gt=6)
them(24, "Dang xu ly", "cskh2@mau.vn", ma="CHOTTHANG", dg=K0, gt=4)
them(23, "Cho chot ket thuc", "cskh@mau.vn", ma="CHOT", dg=DG, xong=2)
them(22, "Cho chot ket thuc", "cskh2@mau.vn", ma="CHOT2", dg=K0, xong=3, danh_gia_ql="Đã hoàn thành")
them(5, "Dang xu ly", "cskh@mau.vn", ma="PHANLOAI", nhom_van_de="Chờ đánh giá", van_de_dau_vao="Chờ đánh giá", ma_phieu="P10383", ma_phieu_tra_cuu="OK")
them(3, "Cho tiep nhan", ma="VIP", phan_loai_kh="S.VIP", muc_do="Nghiêm trọng", nhom_van_de="Chờ đánh giá", van_de_dau_vao="Chờ đánh giá")
them(1.5, "Cho tiep nhan", ma="CHOTN", nhom_van_de="Chờ đánh giá", van_de_dau_vao="Chờ đánh giá")
them(0.6, "Cho tiep nhan", ma="CHOTN2", tao="tongdai@mau.vn", nhom_van_de="Chờ đánh giá", van_de_dau_vao="Chờ đánh giá", ma_phieu="P99999999", ma_phieu_tra_cuu="SAI", ten_khach=None, sdt_khach=None, model=None, hang=None, id_lada=None, tinh=None, quan_huyen=None)
ca.sort(key=lambda c: c["t"]); dem = {}; ma = {}
LOI = ["loi_nha_san_xuat", "loi_lap_dat", "loi_thai_do_ktv", "loi_quy_trinh_nskx", "ket_luan_khieu_nai"]
for c in ca:
    d = c["t"].strftime("%Y%m%d"); dem[d] = dem.get(d, 0) + 1; c["id"] = f"KN-{d}-{dem[d]:03d}"
    if "ma" in c: ma[c.pop("ma")] = c["id"]
    gt = c.pop("gt", None); dg = c.pop("dg"); t = c.pop("t"); xong = c.pop("xong"); huy = c.pop("ngay_huy", None)
    v = {k: q(x) for k, x in c.items()} | {l: q(x) for l, x in zip(LOI, dg)} | dict(ngay_tiep_nhan=f(t), created_at=f(t), ngay_thay_doi=f(xong or t), ngay_ket_thuc=f(xong), ngay_huy=f(huy))
    if c["trang_thai"] == "Da ket thuc": v |= dict(nguoi_ket_thuc=q("ql@mau.vn"), ql_nguoi_danh_gia=q("ql@mau.vn"), ngay_ql_danh_gia=f(xong))
    sql.append(f"INSERT INTO khieu_nai ({','.join(v)}) VALUES ({','.join(v.values())});")
    ls = [("tao_moi", c["nguoi_tao"], t)]
    if c["nguoi_phu_trach"]: ls.append(("tiep_nhan", c["nguoi_phu_trach"], t + T.timedelta(minutes=random.randint(5, 60))))
    if dg != CDG: ls.append(("danh_gia_loi", c["nguoi_phu_trach"], (xong or NAY) - T.timedelta(minutes=40)))
    for n, (h, ai, luc) in enumerate(ls):
        sql.append(f"INSERT INTO khieu_nai_lich_su (id,khieu_nai_id,nguoi,hanh_dong,thoi_diem) VALUES ('{c['id']}-{n}','{c['id']}','{ai}','{h}',{f(luc)});")
    if gt is not None:
        sql.append(f"INSERT INTO khieu_nai_tien_trinh (id,khieu_nai_id,nguoi_tao,ngay_tao,noi_dung_ghi_chep,ly_do_xu_ly_cham) VALUES ('{c['id']}-t','{c['id']}','{c['nguoi_phu_trach']}',{f(g(gt))},'Đã gọi khách, hẹn kỹ thuật viên qua sáng mai.','Do KTV quá tải');")
for e, k in [("cskh@mau.vn", "CHOTN2"), ("cskh@mau.vn", "CHOTN"), ("cskh2@mau.vn", "CHOTN"), ("ql@mau.vn", "CHOT")]:
    loai, nd = ("cho_chot", "chờ chốt kết thúc") if k == "CHOT" else ("cho_tiep_nhan", "cần tiếp nhận")
    sql.append(f"INSERT INTO thong_bao (nguoi_nhan,loai,noi_dung,khieu_nai_id) VALUES ('{e}','{loai}','{ma[k]} — {nd}','{ma[k]}');")
for i, (t, v, on) in enumerate([("Lê Thu Sale", "Nhân viên kinh doanh", "on"), ("Trần Mai CSKH", "Chuyên viên CSKH", "on"), ("Nhân Viên Mới", "Chuyên viên CSKH", "on"), ("Cựu Nhân Viên", "Tổng đài viên", "off")]):
    e = ["sale@mau.vn", "cskh@mau.vn", "nhanvienmoi@mau.vn", "cuunv@mau.vn"][i]
    sql.append(f"INSERT INTO etx_nhan_su (ma_nhan_su,ho_ten,chuc_danh,gmail,trang_thai_lam_viec,created_at,updated_at) VALUES ('NS-00{i+1}','{t}','{v}','{e}','{on}',{f(NAY)},{f(NAY)});")
sql.append(f"UPDATE etx_nhan_su_sync_state SET last_run_at={f(g(6))}, last_status='ok', changed_count=2 WHERE id=1;")
sql.append(f"INSERT OR REPLACE INTO google_drive_oauth (id,google_email,refresh_token_enc,folder_id,authorized_by,authorized_at) VALUES (1,'khoanh@mau.vn','x','x','admin@mau.vn',{f(g(900))});")
open(sys.argv[1], "w", encoding="utf-8").write("\n".join(sql))
import json; json.dump(ma, open(sys.argv[1] + ".json", "w")); print(len(ca), "ca mẫu", ma)
