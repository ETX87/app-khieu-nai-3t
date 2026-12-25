// Kiem tra TDH-048 (chia ca / Xu ly xong) tren SQLite trong bo nho dung tu migrations/ - khong dung D1 that: node scripts/kiem-tra-tdh048.mjs
import { DatabaseSync } from "node:sqlite";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import assert from "node:assert/strict";
import { fileURLToPath, pathToFileURL } from "node:url";
import { build } from "esbuild";
const GOC = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "tdh048kn-"));
await build({ stdin: { contents: `export * from "./backend/src/lib/tuDongHoa"; export { nowVN } from "./backend/src/lib/vnTime"; export { signSession } from "./backend/src/lib/jwt"; export { default as kn } from "./backend/src/routes/khieuNai"; export { default as tdh } from "./backend/src/routes/tuDongHoa";`, resolveDir: GOC, loader: "ts" }, bundle: true, format: "esm", platform: "node", outfile: path.join(tmp, "m.mjs"), logLevel: "error" });
// Dong ho gia: thu Hai 10:00 gio VN (trong gio lam viec); doi duoc de thu ngoai gio.
const ThatDate = Date; let lech = 0;
globalThis.Date = class extends ThatDate { constructor(...a) { a.length ? super(...a) : super(ThatDate.now() + lech); } static now() { return ThatDate.now() + lech; } };
const datGio = (iso) => { lech = 0; lech = ThatDate.parse(iso) - ThatDate.now(); };
datGio("2026-12-28T03:00:00Z");
const m = await import(pathToFileURL(path.join(tmp, "m.mjs")).href);
const sq = new DatabaseSync(":memory:"); sq.exec("PRAGMA foreign_keys = OFF");
for (const f of fs.readdirSync(path.join(GOC, "migrations")).sort()) sq.exec(fs.readFileSync(path.join(GOC, "migrations", f), "utf8"));
sq.exec("PRAGMA foreign_keys = ON");
const st = (sql, b = []) => ({ bind: (...x) => st(sql, x), chay() { const s = sq.prepare(sql); if (/^\s*(SELECT|WITH)/i.test(sql) || /RETURNING/i.test(sql)) return { results: s.all(...b).map((r) => ({ ...r })), meta: {} }; return { results: [], meta: { changes: Number(s.run(...b).changes) } }; }, async all() { return this.chay(); }, async run() { return this.chay(); }, async first() { return this.chay().results[0] ?? null; } });
const db = { prepare: (s) => st(s), async batch(ds) { return ds.map((d) => d.chay()); } };
const q = (s, ...b) => sq.prepare(s).all(...b).map((r) => ({ ...r }));
let dem = 0; const ok = (ten, f) => { f(); dem++; console.log("  ✓", ten); };
for (const [e, v] of [["a@t", "CSKH"], ["b@t", "CSKH"], ["ql@t", "QL"], ["sale@t", "NV Sale"], ["ad@t", "Admin"]]) sq.prepare("INSERT INTO users (email, ten, vai_tro, trang_thai_duyet) VALUES (?, ?, ?, 'Da duyet')").run(e, e, v);
const { Hono } = await import("hono"); const app = new Hono(); app.route("/api/khieu-nai", m.kn); app.route("/api/tu-dong-hoa", m.tdh);
const nen = []; const ctx = { waitUntil: (p) => nen.push(Promise.resolve(p).catch((e) => console.log("    (nen)", e.message))), passThroughOnException() {} };
const env = { DB: db, SESSION_SECRET: "thu", JWT_SECRET: "thu" };
const TEN_COOKIE = /SESSION_COOKIE\s*=\s*"([^"]+)"/.exec(fs.readFileSync(path.join(GOC, "backend/src/middleware/session.ts"), "utf8"))[1];
const goi = async (e, method, d, body) => { const r = await app.request(d, { method, headers: { Cookie: `${TEN_COOKIE}=${await m.signSession({ email: e }, "thu", 72 * 3600)}`, "Content-Type": "application/json" }, body: body ? JSON.stringify(body) : undefined }, env, ctx); const o = { ma: r.status, d: await r.json().catch(() => null) }; while (nen.length) await nen.shift(); return o; };
const ca = (id, o = {}) => { const x = { id, trang_thai: "Cho tiep nhan", ngay_tiep_nhan: m.nowVN(), ngay_thay_doi: m.nowVN(), nguoi_tao: "sale@t", nhom_van_de: "X", van_de_dau_vao: "Y", phan_loai_kh: "Thường", nhom_yeu_cau: "Direct sale", nguon: "CRM", ...o }; sq.prepare(`INSERT INTO khieu_nai (${Object.keys(x)}) VALUES (${Object.keys(x).map(() => "?")})`).run(...Object.values(x)); };
const doc = (id) => q("SELECT * FROM khieu_nai WHERE id = ?", id)[0];
const log = (id, h) => q("SELECT * FROM khieu_nai_lich_su WHERE khieu_nai_id = ? AND hanh_dong = ?", id, h);

console.log("1. Chia ca");
ca("K1"); await m.chiaCa(env); ok("TAT: khong chia", () => assert.equal(doc("K1").trang_thai, "Cho tiep nhan"));
await m.ghiCongTac(db, "chia_ca", "thu", {}, "x", "ad@t"); await m.chiaCa(env); await m.chiaCa(env);
ok("CHAY THU: 1 dong nhat ky, ca giu nguyen", () => { assert.equal(doc("K1").trang_thai, "Cho tiep nhan"); assert.equal(q("SELECT * FROM tu_dong_hoa_log").length, 1); });
await m.ghiCongTac(db, "chia_ca", "bat", {}, "x", "ad@t"); ca("K2"); ca("K3"); await m.chiaCa(env);
ok("BAT: chia deu theo so ca mo", () => { const n = ["K1", "K2", "K3"].map((i) => doc(i).nguoi_phu_trach); assert.deepEqual(n, ["a@t", "b@t", "a@t"]); });
ok("khong ghi 'tiep_nhan', chi 'tu_dong_giao'", () => { assert.equal(log("K1", "tiep_nhan").length, 0); assert.equal(log("K1", "tu_dong_giao").length, 1); });
await m.ghiCongTac(db, "chia_ca", "bat", { nghi: ["a@t", "b@t"] }, "x", "ad@t"); ca("K4"); await m.chiaCa(env); ok("ai cung nghi -> ca van cho", () => assert.equal(doc("K4").trang_thai, "Cho tiep nhan"));
await m.ghiCongTac(db, "chia_ca", "bat", { nghi: ["b@t"] }, "x", "ad@t"); datGio("2026-12-28T14:00:00Z"); await m.chiaCa(env); ok("ngoai gio (21h) -> khong chia", () => assert.equal(doc("K4").trang_thai, "Cho tiep nhan"));
datGio("2026-12-29T01:15:00Z"); await m.chiaCa(env); ok("sang hom sau -> chia, bo nguoi nghi", () => assert.equal(doc("K4").nguoi_phu_trach, "a@t"));
const t1 = await goi("a@t", "POST", "/api/khieu-nai/K4/tien-trinh", { noi_dung_ghi_chep: "đã gọi khách" }); await goi("a@t", "POST", "/api/khieu-nai/K4/tien-trinh", { noi_dung_ghi_chep: "gọi lại" });
ok("CSKH ghi tien trinh dau tien -> moc tiep nhan, 1 lan", () => { assert.equal(t1.ma, 201, JSON.stringify(t1.d)); assert.equal(log("K4", "tiep_nhan").length, 1); assert.equal(log("K4", "tiep_nhan")[0].nguoi, "a@t"); });

console.log("2. Xu ly xong");
const dang = (id, o) => ca(id, { trang_thai: "Dang xu ly", nguoi_phu_trach: "a@t", cskh_tiep_nhan: "a@t", ...o });
dang("X1"); const tat = await goi("a@t", "POST", "/api/khieu-nai/X1/xu-ly-xong"); ok("quy tac tat -> chan", () => assert.equal(tat.ma, 409));
await m.ghiCongTac(db, "ket_thuc", "bat", {}, "x", "ad@t");
const x1 = await goi("a@t", "POST", "/api/khieu-nai/X1/xu-ly-xong");
ok("ca khong loi -> cho chot, hen may chot sau 2 ngay lam viec, cac muc = Khong", () => { assert.equal(x1.ma, 200, JSON.stringify(x1.d)); const k = doc("X1"); assert.equal(k.trang_thai, "Cho chot ket thuc"); assert.equal(k.loi_lap_dat, "Khong"); assert.equal(k.ket_luan_khieu_nai, "Khong"); assert.equal(k.cho_may_chot, x1.d.may_chot); assert.equal(k.cho_may_chot.slice(0, 10), "2026-12-31"); });
for (const [id, o, ly] of [["X2", { loi_lap_dat: "Co" }, /lỗi/], ["X3", { phan_loai_kh: "S.VIP" }, /VIP/], ["X4", { nhom_yeu_cau: "KHIẾU NẠI CẤP CAO" }, /cấp cao/]]) { dang(id, o); const r = await goi("a@t", "POST", `/api/khieu-nai/${id}/xu-ly-xong`); ok(`${id}: ${ly.source} -> QL chot`, () => { assert.equal(r.d.may_chot, null, JSON.stringify(r.d)); assert.match(r.d.ly_do, ly); assert.equal(doc(id).trang_thai, "Cho chot ket thuc"); assert.equal(doc(id).ql_nguoi_danh_gia, null); }); }
ok("loi da danh gia khong bi ghi de", () => assert.equal(doc("X2").loi_lap_dat, "Co"));
const lai = await goi("a@t", "POST", "/api/khieu-nai/X1/xu-ly-xong"); ok("bam lan 2 -> chan", () => assert.equal(lai.ma, 400));
dang("X5", { ngay_tiep_nhan: "2026-12-26 08:00:00" }); const qh = await goi("a@t", "POST", "/api/khieu-nai/X5/xu-ly-xong"); ok("qua han giai trinh 24h -> van chan", () => assert.equal(qh.ma, 423));
dang("X6", { nhom_van_de: "Chờ đánh giá", van_de_dau_vao: "Chờ đánh giá" }); const pl = await goi("a@t", "POST", "/api/khieu-nai/X6/xu-ly-xong"); ok("chua phan loai -> van chan", () => assert.equal(pl.ma, 400));
const sale = await goi("sale@t", "POST", "/api/khieu-nai/X5/xu-ly-xong"); ok("NV Sale khong duoc", () => assert.equal(sale.ma, 403));

console.log("2b. May tu chot sau 2 ngay lam viec, QL mo lai trong 7 ngay");
sq.exec("DELETE FROM ngay_nghi");
const chotLuc = (iso) => { datGio(iso); return m.tuChot(env); };
await chotLuc("2026-12-31T01:00:00Z"); ok("chua du 2 ngay -> chua chot", () => assert.equal(doc("X1").trang_thai, "Cho chot ket thuc"));
const ctX1 = await goi("ql@t", "GET", "/api/khieu-nai/X1"); ok("dang cho may: khong bi tinh qua han 24h", () => assert.equal(ctX1.d.giaiTrinhDeadline, null));
// Cau loc nay dung datetime('now') cua SQLite (dong ho that) -> ca thu co ngay tiep nhan cu han.
for (const [id, h] of [["Q1", "2099-01-01 00:00:00"], ["Q2", null]]) dang(id, { trang_thai: "Cho chot ket thuc", ngay_tiep_nhan: "2026-01-05 08:00:00", cho_may_chot: h });
const dsQh = await goi("ql@t", "GET", "/api/khieu-nai?qua_han_giai_trinh=1"); ok("loc qua han: bo ca cho may (Q1), giu ca thuong (Q2)", () => { const t = JSON.stringify(dsQh.d); assert.ok(!t.includes('"Q1"')); assert.ok(t.includes('"Q2"')); });
await chotLuc("2026-12-31T02:00:00Z"); ok("du 2 ngay -> may chot, ghi ten He thong", () => { const k = doc("X1"); assert.equal(k.trang_thai, "Da ket thuc"); assert.equal(k.danh_gia_ql, "Đã hoàn thành"); assert.equal(k.ql_nguoi_danh_gia, m.NGUOI_MAY); assert.equal(k.nguoi_ket_thuc, "a@t"); });
ok("ca co loi / VIP / cap cao: may khong bao gio chot", () => { for (const i of ["X2", "X3", "X4"]) assert.equal(doc(i).trang_thai, "Cho chot ket thuc"); });
const ks = await goi("a@t", "POST", "/api/khieu-nai/X1/mo-lai", { ly_do: "x" }); ok("CSKH khong mo lai duoc", () => assert.equal(ks.ma, 403));
const xem = await goi("ql@t", "GET", "/api/khieu-nai/X1"); ok("QL thay quyen mo lai", () => assert.equal(xem.d.qlMoLai, true));
const mo = await goi("ql@t", "POST", "/api/khieu-nai/X1/mo-lai", { ly_do: "xem lại lỗi lắp đặt" }); ok("QL mo lai duoc", () => { assert.equal(mo.ma, 200, JSON.stringify(mo.d)); assert.equal(doc("X1").trang_thai, "Cho chot ket thuc"); });
const sua = await goi("ql@t", "PATCH", "/api/khieu-nai/X1", { loi_lap_dat: "Co" }); ok("mo lai xong sua danh gia duoc ngay, khong bi khoa 24h", () => assert.equal(sua.ma, 200, JSON.stringify(sua.d)));
await goi("ql@t", "PATCH", "/api/khieu-nai/X1", { loi_lap_dat: "Khong" }); await chotLuc("2027-01-10T02:00:00Z"); ok("ca da mo lai: may khong chot lan 2", () => assert.equal(doc("X1").trang_thai, "Cho chot ket thuc"));
datGio("2027-01-11T02:00:00Z"); // thu Hai
const xong = async (id) => { dang(id); await goi("a@t", "POST", `/api/khieu-nai/${id}/xu-ly-xong`); };
datGio("2027-01-15T08:00:00Z"); await xong("Y1"); ok("xong thu Sau 15h -> hen thu Hai 15h (bo Chu nhat)", () => assert.equal(doc("Y1").cho_may_chot.slice(0, 13), "2027-01-18 15"));
sq.exec("INSERT INTO ngay_nghi (ngay, ten) VALUES ('2027-01-18', 'le thu')"); await xong("Y2"); ok("gap ngay le -> lui them 1 ngay", () => assert.equal(doc("Y2").cho_may_chot.slice(0, 13), "2027-01-19 15"));
await goi("ql@t", "PATCH", "/api/khieu-nai/Y2", { loi_lap_dat: "Co" }); await chotLuc("2027-01-20T02:00:00Z"); ok("QL sua thanh co loi khi dang cho -> bo hen, khong chot", () => { assert.equal(doc("Y1").trang_thai, "Da ket thuc"); assert.equal(doc("Y2").trang_thai, "Cho chot ket thuc"); assert.equal(doc("Y2").cho_may_chot, null); });
datGio("2027-01-28T04:00:00Z"); const qh7 = await goi("ql@t", "POST", "/api/khieu-nai/Y1/mo-lai", { ly_do: "x" }); ok("qua 7 ngay lam viec -> QL khong mo duoc", () => assert.equal(qh7.d.error, "HET_HAN_MO_LAI"));
const adMo = await goi("ad@t", "POST", "/api/khieu-nai/Y1/mo-lai", { ly_do: "x" }); ok("Admin van mo duoc", () => assert.equal(adMo.ma, 200));
dang("Y3", { trang_thai: "Da ket thuc", ngay_ket_thuc: m.nowVN(), ql_nguoi_danh_gia: "ql@t", ngay_ql_danh_gia: m.nowVN() }); const qlTu = await goi("ql@t", "POST", "/api/khieu-nai/Y3/mo-lai", { ly_do: "x" }); ok("ca do QL tu chot -> van chi Admin mo", () => assert.equal(qlTu.ma, 403));
await xong("Y4"); await goi("ad@t", "PATCH", "/api/tu-dong-hoa/ket_thuc", { che_do: "tat", ly_do: "x" }); ok("tat quy tac -> bo hen", () => assert.equal(doc("Y4").cho_may_chot, null));
await chotLuc("2027-02-10T02:00:00Z"); ok("tat -> khong chot", () => assert.equal(doc("Y4").trang_thai, "Cho chot ket thuc"));
await m.ghiCongTac(db, "ket_thuc", "thu", {}, "x", "ad@t"); await m.tuChot(env); await m.tuChot(env); ok("CHAY THU: 1 dong nhat ky, ca giu nguyen", () => { assert.equal(doc("Y4").trang_thai, "Cho chot ket thuc"); assert.equal(q("SELECT * FROM tu_dong_hoa_log WHERE doi_tuong = 'Y4'").length, 1); });
await m.ghiCongTac(db, "ket_thuc", "bat", {}, "x", "ad@t");

console.log("3. Cong tac");
const p1 = await goi("ql@t", "PATCH", "/api/tu-dong-hoa/ket_thuc", { che_do: "tat", ly_do: "x" }); ok("chi Admin doi", () => assert.equal(p1.ma, 403));
const p2 = await goi("ad@t", "PATCH", "/api/tu-dong-hoa/ket_thuc", { che_do: "thu", ly_do: "thử" }); const g = await goi("ql@t", "GET", "/api/tu-dong-hoa"); ok("QL xem duoc nhat ky", () => { assert.equal(p2.ma, 200); assert.equal(g.ma, 200, JSON.stringify(g.d)); assert.equal(g.d.quy_tac[1].che_do, "thu"); assert.ok(g.d.log.length >= 4); });
fs.rmSync(tmp, { recursive: true, force: true }); console.log(`\nDAT ${dem} kiem tra`); process.exit(0);
