// Gui khieu nai sang app DVBH (2026-12-05, chu he thong: "App khieu nai tu dong ban API neu ghi nhan 1 khieu nai lien quan den 1 ID CRM",
// "khieu nai co ID CRM lien ket thanh cong dong thi phan hoi ket qua ve app dvbh, de app dvbh luon co ket qua khieu nai moi nhat").
//  - dayKhieuNaiSangDvbh(): sau moi thao tac ghi thanh cong (middleware routes/khieuNai.ts) day trang thai + ket qua hien tai cua cac khieu nai
//    vua doi -> POST <DVBH>/api/partner/khieu-nai (Service Binding DVBH_SERVICE, khoa doi tac DVBH_PARTNER_API_KEY san co).
//  - COT_GUI_DVBH: cung bo cot cho API chi doc GET /api/ngoai/khieu-nai (routes/ngoai.ts) DVBH keo ve. KHONG gui ten / SDT khach.
// Loi khi gui KHONG lam hong thao tac cua nguoi dung (chay nen waitUntil, chi ghi log) - DVBH con nut "Kiem tra" + tu keo khi mo ca.
import type { Env } from "../types";

export const COT_GUI_DVBH = [
  "id", "id_crm_karofi", "trang_thai", "ngay_tiep_nhan", "ngay_ket_thuc", "ngay_huy", "nguon", "nhom_yeu_cau", "nhom_van_de", "van_de_dau_vao",
  "muc_do", "ket_luan_khieu_nai", "loi_nha_san_xuat", "loi_lap_dat", "loi_thai_do_ktv", "loi_quy_trinh_nskx", "danh_gia_ql",
  "ql_gio_xu_ly_he_thong", "ngay_thay_doi",
] as const;
export const SELECT_GUI_DVBH = COT_GUI_DVBH.join(", ");

export async function dayKhieuNaiSangDvbh(env: Env, ids: string[]): Promise<void> {
  const ds = [...new Set(ids.filter(Boolean))].slice(0, 500);
  if (!ds.length || !env.DVBH_SERVICE || !env.DVBH_PARTNER_API_KEY) return;
  try {
    const { results } = await env.DB
      .prepare(`SELECT ${SELECT_GUI_DVBH} FROM khieu_nai WHERE id IN (${ds.map(() => "?").join(",")})`)
      .bind(...ds)
      .all();
    if (!results.length) return;
    const res = await env.DVBH_SERVICE.fetch(`${env.DVBH_API_BASE}/api/partner/khieu-nai`, {
      method: "POST",
      headers: { "X-API-Key": env.DVBH_PARTNER_API_KEY, "Content-Type": "application/json" },
      body: JSON.stringify({ rows: results }),
    });
    if (!res.ok) console.error(`[day-dvbh] HTTP ${res.status} (${results.length} khieu nai)`);
  } catch (e) {
    console.error("[day-dvbh] loi:", e instanceof Error ? e.message : String(e));
  }
}
