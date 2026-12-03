import { useCallback, useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { TamTruot } from "../gd/ThanhTren";

/** v1.095: thay window.confirm bang tam truot theo giao dien Apple.
 *  const [hoi, hopHoi] = useHoiXacNhan();  if (!(await hoi("..."))) return;  ...  {hopHoi} trong JSX. */
export function useHoiXacNhan(): [(noiDung: ReactNode, opt?: { tieuDe?: string; nutOk?: string; nguyHiem?: boolean }) => Promise<boolean>, ReactNode] {
  const { t } = useTranslation();
  const [h, setH] = useState<{ noiDung: ReactNode; tieuDe?: string; nutOk?: string; nguyHiem?: boolean; xong: (v: boolean) => void } | null>(null);
  const hoi = useCallback((noiDung: ReactNode, opt?: { tieuDe?: string; nutOk?: string; nguyHiem?: boolean }) =>
    new Promise<boolean>((xong) => setH({ noiDung, ...opt, xong })), []);
  const tra = (v: boolean) => { h?.xong(v); setH(null); };
  const hop = h ? (
    <TamTruot tieuDe={h.tieuDe ?? t("gd.xacNhan.tieuDe")} onClose={() => tra(false)} z={70}
      ft={<>
        <button type="button" className="btn" onClick={() => tra(false)}>{t("gd.xacNhan.khong")}</button>
        <span style={{ flex: 1 }} />
        <button type="button" className={`btn ${h.nguyHiem ? "warn" : "pri"}`} onClick={() => tra(true)} autoFocus>{h.nutOk ?? t("gd.xacNhan.dongY")}</button>
      </>}>
      <p style={{ margin: 0, fontSize: 14, lineHeight: 1.55 }}>{h.noiDung}</p>
    </TamTruot>
  ) : null;
  return [hoi, hop];
}
