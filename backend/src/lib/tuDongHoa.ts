/**
 * TDH-048 - may lam viec chuan cua app Khieu nai. Moi quy tac co cong tac: tat (mac dinh) | thu (chi ghi nhat ky se lam gi) | bat.
 *  - chia_ca: ca "Cho tiep nhan" -> giao CSKH dang co it ca mo nhat, trong gio lam viec. Nhat ky 'tu_dong_giao' (KHONG phai 'tiep_nhan'): chi so
 *    "giao viec 30 phut" va moi bao cao tiep nhan tinh tu luc CSKH bat tay lam (ghiNhanBatDau) - chot 25/12/2026.
 *  - ket_thuc: CSKH bam "Xu ly xong" -> ca khong loi, khong VIP, khong phai khieu nai cap cao ket thuc luon; con lai chuyen QL chot.
 */
import type { Env } from "../types";
import { phutLamViecGiua } from "./gioLamViec";
import { nowVN } from "./vnTime";
import { sendPushToUser } from "./webPush";

export const NGUOI_MAY = "may-tu-lam@khieunai.internal";
export const QUY_TAC = ["chia_ca", "ket_thuc"] as const;
export type QuyTac = (typeof QUY_TAC)[number];
export type CheDo = "tat" | "thu" | "bat";
export interface CongTac { quy_tac: QuyTac; che_do: CheDo; cau_hinh: { nghi?: string[] }; ly_do: string | null; nguoi: string | null; luc: string | null }

export async function docCongTac(db: D1Database, q: QuyTac): Promise<CongTac> {
  const r = await db.prepare("SELECT * FROM tu_dong_hoa WHERE quy_tac = ?").bind(q).first<Omit<CongTac, "cau_hinh"> & { cau_hinh: string | null }>();
  if (!r) return { quy_tac: q, che_do: "tat", cau_hinh: {}, ly_do: null, nguoi: null, luc: null };
  let ch: CongTac["cau_hinh"] = {};
  try { ch = JSON.parse(r.cau_hinh ?? "{}") as CongTac["cau_hinh"]; } catch { /* cau hinh hong = mac dinh */ }
  return { ...r, cau_hinh: ch };
}

export async function ghiCongTac(db: D1Database, q: QuyTac, cheDo: CheDo, cauHinh: CongTac["cau_hinh"], lyDo: string, nguoi: string): Promise<void> {
  await db.prepare(
    `INSERT INTO tu_dong_hoa (quy_tac, che_do, cau_hinh, ly_do, nguoi, luc) VALUES (?, ?, ?, ?, ?, ?)
     ON CONFLICT(quy_tac) DO UPDATE SET che_do = excluded.che_do, cau_hinh = excluded.cau_hinh, ly_do = excluded.ly_do, nguoi = excluded.nguoi, luc = excluded.luc`,
  ).bind(q, cheDo, JSON.stringify(cauHinh), lyDo.slice(0, 300), nguoi, nowVN()).run();
}

/** Mau 5% co dinh theo ma ca - QL xem lai hang tuan. */
export function laMau(id: string): boolean {
  let h = 2166136261;
  for (let i = 0; i < id.length; i++) h = Math.imul(h ^ id.charCodeAt(i), 16777619) >>> 0;
  return h % 100 < 5;
}

export function stmtLog(db: D1Database, q: QuyTac, doiTuong: string, cheDo: CheDo, ketQua: "lam" | "de_nguoi", noiDung: string): D1PreparedStatement {
  return db.prepare("INSERT INTO tu_dong_hoa_log (quy_tac, doi_tuong, che_do, ket_qua, noi_dung, mau, luc) VALUES (?, ?, ?, ?, ?, ?, ?)")
    .bind(q, doiTuong, cheDo, ketQua, noiDung.slice(0, 500), q === "ket_thuc" && ketQua === "lam" && laMau(doiTuong) ? 1 : 0, nowVN());
}

export function trongGioLam(luc: string): boolean {
  return phutLamViecGiua(luc, `${luc.slice(0, 17)}59`) > 0;
}

/** Chia moi ca dang cho tiep nhan. Goi sau khi tao ca va moi gio (ca tao ngoai gio duoc chia dau gio lam viec ke tiep). */
export async function chiaCa(env: Env): Promise<{ chia: number }> {
  const db = env.DB;
  const ct = await docCongTac(db, "chia_ca");
  const luc = nowVN();
  if (ct.che_do === "tat" || !trongGioLam(luc)) return { chia: 0 };
  const [caQ, nguoiQ] = await db.batch([
    db.prepare(
      `SELECT id, ten_khach FROM khieu_nai k WHERE trang_thai = 'Cho tiep nhan'
       ${ct.che_do === "thu" ? "AND NOT EXISTS (SELECT 1 FROM tu_dong_hoa_log t WHERE t.doi_tuong = k.id AND t.quy_tac = 'chia_ca')" : ""} ORDER BY ngay_tiep_nhan LIMIT 100`,
    ),
    db.prepare(
      `SELECT u.email, u.ten, (SELECT count(*) FROM khieu_nai k WHERE k.nguoi_phu_trach = u.email AND k.trang_thai = 'Dang xu ly') AS dang_mo
       FROM users u WHERE u.vai_tro = 'CSKH' AND u.bi_khoa = 0 AND u.trang_thai_duyet = 'Da duyet'`,
    ),
  ]);
  const nghi = new Set(ct.cau_hinh.nghi ?? []);
  const nguoi = (nguoiQ.results as { email: string; ten: string | null; dang_mo: number }[]).filter((n) => !nghi.has(n.email));
  const ca = caQ.results as { id: string; ten_khach: string | null }[];
  if (!ca.length || !nguoi.length) return { chia: 0 };
  let chia = 0;
  for (const k of ca) {
    const n = nguoi.reduce((a, b) => (b.dang_mo < a.dang_mo || (b.dang_mo === a.dang_mo && b.email < a.email) ? b : a));
    const cau = `Giao ${n.ten ?? n.email} — ít ca mở nhất (${n.dang_mo} ca)`;
    if (ct.che_do === "bat") {
      // CAS theo trang_thai: nguoi vua bam Tiep nhan thi may thoi.
      const r = await db.prepare(
        "UPDATE khieu_nai SET trang_thai = 'Dang xu ly', nguoi_phu_trach = ?, cskh_tiep_nhan = ?, ngay_thay_doi = ? WHERE id = ? AND trang_thai = 'Cho tiep nhan'",
      ).bind(n.email, n.email, luc, k.id).run();
      if (!r.meta.changes) continue;
      const noiDung = `${k.id} — ${k.ten_khach ?? "Khách hàng"}: hệ thống giao cho bạn`;
      await db.batch([
        db.prepare("INSERT INTO khieu_nai_lich_su (id, khieu_nai_id, nguoi, hanh_dong, truong, gia_tri_cu, gia_tri_moi) VALUES (?, ?, ?, 'tu_dong_giao', 'nguoi_phu_trach', 'Cho tiep nhan', ?)")
          .bind(crypto.randomUUID(), k.id, NGUOI_MAY, cau),
        db.prepare("INSERT INTO thong_bao (nguoi_nhan, loai, noi_dung, khieu_nai_id) VALUES (?, 'cho_tiep_nhan', ?, ?)").bind(n.email, noiDung, k.id),
      ]);
      await sendPushToUser(env, n.email, { title: "Ca mới được giao", body: noiDung, url: "/" }).catch(() => undefined);
    }
    await stmtLog(db, "chia_ca", k.id, ct.che_do, "lam", cau).run();
    n.dang_mo++;
    chia++;
  }
  return { chia };
}

/** Lan dau CSKH thao tac tren ca may giao -> ghi moc 'tiep_nhan' (bao cao toc do + App Muc tieu doc moc nay). */
export async function ghiNhanBatDau(db: D1Database, id: string, nguoi: string): Promise<void> {
  await db.prepare(
    `INSERT INTO khieu_nai_lich_su (id, khieu_nai_id, nguoi, hanh_dong, truong, gia_tri_cu, gia_tri_moi)
     SELECT ?1, ?2, ?3, 'tiep_nhan', 'trang_thai', 'He thong giao', 'Dang xu ly'
     WHERE EXISTS (SELECT 1 FROM khieu_nai_lich_su WHERE khieu_nai_id = ?2 AND hanh_dong = 'tu_dong_giao')
       AND NOT EXISTS (SELECT 1 FROM khieu_nai_lich_su WHERE khieu_nai_id = ?2 AND hanh_dong = 'tiep_nhan')`,
  ).bind(crypto.randomUUID(), id, nguoi).run();
}

export interface CaXetKetThuc {
  loi_nha_san_xuat: string | null; loi_lap_dat: string | null; loi_thai_do_ktv: string | null; loi_quy_trinh_nskx: string | null;
  ket_luan_khieu_nai: string | null; phan_loai_kh: string | null; nhom_yeu_cau: string | null;
}
export const O_DANH_GIA = ["loi_nha_san_xuat", "loi_lap_dat", "loi_thai_do_ktv", "loi_quy_trinh_nskx", "ket_luan_khieu_nai"] as const;

/** null = ket thuc luon duoc; chuoi = ly do phai qua QL. O chua danh gia tinh la "Khong". */
export function canQuaQl(k: CaXetKetThuc): string | null {
  if (O_DANH_GIA.some((f) => k[f] && k[f] !== "Chua danh gia" && k[f] !== "Khong")) return "Ca có lỗi";
  if (/VIP/i.test(k.phan_loai_kh ?? "")) return "Khách VIP";
  if (/cấp cao/i.test((k.nhom_yeu_cau ?? "").normalize("NFC").toLowerCase())) return "Khiếu nại cấp cao";
  return null;
}
