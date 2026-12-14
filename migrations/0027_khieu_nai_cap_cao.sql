-- Loai khieu nai "KHIẾU NẠI CẤP CAO" (2026-12-14): danh cho cac ben to giac, khieu nai cac ca co vi pham noi bo.
-- Danh muc nhom_yeu_cau dung chung cho moi phap nhan (Lada / CRM / PLP) -> 1 dong la du.
-- parent NULL nen UNIQUE khong chan trung -> chen co dieu kien; neu da co ma bi an thi bat lai.
INSERT INTO settings_option (nhom, gia_tri, parent)
SELECT 'nhom_yeu_cau', 'KHIẾU NẠI CẤP CAO', NULL
WHERE NOT EXISTS (SELECT 1 FROM settings_option WHERE nhom = 'nhom_yeu_cau' AND gia_tri = 'KHIẾU NẠI CẤP CAO');
UPDATE settings_option SET active = 1 WHERE nhom = 'nhom_yeu_cau' AND gia_tri = 'KHIẾU NẠI CẤP CAO';
