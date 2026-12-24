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

export const caCanMo = (): string | null => sessionStorage.getItem(KHOA);
export const xoaCaCanMo = (): void => sessionStorage.removeItem(KHOA);
