-- Cong tra so cho App Muc tieu (2026-12-06, mau "LUOT 3" cua tro ly Giam doc): GET /api/partner/muc-tieu/phan-anh?tu=&den=.
-- So dem theo ngay, tinh lai ca thang moi dem 0h (lib/mucTieuPhanAnh.ts). chi_so:
--   'ht48'   : moc = ngay ket thuc; tong = phan anh 'Da ket thuc'; dat = ket thuc <= 2 ngay (48 gio lich) tu tiep nhan (= nhan "Ty le hoan thanh 48h").
--   'giao30' : moc = ngay tiep nhan (tao phan anh); tong = phan anh khong huy; dat = CSKH bam "Tiep nhan" (lich su hanh_dong 'tiep_nhan')
--              trong <= 30 phut tu luc tao.
CREATE TABLE mt_phan_anh_ngay (
    ngay        TEXT NOT NULL,
    chi_so      TEXT NOT NULL,
    dat         INTEGER NOT NULL DEFAULT 0,
    tong        INTEGER NOT NULL DEFAULT 0,
    PRIMARY KEY (ngay, chi_so)
);

CREATE TABLE mt_chot_thang (
    thang       TEXT PRIMARY KEY,
    chot_luc    TEXT NOT NULL,
    den_ngay    TEXT NOT NULL
);
