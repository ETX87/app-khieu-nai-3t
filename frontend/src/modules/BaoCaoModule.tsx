import { BangDemo } from "../gd/Bang";
import { Fragment, useEffect, useRef, useState, type ReactNode } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { api } from "../api/client";
import type { AppUser } from "../api/types";
import { fmtVN } from "../lib/formatVN";
import { Card } from "../components/ui/Card";
import { Badge, StatusBadge } from "../components/ui/Badge";
import { Modal } from "../components/ui/Modal";
import { KhieuNaiDetail } from "./KhieuNaiDetail";
import { useSettingsOptions } from "../api/useSettingsOptions";
import { sortMucDoOptions } from "../lib/severity";
import { NGUON_OPTIONS } from "./KhieuNaiForm";
import { FilterSelect } from "../components/ui/FilterSelect";
import { KpiCard } from "../components/ui/KpiCard";
import { useMayTinh, useThanhTren } from "../gd/ThanhTren";
import { ChonNhieu, noiDs, tachDs } from "../components/ChonNhieu";
import { baoCaoCanMo, ghiLinkBaoCao, xoaBaoCaoCanMo } from "../lib/linkCa";
import { useMenuPhu, MucMenu, NhomMenu } from "../layout/AppShell";
import { BaoCaoDrillModal, DrillNum, type DrillSpec, type DrillState } from "./BaoCaoDrill";
import { Donut, InlineStackedBar, Legend, LineChart, SERIES, STATUS_GOOD, STATUS_WARN, StackedColumns } from "../components/charts/Charts";

interface SlaBucket {
  label: string;
  da_ket_thuc: number;
  dang_xu_ly: number;
}
interface SlaNhomVanDe {
  nhom_van_de: string;
  so_ca: number;
  so_ngay_trung_binh: number;
}
interface SlaReport {
  buckets: SlaBucket[];
  tong_da_ket_thuc: number;
  tong_dang_xu_ly: number;
  so_ngay_trung_binh: number;
  theo_nhom_van_de: SlaNhomVanDe[];
  tong_phat_sinh_trong_thang: number;
  ty_le_hoan_thanh_48h: number;
  thang: string;
}

interface TrungLapItem {
  id: string;
  ngay_tiep_nhan: string;
  ten_khach: string | null;
  van_de_dau_vao: string | null;
  trang_thai: string;
  id_lada: string | null;
  id_lada_phat_sinh: string | null;
  id_truy_van: string | null;
}
interface TrungLapGroup {
  id_truy_van_ids: string[];
  lada_ids: string[];
  so_lan: number;
  khoang_cach_ngan_nhat: number;
  tai_phat_trong_7_ngay: boolean;
  items: TrungLapItem[];
}
interface TrungLapReport {
  groups: TrungLapGroup[];
  tong_nhom: number;
  tong_tai_phat_7_ngay: number;
}

interface ChotLoiGroup {
  key: string;
  so_ca: number;
  so_loi_nsx: number;
  so_loi_lap_dat: number;
  so_loi_thai_do_ktv: number;
  so_loi_quy_trinh_nskx: number;
  ca_co_loi: number;
  ty_le_loi: number;
  ma?: string; // theo nguoi tao: key = ten hien thi, ma = email (gia tri loc that)
}
interface ChotLoiReport {
  tong: ChotLoiGroup;
  theo_thang: ChotLoiGroup[];
  theo_tinh: ChotLoiGroup[];
  theo_nhom_yeu_cau: ChotLoiGroup[];
  theo_nhom_van_de: ChotLoiGroup[];
  theo_nguon_tao: ChotLoiGroup[];
  theo_nguoi_tao: ChotLoiGroup[];
  thang: string | null;
}

interface TheoNgayRow {
  ngay: string;
  ca_moi: number;
  ton_cu_chua_tiep_nhan: number | null;
  ton_cu_da_tiep_nhan: number | null;
  da_tiep_nhan: number;
  da_dong: number;
  tb_gio_tiep_nhan: number | null;
  tb_gio_xu_ly: number | null;
  ty_le_tiep_nhan: number | null;
  cho_tiep_nhan: number | null;
  con_ton: number | null;
}
interface TheoNgayReport {
  tu_ngay: string;
  den_ngay: string;
  co_loc: boolean;
  rows: TheoNgayRow[];
}
interface NguoiDungGon {
  email: string;
  ten: string | null;
}

// MAY-00996: hieu suat theo nhan vien xu ly (nguoi phu trach hien tai). email "__rong__" = ca chua co nguoi xu ly.
interface NhanVienSo {
  ca_phat_sinh: number;
  da_ket_thuc: number;
  dang_ton: number;
  tb_ngay: number | null;
  ty_le_48h: number | null;
  ca_da_chot: number;
  ca_co_loi: number;
  ty_le_loi: number | null;
  qua_han_giai_trinh: number;
}
interface NhanVienRow extends NhanVienSo {
  email: string;
  ten: string | null;
}
interface NhanVienReport {
  nguoi: { email: string; ten: string | null; n: number }[];
  rows: NhanVienRow[];
  tong: NhanVienSo;
}

interface TheoNguoiTnSo {
  tu_mo: number;
  tu_nguon_khac: number;
  ton_cu: number;
  tong_tiep_nhan: number;
  ty_le: number | null;
  tb_gio_tiep_nhan: number | null;
}
interface TheoNguoiTnRow extends TheoNguoiTnSo {
  email: string;
  ten: string | null;
}
interface TheoNguoiTnReport {
  tu_ngay: string;
  den_ngay: string;
  tong_ca_moi: number;
  tong: TheoNguoiTnSo;
  rows: TheoNguoiTnRow[];
}

type TocDoMoc = "tn" | "vp" | "ql" | "kt";
type TocDoCell = { sl: number; tb_gio: number | null };
type TocDoSo = Record<TocDoMoc, TocDoCell>;
interface TocDoReport {
  tu_ngay: string;
  den_ngay: string;
  ky: "ngay" | "tuan" | "thang";
  phan_loai: string;
  tong: TocDoSo;
  rows: (TocDoSo & { ky: string; nhom: (TocDoSo & { key: string; nhan: string })[] })[];
}
type TFn = (k: string, o?: Record<string, unknown>) => string;

function getTocDoMocCols(t: TFn): { key: TocDoMoc; label: string; hint: string }[] {
  return [
    { key: "tn", label: t("report.tocDoCol.tn"), hint: t("report.tocDoCol.tnHint") },
    { key: "vp", label: t("report.tocDoCol.vp"), hint: t("report.tocDoCol.vpHint") },
    { key: "ql", label: t("report.tocDoCol.ql"), hint: t("report.tocDoCol.qlHint") },
    { key: "kt", label: t("report.tocDoCol.kt"), hint: t("report.tocDoCol.ktHint") },
  ];
}
function getKyOptions(t: TFn) {
  return [
    { value: "ngay", label: t("report.ky.ngay") },
    { value: "tuan", label: t("report.ky.tuan") },
    { value: "thang", label: t("report.ky.thang") },
  ];
}
function getPhanLoaiOptions(t: TFn) {
  return [
    { value: "nguoi_tiep_nhan", label: t("report.phanLoai.nguoiTiepNhan") },
    { value: "nguon", label: t("report.phanLoai.nguon") },
    { value: "tinh", label: t("report.phanLoai.tinh") },
  ];
}

// Gio -> chu de doc: <1 gio hien phut, <48 gio hien gio, con lai hien ngay.
function fmtGio(h: number | null | undefined, t: TFn): string {
  if (h == null) return "—";
  const f1 = (n: number) => n.toLocaleString("vi-VN", { maximumFractionDigits: 1 });
  if (h < 1) return `${Math.round(h * 60)} ${t("report.unit.minute")}`;
  if (h < 48) return `${f1(h)} ${t("report.unit.hour")}`;
  return `${f1(h / 24)} ${t("report.unit.day")}`;
}

const pctVN = (n: number | null) => (n == null ? "—" : `${fmtSoVN(n)}%`);
const fmtSoVN = (n: number) => n.toLocaleString("vi-VN", { maximumFractionDigits: 1 });

function isoAddDays(iso: string, days: number): string {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

const dmy = (iso: string) => `${iso.slice(8, 10)}/${iso.slice(5, 7)}/${iso.slice(0, 4)}`;
function kyLabel(ky: TocDoReport["ky"], key: string, t: TFn): string {
  if (ky === "thang") return t("report.month", { m: key.slice(5, 7), y: key.slice(0, 4) });
  if (ky === "tuan") return t("report.week", { from: dmy(key).slice(0, 5), to: dmy(isoAddDays(key, 6)) });
  return dmy(key);
}

function TocDoCells({ v, bold, onCell }: { v: TocDoSo; bold?: boolean; onCell?: (moc: TocDoMoc) => void }) {
  const { t } = useTranslation();
  const cols = getTocDoMocCols(t);
  return (
    <>
      {cols.map((c) => (
        <td key={c.key} className={`whitespace-nowrap px-2 py-2 ${bold ? "font-semibold text-ink" : ""}`}>
          {v[c.key].sl > 0 ? (
            <>
              {fmtGio(v[c.key].tb_gio, t)}{" "}
              <span className="font-normal text-ink-faint">
                · <DrillNum onClick={onCell && (() => onCell(c.key))}>{t("report.casesCount", { n: v[c.key].sl })}</DrillNum>
              </span>
            </>
          ) : (
            <span className="text-ink-faint">—</span>
          )}
        </td>
      ))}
    </>
  );
}

// ---- Khung trinh bay (DESIGN_SYSTEM.md §8) ----

const TITLE_ICON_PROPS = { width: 18, height: 18, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
const TITLE_ICONS = {
  lich: <svg {...TITLE_ICON_PROPS}><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M3 10h18M8 3v4M16 3v4" /></svg>,
  nguoi: <svg {...TITLE_ICON_PROPS}><circle cx="9" cy="8" r="3" /><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6" /><circle cx="17" cy="8" r="2.5" /><path d="M15.5 14c2.5.4 4.5 2.6 4.5 6" /></svg>,
  tocDo: <svg {...TITLE_ICON_PROPS}><path d="M12 13l4-4" /><path d="M4.9 19a9 9 0 1 1 14.2 0" /></svg>,
  sla: <svg {...TITLE_ICON_PROPS}><path d="M4 20V10M10 20V4M16 20v-7M3 20h18" /></svg>,
  loi: <svg {...TITLE_ICON_PROPS}><circle cx="12" cy="12" r="9" /><path d="M12 3a9 9 0 0 1 9 9h-9Z" /></svg>,
  nhom: <svg {...TITLE_ICON_PROPS}><path d="M4 6h16M4 12h10M4 18h6" /></svg>,
  lap: <svg {...TITLE_ICON_PROPS}><path d="M17 2l3 3-3 3" /><path d="M4 11V9a4 4 0 0 1 4-4h12M7 22l-3-3 3-3" /><path d="M20 13v2a4 4 0 0 1-4 4H4" /></svg>,
  baoCao: <svg width={22} height={22} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round"><path d="M4 20V10M10 20V4M16 20v-7M3 20h18" /></svg>,
};

function CardTitle({ icon, children, tone = "brand" }: { icon: keyof typeof TITLE_ICONS; children: ReactNode; tone?: "brand" | "red" }) {
  return (
    <span className="flex items-center gap-2.5">
      <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${tone === "red" ? "bg-red-50 text-red-600" : "bg-brand-50 text-brand-600"}`}>
        {TITLE_ICONS[icon]}
      </span>
      {children}
    </span>
  );
}

function SectionHeader({ title, sub, right }: { title: string; sub?: ReactNode; right?: ReactNode }) {
  return (
    <div className="mt-2 flex flex-wrap items-end justify-between gap-2">
      <div className="min-w-0">
        <h3 className="flex items-center gap-2 text-base font-bold text-ink">
          {title}
        </h3>
        {sub && <p className="mt-0.5 text-xs text-ink-soft">{sub}</p>}
      </div>
      {right}
    </div>
  );
}

// Nhom nut dang "vien nang" (giong bo loc nhanh man Phan anh - DESIGN_SYSTEM.md 6.6).
function PillGroup<T extends string>({ value, options, onChange }: { value: T; options: { value: T; label: string }[]; onChange: (v: T) => void }) {
  return (
    <div className="seg">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          onClick={() => onChange(o.value)}
          className={value === o.value ? "on" : ""}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

// O so lieu nho co cham mau series (tong hop khoang ngay).
function MiniStat({ label, value, color, sub }: { label: string; value: ReactNode; color?: string; sub?: ReactNode }) {
  return (
    <div className="rounded-xl bg-surface-2 px-3 py-2.5">
      <p className="flex items-center gap-1.5 text-xs font-semibold text-ink-body">
        {color && <i className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: color }} />}
        {label}
      </p>
      <p className="mt-1 text-xl font-extrabold leading-none text-ink">{value}</p>
      {sub && <p className="mt-1 text-[11px] text-ink-soft">{sub}</p>}
    </div>
  );
}

// Ty le tiep nhan -> vien nang mau (xanh >= 90%, cam >= 60%, do con lai).
function TyLePill({ v }: { v: number | null }) {
  if (v == null) return <span className="text-ink-faint">—</span>;
  const cls = v >= 90 ? "bg-green-50 text-green-700 ring-green-200" : v >= 60 ? "bg-amber-50 text-amber-700 ring-amber-200" : "bg-red-50 text-red-700 ring-red-200";
  return <span className={`inline-flex rounded-full px-2 py-0.5 text-xs font-semibold ring-1 ring-inset ${cls}`}>{v}%</span>;
}

const So = ({ v }: { v: number | null | undefined }) =>
  v == null ? <span className="text-ink-faint">—</span> : v === 0 ? <span className="text-ink-faint">0</span> : <>{v}</>;

function getTnParts(t: TFn) {
  return [
    { key: "tu_mo" as const, label: t("report.tnPart.tuMo"), color: SERIES[0] },
    { key: "tu_nguon_khac" as const, label: t("report.tnPart.tuNguonKhac"), color: SERIES[1] },
    { key: "ton_cu" as const, label: t("report.tnPart.tonCu"), color: SERIES[2] },
  ];
}
const tnParts = (v: TheoNguoiTnSo, t: TFn) => getTnParts(t).map((p) => ({ label: p.label, color: p.color, value: v[p.key] }));

// Card mobile cho bang theo nguoi tiep nhan.
type TnLoai = "tu_mo" | "nguon_khac" | "ton_cu" | "";
function TheoNguoiTnCard({ ten, v, tong, max, onDrill }: { ten: string; v: TheoNguoiTnSo; tong?: boolean; max: number; onDrill: (loai: TnLoai, n: number) => (() => void) | undefined }) {
  const { t } = useTranslation();
  return (
    <div className={`rounded-xl p-3 shadow-card ${tong ? "border-brand-200 bg-accent-soft" : " bg-surface"}`}>
      <div className="mb-2 flex items-center justify-between gap-2">
        <span className="min-w-0 truncate text-base font-bold text-ink">{ten}</span>
        <span className="shrink-0 text-sm text-ink-soft"><b className="text-lg font-extrabold text-ink"><DrillNum onClick={onDrill("", v.tong_tiep_nhan)}>{v.tong_tiep_nhan}</DrillNum></b> {t("report.caSuffix")}</span>
      </div>
      <InlineStackedBar parts={tnParts(v, t)} max={max} className="mb-2.5" />
      <div className="grid grid-cols-2 gap-x-3 gap-y-1.5 text-sm">
        <TheoNgayStat k={t("report.tnPart.tuMo")} v={<DrillNum onClick={onDrill("tu_mo", v.tu_mo)}>{v.tu_mo}</DrillNum>} dot={SERIES[0]} />
        <TheoNgayStat k={t("report.tnPart.tuNguonKhac")} v={<DrillNum onClick={onDrill("nguon_khac", v.tu_nguon_khac)}>{v.tu_nguon_khac}</DrillNum>} dot={SERIES[1]} />
        <TheoNgayStat k={t("report.tnPart.tonCu")} v={<DrillNum onClick={onDrill("ton_cu", v.ton_cu)}>{v.ton_cu}</DrillNum>} dot={SERIES[2]} />
        <TheoNgayStat k={t("report.dailyCol.receiveRate")} v={<TyLePill v={v.ty_le} />} />
        <TheoNgayStat k={t("report.dailyCol.avgHourReceive")} v={fmtGio(v.tb_gio_tiep_nhan, t)} />
      </div>
    </div>
  );
}

// Bang ty le % so ca theo khoang ngay xu ly, tach theo Tong / Da ket thuc / Dang xu ly
// (giong bang pivot SLA hay dung ngoai Sheet, de xem toc do xu ly nhanh/cham chiem bao nhieu %).
type SlaRowKey = "tong" | "done" | "open";
function SlaTyLeTable({ buckets, tongDaKetThuc, tongDangXuLy, onCell }: {
  buckets: SlaBucket[]; tongDaKetThuc: number; tongDangXuLy: number;
  onCell: (row: SlaRowKey, bucketIdx: number | null) => void; // bucketIdx null = cot "Tong"
}) {
  const { t } = useTranslation();
  const rows = [
    { key: "tong" as const, label: t("report.sla.total"), tong: tongDaKetThuc + tongDangXuLy, get: (b: SlaBucket) => b.da_ket_thuc + b.dang_xu_ly, hi: true },
    { key: "done" as const, label: t("report.sla.done"), tong: tongDaKetThuc, get: (b: SlaBucket) => b.da_ket_thuc, hi: false },
    { key: "open" as const, label: t("report.sla.processing"), tong: tongDangXuLy, get: (b: SlaBucket) => b.dang_xu_ly, hi: false },
  ];
  const pct = (n: number, tong: number) => (tong > 0 ? Math.round((n / tong) * 1000) / 10 : 0);
  return (
    <div className="tw keep" style={{ marginTop: 16 }}>
      <table className="tbl" style={{ minWidth: 620 }}>
        <thead>
          <tr className="border-b bg-surface-2 text-left font-semibold text-ink-soft">
            <th className="whitespace-nowrap px-2.5 py-2">{t("report.sla.statusCol")}</th>
            <th className="whitespace-nowrap px-2.5 py-2 text-right">{t("report.sla.total")}</th>
            {buckets.map((b) => (
              <th key={b.label} className="whitespace-nowrap px-2.5 py-2 text-right">{b.label}</th>
            ))}
            {buckets.map((b) => (
              <th key={`${b.label}-pct`} className="whitespace-nowrap bg-accent-soft px-2.5 py-2 text-right text-accent-ink">% {b.label}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.label} className={`border-b text-ink-body last:border-0 ${r.hi ? "bg-accent-soft/30 font-semibold" : ""}`}>
              <td className="whitespace-nowrap px-2.5 py-2 font-semibold text-ink">{r.label}</td>
              <td className="whitespace-nowrap px-2.5 py-2 text-right font-bold text-ink">
                <DrillNum onClick={r.tong > 0 ? () => onCell(r.key, null) : undefined}>{r.tong}</DrillNum>
              </td>
              {buckets.map((b, i) => (
                <td key={b.label} className="whitespace-nowrap px-2.5 py-2 text-right">
                  <DrillNum onClick={r.get(b) > 0 ? () => onCell(r.key, i) : undefined}><So v={r.get(b)} /></DrillNum>
                </td>
              ))}
              {buckets.map((b) => (
                <td key={`${b.label}-pct`} className="whitespace-nowrap bg-accent-soft/40 px-2.5 py-2 text-right font-semibold text-accent-ink">{pct(r.get(b), r.tong)}%</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// Danh sach xep hang co thanh ty le loi (thay bang mini chu thuan).
function ChotLoiMiniTable({ title, rows, onRow }: { title: string; rows: ChotLoiGroup[]; onRow?: (g: ChotLoiGroup) => (() => void) | undefined }) {
  const { t } = useTranslation();
  return (
    <div className="rounded-xl bg-surface-2/50 p-3">
      <p className="mb-2 text-sm font-bold text-ink lg:text-xs">{title}</p>
      {rows.length === 0 ? (
        <p className="text-sm text-ink-faint lg:text-xs">—</p>
      ) : (
        <div className="flex flex-col gap-2">
          {rows.map((g) => {
            const bar = g.ca_co_loi === 0 ? "bg-line-strong" : g.ty_le_loi >= 50 ? "bg-red-500" : "bg-amber-400";
            const rate = g.ca_co_loi === 0 ? "text-ink-faint" : g.ty_le_loi >= 50 ? "text-red-600" : "text-amber-700";
            const open = onRow?.(g);
            return (
              <div
                key={g.ma ?? g.key}
                role={open ? "button" : undefined}
                tabIndex={open ? 0 : undefined}
                onClick={open}
                onKeyDown={open && ((e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); open(); } })}
                className={`rounded-lg text-sm lg:text-xs ${open ? "-mx-1 cursor-pointer px-1 py-0.5 hover:bg-accent-soft" : ""}`}
              >
                <div className="mb-1 flex items-center justify-between gap-2">
                  <span className="min-w-0 flex-1 truncate text-ink-body" title={g.key}>{g.key}</span>
                  <span className="shrink-0 text-ink-soft">{t("report.casesCount", { n: g.so_ca })}</span>
                  <span className={`w-16 shrink-0 text-right font-bold ${rate}`}>{g.ca_co_loi > 0 ? t("report.errPct", { pct: g.ty_le_loi }) : "—"}</span>
                </div>
                <div className="h-1.5 w-full rounded-full bg-surface">
                  <div className={`h-1.5 rounded-full ${bar}`} style={{ width: `${Math.max(g.ca_co_loi > 0 ? 3 : 0, g.ty_le_loi)}%` }} />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

function TheoNgayStat({ k, v, dot }: { k: string; v: ReactNode; dot?: string }) {
  return (
    <div className="flex items-center justify-between gap-2">
      <span className="flex items-center gap-1.5 text-ink-soft">
        {dot && <i className="h-2 w-2 rounded-full" style={{ background: dot }} />}
        {k}
      </span>
      <span className="font-semibold text-ink">{v}</span>
    </div>
  );
}

// Card doc cho mobile - mo phong pattern KhieuNaiCard (bang 11 cot khong xem duoc tren man hinh
// hep, phai cuon ngang - card 1 the/ngay de doc thang khong can cuon).
type NgayDrillKind = "moi" | "tn" | "dong" | "cho" | "ton";
function TheoNgayCard({ r, onDrill }: { r: TheoNgayRow; onDrill: (k: NgayDrillKind, r: TheoNgayRow) => (() => void) | undefined }) {
  const { t } = useTranslation();
  return (
    <div className="rounded-xl bg-surface p-3 shadow-card">
      <div className="mb-2 flex items-center justify-between">
        <span className="text-base font-bold text-ink">{dmy(r.ngay)}</span>
        <span className="text-sm text-ink-soft">{t("report.dailyCol.remaining")}: <b className="text-brand-700"><DrillNum onClick={onDrill("ton", r)}>{r.con_ton ?? "—"}</DrillNum></b></span>
      </div>
      <div className="grid grid-cols-2 gap-x-3 gap-y-1.5 text-sm">
        <TheoNgayStat k={t("report.dailyCol.newCases")} v={<DrillNum onClick={onDrill("moi", r)}>{r.ca_moi}</DrillNum>} dot={SERIES[0]} />
        <TheoNgayStat k={t("report.dailyCol.received")} v={<DrillNum onClick={onDrill("tn", r)}>{r.da_tiep_nhan}</DrillNum>} dot={SERIES[1]} />
        <TheoNgayStat k={t("report.dailyCol.closed")} v={<DrillNum onClick={onDrill("dong", r)}>{r.da_dong}</DrillNum>} dot={SERIES[2]} />
        <TheoNgayStat k={t("report.dailyCol.receiveRate")} v={<TyLePill v={r.ty_le_tiep_nhan} />} />
        <TheoNgayStat k={t("report.dailyCol.oldPendingUnreceived")} v={r.ton_cu_chua_tiep_nhan ?? "—"} />
        <TheoNgayStat k={t("report.dailyCol.oldPendingReceived")} v={r.ton_cu_da_tiep_nhan ?? "—"} />
        <TheoNgayStat k={t("report.dailyCol.avgHourReceive")} v={r.tb_gio_tiep_nhan ?? "—"} />
        <TheoNgayStat k={t("report.dailyCol.avgHourProcess")} v={r.tb_gio_xu_ly ?? "—"} />
        <TheoNgayStat k={t("report.dailyCol.unreceived")} v={<DrillNum onClick={onDrill("cho", r)}>{r.cho_tiep_nhan ?? "—"}</DrillNum>} />
      </div>
    </div>
  );
}

export function BaoCaoModule({ user }: { user: AppUser }) {
  const { t } = useTranslation();
  const KY_OPTIONS = getKyOptions(t);
  const PHAN_LOAI_OPTIONS = getPhanLoaiOptions(t);
  const TOC_DO_MOC_COLS = getTocDoMocCols(t);
  // "thang" dung chung cho SLA + Chot loi + Trung lap/tai phat - gioi han theo thang de tranh quet
  // toan bo lich su khi du lieu tang qua nhieu nam (xem backend/src/lib/thangFilter.ts). Trung lap/
  // tai phat truoc day quet xuyen suot (chi cham LIMIT dong) nhung "cua so" do se ngam seo lai khi
  // luong ca/ngay tang -> doi sang loc theo thang (2026-09-21): tai phat cach nhau qua 1 thang se
  // khong con duoc gop nhom, doi lay chi phi doc D1 chac chan theo khoi luong 1 thang.
  const [link] = useState(baoCaoCanMo); // mo tu link bao cao nguoi khac gui
  useEffect(() => { xoaBaoCaoCanMo(); return () => ghiLinkBaoCao(null); }, []);
  const [thang, setThang] = useState(link?.get("thang") ?? "");
  const [locNguonThang, setLocNguonThang] = useState(link ? (link.get("nguon") ?? "") : (user.cong_ty ?? ""));
  const [locNhomYeuCauThang, setLocNhomYeuCauThang] = useState(link?.get("nhom") ?? "");
  // MAY-00996: nhan vien xu ly dang loc - dung chung cho tab Tong quan thang va Toc do xu ly.
  const [locNV, setLocNV] = useState<string[]>(() => tachDs(link?.get("nv")));
  const mayTinh = useMayTinh();
  const [detailId, setDetailId] = useState<string | null>(null);
  // Tach noi dung thanh tab de man hinh bao cao khong qua dai (item): cac truy van van chay ngam
  // dinh cho ca 3 tab (khong lazy) de chuyen tab khong phai cho tai lai, chi an/hien phan JSX.
  const [tab, setTab] = useState<"tong-quan" | "van-hanh" | "toc-do">(() => {
    const x = link?.get("bao-cao");
    return x === "van-hanh" || x === "toc-do" ? x : "tong-quan";
  });

  const thangQsParams = new URLSearchParams();
  if (thang) thangQsParams.set("thang", thang);
  if (locNguonThang) thangQsParams.set("nguon", locNguonThang);
  if (locNhomYeuCauThang) thangQsParams.set("nhom_yeu_cau", locNhomYeuCauThang);
  const nvQs = noiDs(locNV);
  if (nvQs) thangQsParams.set("nguoi_phu_trach", nvQs);
  const thangQs = thangQsParams.toString() ? `?${thangQsParams.toString()}` : "";

  const todayISO = new Date(Date.now() + 7 * 60 * 60 * 1000).toISOString().slice(0, 10);
  const [ngayTu, setNgayTu] = useState(todayISO);
  const [ngayDen, setNgayDen] = useState(todayISO);
  const [locNguoiTiepNhanDs, setLocNguoiTiepNhanDs] = useState<string[]>(() => tachDs(link?.get("tn")));
  const locNguoiTiepNhan = noiDs(locNguoiTiepNhanDs); // MAY-00996: chon nhieu, noi "|"
  const [locNguoiTao, setLocNguoiTao] = useState("");
  const [locNguon, setLocNguon] = useState(user.cong_ty ?? "");
  const [locNhomYeuCau, setLocNhomYeuCau] = useState("");
  const [locMucDo, setLocMucDo] = useState("");
  const [locPhanLoaiKh, setLocPhanLoaiKh] = useState("");

  const nhomYeuCauOpts = useSettingsOptions("nhom_yeu_cau");
  const mucDoOptsTheoNgay = useSettingsOptions("muc_do");
  const phanLoaiKhOpts = useSettingsOptions("phan_loai_kh");
  const nguoiDungQuery = useQuery({
    queryKey: ["bao-cao-nguoi-dung"],
    queryFn: () => api.get<{ items: NguoiDungGon[]; nhan_vien: NguoiDungGon[] }>("/khieu-nai/bao-cao/nguoi-dung"),
  });
  useEffect(() => {
    if (tab === "tong-quan") ghiLinkBaoCao({ "bao-cao": tab, thang, nguon: locNguonThang, nhom: locNhomYeuCauThang, nv: nvQs });
    else if (tab === "toc-do") ghiLinkBaoCao({ "bao-cao": tab, nv: nvQs });
    else ghiLinkBaoCao({ "bao-cao": tab, tn: locNguoiTiepNhan });
  }, [tab, thang, locNguonThang, locNhomYeuCauThang, nvQs, locNguoiTiepNhan]);

  const theoNgayQs = new URLSearchParams();
  theoNgayQs.set("tu_ngay", ngayTu);
  theoNgayQs.set("den_ngay", ngayDen);
  if (locNguoiTiepNhan) theoNgayQs.set("nguoi_tiep_nhan", locNguoiTiepNhan);
  if (locNguoiTao) theoNgayQs.set("nguoi_tao", locNguoiTao);
  if (locNguon) theoNgayQs.set("nguon", locNguon);
  if (locNhomYeuCau) theoNgayQs.set("nhom_yeu_cau", locNhomYeuCau);
  if (locMucDo) theoNgayQs.set("muc_do", locMucDo);
  if (locPhanLoaiKh) theoNgayQs.set("phan_loai_kh", locPhanLoaiKh);
  const theoNgayQuery = useQuery({
    queryKey: ["bao-cao-theo-ngay", ngayTu, ngayDen, locNguoiTiepNhan, locNguoiTao, locNguon, locNhomYeuCau, locMucDo, locPhanLoaiKh],
    queryFn: () => api.get<TheoNgayReport>(`/khieu-nai/bao-cao/theo-ngay?${theoNgayQs.toString()}`),
  });

  const theoNguoiTnQuery = useQuery({
    queryKey: ["bao-cao-theo-nguoi-tn", ngayTu, ngayDen, locNguoiTiepNhan, locNguoiTao, locNguon, locNhomYeuCau, locMucDo, locPhanLoaiKh],
    queryFn: () => api.get<TheoNguoiTnReport>(`/khieu-nai/bao-cao/theo-nguoi-tiep-nhan?${theoNgayQs.toString()}`),
  });

  // Toc do xu ly: mac dinh theo thang, 6 thang gan nhat (tinh ca thang hien tai).
  const [tdKy, setTdKy] = useState<"ngay" | "tuan" | "thang">("thang");
  const [tdPhanLoai, setTdPhanLoai] = useState("");
  const [tdTu, setTdTu] = useState(() => {
    const d = new Date(`${todayISO.slice(0, 7)}-01T00:00:00Z`);
    d.setUTCMonth(d.getUTCMonth() - 5);
    return d.toISOString().slice(0, 10);
  });
  const [tdDen, setTdDen] = useState(todayISO);
  const tocDoQuery = useQuery({
    queryKey: ["bao-cao-toc-do", tdKy, tdPhanLoai, tdTu, tdDen, nvQs],
    queryFn: () => {
      const q = new URLSearchParams({ ky: tdKy, tu_ngay: tdTu, den_ngay: tdDen });
      if (tdPhanLoai) q.set("phan_loai", tdPhanLoai);
      if (nvQs) q.set("nguoi_phu_trach", nvQs);
      return api.get<TocDoReport>(`/khieu-nai/bao-cao/toc-do-xu-ly?${q.toString()}`);
    },
  });
  const nguonLabel = (v: string) => NGUON_OPTIONS.find((o) => o.value === v)?.label ?? (v || t("report.noValueFallback"));
  const [moNhom, setMoNhom] = useState<Set<string>>(new Set());
  const toggleNhom = (k: string) =>
    setMoNhom((p) => { const n = new Set(p); if (n.has(k)) n.delete(k); else n.add(k); return n; });

  const slaQuery = useQuery({
    queryKey: ["bao-cao-sla", thangQs],
    queryFn: () => api.get<SlaReport>(`/khieu-nai/bao-cao/sla${thangQs}`),
  });
  const trungLapQuery = useQuery({
    queryKey: ["bao-cao-trung-lap", thangQs],
    queryFn: () => api.get<TrungLapReport>(`/khieu-nai/bao-cao/trung-lap${thangQs}`),
  });
  const chotLoiQuery = useQuery({
    queryKey: ["bao-cao-chot-loi", thangQs],
    queryFn: () => api.get<ChotLoiReport>(`/khieu-nai/bao-cao/chot-loi${thangQs}`),
  });

  const nhanVienQuery = useQuery({
    queryKey: ["bao-cao-nhan-vien", thangQs],
    queryFn: () => api.get<NhanVienReport>(`/khieu-nai/bao-cao/theo-nhan-vien${thangQs}`),
    placeholderData: (truoc) => truoc, // giu danh sach ten + so ca trong o loc khi dang tinh lai
  });
  const nhanVien = nhanVienQuery.data;

  const sla = slaQuery.data;
  const maxNhom = Math.max(1, ...(sla?.theo_nhom_van_de.map((n) => n.so_ca) ?? [1]));

  const selCls =
    "inp inp-sm";

  const [xemHetNgay, setXemHetNgay] = useState(false);
  const [moBangTocDo, setMoBangTocDo] = useState(false);
  const [moLocNgay, setMoLocNgay] = useState(false);
  const soLocNgay = [locNguoiTao, locNguon, locNhomYeuCau, locMucDo, locPhanLoaiKh].filter(Boolean).length;

  // Nut chon nhanh khoang ngay cho bao cao theo ngay (bieu do chi co y nghia khi >= 2 ngay).
  const KHOANG_NHANH = [
    { value: "hom-nay", label: t("report.quickRange.today"), tu: todayISO },
    { value: "7", label: t("report.quickRange.d7"), tu: isoAddDays(todayISO, -6) },
    { value: "30", label: t("report.quickRange.d30"), tu: isoAddDays(todayISO, -29) },
    { value: "thang", label: t("report.quickRange.thisMonth"), tu: `${todayISO.slice(0, 8)}01` },
  ];
  const khoangDangChon = ngayDen === todayISO ? (KHOANG_NHANH.find((k) => k.tu === ngayTu)?.value ?? "") : "";

  const tn = theoNgayQuery.data;
  const tnRows = tn?.rows ?? [];
  const tongNgay = tnRows.reduce(
    (a, r) => ({ moi: a.moi + r.ca_moi, tn: a.tn + r.da_tiep_nhan, dong: a.dong + r.da_dong }),
    { moi: 0, tn: 0, dong: 0 },
  );
  const conTonCuoi = [...tnRows].reverse().find((r) => r.con_ton != null)?.con_ton ?? null;
  const ngayMoiTruoc = [...tnRows].reverse();

  const nguoiTn = theoNguoiTnQuery.data;
  const maxTn = Math.max(1, ...(nguoiTn?.rows.map((r) => r.tong_tiep_nhan) ?? [1]));

  const td = tocDoQuery.data;
  const tdRowsTang = td ? [...td.rows].reverse() : []; // backend tra ky moi nhat truoc -> dao lai cho truc thoi gian

  const cl = chotLoiQuery.data;
  const loiItems = cl
    ? [
        { label: t("report.errorLabel.nsx"), value: cl.tong.so_loi_nsx, color: SERIES[0], loi: "nsx" },
        { label: t("report.errorLabel.lapDat"), value: cl.tong.so_loi_lap_dat, color: SERIES[1], loi: "lap_dat" },
        { label: t("report.errorLabel.thaiDoKtv"), value: cl.tong.so_loi_thai_do_ktv, color: SERIES[2], loi: "thai_do_ktv" },
        { label: t("report.errorLabel.quyTrinhNskx"), value: cl.tong.so_loi_quy_trinh_nskx, color: SERIES[3], loi: "quy_trinh_nskx" },
      ]
    : [];
  const tongLuotLoi = loiItems.reduce((a, b) => a + b.value, 0);
  const tl = trungLapQuery.data;
  const thangNhan = thang
    ? t("report.monthLower", { m: thang.slice(5), y: thang.slice(0, 4) })
    : t("report.currentMonthLower", { suffix: sla ? t("report.currentMonthSuffix", { m: sla.thang.slice(5), y: sla.thang.slice(0, 4) }) : "" });

  // ---- Drill-down: bam so lieu -> popup danh sach ca (BaoCaoDrill.tsx) ----
  const queryClient = useQueryClient();
  const [drill, setDrill] = useState<DrillState | null>(null);
  const moDrill = (spec: DrillSpec, variant = 0) => setDrill({ spec, variant, page: 1 });
  const trungLapRef = useRef<HTMLDivElement>(null);
  const RONG = "__rong__";
  const KHONG_RO = "Không rõ"; // nhan backend gan cho nhom bo trong (xem /bao-cao/chot-loi)

  // Tong quan: pham vi SLA = ton + dong/huy trong thang; chot loi = thang chon hoac 12 thang gan nhat.
  const thangHieuLuc = thang || sla?.thang || "";
  const locThang: Record<string, string> = {};
  if (locNguonThang) locThang.nguon = locNguonThang;
  if (locNhomYeuCauThang) locThang.nhom_yeu_cau = locNhomYeuCauThang;
  if (nvQs) locThang.nguoi_phu_trach = nvQs;
  const chotScope: Record<string, string> = { ...locThang, ...(thang ? { thang_bao_cao: thang } : { chot_12_thang: "1" }) };
  const sauThang = ` · ${thangNhan}`;
  const drillSla = (title: string, extra: Record<string, string>) =>
    moDrill({ title: title + sauThang, params: { ...locThang, thang_bao_cao: thangHieuLuc, ...extra } });
  const SLA_RANGES: [number | null, number | null][] = [[null, 1], [1, 3], [3, 7], [7, null]]; // khop SLA_BUCKETS backend
  const onSlaCell = (row: SlaRowKey, idx: number | null) => {
    const extra: Record<string, string> = row === "done" ? { trang_thai: "Da ket thuc" } : row === "open" ? { chua_dong: "1" } : { bo_huy: "1" };
    let title = row === "done" ? t("report.drill.done") : row === "open" ? t("report.drill.processing") : t("report.drill.slaTotal");
    if (idx != null && sla) {
      const [mn, mx] = SLA_RANGES[idx];
      if (mn != null) extra.sla_min = String(mn);
      if (mx != null) extra.sla_max = String(mx);
      title += ` · ${sla.buckets[idx].label}`;
    }
    drillSla(title, extra);
  };
  const chotVariants = (extra: Record<string, string>) => [
    { label: t("report.drill.onlyErr"), params: { ...extra, loi: "co_loi" } },
    { label: t("report.drill.allFinalized"), params: { ...extra, loi: "da_chot" } },
  ];
  const drillChotNhom = (title: string, toParams: (g: ChotLoiGroup) => Record<string, string> | null) => (g: ChotLoiGroup) => {
    const extra = toParams(g);
    if (!extra || g.so_ca === 0) return undefined;
    return () => moDrill({ title: `${title}: ${g.key}${sauThang}`, params: chotScope, variants: chotVariants(extra) }, g.ca_co_loi > 0 ? 0 : 1);
  };
  const rongHoac = (key: string) => (key === KHONG_RO ? RONG : key);

  // Bang hieu suat theo nhan vien: bam so -> dung cac ca tao ra so do (dong Tong khong co email -> theo bo loc dang chon).
  const drillNV = (k: "ca_phat_sinh" | "da_ket_thuc" | "dang_ton" | "ty_le_48h" | "ty_le_loi" | "qua_han_giai_trinh", r: NhanVienSo & { email?: string; ten?: string | null }) => {
    const so = k === "ty_le_48h" ? r.da_ket_thuc : k === "ty_le_loi" ? r.ca_da_chot : r[k];
    if (!so || !thangHieuLuc) return undefined;
    const ai: Record<string, string> = r.email ? { nguoi_phu_trach: r.email } : {};
    const ten = r.email ? ` · ${tenNV(r.email, r.ten ?? null)}` : "";
    if (k === "ty_le_loi") return () => moDrill({ title: t("report.drill.errCases") + ten + sauThang, params: { ...chotScope, ...ai }, variants: chotVariants({}) }, r.ca_co_loi > 0 ? 0 : 1);
    const cfg: Record<string, [string, Record<string, string>]> = {
      ca_phat_sinh: [t("report.drill.newCases"), { thang_tiep_nhan: thangHieuLuc }],
      da_ket_thuc: [t("report.drill.done"), { thang_bao_cao: thangHieuLuc, trang_thai: "Da ket thuc" }],
      dang_ton: [t("report.drill.processing"), { thang_bao_cao: thangHieuLuc, chua_dong: "1" }],
      ty_le_48h: [t("report.drill.within48h"), { thang_bao_cao: thangHieuLuc, trang_thai: "Da ket thuc", sla_max: "2" }],
      qua_han_giai_trinh: [t("report.nv.quaHan"), { thang_bao_cao: thangHieuLuc, chua_dong: "1", qua_han_giai_trinh: "1" }],
    };
    return () => moDrill({ title: cfg[k][0] + ten + sauThang, params: { ...locThang, ...ai, ...cfg[k][1] } });
  };

  // Van hanh hang ngay: cung bo loc voi bang theo ngay (nguoi tiep nhan -> cskh_tiep_nhan).
  const locNgay: Record<string, string> = {};
  if (locNguoiTiepNhan) locNgay.cskh_tiep_nhan = locNguoiTiepNhan;
  if (locNguoiTao) locNgay.nguoi_tao = locNguoiTao;
  if (locNguon) locNgay.nguon = locNguon;
  if (locNhomYeuCau) locNgay.nhom_yeu_cau = locNhomYeuCau;
  if (locMucDo) locNgay.muc_do = locMucDo;
  if (locPhanLoaiKh) locNgay.phan_loai_kh = locPhanLoaiKh;
  const khoangNhan = (tu: string, den: string) => (tu === den ? dmy(tu) : `${dmy(tu)} – ${dmy(den)}`);
  const drillNgay = (k: NgayDrillKind, tu: string, den: string) => {
    const cfg: Record<NgayDrillKind, [string, Record<string, string>]> = {
      moi: [t("report.miniStat.newCases"), { tu_ngay: tu, den_ngay: den }],
      tn: [t("report.drill.received"), { tiep_nhan_tu: tu, tiep_nhan_den: den }],
      dong: [t("report.drill.closed"), { trang_thai: "Da ket thuc", dong_tu: tu, dong_den: den }],
      cho: [t("report.drill.unreceived"), { trang_thai: "Cho tiep nhan" }],
      ton: [t("report.drill.remaining"), { chua_dong: "1" }],
    };
    const [label, extra] = cfg[k];
    moDrill({ title: `${label} · ${khoangNhan(tu, den)}`, params: { ...locNgay, ...extra } });
  };
  // "Cho tiep nhan"/"Con ton" la so lieu tai 1 thoi diem - chi liet ke duoc cho hom nay (tinh song).
  const onDrillNgay = (k: NgayDrillKind, r: TheoNgayRow) => {
    const v = { moi: r.ca_moi, tn: r.da_tiep_nhan, dong: r.da_dong, cho: r.cho_tiep_nhan, ton: r.con_ton }[k];
    if (!v) return undefined;
    if ((k === "cho" || k === "ton") && r.ngay !== todayISO) return undefined;
    return () => drillNgay(k, r.ngay, r.ngay);
  };
  const onDrillTn = (email: string | null, ten: string) => (loai: TnLoai, n: number) => {
    if (!n || !nguoiTn) return undefined;
    const label = { tu_mo: t("report.tnPart.tuMo"), nguon_khac: t("report.tnPart.tuNguonKhac"), ton_cu: t("report.tnPart.tonCu"), "": t("report.byReceiverCol.totalReceived") }[loai];
    const extra: Record<string, string> = { tiep_nhan_tu: nguoiTn.tu_ngay, tiep_nhan_den: nguoiTn.den_ngay };
    if (email) extra.tiep_nhan_boi = email;
    if (loai) extra.tiep_nhan_loai = loai;
    return () => moDrill({ title: `${label} · ${ten} · ${khoangNhan(nguoiTn.tu_ngay, nguoiTn.den_ngay)}`, params: { ...locNgay, ...extra } });
  };

  // Toc do xu ly: 1 ky -> khoang ngay (cat theo khoang dang xem), cac ca co moc xay ra trong khoang.
  const kyRange = (key: string): [string, string] => {
    if (!td) return [key, key];
    let tu = key, den = key;
    if (td.ky === "tuan") den = isoAddDays(key, 6);
    else if (td.ky === "thang") {
      tu = `${key}-01`;
      const d = new Date(`${tu}T00:00:00Z`);
      d.setUTCMonth(d.getUTCMonth() + 1);
      den = isoAddDays(d.toISOString().slice(0, 10), -1);
    }
    return [tu < td.tu_ngay ? td.tu_ngay : tu, den > td.den_ngay ? td.den_ngay : den];
  };
  const drillTocDo = (moc: TocDoMoc, [tu, den]: [string, string], nhan: string, nhomKey?: string) => {
    const mocLabel = TOC_DO_MOC_COLS.find((c) => c.key === moc)?.label ?? moc;
    moDrill({
      title: `${t("report.drill.moc", { moc: mocLabel })} · ${nhan}`,
      params: { moc, moc_tu: tu, moc_den: den, ...(nvQs ? { nguoi_phu_trach: nvQs } : {}), ...(nhomKey !== undefined && td ? { phan_loai: td.phan_loai, nhom_key: nhomKey } : {}) },
    });
  };

  // v1.090 giao dien Apple: 3 tab bao cao nam tren thanh tren + menu phu cot 2.
  const TABS_BC: { k: "tong-quan" | "van-hanh" | "toc-do"; l: string }[] = [
    { k: "tong-quan", l: t("report.tabOverview") },
    { k: "van-hanh", l: t("report.tabDaily") },
    { k: "toc-do", l: t("report.tabSpeed") },
  ];
  // MAY-00996: o loc nam CUNG 1 dong thanh tren (may tinh); dien thoai / may tinh bang: dau noi dung trang.
  const tenNV = (email: string, ten: string | null) => (email === RONG ? t("report.nv.chuaCo") : ten || email);
  const nvOpts = tab === "tong-quan"
    ? (nhanVien?.nguoi ?? []).map((x) => ({ v: x.email, l: tenNV(x.email, x.ten), n: x.n }))
    : [...(nguoiDungQuery.data?.nhan_vien ?? []).map((x) => ({ v: x.email, l: x.ten || x.email })), { v: RONG, l: t("report.nv.chuaCo") }];
  // Nguoi dang chon khong co ca trong thang / bo loc nay -> van hien ten de bo chon duoc.
  for (const v of locNV) if (!nvOpts.some((o) => o.v === v)) nvOpts.push({ v, l: tenNV(v, nguoiDungQuery.data?.nhan_vien.find((x) => x.email === v)?.ten ?? null) });
  const oNhanVien = <div className="bc-o rong"><ChonNhieu noi value={locNV} onChange={setLocNV} options={nvOpts} placeholder={`👤 ${t("report.nv.tatCa")}`} title={t("report.nv.nhan")} /></div>;
  const oTiepNhan = (
    <div className="bc-o rong"><ChonNhieu noi value={locNguoiTiepNhanDs} onChange={setLocNguoiTiepNhanDs} placeholder={`👤 ${t("report.allReceiver")}`} title={t("report.byReceiverCol.receiver")}
      options={(nguoiDungQuery.data?.items ?? []).map((u) => ({ v: u.email, l: u.ten || u.email }))} /></div>
  );
  const thangDs = Array.from({ length: 24 }, (_, i) => {
    const d = new Date(`${todayISO.slice(0, 7)}-01T00:00:00Z`); d.setUTCMonth(d.getUTCMonth() - i); return d.toISOString().slice(0, 7);
  });
  if (thang && !thangDs.includes(thang)) thangDs.push(thang);
  const congCuLoc = tab === "tong-quan" ? (
    <>
      <select className="inp inp-sm bc-o" title={t("report.allSources")} value={locNguonThang} onChange={(e) => setLocNguonThang(e.target.value)}>
        <option value="">{t("report.allSources")}</option>
        {NGUON_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
      <select className="inp inp-sm bc-o" title={t("report.allRequestGroup")} value={locNhomYeuCauThang} onChange={(e) => setLocNhomYeuCauThang(e.target.value)}>
        <option value="">{t("report.allRequestGroup")}</option>
        {(nhomYeuCauOpts.data ?? []).map((o) => <option key={o.gia_tri} value={o.gia_tri}>{o.gia_tri}</option>)}
      </select>
      {oNhanVien}
      <select className="inp inp-sm bc-o" title={t("report.nv.thang")} value={thang} onChange={(e) => setThang(e.target.value)}>
        <option value="">{t("report.nv.thangNay")}</option>
        {thangDs.map((m) => <option key={m} value={m}>{t("report.month", { m: m.slice(5), y: m.slice(0, 4) })}</option>)}
      </select>
    </>
  ) : tab === "toc-do" ? oNhanVien : oTiepNhan;
  useThanhTren({ tieuDe: t("report.pageTitle"), tabs: TABS_BC, tab, onTab: (k) => setTab(k as typeof tab), sau: mayTinh ? <div className="bc-loc">{congCuLoc}</div> : undefined },
    [tab, t, mayTinh, thang, locNguonThang, locNhomYeuCauThang, nvQs, locNguoiTiepNhan, nhanVien, nguoiDungQuery.data, nhomYeuCauOpts.data], !detailId);
  useMenuPhu(() => (
    <>
      <NhomMenu>{t("report.pageTitle")}</NhomMenu>
      {TABS_BC.map((x) => <MucMenu key={x.k} label={x.l} on={tab === x.k} onClick={() => setTab(x.k)} />)}
      {/* v1.096 theo demo: nhom "Chuyen de" -> chuyen tab + cuon toi the tuong ung */}
      <NhomMenu>{t("gd.bc.chuyenDe")}</NhomMenu>
      {([["cd-nv", "tong-quan", t("report.cardTitle.byStaff")], ["cd-sla", "tong-quan", t("report.cardTitle.sla")], ["cd-loi", "tong-quan", t("report.cardTitle.errorBreakdown")],
        ["cd-lap", "tong-quan", t("report.cardTitle.duplicate")], ["cd-nguoi", "van-hanh", t("report.cardTitle.byReceiver")]] as const).map(([id, tb, l]) => (
        <MucMenu key={id} label={l} onClick={() => { setTab(tb); setTimeout(() => document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" }), 120); }} />
      ))}
    </>
  ), [tab, t]);

  return (
    <>
      {detailId && <KhieuNaiDetail id={detailId} user={user} onClose={() => setDetailId(null)} onNavigate={setDetailId} onChanged={() => { slaQuery.refetch(); trungLapQuery.refetch(); chotLoiQuery.refetch(); nhanVienQuery.refetch(); queryClient.invalidateQueries({ queryKey: ["bao-cao-drill"] }); }} />}
      <div className="gd-p trang" style={detailId ? { display: "none" } : undefined}>
      <div className="bn tim"><span>{t("report.pageSub")}</span><span className="sp" /><span style={{ fontSize: 12.5 }}>{t("report.drill.hint")}</span></div>

      {!mayTinh && <div className="bc-loc dt">{congCuLoc}</div>}

      {/* ============ TAB: TONG QUAN THEO THANG ============ */}
      {tab === "tong-quan" && (
      <>
      <SectionHeader
        title={t("report.tabOverview")}
        sub={<>{t("report.overviewSubPre")}<b className="text-ink">{thangNhan}</b>{t("report.overviewSubPost")}</>}
        right={locNV.length > 0 && nhanVien && sla && (
          <span className="text-xs text-ink-soft">{t("report.nv.dangLoc", { n: locNV.length, ca: sla.tong_phat_sinh_trong_thang, tong: nhanVien.nguoi.reduce((a, x) => a + x.n, 0) })}</span>
        )}
      />

      <div className="kpis">
        <KpiCard label={t("report.kpi.newCases")} value={sla?.tong_phat_sinh_trong_thang ?? "…"} tone="slate" icon="inbox" sub={t("report.kpi.newCasesSub")}
          onClick={sla && thangHieuLuc ? () => moDrill({ title: t("report.drill.newCases") + sauThang, params: { ...locThang, thang_tiep_nhan: thangHieuLuc } }) : undefined} />
        <KpiCard label={t("report.kpi.done")} value={sla?.tong_da_ket_thuc ?? "…"} tone="green" icon="xong" sub={t("report.kpi.doneSub")} onClick={sla ? () => onSlaCell("done", null) : undefined} />
        <KpiCard label={t("report.kpi.processing")} value={sla?.tong_dang_xu_ly ?? "…"} tone="blue" icon="dangXuLy" sub={t("report.kpi.processingSub")} onClick={sla ? () => onSlaCell("open", null) : undefined} />
        <KpiCard label={t("report.kpi.avgTime")} value={sla ? <>{fmtSoVN(sla.so_ngay_trung_binh)}<span className="ml-1 text-base font-bold">{t("report.unit.day")}</span></> : "…"} tone="brand" icon="choChot" sub={t("report.kpi.avgTimeSub")} onClick={sla ? () => onSlaCell("done", null) : undefined} />
        <KpiCard label={t("report.kpi.completion48h")} value={sla ? `${sla.ty_le_hoan_thanh_48h}%` : "…"} tone="cyan" icon="choChot" sub={t("report.kpi.completion48hSub")}
          onClick={sla ? () => drillSla(t("report.drill.within48h"), { trang_thai: "Da ket thuc", sla_max: "2" }) : undefined} />
        <KpiCard label={t("report.kpi.errorRate")} value={cl ? `${cl.tong.ty_le_loi}%` : "…"} tone={cl && cl.tong.ty_le_loi >= 50 ? "red" : "amber"} icon="canhBao" sub={cl ? t("report.kpi.errorRateSub", { err: cl.tong.ca_co_loi, total: cl.tong.so_ca }) : undefined}
          onClick={cl && cl.tong.so_ca > 0 ? () => moDrill({ title: t("report.drill.errCases") + sauThang, params: chotScope, variants: chotVariants({}) }) : undefined} />
        <KpiCard label={t("report.kpi.recurrence7d")} value={tl?.tong_tai_phat_7_ngay ?? "…"} tone="red" icon="lap" sub={tl ? t("report.kpi.recurrence7dSub", { n: tl.tong_nhom }) : undefined}
          onClick={tl ? () => trungLapRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }) : undefined} />
      </div>

      <Card id="cd-nv" title={<CardTitle icon="nguoi">{t("report.cardTitle.byStaff")}</CardTitle>}>
        <p className="mb-3 text-xs text-ink-soft">{t("report.nv.moTa")}{!thang && ` ${t("report.nv.moTaLoi")}`}</p>
        {nhanVienQuery.isLoading && <p className="py-4 text-center text-sm text-ink-soft">{t("common.loading")}</p>}
        {nhanVienQuery.isError && <p className="py-4 text-center text-sm text-red-600">{t("list.loadError")}</p>}
        {nhanVien && (
          <BangDemo<NhanVienRow>
            id="bao-cao-nhan-vien"
            tieuDe={t("report.cardTitle.byStaff")}
            dong={nhanVien.rows}
            khoa={(r) => r.email}
            noq
            lenTren={false}
            tenFile="bao-cao-hieu-suat-nhan-vien"
            trong={t("common.noData")}
            cot={[
              { k: "ten", l: t("report.nv.cot"), t: "text", m: "title", v: (r) => tenNV(r.email, r.ten), r: (r) => <b>{tenNV(r.email, r.ten)}</b> },
              { k: "ca_phat_sinh", l: t("report.nv.caPhatSinh"), t: "num", al: "r", m: "amt", r: (r) => <DrillNum onClick={drillNV("ca_phat_sinh", r)}><So v={r.ca_phat_sinh} /></DrillNum> },
              { k: "da_ket_thuc", l: t("report.nv.daKetThuc"), t: "num", al: "r", r: (r) => <DrillNum onClick={drillNV("da_ket_thuc", r)}><So v={r.da_ket_thuc} /></DrillNum> },
              { k: "dang_ton", l: t("report.nv.dangTon"), t: "num", al: "r", m: "meta", r: (r) => <DrillNum onClick={drillNV("dang_ton", r)}><So v={r.dang_ton} /></DrillNum> },
              { k: "tb_ngay", l: t("report.nv.tbNgay"), t: "num", al: "r", r: (r) => (r.tb_ngay == null ? "—" : fmtSoVN(r.tb_ngay)) },
              { k: "ty_le_48h", l: t("report.nv.ht48h"), t: "num", al: "r", m: "meta", r: (r) => <DrillNum onClick={drillNV("ty_le_48h", r)}>{pctVN(r.ty_le_48h)}</DrillNum> },
              { k: "ty_le_loi", l: t("report.nv.tyLeLoi"), t: "num", al: "r", m: "meta", r: (r) => <DrillNum onClick={drillNV("ty_le_loi", r)}>{pctVN(r.ty_le_loi)}</DrillNum> },
              { k: "qua_han_giai_trinh", l: t("report.nv.quaHan"), t: "num", al: "r", r: (r) => (r.qua_han_giai_trinh ? <b style={{ color: "var(--coral-600)" }}><DrillNum onClick={drillNV("qua_han_giai_trinh", r)}>{r.qua_han_giai_trinh}</DrillNum></b> : <So v={0} />) },
            ]}
            chanCot={(rs) => {
              if (rs.length !== nhanVien.rows.length) return {}; // dang loc cot tren bang: khong hien tong cua ca thang de tranh hieu nham
              const v = nhanVien.tong;
              return {
                ca_phat_sinh: <b><DrillNum onClick={drillNV("ca_phat_sinh", v)}>{v.ca_phat_sinh}</DrillNum></b>,
                da_ket_thuc: <b><DrillNum onClick={drillNV("da_ket_thuc", v)}>{v.da_ket_thuc}</DrillNum></b>,
                dang_ton: <b><DrillNum onClick={drillNV("dang_ton", v)}>{v.dang_ton}</DrillNum></b>,
                tb_ngay: <b>{v.tb_ngay == null ? "—" : fmtSoVN(v.tb_ngay)}</b>,
                ty_le_48h: <b>{pctVN(v.ty_le_48h)}</b>,
                ty_le_loi: <b>{pctVN(v.ty_le_loi)}</b>,
                qua_han_giai_trinh: <b><DrillNum onClick={drillNV("qua_han_giai_trinh", v)}>{v.qua_han_giai_trinh}</DrillNum></b>,
              };
            }}
          />
        )}
      </Card>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-5">
        <Card id="cd-sla" className="lg:col-span-3" title={<CardTitle icon="sla">{t("report.cardTitle.sla")}</CardTitle>}>
          {slaQuery.isLoading && <p className="py-4 text-center text-sm text-ink-soft">{t("common.loading")}</p>}
          {sla && (
            <>
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <Legend items={[
                  { label: t("report.sla.done"), color: STATUS_GOOD, value: sla.tong_da_ket_thuc },
                  { label: t("report.sla.processing"), color: STATUS_WARN, value: sla.tong_dang_xu_ly },
                ]} />
                <span className="text-xs text-ink-soft">{t("report.casesByDaysProcessed")}</span>
              </div>
              <StackedColumns
                categories={sla.buckets.map((b) => b.label)}
                series={[
                  { key: "done", label: t("report.sla.done"), color: STATUS_GOOD, values: sla.buckets.map((b) => b.da_ket_thuc) },
                  { key: "open", label: t("report.sla.processing"), color: STATUS_WARN, values: sla.buckets.map((b) => b.dang_xu_ly) },
                ]}
              />
              <SlaTyLeTable buckets={sla.buckets} tongDaKetThuc={sla.tong_da_ket_thuc} tongDangXuLy={sla.tong_dang_xu_ly} onCell={onSlaCell} />
              {sla.theo_nhom_van_de.length > 0 && (
                <div className="mt-4 border-t pt-3">
                  <p className="mb-2.5 text-sm font-bold text-ink lg:text-xs">{t("report.byIssueGroupDone")}</p>
                  <div className="flex flex-col gap-2.5">
                    {sla.theo_nhom_van_de.map((n, i) => (
                      <button
                        key={n.nhom_van_de}
                        type="button"
                        onClick={() => drillSla(`${t("report.drill.done")}: ${n.nhom_van_de}`, { trang_thai: "Da ket thuc", nhom_van_de: n.nhom_van_de })}
                        className="-mx-1 flex items-center gap-2.5 rounded-lg px-1 py-0.5 text-left hover:bg-accent-soft"
                      >
                        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-brand-50 text-xs font-bold text-brand-700">{i + 1}</span>
                        <div className="min-w-0 flex-1">
                          <div className="mb-1 flex items-center justify-between gap-2 text-sm lg:text-xs">
                            <span className="truncate text-ink-body">{n.nhom_van_de}</span>
                            <span className="shrink-0 text-ink-soft">{t("report.caseCountAvgDays", { n: n.so_ca, m: n.so_ngay_trung_binh })}</span>
                          </div>
                          <div className="h-2 w-full rounded-full bg-surface-2">
                            <div className="h-2 rounded-full bg-gradient-to-r from-brand-600 to-brand-400" style={{ width: `${(n.so_ca / maxNhom) * 100}%` }} />
                          </div>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </Card>

        <Card id="cd-loi" className="lg:col-span-2" title={<CardTitle icon="loi">{t("report.cardTitle.errorBreakdown")}</CardTitle>}>
          {chotLoiQuery.isLoading && <p className="py-4 text-center text-sm text-ink-soft">{t("common.loading")}</p>}
          {cl && (cl.tong.so_ca === 0 ? (
            <p className="py-8 text-center text-sm text-ink-soft">{t("report.noFinalizedCases")}</p>
          ) : (
            <div className="flex flex-col items-center gap-5 sm:flex-row lg:flex-col xl:flex-row">
              <Donut items={loiItems} centerValue={tongLuotLoi} centerLabel={t("report.errorTurns")} />
              <div className="w-full min-w-0 flex-1">
                <div className="flex flex-col divide-y divide-line">
                  {loiItems.map((it) => (
                    <div key={it.label} className="flex items-center gap-2 py-2 text-sm lg:text-xs">
                      <i className="h-3 w-3 shrink-0 rounded-full" style={{ background: it.color }} />
                      <span className="min-w-0 flex-1 truncate text-ink-body">{it.label}</span>
                      <b className="w-8 text-right text-ink">
                        <DrillNum onClick={it.value > 0 ? () => moDrill({ title: `${t("report.drill.errCases")}: ${it.label}${sauThang}`, params: { ...chotScope, loi: it.loi } }) : undefined}>{it.value}</DrillNum>
                      </b>
                      <span className="w-11 text-right text-ink-soft">{tongLuotLoi ? Math.round((it.value / tongLuotLoi) * 100) : 0}%</span>
                    </div>
                  ))}
                </div>
                <p className="mt-2 rounded-lg bg-surface-2 px-2.5 py-2 text-xs text-ink-soft">
                  {t("report.finalizedSummary", { total: cl.tong.so_ca, err: cl.tong.ca_co_loi })}
                </p>
              </div>
            </div>
          ))}
        </Card>
      </div>

      {cl && cl.tong.so_ca > 0 && (
        <Card title={<CardTitle icon="nhom">{t("report.cardTitle.errorByGroup")}</CardTitle>}>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
            <ChotLoiMiniTable title={t("report.errByMonth")} rows={cl.theo_thang.slice(0, 12)}
              onRow={drillChotNhom(t("report.errByMonth"), (g) => ({ thang_ket_thuc: rongHoac(g.key) }))} />
            <ChotLoiMiniTable title={t("report.errByProvince")} rows={cl.theo_tinh}
              onRow={drillChotNhom(t("report.errByProvince"), (g) => ({ tinh_chinh: rongHoac(g.key) }))} />
            <ChotLoiMiniTable title={t("report.errByRequestGroup")} rows={cl.theo_nhom_yeu_cau}
              onRow={drillChotNhom(t("report.errByRequestGroup"), (g) => ({ nhom_yeu_cau: rongHoac(g.key) }))} />
            <ChotLoiMiniTable title={t("report.errByIssueGroup")} rows={cl.theo_nhom_van_de}
              onRow={drillChotNhom(t("report.errByIssueGroup"), (g) => ({ nhom_van_de: rongHoac(g.key) }))} />
            <ChotLoiMiniTable title={t("report.errBySourceCreated")} rows={cl.theo_nguon_tao}
              onRow={drillChotNhom(t("report.errBySourceCreated"), (g) => (g.key === KHONG_RO ? null : { nguoi_tao_vai_tro: g.key }))} />
            <ChotLoiMiniTable title={t("report.errByCreator")} rows={cl.theo_nguoi_tao}
              onRow={drillChotNhom(t("report.errByCreator"), (g) => ({ nguoi_tao: g.ma || RONG }))} />
          </div>
          <p className="mt-3 flex flex-wrap items-center gap-3 text-xs text-ink-soft">
            <span className="flex items-center gap-1"><i className="h-2 w-4 rounded-full bg-red-500" /> {t("report.legendHighError")}</span>
            <span className="flex items-center gap-1"><i className="h-2 w-4 rounded-full bg-amber-400" /> {t("report.legendLowError")}</span>
          </p>
        </Card>
      )}

      <div ref={trungLapRef} className="scroll-mt-4">
      <Card id="cd-lap" title={<CardTitle icon="lap" tone="red">{t("report.cardTitle.duplicate")}</CardTitle>}>
        <div className="mb-3 flex flex-wrap items-center gap-2">
          {tl && <Badge tone="violet">{t("report.groupsCount", { n: tl.tong_nhom })}</Badge>}
          {tl && tl.tong_tai_phat_7_ngay > 0 && <Badge tone="red" dot>{t("report.recurrenceBadge", { n: tl.tong_tai_phat_7_ngay })}</Badge>}
          <span className="text-xs text-ink-soft">{t("report.duplicateFollowingPre")}<b className="text-ink">{thangNhan}</b>{t("report.duplicateFollowingPost")}</span>
        </div>
        {trungLapQuery.isLoading && <p className="py-4 text-center text-sm text-ink-soft">{t("common.loading")}</p>}
        {tl && tl.groups.length === 0 && (
          <p className="py-4 text-center text-sm text-ink-soft">{t("report.noDuplicates")}</p>
        )}
        <div className="grid grid-cols-1 gap-3 xl:grid-cols-2">
          {tl?.groups.map((g) => (
            <div
              key={[...g.id_truy_van_ids, ...g.lada_ids].join("+")}
              className={`rounded-xl border-0 border-l-4 p-3 shadow-card ${g.tai_phat_trong_7_ngay ? "border-l-red-500 bg-red-50/40" : "border-l-brand-300 bg-surface"}`}
            >
              <div className="mb-2 flex flex-wrap items-center gap-2">
                {g.tai_phat_trong_7_ngay ? (
                  <Badge tone="red" dot>{t("report.recurringWithin", { n: g.khoang_cach_ngan_nhat })}</Badge>
                ) : (
                  <Badge tone="gray">{t("report.apartDays", { n: g.khoang_cach_ngan_nhat })}</Badge>
                )}
                <span className="text-sm font-semibold text-ink lg:text-xs">{t("report.timesReported", { n: g.so_lan })}</span>
              </div>
              <div className="mb-2 flex flex-wrap gap-1.5">
                {g.id_truy_van_ids.length > 0 && (
                  <span className="rounded-lg bg-surface-2 px-2 py-1 font-mono text-xs text-ink-body">{t("report.idTruyXuat", { list: g.id_truy_van_ids.join(" → ") })}</span>
                )}
                {g.lada_ids.length > 0 && (
                  <span className="rounded-lg bg-surface-2 px-2 py-1 font-mono text-xs text-ink-body">{t("report.idLada", { list: g.lada_ids.join(" → ") })}</span>
                )}
              </div>
              <div className="flex flex-col gap-1">
                {g.items.map((it) => (
                  <button
                    key={it.id}
                    onClick={() => setDetailId(it.id)}
                    className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 rounded-lg px-2 py-2 text-left text-sm hover:bg-accent-soft sm:flex-nowrap lg:py-1.5 lg:text-xs"
                  >
                    <span className="min-w-0 basis-full truncate text-ink-body sm:flex-1 sm:basis-auto">
                      <span className="font-mono font-semibold text-link">{it.id}</span> · {it.ten_khach ?? "—"} ·{" "}
                      {it.van_de_dau_vao ?? "—"}
                    </span>
                    <span className="shrink-0 text-ink-soft">{fmtVN.date(it.ngay_tiep_nhan)}</span>
                    <StatusBadge trangThai={it.trang_thai} />
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      </Card>
      </div>
      </>
      )}

      {/* ============ TAB: VAN HANH HANG NGAY ============ */}
      {tab === "van-hanh" && (
      <>
      <SectionHeader title={t("report.tabDaily")} sub={t("report.dailySub")} />

      <Card title={<CardTitle icon="lich">{t("report.cardTitle.daily")}</CardTitle>}>
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <PillGroup value={khoangDangChon} options={KHOANG_NHANH} onChange={(v) => { setNgayTu(KHOANG_NHANH.find((k) => k.value === v)!.tu); setNgayDen(todayISO); }} />
          <div className="grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto">
            <label className="flex min-w-0 items-center gap-1 text-sm text-ink-soft lg:text-xs">
              {t("list.from")} <input type="date" className={`${selCls} min-w-0 flex-1`} value={ngayTu} max={ngayDen} onChange={(e) => setNgayTu(e.target.value)} />
            </label>
            <label className="flex min-w-0 items-center gap-1 text-sm text-ink-soft lg:text-xs">
              {t("list.to")} <input type="date" className={`${selCls} min-w-0 flex-1`} value={ngayDen} min={ngayTu} onChange={(e) => setNgayDen(e.target.value)} />
            </label>
          </div>
          <button
            type="button"
            onClick={() => setMoLocNgay((v) => !v)}
            className="btn md:hidden"
          >
            {t("report.filters")}
            {soLocNgay > 0 && <span className="rounded-full bg-accent px-1.5 py-0.5 text-xs leading-none text-white">{soLocNgay}</span>}
            <span className="text-xs text-ink-soft">{moLocNgay ? "▲" : "▼"}</span>
          </button>
        </div>
        <div className={`${moLocNgay ? "flex" : "hidden"} mb-3 flex-col gap-2 md:flex md:flex-row md:flex-wrap md:items-end`}>
          <FilterSelect className={selCls} value={locNguoiTao} onChange={setLocNguoiTao} allLabel={t("report.allCreator")}
            options={(nguoiDungQuery.data?.items ?? []).map((u) => ({ value: u.email, label: u.ten || u.email }))} />
          <FilterSelect className={selCls} value={locNguon} onChange={setLocNguon} allLabel={t("report.allSources")}
            options={NGUON_OPTIONS} />
          <FilterSelect className={selCls} value={locNhomYeuCau} onChange={setLocNhomYeuCau} allLabel={t("report.allRequestGroup")}
            options={(nhomYeuCauOpts.data ?? []).map((o) => ({ value: o.gia_tri, label: o.gia_tri }))} />
          <FilterSelect className={selCls} value={locMucDo} onChange={setLocMucDo} allLabel={t("report.allSeverity")}
            options={(sortMucDoOptions(mucDoOptsTheoNgay.data ?? [])).map((o) => ({ value: o.gia_tri, label: o.gia_tri }))} />
          <FilterSelect className={selCls} value={locPhanLoaiKh} onChange={setLocPhanLoaiKh} allLabel={t("report.allCustomerType")}
            options={(phanLoaiKhOpts.data ?? []).map((o) => ({ value: o.gia_tri, label: o.gia_tri }))} />
        </div>

        {tn?.co_loc && (
          <p className="mb-3 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800 ring-1 ring-inset ring-amber-200">
            {t("report.filteringNoticePre")}<b>{t("report.today")}</b>{t("report.filteringNoticePost")}
          </p>
        )}

        {theoNgayQuery.isLoading && <p className="py-4 text-center text-sm text-ink-soft">{t("common.loading")}</p>}
        {tn && (
          <>
            <div className="mb-4 grid grid-cols-2 gap-2.5 md:grid-cols-4">
              <MiniStat label={t("report.miniStat.newCases")} color={SERIES[0]}
                value={<DrillNum onClick={tongNgay.moi ? () => drillNgay("moi", tn.tu_ngay, tn.den_ngay) : undefined}>{tongNgay.moi}</DrillNum>} sub={tnRows.length > 1 ? t("report.miniStat.daysCount", { n: tnRows.length }) : dmy(tn.tu_ngay)} />
              <MiniStat label={t("report.miniStat.received")} color={SERIES[1]}
                value={<DrillNum onClick={tongNgay.tn ? () => drillNgay("tn", tn.tu_ngay, tn.den_ngay) : undefined}>{tongNgay.tn}</DrillNum>} />
              <MiniStat label={t("report.miniStat.closed")} color={SERIES[2]}
                value={<DrillNum onClick={tongNgay.dong ? () => drillNgay("dong", tn.tu_ngay, tn.den_ngay) : undefined}>{tongNgay.dong}</DrillNum>} />
              <MiniStat label={t("report.miniStat.remaining")} sub={t("report.miniStat.endOfRange")}
                value={<DrillNum onClick={conTonCuoi && tn.den_ngay === todayISO ? () => drillNgay("ton", todayISO, todayISO) : undefined}>{conTonCuoi ?? "—"}</DrillNum>} />
            </div>

            {tnRows.length > 1 && (
              <div className="mb-4 rounded-xl p-3">
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                  <p className="text-sm font-bold text-ink lg:text-xs">{t("report.dailyTrend")}</p>
                  <Legend items={[
                    { label: t("report.miniStat.newCases"), color: SERIES[0] },
                    { label: t("report.miniStat.received"), color: SERIES[1] },
                    { label: t("report.miniStat.closed"), color: SERIES[2] },
                  ]} />
                </div>
                <LineChart
                  labels={tnRows.map((r) => dmy(r.ngay).slice(0, 5))}
                  tipLabels={tnRows.map((r) => dmy(r.ngay))}
                  series={[
                    { key: "moi", label: t("report.miniStat.newCases"), color: SERIES[0], values: tnRows.map((r) => r.ca_moi), area: true },
                    { key: "tn", label: t("report.miniStat.received"), color: SERIES[1], values: tnRows.map((r) => r.da_tiep_nhan) },
                    { key: "dong", label: t("report.miniStat.closed"), color: SERIES[2], values: tnRows.map((r) => r.da_dong) },
                  ]}
                />
              </div>
            )}

            <BangDemo<TheoNgayRow>
              id="bao-cao-theo-ngay"
              tieuDe={t("report.dailyTitle", "Theo ngày")}
              dong={ngayMoiTruoc}
              khoa={(r) => r.ngay}
              noq
              tenFile="bao-cao-theo-ngay"
              trong={t("common.noData")}
              cot={[
                { k: "ngay", l: t("report.dailyCol.date"), t: "date", m: "title", r: (r) => <b>{dmy(r.ngay)}</b>, x: (r) => dmy(r.ngay) },
                { k: "ca_moi", l: t("report.dailyCol.newCases"), t: "num", al: "r", m: "amt", r: (r) => <DrillNum onClick={onDrillNgay("moi", r)}><So v={r.ca_moi} /></DrillNum> },
                { k: "ton_cu_chua_tiep_nhan", l: t("report.dailyCol.oldPendingUnreceived"), t: "num", al: "r", r: (r) => <So v={r.ton_cu_chua_tiep_nhan} /> },
                { k: "ton_cu_da_tiep_nhan", l: t("report.dailyCol.oldPendingReceived"), t: "num", al: "r", r: (r) => <So v={r.ton_cu_da_tiep_nhan} /> },
                { k: "da_tiep_nhan", l: t("report.dailyCol.received"), t: "num", al: "r", m: "meta", r: (r) => <DrillNum onClick={onDrillNgay("tn", r)}><So v={r.da_tiep_nhan} /></DrillNum> },
                { k: "da_dong", l: t("report.dailyCol.closed"), t: "num", al: "r", m: "meta", r: (r) => <DrillNum onClick={onDrillNgay("dong", r)}><So v={r.da_dong} /></DrillNum> },
                { k: "tb_gio_tiep_nhan", l: t("report.dailyCol.avgHourReceive"), t: "num", al: "r", r: (r) => r.tb_gio_tiep_nhan ?? "—" },
                { k: "tb_gio_xu_ly", l: t("report.dailyCol.avgHourProcess"), t: "num", al: "r", r: (r) => r.tb_gio_xu_ly ?? "—" },
                { k: "ty_le_tiep_nhan", l: t("report.dailyCol.receiveRate"), t: "num", al: "r", r: (r) => <TyLePill v={r.ty_le_tiep_nhan} /> },
                { k: "cho_tiep_nhan", l: t("report.dailyCol.unreceived"), t: "num", al: "r", m: "meta", r: (r) => (r.cho_tiep_nhan ? <b style={{ color: "var(--coral-600)" }}><DrillNum onClick={onDrillNgay("cho", r)}>{r.cho_tiep_nhan}</DrillNum></b> : <So v={r.cho_tiep_nhan} />) },
                { k: "con_ton", l: t("report.dailyCol.remaining"), t: "num", al: "r", r: (r) => (r.con_ton != null ? <b style={{ color: "var(--tim-2)" }}><DrillNum onClick={onDrillNgay("ton", r)}>{r.con_ton}</DrillNum></b> : <So v={null} />) },
              ]}
            />
          </>
        )}
      </Card>

      <Card id="cd-nguoi" title={<CardTitle icon="nguoi">{t("report.cardTitle.byReceiver")}</CardTitle>}>
        <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
          <p className="max-w-3xl text-xs text-ink-soft">
            {t("report.byReceiverDesc", {
              tuMo: t("report.tnPart.tuMo"), nguonKhac: t("report.tnPart.tuNguonKhac"), tonCu: t("report.tnPart.tonCu"),
              total: nguoiTn ? t("report.totalNewCases", { n: nguoiTn.tong_ca_moi }) : "",
            })}
          </p>
          <Legend items={getTnParts(t).map((p) => ({ label: p.label, color: p.color }))} />
        </div>
        {theoNguoiTnQuery.isLoading && <p className="py-4 text-center text-sm text-ink-soft">{t("common.loading")}</p>}
        {nguoiTn && (
          <>
            <BangDemo<TheoNguoiTnRow>
              id="bao-cao-theo-nguoi-tn"
              tieuDe={t("report.cardTitle.byReceiver")}
              dong={nguoiTn.rows}
              khoa={(r) => r.email}
              noq
              tenFile="bao-cao-theo-nguoi-tiep-nhan"
              trong={t("report.noOneReceived")}
              cot={[
                { k: "ten", l: t("report.byReceiverCol.receiver"), t: "text", m: "title", v: (r) => r.ten || r.email, r: (r) => <b>{r.ten || r.email}</b> },
                { k: "cc", l: t("report.byReceiverCol.composition"), r: (r) => <div style={{ minWidth: 160 }}><InlineStackedBar parts={tnParts(r, t)} max={maxTn} /></div> },
                { k: "tu_mo", l: t("report.byReceiverCol.tuMo"), t: "num", al: "r", m: "meta", r: (r) => <DrillNum onClick={onDrillTn(r.email, r.ten || r.email)("tu_mo", r.tu_mo)}><So v={r.tu_mo} /></DrillNum> },
                { k: "tu_nguon_khac", l: t("report.byReceiverCol.nguonKhac"), t: "num", al: "r", m: "meta", r: (r) => <DrillNum onClick={onDrillTn(r.email, r.ten || r.email)("nguon_khac", r.tu_nguon_khac)}><So v={r.tu_nguon_khac} /></DrillNum> },
                { k: "ton_cu", l: t("report.byReceiverCol.tonCu"), t: "num", al: "r", m: "meta", r: (r) => <DrillNum onClick={onDrillTn(r.email, r.ten || r.email)("ton_cu", r.ton_cu)}><So v={r.ton_cu} /></DrillNum> },
                { k: "tong_tiep_nhan", l: t("report.byReceiverCol.totalReceived"), t: "num", al: "r", m: "amt", r: (r) => <b><DrillNum onClick={onDrillTn(r.email, r.ten || r.email)("", r.tong_tiep_nhan)}>{r.tong_tiep_nhan}</DrillNum></b> },
                { k: "ty_le", l: t("report.byReceiverCol.receiveRate"), t: "num", al: "r", r: (r) => <TyLePill v={r.ty_le} /> },
                { k: "tb_gio_tiep_nhan", l: t("report.byReceiverCol.avgHourReceive"), t: "num", al: "r", r: (r) => fmtGio(r.tb_gio_tiep_nhan, t) },
              ]}
              chanCot={() => {
                const v = nguoiTn.tong; const d = onDrillTn(null, t("report.wholeSystem"));
                return {
                  tu_mo: <DrillNum onClick={d("tu_mo", v.tu_mo)}>{v.tu_mo}</DrillNum>,
                  tu_nguon_khac: <DrillNum onClick={d("nguon_khac", v.tu_nguon_khac)}>{v.tu_nguon_khac}</DrillNum>,
                  ton_cu: <DrillNum onClick={d("ton_cu", v.ton_cu)}>{v.ton_cu}</DrillNum>,
                  tong_tiep_nhan: <b><DrillNum onClick={d("", v.tong_tiep_nhan)}>{v.tong_tiep_nhan}</DrillNum></b>,
                  ty_le: <TyLePill v={v.ty_le} />,
                  tb_gio_tiep_nhan: fmtGio(v.tb_gio_tiep_nhan, t),
                };
              }}
            />
          </>
        )}
      </Card>
      </>
      )}

      {/* ============ TAB: TOC DO XU LY ============ */}
      {tab === "toc-do" && (
      <>
      <Card title={<CardTitle icon="tocDo">{t("report.cardTitle.speed")}</CardTitle>}>
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <PillGroup value={tdKy} options={KY_OPTIONS as { value: "ngay" | "tuan" | "thang"; label: string }[]} onChange={setTdKy} />
          <FilterSelect className={selCls} value={tdPhanLoai} onChange={(v) => { setTdPhanLoai(v); setMoNhom(new Set()); }}
            allLabel={t("report.phanLoai.none")} options={PHAN_LOAI_OPTIONS} />
          <div className="grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto">
            <label className="flex min-w-0 items-center gap-1 text-sm text-ink-soft lg:text-xs">
              {t("list.from")} <input type="date" className={`${selCls} min-w-0 flex-1`} value={tdTu} max={tdDen} onChange={(e) => setTdTu(e.target.value)} />
            </label>
            <label className="flex min-w-0 items-center gap-1 text-sm text-ink-soft lg:text-xs">
              {t("list.to")} <input type="date" className={`${selCls} min-w-0 flex-1`} value={tdDen} min={tdTu} onChange={(e) => setTdDen(e.target.value)} />
            </label>
          </div>
        </div>
        <p className="mb-3 text-xs text-ink-soft">
          {t("report.speedDesc", { bold: t("report.openCase"), bold2: t("report.dayMilestone") })}
          {td && (td.tu_ngay !== tdTu || td.den_ngay !== tdDen) && (
            <>{t("report.rangeLimited", { from: dmy(td.tu_ngay), to: dmy(td.den_ngay) })}</>
          )}
        </p>
        {tocDoQuery.isLoading && <p className="py-4 text-center text-sm text-ink-soft">{t("common.loading")}</p>}
        {td && (
          <>
            <div className="mb-4 grid grid-cols-2 gap-2.5 xl:grid-cols-4 xl:gap-3">
              {TOC_DO_MOC_COLS.map((c, i) => (
                <div key={c.key} className="relative overflow-hidden rounded-xl bg-surface p-3 shadow-card" title={c.hint}>
                  <span className="absolute inset-x-0 top-0 h-1" style={{ background: SERIES[i] }} />
                  <p className="flex items-center gap-1.5 text-xs font-semibold text-ink-body">
                    <i className="h-2.5 w-2.5 rounded-full" style={{ background: SERIES[i] }} />
                    {t("report.avgTo", { label: c.label.charAt(0).toLowerCase() + c.label.slice(1) })}
                  </p>
                  <p className="mt-1 text-xl font-extrabold leading-none text-ink sm:text-2xl">{fmtGio(td.tong[c.key].tb_gio, t)}</p>
                  <p className="mt-1 text-[11px] text-ink-soft">
                    <DrillNum onClick={td.tong[c.key].sl > 0 ? () => drillTocDo(c.key, [td.tu_ngay, td.den_ngay], t("report.wholeRange")) : undefined}>
                      {t("report.wholeRangeCases", { n: td.tong[c.key].sl })}
                    </DrillNum>
                  </p>
                  {tdRowsTang.length > 1 && (
                    <div className="mt-2">
                      <LineChart
                        compact
                        height={52}
                        labels={tdRowsTang.map((r) => r.ky)}
                        tipLabels={tdRowsTang.map((r) => kyLabel(td.ky, r.ky, t))}
                        fmt={(v) => fmtGio(v, t)}
                        series={[{ key: c.key, label: t("report.avgCol", { label: c.label }), color: SERIES[i], area: true, values: tdRowsTang.map((r) => (r[c.key].sl > 0 ? r[c.key].tb_gio : null)) }]}
                      />
                    </div>
                  )}
                </div>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setMoBangTocDo((v) => !v)}
              className="btn md:hidden" style={{ width: "100%", marginBottom: 8 }}
            >
              {moBangTocDo ? t("report.hideDetailTable") : t("report.showDetailTable")}
            </button>
            <div className={`${moBangTocDo ? "block" : "hidden"} tw keep md:block`}>
              <table className="tbl" style={{ minWidth: 720 }}>
                <thead>
                  <tr className="border-b bg-surface-2 text-left font-semibold text-ink-soft">
                    <th className="sticky left-0 whitespace-nowrap bg-surface-2 px-2 py-2">{t("report.periodCol")}</th>
                    {TOC_DO_MOC_COLS.map((c, i) => (
                      <th key={c.key} className="whitespace-nowrap px-2 py-2" title={c.hint}>
                        <span className="inline-flex items-center gap-1.5"><i className="h-2 w-2 rounded-full" style={{ background: SERIES[i] }} />{t("report.avgCol", { label: c.label })}</span>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  <tr className="border-b bg-accent-soft">
                    <td className="sticky left-0 whitespace-nowrap bg-accent-soft px-2 py-2 font-bold text-ink">{t("report.wholeRange")}</td>
                    <TocDoCells v={td.tong} bold onCell={(m) => drillTocDo(m, [td.tu_ngay, td.den_ngay], t("report.wholeRange"))} />
                  </tr>
                  {td.rows.length === 0 && (
                    <tr><td colSpan={5} className="px-2 py-6 text-center text-ink-soft">{t("common.noData")}</td></tr>
                  )}
                  {td.rows.map((r) => {
                    const mo = moNhom.has(r.ky);
                    const coNhom = r.nhom.length > 0;
                    return (
                      <Fragment key={r.ky}>
                        <tr className="border-b text-ink-body hover:bg-accent-soft/50">
                          <td className="sticky left-0 whitespace-nowrap bg-surface px-2 py-2 font-semibold text-ink">
                            {coNhom ? (
                              <button type="button" onClick={() => toggleNhom(r.ky)} className="flex items-center gap-1 hover:text-accent">
                                <span className="inline-block w-3 text-ink-soft">{mo ? "▾" : "▸"}</span>
                                {kyLabel(td.ky, r.ky, t)}
                                <span className="text-xs font-normal text-ink-faint">({r.nhom.length})</span>
                              </button>
                            ) : (
                              kyLabel(td.ky, r.ky, t)
                            )}
                          </td>
                          <TocDoCells v={r} onCell={(m) => drillTocDo(m, kyRange(r.ky), kyLabel(td.ky, r.ky, t))} />
                        </tr>
                        {mo && r.nhom.map((g) => (
                          <tr key={`${r.ky}-${g.key}`} className="border-b bg-surface-2/60 text-ink-body">
                            <td className="sticky left-0 whitespace-nowrap bg-surface-2 py-2 pl-7 pr-2 text-ink-soft">
                              {td.phan_loai === "nguon" ? nguonLabel(g.key) : g.nhan}
                            </td>
                            <TocDoCells v={g} onCell={(m) => drillTocDo(m, kyRange(r.ky), `${kyLabel(td.ky, r.ky, t)} · ${td.phan_loai === "nguon" ? nguonLabel(g.key) : g.nhan}`, g.key)} />
                          </tr>
                        ))}
                      </Fragment>
                    );
                  })}
                </tbody>
              </table>
            </div>
            {tdPhanLoai && td.rows.some((r) => r.nhom.length > 0) && (
              <p className="mt-2 text-xs text-ink-soft">{t("report.clickPeriodDetail")}</p>
            )}
          </>
        )}
      </Card>
      </>
      )}

      {/* An popup danh sach khi dang mo chi tiet (2 modal cung bay focus/Esc se tranh nhau), dong chi
          tiet -> popup danh sach hien lai dung trang/bien the dang xem (state giu o day). */}
      {drill && (
        <BaoCaoDrillModal state={drill} open={!detailId} onChange={setDrill} onClose={() => setDrill(null)} onOpenDetail={setDetailId} />
      )}

      
    </div>
    </>
  );
}
