import { Hono } from "hono";
import type { Env } from "../types";
import { verifySessionMiddleware } from "../middleware/session";
import { loadUser } from "../middleware/loadUser";

// v1.112 (chu he thong 25/12/2026): huong dan su dung (/huong-dan/*, tep tinh trong dist) CHI cho nhan vien da dang nhap.
// Trang + PDF: kiem phien va tai khoan (da duyet, khong khoa); chua dang nhap -> ve trang dang nhap.
// Anh: chi kiem phien (khong doc D1), trinh duyet giu 1 ngay de do ton luot goi.
const app = new Hono<{ Bindings: Env }>();

app.use("/anh/*", verifySessionMiddleware);
app.get("/anh/*", async (c) => {
  const r = await c.env.ASSETS.fetch(c.req.raw);
  const kq = new Response(r.body, r);
  if (r.ok) kq.headers.set("Cache-Control", "private, max-age=86400");
  return kq;
});

app.use("*", async (c, next) => {
  await next();
  if (c.res.status === 401 || c.res.status === 403) c.res = c.redirect("/");
});
app.use("*", verifySessionMiddleware, loadUser);
app.get("*", async (c) => {
  const r = await c.env.ASSETS.fetch(c.req.raw);
  const kq = new Response(r.body, r);
  kq.headers.set("Cache-Control", "private, no-cache"); // luon hoi lai -> khoa tai khoan / sua tai lieu co hieu luc ngay, khong doi thi 304
  return kq;
});

export default app;
