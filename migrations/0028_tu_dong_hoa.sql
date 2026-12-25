-- TDH-048 (25/12/2026): may lam viec chuan, cong tac Tat / Chay thu / Bat tung quy tac (khong co dong = TAT). lib/tuDongHoa.ts.
INSERT INTO users (email, ten, vai_tro, trang_thai_duyet, bi_khoa) VALUES ('may-tu-lam@khieunai.internal', 'Hệ thống (tự động)', NULL, 'Da duyet', 0)
ON CONFLICT(email) DO NOTHING;
CREATE TABLE IF NOT EXISTS tu_dong_hoa (
  quy_tac  TEXT PRIMARY KEY,             -- chia_ca | ket_thuc
  che_do   TEXT NOT NULL DEFAULT 'tat',  -- tat | thu | bat
  cau_hinh TEXT,                         -- JSON (chia_ca: {"nghi": [email CSKH tam khong nhan ca]})
  ly_do    TEXT,
  nguoi    TEXT,
  luc      TEXT
);
CREATE TABLE IF NOT EXISTS tu_dong_hoa_log (
  id        INTEGER PRIMARY KEY AUTOINCREMENT,
  quy_tac   TEXT NOT NULL,
  doi_tuong TEXT NOT NULL,
  che_do    TEXT NOT NULL,
  ket_qua   TEXT NOT NULL,               -- lam | de_nguoi
  noi_dung  TEXT NOT NULL,
  mau       INTEGER NOT NULL DEFAULT 0,  -- 1 = mau 5% de QL xem lai
  luc       TEXT NOT NULL
);
-- Quy tac ket_thuc: ca khong loi dang cho may chot -> moc may se tu chot (2 ngay lam viec sau khi CSKH xong). NULL = khong cho may.
ALTER TABLE khieu_nai ADD COLUMN cho_may_chot TEXT;
CREATE INDEX IF NOT EXISTS idx_tdh_log_luc ON tu_dong_hoa_log (quy_tac, luc);
CREATE INDEX IF NOT EXISTS idx_tdh_log_dt ON tu_dong_hoa_log (doi_tuong, quy_tac);
