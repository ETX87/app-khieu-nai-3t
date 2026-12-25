// Day ca dang cho xu ly len App Nhiem vu eOffice (3TNV-2601315 / TDH-061, 24/12/2026) qua cong taskFeedNhan.
//  - guiAnhChup(): anh chup DU viec cua moi nguoi (cron moi gio + nut Admin + dong hang loat) - nguon su that, tu don viec sot.
//  - dayViecTheoCa(): ngay sau moi thao tac ghi tren 1 ca (middleware routes/khieuNai.ts) - loi mang thi anh chup ke tiep tu don.
// 1 ca chi co 1 viec tai 1 thoi diem, id = "<ma ca>:<buoc>" (on dinh, cong chi bao day khi gap id moi):
//   TN Tiep nhan (moi CSKH) · XL Xu ly / Giai trinh qua han (nguoi phu trach) · DC Dong ca (TN CSKH) · CC Chot ket thuc (QL).
//   Khong ai giu vai can nhan -> chuyen cho vai du phong, tranh viec khong co nguoi nhan.
// KHONG gui ten / SDT khach. Loi cong KHONG duoc lam hong thao tac cua nguoi dung.
import type { Env } from "../types";
import { nowVN } from "./vnTime";

const CONG = "https://asia-southeast1-etx-nhan-su.cloudfunctions.net/taskFeedNhan";
const APP = "cskh-khieu-nai";
const BUOC = ["TN", "XL", "DC", "CC"] as const;
type Buoc = (typeof BUOC)[number];

interface Viec { id: string; title: string; tag: string; link: string; han?: string; khan?: boolean }
interface ViecCuaCa { buoc: Buoc; viec: Viec; nguoi: string[] }
interface KetQuaCong { ok: boolean; loi?: string; nguoi?: number; viecMoi?: number; boChoGD?: number; khongRo?: unknown[] }

interface DongCa {
  id: string; trang_thai: string; ngay_tiep_nhan: string; nguoi_phu_trach: string | null; phan_loai_kh: string | null;
  nhom_van_de: string | null; van_de_dau_vao: string | null; hang: string | null; model: string | null; du_danh_gia: number; giai_trinh_cuoi: string | null;
}

async function goiCong(env: Env, body: Record<string, unknown>): Promise<KetQuaCong> {
  if (!env.TASK_FEED_KEY) return { ok: false, loi: "CHUA_CO_KHOA" };
  for (let lan = 0; lan < 3; lan++) {
    if (lan) await new Promise((r) => setTimeout(r, 1000 * lan));
    try {
      const r = await fetch(env.TASK_FEED_URL || CONG, {
        method: "POST",
        headers: { "X-Api-Key": env.TASK_FEED_KEY, "Content-Type": "application/json" },
        body: JSON.stringify({ app: APP, ...body }),
        signal: AbortSignal.timeout(8000),
      });
      if (r.ok) return (await r.json()) as KetQuaCong;
      if (r.status < 500) return { ok: false, loi: `HTTP_${r.status}` }; // sai khoa / sai du lieu: thu lai cung vo ich
    } catch {
      /* loi mang / het gio -> thu lai */
    }
  }
  return { ok: false, loi: "KHONG_KET_NOI" };
}

// Nguoi dang hoat dong theo vai (email chu thuong).
async function docNguoi(db: D1Database): Promise<{ email: string; vai_tro: string }[]> {
  const { results } = await db.prepare(
    "SELECT LOWER(email) AS email, vai_tro FROM users WHERE bi_khoa = 0 AND trang_thai_duyet = 'Da duyet' AND vai_tro IS NOT NULL",
  ).all<{ email: string; vai_tro: string }>();
  return results;
}

async function docCaTon(db: D1Database, ids?: string[]): Promise<DongCa[]> {
  const loc = ids ? ` AND k.id IN (${ids.map(() => "?").join(",")})` : "";
  const { results } = await db.prepare(
    `SELECT k.id, k.trang_thai, k.ngay_tiep_nhan, k.nguoi_phu_trach, k.phan_loai_kh, k.nhom_van_de, k.van_de_dau_vao, k.hang, k.model,
       (k.loi_nha_san_xuat != 'Chua danh gia' AND k.loi_lap_dat != 'Chua danh gia' AND k.loi_thai_do_ktv != 'Chua danh gia'
         AND k.loi_quy_trinh_nskx != 'Chua danh gia' AND COALESCE(k.ket_luan_khieu_nai, 'Chua danh gia') != 'Chua danh gia') AS du_danh_gia,
       (SELECT MAX(t.ngay_tao) FROM khieu_nai_tien_trinh t WHERE t.khieu_nai_id = k.id AND t.ly_do_xu_ly_cham IS NOT NULL) AS giai_trinh_cuoi
     FROM khieu_nai k WHERE k.trang_thai NOT IN ('Da ket thuc', 'Huy') AND k.cho_may_chot IS NULL${loc} ORDER BY k.ngay_tiep_nhan`,
  ).bind(...(ids ?? [])).all<DongCa>();
  return results;
}

function viecCua(ca: DongCa, nguoi: { email: string; vai_tro: string }[], env: Env, bayGio: string): ViecCuaCa {
  // Vai dau tien trong danh sach co nguoi dang hoat dong.
  const theoVai = (...vai: string[]) => {
    for (const v of vai) {
      const ds = nguoi.filter((u) => u.vai_tro === v).map((u) => u.email);
      if (ds.length) return ds;
    }
    return [];
  };
  // Han giai trinh = 24h tu lan giai trinh gan nhat (chua co -> tu luc tiep nhan), khop getGiaiTrinhStatus() routes/khieuNai.ts.
  const han = new Date(new Date((ca.giai_trinh_cuoi ?? ca.ngay_tiep_nhan).replace(" ", "T") + "Z").getTime() + 86_400_000)
    .toISOString().slice(0, 19).replace("T", " ");
  const quaHan = bayGio > han;
  const vip = /vip/i.test(ca.phan_loai_kh ?? "");
  const moTa = [ca.id, vip ? "VIP" : "", ca.van_de_dau_vao || ca.nhom_van_de, [ca.hang, ca.model].filter(Boolean).join(" ")].filter(Boolean).join(" · ");
  const tao = (buoc: Buoc, tag: string, cho: string, ds: string[], khan: boolean): ViecCuaCa => ({
    buoc,
    nguoi: ds,
    viec: {
      id: `${ca.id}:${buoc}`, tag, title: `${moTa.slice(0, 150)} · ${cho}`, link: `${env.FRONTEND_URL}/?ca=${encodeURIComponent(ca.id)}`,
      han: han.slice(0, 10), ...(khan ? { khan: true } : {}),
    },
  });

  if (ca.trang_thai === "Cho tiep nhan") return tao("TN", "Tiếp nhận", "chờ tiếp nhận", theoVai("CSKH", "TN CSKH", "QL"), quaHan || vip);
  if (ca.trang_thai === "Cho chot ket thuc") return tao("CC", "Chốt kết thúc", "chờ chốt kết thúc", theoVai("QL", "Admin"), quaHan);
  if (ca.du_danh_gia && !quaHan) return tao("DC", "Đóng ca", "đã đánh giá đủ, chờ đóng ca", theoVai("TN CSKH", "QL"), false);
  const pt = ca.nguoi_phu_trach?.toLowerCase();
  const coPt = !!pt && nguoi.some((u) => u.email === pt);
  const ds = coPt ? [pt] : theoVai("TN CSKH", "QL");
  if (quaHan) return tao("XL", "Giải trình quá hạn", "quá hạn giải trình", ds, true);
  return tao("XL", coPt ? "Xử lý ca" : "Phân người phụ trách", coPt ? "đang xử lý" : "chưa có người phụ trách", ds, false);
}

export interface KetQuaDay extends KetQuaCong { soNguoi: number; soCa: number; theoBuoc: Record<Buoc, number>; khongNguoiNhan: number }

/** Tinh (va gui, tru khi chiXem) toan bo viec dang cho cua moi nguoi. */
export async function guiAnhChup(env: Env, chiXem = false): Promise<KetQuaDay> {
  const [nguoi, dsCa] = await Promise.all([docNguoi(env.DB), docCaTon(env.DB)]);
  const bayGio = nowVN();
  const theoNguoi = new Map<string, Viec[]>();
  const theoBuoc: Record<Buoc, number> = { TN: 0, XL: 0, DC: 0, CC: 0 };
  let khongNguoiNhan = 0;
  for (const ca of dsCa) {
    const v = viecCua(ca, nguoi, env, bayGio);
    theoBuoc[v.buoc]++;
    if (!v.nguoi.length) khongNguoiNhan++;
    for (const e of v.nguoi) theoNguoi.set(e, [...(theoNguoi.get(e) ?? []), v.viec]);
  }
  const tom = { soNguoi: theoNguoi.size, soCa: dsCa.length, theoBuoc, khongNguoiNhan };
  if (chiXem) return { ok: !!env.TASK_FEED_KEY, ...tom };
  // Nguoi khong co trong danh sach bi cong xoa het viec -> ai het viec tu sach. Cong nhan toi da 200 viec / nguoi: viec khan len truoc.
  const kq = await goiCong(env, {
    toanBo: true,
    nguoi: [...theoNguoi].map(([email, items]) => ({ email, items: items.sort((a, b) => Number(!!b.khan) - Number(!!a.khan)).slice(0, 200) })),
  });
  return { ...kq, ...tom };
}

/** Cron: khong nem loi. */
export async function dayAnhChupNen(env: Env): Promise<void> {
  if (!env.TASK_FEED_KEY) return;
  try {
    const kq = await guiAnhChup(env);
    (kq.ok ? console.log : console.error)("[cong-nhiem-vu] anh chup", { ok: kq.ok, loi: kq.loi, soNguoi: kq.soNguoi, soCa: kq.soCa, viecMoi: kq.viecMoi, khongRo: kq.khongRo?.length ?? 0 });
  } catch (e) {
    console.error("[cong-nhiem-vu] anh chup loi:", e instanceof Error ? e.message : String(e));
  }
}

/** Sau thao tac ghi tren ca: go viec cu, them viec cua buoc hien tai. doiNguoi = vua doi nguoi phu trach -> go ca viec cung buoc cua nguoi cu. */
export async function dayViecTheoCa(env: Env, ids: string[], doiNguoi = false): Promise<void> {
  const ds = [...new Set(ids.filter(Boolean))];
  if (!ds.length || !env.TASK_FEED_KEY) return;
  if (ds.length > 5) return dayAnhChupNen(env); // dong ca hang loat
  try {
    const [nguoi, dsCa] = await Promise.all([docNguoi(env.DB), docCaTon(env.DB, ds)]);
    const bayGio = nowVN();
    for (const id of ds) {
      const ca = dsCa.find((x) => x.id === id); // khong thay = da ket thuc / huy -> chi go
      const v = ca ? viecCua(ca, nguoi, env, bayGio) : null;
      const go = BUOC.filter((b) => doiNguoi || b !== v?.buoc).map((b) => `${id}:${b}`);
      const kq = [await goiCong(env, { hanhDong: "xong", ids: go })];
      if (v?.nguoi.length) kq.push(await goiCong(env, { hanhDong: "them", viec: v.viec, nguoi: v.nguoi.map((email) => ({ email })) }));
      for (const k of kq) if (!k.ok) console.error(`[cong-nhiem-vu] ${id}: ${k.loi}`);
    }
  } catch (e) {
    console.error("[cong-nhiem-vu] loi:", e instanceof Error ? e.message : String(e));
  }
}
