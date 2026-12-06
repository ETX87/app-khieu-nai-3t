/**
 * Gio lam viec (chot 2026-12-06 cho "giao viec trong 30 phut" cua cong App Muc tieu: "tinh theo 8h gio lam viec - bo cn + chieu thu 7").
 * Cung khung voi app Dat linh kien (lib/gioLamViec.ts ben do): T2-T6 08:00-12:00 + 13:00-17:00, T7 08:00-12:00, CN nghi. Chua tru ngay le.
 * Moc la chuoi gio VN "YYYY-MM-DD HH:MM:SS" -> parse kem "Z" de getUTC* doc dung gio VN.
 */
const CA_LAM_VIEC: Record<number, [number, number][]> = {
  0: [],
  1: [[480, 720], [780, 1020]],
  2: [[480, 720], [780, 1020]],
  3: [[480, 720], [780, 1020]],
  4: [[480, 720], [780, 1020]],
  5: [[480, 720], [780, 1020]],
  6: [[480, 720]],
};
const PHUT = 60_000;
const NGAY = 86_400_000;

const toMs = (vn: string) => Date.parse(`${vn.slice(0, 19).replace(" ", "T")}Z`);

/** So PHUT lam viec giua 2 moc (den <= tu -> 0). */
export function phutLamViecGiua(tu: string, den: string): number {
  const a = toMs(tu);
  const b = toMs(den);
  if (!(b > a)) return 0;
  let tong = 0;
  for (let ngay = Math.floor(a / NGAY) * NGAY; ngay < b; ngay += NGAY) {
    for (const [s0, e0] of CA_LAM_VIEC[new Date(ngay).getUTCDay()] ?? []) {
      const s = Math.max(ngay + s0 * PHUT, a);
      const e = Math.min(ngay + e0 * PHUT, b);
      if (e > s) tong += e - s;
    }
  }
  return tong / PHUT;
}
