// Cong tra so cho App Muc tieu (2026-12-06, mau "LUOT 3" cua tro ly Giam doc) - bang mt_phan_anh_ngay (migration 0026).
// Chot dem (cron 0h VN): tinh lai CA THANG cua hom qua; thang truoc them trong 3 ngay dau thang hoac khi chua chot.
//  - Hoan thanh trong 48h: giong nhan "Ty le hoan thanh 48h" (routes/khieuNai.ts /bao-cao/sla): phan anh 'Da ket thuc', ket thuc <= 2 ngay
//    tu tiep nhan (gio lich), xep theo ngay ket thuc.
//  - Giao viec trong 30 phut (chu he thong chot 2026-12-06: do tu luc tao phan anh den luc CSKH bam "Tiep nhan"): phan anh khong huy, xep theo
//    ngay tao; dat = lan "tiep_nhan" dau tien trong lich su <= 30 phut. Chua tiep nhan / tiep nhan muon = khong dat.
//  - Ca SVIP duoc khao sat: app CHUA luu khao sat -> tra null.
import { nowVN } from "./vnTime";

function bienThang(thang: string) {
  const [y, m] = thang.split("-").map(Number);
  const ny = m === 12 ? y + 1 : y;
  const nm = m === 12 ? 1 : m + 1;
  return { dau: `${thang}-01`, sau: `${ny}-${String(nm).padStart(2, "0")}-01` };
}

export async function chotPhanAnhThang(db: D1Database, thang: string): Promise<number> {
  const { dau, sau } = bienThang(thang);
  const homNay = nowVN().slice(0, 10);
  const den = sau < homNay ? sau : homNay;
  const [ht48, giao30] = await db.batch([
    db.prepare(
      `SELECT substr(ngay_ket_thuc, 1, 10) AS ngay, COUNT(*) AS tong,
         SUM(CASE WHEN julianday(ngay_ket_thuc) - julianday(ngay_tiep_nhan) <= 2 THEN 1 ELSE 0 END) AS dat
       FROM khieu_nai WHERE trang_thai = 'Da ket thuc' AND ngay_ket_thuc >= ? AND ngay_ket_thuc < ? GROUP BY 1`,
    ).bind(dau, den),
    db.prepare(
      `SELECT substr(k.ngay_tiep_nhan, 1, 10) AS ngay, COUNT(*) AS tong,
         SUM(CASE WHEN (SELECT MIN(l.thoi_diem) FROM khieu_nai_lich_su l WHERE l.khieu_nai_id = k.id AND l.hanh_dong = 'tiep_nhan')
                       <= datetime(k.ngay_tiep_nhan, '+30 minutes') THEN 1 ELSE 0 END) AS dat
       FROM khieu_nai k WHERE k.trang_thai != 'Huy' AND k.ngay_tiep_nhan >= ? AND k.ngay_tiep_nhan < ? GROUP BY 1`,
    ).bind(dau, den),
  ]);
  const ins = db.prepare("INSERT INTO mt_phan_anh_ngay (ngay, chi_so, dat, tong) VALUES (?, ?, ?, ?)");
  type R = { ngay: string; tong: number; dat: number };
  const lenh = [
    db.prepare("DELETE FROM mt_phan_anh_ngay WHERE ngay >= ? AND ngay < ?").bind(dau, sau),
    ...(ht48.results as R[]).map((r) => ins.bind(r.ngay, "ht48", r.dat ?? 0, r.tong)),
    ...(giao30.results as R[]).map((r) => ins.bind(r.ngay, "giao30", r.dat ?? 0, r.tong)),
    db.prepare(
      `INSERT INTO mt_chot_thang (thang, chot_luc, den_ngay) VALUES (?, ?, ?)
       ON CONFLICT(thang) DO UPDATE SET chot_luc = excluded.chot_luc, den_ngay = excluded.den_ngay`,
    ).bind(thang, nowVN(), den),
  ];
  await db.batch(lenh);
  return lenh.length - 2;
}

export async function chotPhanAnhDem(db: D1Database): Promise<void> {
  const homNay = nowVN().slice(0, 10);
  const homQua = new Date(Date.parse(`${homNay}T00:00:00Z`) - 86_400_000).toISOString().slice(0, 10);
  const thangQua = homQua.slice(0, 7);
  const thangTruoc = new Date(Date.parse(`${thangQua}-01T00:00:00Z`) - 86_400_000).toISOString().slice(0, 7);
  const ds = [thangQua];
  const daChot = await db.prepare("SELECT 1 AS c FROM mt_chot_thang WHERE thang = ?").bind(thangTruoc).first();
  if (Number(homNay.slice(8, 10)) <= 3 || !daChot) ds.push(thangTruoc);
  for (const thang of ds) {
    try {
      console.log(`[muc-tieu-0h] chot ${thang}: ${await chotPhanAnhThang(db, thang)} dong`);
    } catch (err) {
      console.error(`[muc-tieu-0h] chot ${thang} loi:`, err instanceof Error ? err.message : String(err));
    }
  }
}

export async function docPhanAnh(db: D1Database, tu: string, den: string) {
  const denSau = new Date(Date.parse(`${den}T00:00:00Z`) + 86_400_000).toISOString().slice(0, 10);
  const [so, chot] = await db.batch([
    db.prepare("SELECT chi_so, SUM(dat) AS dat, SUM(tong) AS tong FROM mt_phan_anh_ngay WHERE ngay >= ? AND ngay < ? GROUP BY chi_so").bind(tu, denSau),
    db.prepare("SELECT MAX(chot_luc) AS chot_luc, MAX(den_ngay) AS den_ngay FROM mt_chot_thang WHERE thang BETWEEN ? AND ?").bind(tu.slice(0, 7), den.slice(0, 7)),
  ]);
  const theo = new Map((so.results as { chi_so: string; dat: number; tong: number }[]).map((r) => [r.chi_so, { dat: r.dat ?? 0, tong: r.tong ?? 0 }]));
  const c = (chot.results[0] ?? {}) as { chot_luc?: string | null; den_ngay?: string | null };
  return {
    tu,
    den,
    // v1.101: them khoa dung mau trang yeu-cau-cong-so-cho-muc-tieu (tinh_luc ISO, giao_viec_30p, svip_khao_sat); giu khoa v1.100.
    tinh_luc: c.chot_luc ? `${c.chot_luc.replace(" ", "T")}+07:00` : null,
    chot_luc: c.chot_luc ?? null,
    so_lieu_den_het_ngay: c.den_ngay ? new Date(Date.parse(`${c.den_ngay}T00:00:00Z`) - 86_400_000).toISOString().slice(0, 10) : null,
    hoan_thanh_48h: theo.get("ht48") ?? { dat: 0, tong: 0 },
    giao_viec_30_phut: theo.get("giao30") ?? { dat: 0, tong: 0 },
    svip_duoc_khao_sat: null,
    giao_viec_30p: theo.get("giao30") ?? { dat: 0, tong: 0 },
    svip_khao_sat: null,
    dinh_nghia: {
      hoan_thanh_48h: "Theo ngay ket thuc: tong = phan anh 'Da ket thuc'; dat = ket thuc trong <= 2 ngay (48 gio lich) tu luc tiep nhan - giong nhan 'Ty le hoan thanh 48h'.",
      giao_viec_30_phut: "Theo ngay tao phan anh (khong tinh huy): dat = CSKH bam 'Tiep nhan' trong <= 30 phut tu luc tao; chua tiep nhan / tiep nhan muon = khong dat.",
      svip_duoc_khao_sat: "Chua co - App Tiep nhan phan anh chua luu ket qua khao sat SVIP.",
    },
  };
}
