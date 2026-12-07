// Cong tra so cho App Muc tieu (2026-12-06, mau "LUOT 3" cua tro ly Giam doc): GET /api/partner/muc-tieu/phan-anh?tu=YYYY-MM-DD&den=YYYY-MM-DD
// Chi doc, khong dang nhap; header X-API-Key = secret MUC_TIEU_API_KEY (CUNG gia tri khoa "App Muc tieu" ben app DVBH - kho etx87-khoa
// tiepnhan__MUC_TIEU_API_KEY). Bo trong: tu = ngay 1 thang cua hom qua, den = hom qua. Chi tra so dem (lib/mucTieuPhanAnh.ts).
import { Hono } from "hono";
import type { Env } from "../types";
import { nowVN } from "../lib/vnTime";
import { chotThangThieu, docPhanAnh } from "../lib/mucTieuPhanAnh";

const mucTieu = new Hono<{ Bindings: Env }>();
const NGAY_RE = /^\d{4}-\d{2}-\d{2}$/;

async function khoaDung(guiLen: string, dung: string): Promise<boolean> {
  const enc = new TextEncoder();
  const [a, b] = await Promise.all([crypto.subtle.digest("SHA-256", enc.encode(guiLen)), crypto.subtle.digest("SHA-256", enc.encode(dung))]);
  return crypto.subtle.timingSafeEqual(a, b);
}

mucTieu.get("/phan-anh", async (c) => {
  if (!c.env.MUC_TIEU_API_KEY) return c.json({ error: "CHUA_CAU_HINH" }, 503);
  // Bo khoang trang / CR o 2 dau ca khoa gui len lan secret (2026-12-06: secret dat tu Windows dinh CR cuoi -> khoa dung van bi 401).
  const khoa = (c.req.header("X-API-Key") ?? "").trim();
  if (!khoa || !(await khoaDung(khoa, c.env.MUC_TIEU_API_KEY.trim()))) return c.json({ error: "INVALID_API_KEY" }, 401);
  const homQua = new Date(Date.parse(`${nowVN().slice(0, 10)}T00:00:00Z`) - 86_400_000).toISOString().slice(0, 10);
  const den = c.req.query("den") || homQua;
  const tu = c.req.query("tu") || `${den.slice(0, 7)}-01`;
  // Doi chieu ISO de chan ngay khong co that (vd 2026-02-30 - Date.parse van nhan).
  const ngayThat = (s: string) => NGAY_RE.test(s) && !Number.isNaN(Date.parse(`${s}T00:00:00Z`)) && new Date(`${s}T00:00:00Z`).toISOString().slice(0, 10) === s;
  if (!ngayThat(tu) || !ngayThat(den)) {
    return c.json({ error: "INVALID_NGAY", message: "tu / den dang YYYY-MM-DD" }, 400);
  }
  if (tu > den) return c.json({ error: "TU_SAU_DEN" }, 400);
  await chotThangThieu(c.env.DB, tu, den);
  return c.json(await docPhanAnh(c.env.DB, tu, den));
});

export default mucTieu;
