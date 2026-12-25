// Link mo thang 1 ca: /?ca=<ma ca> (App Nhiem vu eOffice gui - 3TNV-2601315). Doc 1 lan luc tai trang, cat vao sessionStorage
// de van con sau khi dang nhap Google / chon cong ty xong, roi don tham so khoi thanh dia chi.
const KHOA = "khieunai_mo_ca";
const RE_MA_CA = /^KN-[\w-]{1,40}$/;

export function docLinkCa(): void {
  const url = new URL(window.location.href);
  const ca = url.searchParams.get("ca");
  if (ca === null) return;
  if (RE_MA_CA.test(ca)) sessionStorage.setItem(KHOA, ca);
  url.searchParams.delete("ca");
  window.history.replaceState(window.history.state, "", url.pathname + url.search + url.hash);
}

// Link bao cao dang xem (MAY-00996): /?bao-cao=<tab>&thang=&nguon=&nhom=&nv=a|b&tn=a|b - man Bao cao tu ghi len thanh dia chi de gui cho nguoi khac.
const KHOA_BC = "khieunai_mo_bao_cao";
const THAM_SO_BC = ["bao-cao", "thang", "nguon", "nhom", "nv", "tn"];
export function docLinkBaoCao(): void {
  const q = new URL(window.location.href).searchParams;
  if (q.has("bao-cao")) sessionStorage.setItem(KHOA_BC, q.toString());
}
export const baoCaoCanMo = (): URLSearchParams | null => { const v = sessionStorage.getItem(KHOA_BC); return v ? new URLSearchParams(v) : null; };
export const xoaBaoCaoCanMo = (): void => sessionStorage.removeItem(KHOA_BC);
/** null = roi man Bao cao -> don tham so khoi thanh dia chi */
export function ghiLinkBaoCao(v: Record<string, string> | null): void {
  const url = new URL(window.location.href);
  for (const k of THAM_SO_BC) url.searchParams.delete(k);
  if (v) for (const [k, x] of Object.entries(v)) if (x) url.searchParams.set(k, x);
  window.history.replaceState(window.history.state, "", url.pathname + url.search + url.hash);
}

export const caCanMo = (): string | null => sessionStorage.getItem(KHOA);
export const xoaCaCanMo = (): void => sessionStorage.removeItem(KHOA);
