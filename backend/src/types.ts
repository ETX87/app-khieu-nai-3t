// "KTV" (2026-09) tách thành "NV Sale" + "Tổng đài viên" - 2 vai trò cùng luồng quy trình/quyền hạn
// như KTV cũ, chỉ khác nhãn hiển thị để phân loại người tạo phản ánh. Xem KTV_LIKE_ROLES (routes/
// khieuNai.ts) cho danh sách nơi 2 vai trò này được xử lý gộp như KTV cũ.
export const VAI_TRO_VALUES = ["Admin", "Viewer", "CSKH", "NV Sale", "Tổng đài viên", "TN CSKH", "QL"] as const;
export type VaiTro = (typeof VAI_TRO_VALUES)[number];
export type TrangThaiDuyet = "Cho duyet" | "Da duyet" | "Tu choi";

export interface AppUser {
  email: string;
  ten: string | null;
  vai_tro: VaiTro | null;
  trang_thai_duyet: TrangThaiDuyet;
  bi_khoa: boolean;
  xem_tat_ca: boolean; // NV Sale/Tong dai vien: Admin bat de xem (chi doc) moi ca, khong chi ca minh tao
  cong_ty: string | null; // "Lada" (NSKX) | "CRM" (3T) | "PLP" - chon sau khi dang nhap, mac dinh Nguon khi tao/loc
  ngon_ngu: string; // "vi" | "en" | "id"
}

export interface Env {
  // Ma khoa API "Cua so thong tin" eOffice (popup Giam doc) - lib/cuaSoThongTin.ts. Chua dat -> khong hien popup.
  CUA_SO_KHOA?: string;
  DB: D1Database;
  ASSETS: Fetcher;
  BOOTSTRAP_ADMIN_EMAIL: string;
  GOOGLE_REDIRECT_URI: string;
  FRONTEND_URL: string;
  GOOGLE_CLIENT_ID: string;
  GOOGLE_CLIENT_SECRET: string;
  SESSION_SECRET: string;
  // Ket noi Google Drive (upload anh/video dinh kem khi bao ca) - dung CHUNG 1 Google OAuth Client
  // voi dang nhap app (GOOGLE_CLIENT_ID/SECRET o tren), chi khac redirect URI vi day la 1 luong
  // OAuth rieng (xin quyen Drive, khong phai dang nhap) - xem lib/googleDrive.ts, routes/settings.ts.
  GOOGLE_DRIVE_REDIRECT_URI: string;
  DVBH_API_BASE: string;
  DVBH_PARTNER_API_KEY: string;
  // 2026-12-05: khoa app DVBH dung de doc GET /api/ngoai/khieu-nai (routes/ngoai.ts). Dat bang "dat-khoa tiepnhan DVBH_DOC_API_KEY".
  DVBH_DOC_API_KEY?: string;
  // 2026-12-06: khoa "App Muc tieu" cho GET /api/partner/muc-tieu/phan-anh (routes/mucTieu.ts) - cung gia tri voi ben DVBH, dat bang dat-khoa.
  MUC_TIEU_API_KEY?: string;
  // Service Binding (RPC nội bộ qua Cloudflare, KHÔNG fetch() mạng thật) tới Worker "dvbh" - cùng 1
  // tài khoản Cloudflare nên fetch() thẳng URL bị chặn lỗi 1042 (chống SSRF Worker-gọi-Worker), xem
  // linh-kien-app/backend/src/types.ts (CASE_LOOKUP_SERVICE) - đã xác nhận đây là nguyên nhân thật
  // của "tra cứu ID CRM luôn lỗi" (2026-09-09), không phải do API key.
  DVBH_SERVICE: Fetcher;
  LOCAL_DEV_BYPASS_AUTH?: string;
  // Web Push (chuong thong bao 2026-09) - VAPID_SUBJECT/PUBLIC la var thuong (khong nhay cam),
  // VAPID_SERVER_PRIVATE_KEY la secret (wrangler secret put), xem lib/webPush.ts.
  VAPID_SUBJECT: string;
  VAPID_SERVER_PUBLIC_KEY: string;
  VAPID_SERVER_PRIVATE_KEY: string;
  // Tra cuu ID LADA qua he thong noi bo "center.dichvu3t.com" (nhan vien) - xem lib/center3tClient.ts.
  // CENTER3T_API_TOKEN la secret (wrangler secret put), CENTER3T_API_BASE la var thuong.
  CENTER3T_API_BASE: string;
  CENTER3T_API_TOKEN: string;
  // Danh ba "ETX nhan su" (2026-09-21) - Google Cloud Function rieng, KHONG phai Worker cung tai
  // khoan Cloudflare nen fetch() thang la du (khong dinh loi 1042). ETX_HR_API_KEY la secret
  // (wrangler secret put), khoa cap rieng cho doi tac "Thai 3T" - xem lib/etxNhanSuClient.ts.
  ETX_HR_BASE_URL: string;
  ETX_HR_API_KEY: string;
  // Doi ma phieu ban hang (P...) -> ID Lada qua API traIdEcodeal app Goi phieu (2026-12-03) - secret
  // (wrangler secret put TRA_ID_ECODEAL_KEY), xem lib/maPhieuClient.ts. Chua dat -> khong doi.
  TRA_ID_ECODEAL_KEY?: string;
  // 2026-12-24: khoa cong App Nhiem vu eOffice (secret, wrangler secret put TASK_FEED_KEY) - lib/congNhiemVu.ts. Chua dat -> khong day.
  TASK_FEED_KEY?: string;
  TASK_FEED_URL?: string; // chi dung khi thu o may (cong gia lap), ban that KHONG dat
}

// Registers the keys set via c.set()/read via c.get() across middleware so that
// `Context<{ Bindings: Env }>` (without an explicit Variables generic) type-checks
// everywhere — mirrors the reference app's convention.
declare module "hono" {
  interface ContextVariableMap {
    email: string;
    user: AppUser;
  }
}
