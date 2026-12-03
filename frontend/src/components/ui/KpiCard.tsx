import type { ReactNode } from "react";

// Thẻ KPI pastel theo DESIGN_SYSTEM.md 6.1: nền gradient nhạt + icon tròn nền đậm góc trái +
// watermark mờ góc phải + tên chỉ số + số liệu lớn. Mỗi tone = 1 nhóm nghiệp vụ (bảng 2.4).
export type KpiTone = "brand" | "blue" | "cyan" | "amber" | "green" | "red" | "slate";


const KPI_ICON_PROPS = { width: 20, height: 20, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
export const KPI_ICONS = {
  tong: <svg {...KPI_ICON_PROPS}><path d="M4 5h16v11H8l-4 4V5Z" /><path d="M8 9h8M8 12.5h5" /></svg>,
  inbox: <svg {...KPI_ICON_PROPS}><path d="M4 13h4l1.5 3h5L16 13h4" /><path d="M5.5 5h13L21 13v6H3v-6l2.5-8Z" /></svg>,
  dangXuLy: <svg {...KPI_ICON_PROPS}><path d="M21 12a9 9 0 1 1-3-6.7" /><path d="M21 4v5h-5" /></svg>,
  choChot: <svg {...KPI_ICON_PROPS}><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></svg>,
  xong: <svg {...KPI_ICON_PROPS}><circle cx="12" cy="12" r="9" /><path d="m8 12 3 3 5-6" /></svg>,
  huy: <svg {...KPI_ICON_PROPS}><circle cx="12" cy="12" r="9" /><path d="m9 9 6 6M15 9l-6 6" /></svg>,
  dongBo: <svg {...KPI_ICON_PROPS}><path d="M4 12a8 8 0 0 1 14-5.3L20 9" /><path d="M20 4v5h-5M20 12a8 8 0 0 1-14 5.3L4 15" /><path d="M4 20v-5h5" /></svg>,
  canhBao: <svg {...KPI_ICON_PROPS}><path d="M12 3 2 20h20L12 3Z" /><path d="M12 10v4M12 17h.01" /></svg>,
  nguoi: <svg {...KPI_ICON_PROPS}><circle cx="12" cy="8" r="3.5" /><path d="M5 20c.8-3.6 3.6-5.5 7-5.5s6.2 1.9 7 5.5" /></svg>,
  lap: <svg {...KPI_ICON_PROPS}><path d="M17 2l3 3-3 3" /><path d="M4 11V9a4 4 0 0 1 4-4h12M7 22l-3-3 3-3" /><path d="M20 13v2a4 4 0 0 1-4 4H4" /></svg>,
  quaHan: <svg {...KPI_ICON_PROPS}><circle cx="12" cy="13" r="8" /><path d="M12 9v4l2.5 1.5M9 2h6" /></svg>,
};

export interface KpiCardProps {
  label: string;
  value: ReactNode;
  tone: KpiTone;
  sub?: ReactNode; // dong phu chu duoi so lieu (vd "tren 12 ca")
  icon: keyof typeof KPI_ICONS;
  onClick?: () => void;
}

// v1.090 giao dien Apple: the KPI = .kpi cua demo (the trang, nhan chu hoa xam nho, so lon dam co mau theo tone).
// Giu icon nho canh nhan de nhan dien nhom nghiep vu.
const KPI_CLS: Record<KpiTone, string> = { brand: "tim", blue: "", cyan: "", amber: "cam", green: "ok", red: "red", slate: "" };
export function KpiCard({ label, value, tone, icon, onClick, sub }: KpiCardProps) {
  return (
    <button type="button" onClick={onClick} disabled={!onClick} className={`kpi ${KPI_CLS[tone]}${onClick ? " btnk" : ""} kpi-${tone}`}>
      <span className="l"><span className="kpi-ic">{KPI_ICONS[icon]}</span>{label}</span>
      <b>{value}</b>
      {sub && <span className="s">{sub}</span>}
    </button>
  );
}
