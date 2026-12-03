import type { Env } from "../types";

// Doi "ma phieu" ban hang (vd "P10383") -> ID Lada (Ecolada) / ID Ecodeal qua API "traIdEcodeal" cua app
// Goi phieu ban hang (NSKX Tao phieu, Google Cloud Function) - cap cho app nay 03/12/2026.
// Khoa la secret TRA_ID_ECODEAL_KEY (wrangler secret put), KHONG ghi vao repo. Chua dat khoa -> bo qua.
// API khong mo CORS -> chi goi tu Worker. Khong tra ten/SDT khach - chi ID + trang thai phieu.
const URL_TRA_ID = "https://asia-southeast1-nskx-taophieu.cloudfunctions.net/traIdEcodeal";

export const MA_PHIEU_RE = /^P\d+$/i;

export interface KetQuaMaPhieu {
  maPhieu: string;
  coPhieu: boolean;
  idEcodeal: string | null;
  idEcolada: string | null;
  trangThai: string | null;
  tenTrangThai: string | null;
}

export async function traIdTheoMaPhieu(env: Env, maPhieu: string): Promise<KetQuaMaPhieu> {
  if (!env.TRA_ID_ECODEAL_KEY) throw new Error("TRA_ID_ECODEAL_KEY_CHUA_DAT");
  const res = await fetch(URL_TRA_ID, {
    method: "POST",
    headers: { "X-Api-Key": env.TRA_ID_ECODEAL_KEY, "Content-Type": "application/json" },
    body: JSON.stringify({ maPhieu: [maPhieu] }),
    signal: AbortSignal.timeout(10000),
  });
  if (!res.ok) throw new Error(`TRA_ID_ECODEAL_HTTP_${res.status}`);
  const data = (await res.json()) as { ok?: boolean; ds?: KetQuaMaPhieu[] };
  const dong = data.ds?.find((d) => d.maPhieu?.toUpperCase() === maPhieu.toUpperCase()) ?? data.ds?.[0];
  if (!data.ok || !dong) throw new Error("TRA_ID_ECODEAL_BAD_RESPONSE");
  return dong;
}
