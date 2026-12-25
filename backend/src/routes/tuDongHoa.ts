import { Hono } from "hono";
import type { Env } from "../types";
import { verifySessionMiddleware } from "../middleware/session";
import { loadUser } from "../middleware/loadUser";
import { requireRole } from "../middleware/requireRole";
import { chiaCa, docCongTac, ghiCongTac, QUY_TAC, tuChot, type CheDo, type QuyTac } from "../lib/tuDongHoa";

// TDH-048 - cong tac + nhat ky cac quy tac may tu lam (lib/tuDongHoa.ts).
const app = new Hono<{ Bindings: Env }>();
app.use("*", verifySessionMiddleware, loadUser);
const laQuyTac = (v: unknown): v is QuyTac => QUY_TAC.includes(v as QuyTac);

// Moi nguoi: man chi tiet can biet nut "Xu ly xong" co dang bat khong.
app.get("/che-do", async (c) => c.json({ ket_thuc: (await docCongTac(c.env.DB, "ket_thuc")).che_do }));

app.get("/", requireRole("Admin", "QL"), async (c) => {
  const db = c.env.DB;
  const [dem, log, cskh] = await db.batch([
    db.prepare("SELECT quy_tac, che_do, ket_qua, count(*) AS n FROM tu_dong_hoa_log WHERE luc >= datetime('now', '+7 hours', '-7 days') GROUP BY 1, 2, 3"),
    db.prepare(
      `SELECT t.*, (SELECT count(*) FROM khieu_nai_lich_su l WHERE l.khieu_nai_id = t.doi_tuong AND l.thoi_diem > t.luc
          AND l.hanh_dong = CASE t.quy_tac WHEN 'chia_ca' THEN 'phu_trach' ELSE 'mo_lai' END) AS nguoi_sua
       FROM tu_dong_hoa_log t WHERE t.luc >= datetime('now', '+7 hours', '-7 days') ORDER BY t.id DESC LIMIT 1000`,
    ),
    db.prepare("SELECT email, ten FROM users WHERE vai_tro = 'CSKH' AND bi_khoa = 0 AND trang_thai_duyet = 'Da duyet' ORDER BY ten"),
  ]);
  const quyTac = [];
  for (const q of QUY_TAC) quyTac.push({ ...(await docCongTac(db, q)), dem: (dem.results as { quy_tac: string }[]).filter((d) => d.quy_tac === q) });
  return c.json({ quy_tac: quyTac, log: log.results, cskh: cskh.results });
});

app.patch("/:quyTac", requireRole("Admin"), async (c) => {
  const q = c.req.param("quyTac");
  const b = await c.req.json<{ che_do?: CheDo; ly_do?: string; nghi?: string[] }>().catch(() => ({}) as { che_do?: CheDo; ly_do?: string; nghi?: string[] });
  if (!laQuyTac(q) || !b.che_do || !["tat", "thu", "bat"].includes(b.che_do)) return c.json({ error: "INVALID_BODY" }, 400);
  if (!b.ly_do?.trim()) return c.json({ error: "CAN_LY_DO" }, 400);
  const cu = await docCongTac(c.env.DB, q);
  const nghi = Array.isArray(b.nghi) ? b.nghi.filter((x) => typeof x === "string") : cu.cau_hinh.nghi;
  await ghiCongTac(c.env.DB, q, b.che_do, q === "chia_ca" ? { nghi } : {}, b.ly_do.trim(), c.get("user").email);
  if (q === "chia_ca" && b.che_do !== "tat") c.executionCtx.waitUntil(chiaCa(c.env));
  if (q === "ket_thuc") {
    // Khong con BAT -> bo het hen, ca dang cho quay ve cach tinh han cu.
    if (b.che_do !== "bat") await c.env.DB.prepare("UPDATE khieu_nai SET cho_may_chot = NULL WHERE cho_may_chot IS NOT NULL").run();
    if (b.che_do !== "tat") c.executionCtx.waitUntil(tuChot(c.env));
  }
  return c.json({ ok: true });
});

export default app;
