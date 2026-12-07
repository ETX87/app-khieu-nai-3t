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

// GET /api/partner/muc-tieu/khieu-nai (v1.105, 2026-12-07, Giam doc: "lay full danh sach nhu the tai du lieu ve ... goi ca danh sach theo khoang ngay hoac
// trang thai") - CUNG khoa "App Muc tieu". Moi phan anh = moi cot cua bang khieu_nai (nhu nut tai du lieu), bo 2 cot tra cuu tho (crm_tra_cuu, ma_phieu_tra_cuu).
//   tu, den (YYYY-MM-DD, ca 2 dau) + theo = tiep_nhan (mac dinh) | ket_thuc | huy | cap_nhat ; trang_thai = ma (nhieu, cach dau phay / "|"):
//   cho_tiep_nhan | dang_xu_ly | cho_chot_ket_thuc | da_ket_thuc | huy | ton (= 3 trang thai chua xong). Khong co ngay lan trang thai -> dau thang hom qua -> hom qua.
//   trang (>= 1), so_dong (<= 1000, mac dinh 500). Sap theo cot ngay da chon tang dan, roi id.
const TT_KN: Record<string, string[]> = {
  cho_tiep_nhan: ["Cho tiep nhan"], dang_xu_ly: ["Dang xu ly"], cho_chot_ket_thuc: ["Cho chot ket thuc"], da_ket_thuc: ["Da ket thuc"], huy: ["Huy"],
  ton: ["Cho tiep nhan", "Dang xu ly", "Cho chot ket thuc"],
};
const COT_NGAY_KN: Record<string, string> = { tiep_nhan: "ngay_tiep_nhan", ket_thuc: "ngay_ket_thuc", huy: "ngay_huy", cap_nhat: "updated_at" };
mucTieu.get("/khieu-nai", async (c) => {
  if (!c.env.MUC_TIEU_API_KEY) return c.json({ error: "CHUA_CAU_HINH" }, 503);
  const khoa = (c.req.header("X-API-Key") ?? "").trim();
  if (!khoa || !(await khoaDung(khoa, c.env.MUC_TIEU_API_KEY.trim()))) return c.json({ error: "INVALID_API_KEY" }, 401);
  const ngayThat = (s: string) => NGAY_RE.test(s) && !Number.isNaN(Date.parse(`${s}T00:00:00Z`)) && new Date(`${s}T00:00:00Z`).toISOString().slice(0, 10) === s;
  const theo = c.req.query("theo") ?? "tiep_nhan";
  const cot = COT_NGAY_KN[theo];
  if (!cot) return c.json({ error: "INVALID_THEO", hop_le: Object.keys(COT_NGAY_KN) }, 400);
  const maTt = (c.req.query("trang_thai") ?? "").split(/[,|]/).map((x) => x.trim()).filter(Boolean);
  const sai = maTt.filter((m) => !TT_KN[m]);
  if (sai.length) return c.json({ error: "INVALID_TRANG_THAI", sai, hop_le: Object.keys(TT_KN) }, 400);
  let tu = (c.req.query("tu") ?? "").trim();
  let den = (c.req.query("den") ?? "").trim();
  if (!tu && !den && !maTt.length) {
    den = new Date(Date.parse(`${nowVN().slice(0, 10)}T00:00:00Z`) - 86_400_000).toISOString().slice(0, 10);
    tu = `${den.slice(0, 7)}-01`;
  }
  if ((tu && !ngayThat(tu)) || (den && !ngayThat(den))) return c.json({ error: "INVALID_NGAY", message: "tu / den dang YYYY-MM-DD" }, 400);
  if (tu && den && tu > den) return c.json({ error: "TU_SAU_DEN" }, 400);
  const trang = Math.max(1, Number(c.req.query("trang")) || 1);
  const soDong = Math.min(1000, Math.max(1, Number(c.req.query("so_dong")) || 500));
  const dk: string[] = [];
  const binds: unknown[] = [];
  if (tu) { dk.push(`${cot} >= ?`); binds.push(`${tu} 00:00:00`); }
  if (den) { dk.push(`${cot} < datetime(?, '+1 day')`); binds.push(`${den} 00:00:00`); }
  const tt = [...new Set(maTt.flatMap((m) => TT_KN[m]))];
  if (tt.length) { dk.push(`trang_thai IN (SELECT value FROM json_each(?))`); binds.push(JSON.stringify(tt)); }
  const where = dk.length ? `WHERE ${dk.join(" AND ")}` : "";
  const [tongQ, ds] = await c.env.DB.batch([
    c.env.DB.prepare(`SELECT COUNT(*) AS n FROM khieu_nai ${where}`).bind(...binds),
    c.env.DB.prepare(`SELECT * FROM khieu_nai ${where} ORDER BY ${cot}, id LIMIT ? OFFSET ?`).bind(...binds, soDong, (trang - 1) * soDong),
  ]);
  const tong = Number((tongQ.results[0] as { n: number } | undefined)?.n ?? 0);
  const rows = (ds.results as Record<string, unknown>[]).map(({ crm_tra_cuu: _a, ma_phieu_tra_cuu: _b, ...r }) => r);
  return c.json({ tu: tu || null, den: den || null, theo, trang_thai: maTt, thoi_diem_lay: nowVN(), tong, trang, so_dong: soDong, con_nua: trang * soDong < tong, rows });
});

export default mucTieu;
