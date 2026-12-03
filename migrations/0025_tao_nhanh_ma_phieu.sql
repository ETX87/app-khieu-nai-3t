-- Tao nhanh phan anh bang ma phieu ban hang (P...) - 2026-12-03.
-- ma_phieu: ma phieu nguoi tao nhap; ma_phieu_tra_cuu: 'OK' (doi duoc sang ID Lada) | 'SAI' (khong co phieu /
-- sai dinh dang) | 'CHO' (phieu co nhung chua len Lada) | 'LOI' (loi ket noi app Goi phieu) | NULL (khong tao tu ma P).
ALTER TABLE khieu_nai ADD COLUMN ma_phieu TEXT;
ALTER TABLE khieu_nai ADD COLUMN ma_phieu_tra_cuu TEXT;

-- Gia tri mac dinh "Cho danh gia" cho ca tao nhanh - CSKH phai phan loai lai truoc khi dong / chot ca.
INSERT INTO settings_option (nhom, gia_tri, parent)
  SELECT 'nhom_van_de', 'Chờ đánh giá', NULL
  WHERE NOT EXISTS (SELECT 1 FROM settings_option WHERE nhom = 'nhom_van_de' AND gia_tri = 'Chờ đánh giá');
INSERT INTO settings_option (nhom, gia_tri, parent)
  SELECT 'van_de_dau_vao', 'Chờ đánh giá', 'Chờ đánh giá'
  WHERE NOT EXISTS (SELECT 1 FROM settings_option WHERE nhom = 'van_de_dau_vao' AND gia_tri = 'Chờ đánh giá');
