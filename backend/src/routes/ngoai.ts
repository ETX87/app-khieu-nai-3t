// API chi doc cho app DVBH (2026-12-05): GET /api/ngoai/khieu-nai?id_crm=<ID CRM> | ?thang=YYYY-MM
//  - id_crm: moi khieu nai lien ket ID CRM do (DVBH goi khi mo chi tiet ca co khieu nai -> lay ket qua + thoi gian ton hien tai).
//  - thang : khieu nai tiep nhan / ket thuc / huy trong thang + (thang hien tai) ca con mo - nut "Kiem tra voi App Khieu nai" ben DVBH.
// Xac thuc: header X-API-Key so khop (thoi gian hang so) voi secret DVBH_DOC_API_KEY (dat bang "dat-khoa tiepnhan DVBH_DOC_API_KEY",
// kho etx87-khoa; DVBH giu cung gia tri o KHIEU_NAI_APP_API_KEY). Khong can dang nhap. Chi tra cot COT_GUI_DVBH (khong ten / SDT khach).
import { Hono } from "hono";
import type { Env } from "../types";
import { SELECT_GUI_DVBH } from "../lib/dvbhKhieuNai";
import { currentMonthVN } from "../lib/vnTime";

const ngoai = new Hono<{ Bindings: Env }>();
const THANG_RE = /^\d{4}-(0[1-9]|1[0-2])$/;
const MAX_DONG = 5000;

async function khoaDung(guiLen: string, dung: string): Promise<boolean> {
  const enc = new TextEncoder();
  const [a, b] = await Promise.all([crypto.subtle.digest("SHA-256", enc.encode(guiLen)), crypto.subtle.digest("SHA-256", enc.encode(dung))]);
  return crypto.subtle.timingSafeEqual(a, b);
}

ngoai.get("/khieu-nai", async (c) => {
  if (!c.env.DVBH_DOC_API_KEY) return c.json({ error: "CHUA_CAU_HINH" }, 503);
  const khoa = c.req.header("X-API-Key") ?? "";
  if (!khoa || !(await khoaDung(khoa, c.env.DVBH_DOC_API_KEY))) return c.json({ error: "INVALID_API_KEY" }, 401);

  const idCrm = (c.req.query("id_crm") ?? "").trim();
  const thang = (c.req.query("thang") ?? "").trim();
  if (idCrm) {
    const { results } = await c.env.DB.prepare(`SELECT ${SELECT_GUI_DVBH} FROM khieu_nai WHERE id_crm_karofi = ? LIMIT 200`).bind(idCrm.slice(0, 64)).all();
    return c.json({ rows: results });
  }
  if (!THANG_RE.test(thang)) return c.json({ error: "CAN_ID_CRM_HOAC_THANG" }, 400);
  const dau = `${thang}-01 00:00:00`;
  const trong = (cot: string) => `(${cot} >= ? AND ${cot} < datetime(?, '+1 month'))`;
  const conMo = thang === currentMonthVN() ? " OR trang_thai NOT IN ('Da ket thuc', 'Huy')" : "";
  const { results } = await c.env.DB
    .prepare(`SELECT ${SELECT_GUI_DVBH} FROM khieu_nai WHERE ${trong("ngay_tiep_nhan")} OR ${trong("ngay_ket_thuc")} OR ${trong("ngay_huy")}${conMo} LIMIT ${MAX_DONG}`)
    .bind(dau, dau, dau, dau, dau, dau)
    .all();
  return c.json({ rows: results });
});

export default ngoai;
