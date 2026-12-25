import { useEffect, useMemo, useState, type ChangeEvent, type FormEvent, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, ApiError } from "../api/client";
import type { AppUser, DanhGia3, KhieuNai, KhieuNaiDinhKem, LichSu, TienTrinh } from "../api/types";
import { fmtVN, translateDanhGia } from "../lib/formatVN";
import { LoiIcons } from "../lib/loiIcons";
import { mucDoTone, sortMucDoOptions } from "../lib/severity";
import { useCreateSettingsOption, useSettingsOptions } from "../api/useSettingsOptions";
import { Btn } from "../components/ui/Btn";
import { Modal } from "../components/ui/Modal";
import { Field, Input, Textarea } from "../components/ui/Input";
import { Select } from "../components/ui/Select";
import { Combobox } from "../components/ui/Combobox";
import { StatusBadge, STATUS_LABEL } from "../components/ui/Badge";
import { useToast } from "../components/ui/Toast";
import { Timeline, type TimelineEvent } from "../components/ui/Timeline";
import { TamTruot, useThanhTren } from "../gd/ThanhTren";
import { ThanhViec, type ViecPhu } from "../components/ThanhViec";
import { NGUON_OPTIONS, NGUON_LABEL } from "./KhieuNaiForm";
import { CRM_SAI_SAU_GIO, chuanHoaIdCrm, laChoCrmMoi, laIdCrmSai } from "../lib/crm";
import {
  DINH_KEM_ERROR_MESSAGES, DINH_KEM_MAX_ANH, DINH_KEM_MAX_VIDEO, VIDEO_MAX_BYTES, VIDEO_MAX_DURATION_S,
  compressImage, driveViewUrl, readVideoDuration,
} from "../lib/dinhKem";

interface RelatedItem {
  id: string;
  ngay_tiep_nhan: string;
  trang_thai: string;
  ten_khach: string | null;
  van_de_dau_vao: string | null;
  nhom_van_de: string | null;
  id_crm_karofi: string | null;
  id_lada: string | null;
  id_lada_phat_sinh: string | null;
}

interface DetailResponse {
  khieuNai: KhieuNai;
  tienTrinh: TienTrinh[];
  lichSu: LichSu[];
  dinhKem: KhieuNaiDinhKem[];
  giaiTrinhDeadline: { overdue: boolean; deadline: string } | null;
  qlMoLai?: boolean; // TDH-048: QL con mo lai duoc ca do may chot
  related: RelatedItem[];
}

type TFn = (k: string, o?: Record<string, unknown>) => string;

function getDanhGiaOptions(t: TFn) {
  return [
    { value: "Chua danh gia", label: t("detail.danhGia.chuaDanhGia") },
    { value: "Khong", label: t("detail.danhGia.khong") },
    { value: "Co", label: t("detail.danhGia.co") },
  ];
}

function getCamCoOptions(t: TFn) {
  return [
    { value: "Khong co", label: t("detail.camCoOptions.khongCo") },
    { value: "Co vang", label: t("detail.camCoOptions.coVang") },
    { value: "Co do", label: t("detail.camCoOptions.coDo") },
  ];
}

function getKetQuaDoiMayOptions(t: TFn) {
  return [
    { value: "Khong co", label: t("detail.doiMay.options.khongCo") },
    { value: "Dang xu ly", label: t("detail.doiMay.options.dangXuLy") },
    { value: "Doi thanh cong", label: t("detail.doiMay.options.doiThanhCong") },
    { value: "Huy bo", label: t("detail.doiMay.options.huyBo") },
    { value: "Doi khong thanh cong", label: t("detail.doiMay.options.doiKhongThanhCong") },
  ];
}

function getLyDoHuyOptions(t: TFn) {
  return [
    t("detail.action.lyDoHuyOptions.trungLap"),
    t("detail.action.lyDoHuyOptions.khachRut"),
    t("detail.action.lyDoHuyOptions.nhapNham"),
    t("detail.action.lyDoHuyOptions.khongLienHe"),
    t("detail.action.lyDoHuyOptions.khongThuocPhamVi"),
    t("detail.action.lyDoHuyOptions.khac"),
  ];
}

// Dịch giá trị mã hoá sang nhãn hiển thị (dùng cho cả chế độ đọc). Hai nhóm có value trùng
// ("Khong co") nên phải tra riêng theo từng nhóm.
function labelFrom(opts: { value: string; label: string }[], v: string | null | undefined): string | null {
  if (v == null || v === "") return null;
  return opts.find((o) => o.value === v)?.label ?? v;
}
const camCoLabel = (t: TFn, v: string | null | undefined) => labelFrom(getCamCoOptions(t), v);
const ketQuaDoiMayLabel = (t: TFn, v: string | null | undefined) => labelFrom(getKetQuaDoiMayOptions(t), v);

const isKtvLikeRole = (v: string | null) => v === "NV Sale" || v === "Tổng đài viên";

function getCrmWarningMessages(t: TFn): Record<string, string> {
  return {
    DVBH_NOT_FOUND: t("detail.crm.warning.DVBH_NOT_FOUND"),
    DVBH_LOOKUP_FAILED: t("detail.crm.warning.DVBH_LOOKUP_FAILED"),
    CASE_CLOSED: t("detail.crm.warning.CASE_CLOSED"),
    RESYNC_TOO_SOON: t("detail.crm.warning.RESYNC_TOO_SOON"),
    CHUA_TIEP_NHAN: t("detail.crm.warning.CHUA_TIEP_NHAN"),
  };
}

// yyyy-mm-dd hh:mm:ss (naive, gio VN) -> epoch ms, dung tinh khoang cach giua 2 moc cho Timeline.
function parseVnNaive(s: string | null | undefined): number {
  if (!s) return 0;
  return new Date(s.replace(" ", "T") + "Z").getTime();
}

interface DvbhGiaiTrinhRow { ly_do_cham: string; noi_dung: string | null; ngay_giai_trinh: string; nguoi_giai_trinh?: string; }

function parseGiaiTrinhDvbh(json: string | null): DvbhGiaiTrinhRow[] {
  if (!json) return [];
  try {
    const arr = JSON.parse(json);
    return Array.isArray(arr) ? arr : [];
  } catch {
    return [];
  }
}

function giaiTrinhDvbhEvents(t: TFn, kn: KhieuNai): TimelineEvent[] {
  return parseGiaiTrinhDvbh(kn.giai_trinh_dvbh_json).map((g, i) => ({
    key: `gt-${i}`,
    tone: "teal",
    badge: t("detail.crmModal.gtTonBadge"),
    time: fmtVN.dateTime(g.ngay_giai_trinh),
    sortMs: parseVnNaive(g.ngay_giai_trinh),
    actor: g.nguoi_giai_trinh ?? null,
    summary: g.noi_dung ? `${g.ly_do_cham}: ${g.noi_dung}` : g.ly_do_cham,
  }));
}

function ReadField({ label, value }: { label: string; value: string | number | null | undefined }) {
  const empty = value === null || value === undefined || value === "";
  // v1.091: hang danh sach kieu iOS (nhan trai xam - gia tri phai dam), thay o "NHAN HOA / gia tri" cu
  return (
    <div className="rf">
      <span className="rf-l">{label}</span>
      <span className={`rf-v${empty ? " trong" : ""}`}>{empty ? "—" : value}</span>
    </div>
  );
}

function dongCaChecklist(t: TFn, kn: KhieuNai) {
  return [
    { label: t("detail.checklist.loiNsx"), ok: kn.loi_nha_san_xuat !== "Chua danh gia" },
    { label: t("detail.checklist.loiLapDat"), ok: kn.loi_lap_dat !== "Chua danh gia" },
    { label: t("detail.checklist.loiThaiDoKtv"), ok: kn.loi_thai_do_ktv !== "Chua danh gia" },
    { label: t("detail.checklist.loiQuyTrinhNskx"), ok: kn.loi_quy_trinh_nskx !== "Chua danh gia" },
    { label: t("detail.checklist.ketLuan"), ok: kn.ket_luan_khieu_nai !== "Chua danh gia" && kn.ket_luan_khieu_nai !== null },
    { label: t("taoNhanh.checklistPhanLoai"), ok: !choPhanLoai(kn) },
  ];
}

// Ca tao nhanh con "Cho danh gia" o Nhom van de / Van de dau vao (khop choPhanLoai backend).
const CHO_DANH_GIA = "Chờ đánh giá";
const choPhanLoai = (kn: KhieuNai) => kn.nhom_van_de === CHO_DANH_GIA || kn.van_de_dau_vao === CHO_DANH_GIA;

// Canh bao ma phieu (ca tao nhanh): hien lien tuc toi khi dong bo lai thanh cong (ma_phieu_tra_cuu = OK).
function MaPhieuBanner({ kn, canSync, onSaved }: { kn: KhieuNai; canSync: boolean; onSaved: () => void }) {
  const { t } = useTranslation();
  const { showToast } = useToast();
  const [ma, setMa] = useState(kn.ma_phieu ?? "");
  useEffect(() => setMa(kn.ma_phieu ?? ""), [kn.ma_phieu]);
  const sync = useMutation({
    mutationFn: () => api.post<{ ok: boolean; warning?: string }>(`/khieu-nai/${kn.id}/dong-bo-ma-phieu`, { ma_phieu: ma }),
    onSuccess: (r) => {
      if (r.ok) showToast(t("taoNhanh.dongBoOk"), "success");
      else showToast(t(`taoNhanh.canhBao.${r.warning ?? "MA_PHIEU_LOI"}`), "error");
      onSaved();
    },
    onError: (err) => showToast(t("taoNhanh.dongBoLoi", { code: err instanceof ApiError ? err.code : "ERROR" }), "error"),
  });
  const lyDo = { SAI: "MA_PHIEU_KHONG_CO", CHO: "MA_PHIEU_CHUA_LEN_LADA", LOI: "MA_PHIEU_LOI" }[kn.ma_phieu_tra_cuu ?? ""] ?? "MA_PHIEU_LOI";
  return (
    <div className="bn red">
      <span><b>⚠ {t("taoNhanh.bannerMaPhieu", { ma: kn.ma_phieu ?? "" })}</b> {t(`taoNhanh.canhBao.${lyDo}`)}</span>
      {canSync && (
        <>
          <span className="sp" />
          <input className="inp inp-sm" style={{ width: 130 }} value={ma} onChange={(e) => setMa(e.target.value.replace(/\s+/g, "").toUpperCase())} />
          <button type="button" disabled={!ma || sync.isPending} onClick={() => sync.mutate()}>
            {sync.isPending ? t("detail.crm.dangDongBo") : t("taoNhanh.dongBoLai")}
          </button>
        </>
      )}
    </div>
  );
}

type EditKey = "khach" | "log" | "crm" | "doimay" | "loi" | "ql";
type RightTabKey = "tien-trinh" | "crm" | "doi-may" | "ket-luan";

const CHUA_DG = "Chua danh gia";
const MUC_DG = (kn: KhieuNai) => [kn.loi_nha_san_xuat, kn.loi_lap_dat, kn.loi_thai_do_ktv, kn.loi_quy_trinh_nskx, kn.ket_luan_khieu_nai ?? CHUA_DG];
const duDanhGia = (kn: KhieuNai) => MUC_DG(kn).every((v) => v && v !== CHUA_DG);
const soDaDanhGia = (kn: KhieuNai) => MUC_DG(kn).filter((v) => v && v !== CHUA_DG).length;
/** "dd/mm hh:mm" (bo nam) cho dai moc / danh sach gon */
const ngayGon = (s: string | null | undefined) => (s ? fmtVN.dateTime(s).replace(/\/\d{4}/, "") : "");
const tenNgan = (s: string) => (s.includes("@") ? s.split("@")[0] : s.trim().split(/\s+/).pop() ?? s);

/** v1.091: moc cua luong (C1..C6) ma 1 su kien thuoc ve -> bam moc tren dai luong = loc Tien trinh & lich su */
function mocCuaLichSu(l: LichSu): number {
  switch (l.hanh_dong) {
    case "tao_moi": return 1;
    case "tiep_nhan": case "phu_trach": return 2;
    case "danh_gia_loi": return 4;
    case "danh_gia_ql": case "mo_lai": case "huy": return 6;
    case "chuyen_trang_thai": return l.gia_tri_moi === "Cho chot ket thuc" ? 5 : l.gia_tri_moi === "Da ket thuc" ? 6 : 3;
    default: return 3;
  }
}

/**
 * v1.091 GIAO DIEN APPLE - MAN CHI TIET = TRANG TRONG COT 3 (giong demo da duyet, khong con popup 95%):
 * thanh tren (‹ quay lai · ma ca · ‹ › chuyen ca) · bang canh bao .bn · the dau (ma, trang thai, muc do, phu trach Nhan/Go,
 * "▾ Xem chi tiet") + dai luong C1..C6 (ngay, nguoi, nhan Han GT / so loi; bam moc = loc tien trinh) · 2 cot .dtl:
 * trai "Thong tin dau vao" (.box nhan trai - gia tri phai), phai 4 tab .seg · ThanhViec ghim day theo BUOC hien tai.
 * Moi quyen / API / dieu kien giu nguyen nhu ban popup cu.
 */
// "HH:MM dd/mm" - thanh viec day tren dien thoai chi du cho vai chu.
const gioNgan = (s: string) => `${s.slice(11, 16)} ${s.slice(8, 10)}/${s.slice(5, 7)}`;

export function KhieuNaiDetail({
  id,
  user,
  onClose,
  onChanged,
  onNavigate,
  dsId,
}: {
  id: string;
  user: AppUser;
  onClose: () => void;
  onChanged: () => void;
  onNavigate?: (id: string) => void;
  /** danh sach ma ca dang xem (theo thu tu bang) -> ‹ › chuyen ca truoc / sau */
  dsId?: string[];
}) {
  const { t } = useTranslation();
  const qc = useQueryClient();
  const { showToast } = useToast();
  const nameOf = useNameMap();
  const [editing, setEditing] = useState<EditKey | null>(null);
  const [rightTab, setRightTab] = useState<RightTabKey>("tien-trinh");
  const [xemCt, setXemCt] = useState(false);
  const [locMoc, setLocMoc] = useState<number | null>(null);
  const [tam, setTam] = useState<null | "co" | "molai">(null);
  useEffect(() => { setLocMoc(null); setXemCt(false); setEditing(null); setTam(null); }, [id]);

  const detail = useQuery({
    queryKey: ["khieu-nai", id],
    queryFn: () => api.get<DetailResponse>(`/khieu-nai/${id}`),
  });

  const invalidate = () => {
    qc.invalidateQueries({ queryKey: ["khieu-nai", id] });
    onChanged();
  };
  const savedAndClose = () => {
    invalidate();
    setEditing(null);
  };
  const baoLoi = (m: string) => showToast(m, "error");

  const kn0 = detail.data?.khieuNai;
  const viTri = dsId ? dsId.indexOf(id) : -1;
  const sang = (d: number) => {
    const j = viTri + d;
    if (!dsId || !onNavigate || viTri < 0 || j < 0 || j >= dsId.length) { showToast(t("gd.ct.hetDs"), "info"); return; }
    onNavigate(dsId[j]);
  };
  const coSang = !!dsId && dsId.length > 1 && !!onNavigate;
  useThanhTren({
    tieuDe: kn0?.id ?? id,
    phu: kn0 ? [kn0.ten_khach, STATUS_LABEL[kn0.trang_thai] ?? kn0.trang_thai].filter(Boolean).join(" · ") : undefined,
    back: onClose,
    truoc: coSang ? (
      <span style={{ display: "flex", gap: 2 }}>
        <button className="icb" title={t("gd.ct.caTruoc")} onClick={() => sang(-1)}>‹</button>
        <button className="icb" title={t("gd.ct.caSau")} onClick={() => sang(1)}>›</button>
      </span>
    ) : undefined,
  }, [id, kn0?.id, kn0?.ten_khach, kn0?.trang_thai, viTri, coSang]);

  const hd = useHanhDong(kn0, user, invalidate, baoLoi);
  const tiepNhan = useMutation({
    mutationFn: () => api.post<{ khieuNai: KhieuNai }>(`/khieu-nai/${id}/tiep-nhan`),
    onSuccess: () => { showToast(t("gd.ct.daTiepNhan"), "success"); invalidate(); },
    onError: (e) => baoLoi(e instanceof ApiError ? t("detail.tiepNhan.failedCode", { code: e.code }) : t("detail.tiepNhan.failedDefault")),
  });

  if (detail.isLoading) return <div className="gd-p"><div className="card"><div className="empty">{t("detail.loading")}</div></div></div>;
  if (detail.isError || !detail.data) return <div className="gd-p"><div className="card"><div className="empty" style={{ color: "var(--coral-600)" }}>{t("detail.loadError")}</div></div></div>;

  const kn = detail.data.khieuNai;
  const tienTrinh = detail.data.tienTrinh;
  const lichSu = detail.data.lichSu ?? [];
  const dinhKem = detail.data.dinhKem ?? [];
  const related = detail.data.related ?? [];
  const overdue = detail.data.giaiTrinhDeadline?.overdue ?? false;
  const giaiTrinhDeadline = detail.data.giaiTrinhDeadline?.deadline;

  const isClosed = kn.trang_thai === "Da ket thuc";
  const isHuy = kn.trang_thai === "Huy";
  const chuaTiepNhan = kn.trang_thai === "Cho tiep nhan";
  // TN CSKH/QL duoc mo rong full quyen nhu CSKH tu 2026-09 (danh gia + dong ca + tiep nhan) - xem
  // backend/src/routes/khieuNai.ts (PATCH /:id allowed-fields, POST /:id/tiep-nhan requireRole).
  const isCskh =
    ["CSKH", "TN CSKH", "QL", "Admin"].includes(user.vai_tro ?? "") && !isClosed && !overdue && !chuaTiepNhan;
  const isQl = (user.vai_tro === "QL" || user.vai_tro === "Admin") && !isClosed && !overdue && !chuaTiepNhan;
  // Sua thong tin don goc KHONG bi khoa "qua han giai trinh" (xem backend PATCH /:id, touchesEvaluation).
  const canEditThongTin =
    ["CSKH", "TN CSKH", "QL", "Admin"].includes(user.vai_tro ?? "") && !isClosed && !chuaTiepNhan;
  const canDanhGia4Loi = isCskh;
  const canXuLyDoiMay = canDanhGia4Loi;
  const canThemTienTrinh = ["CSKH", "TN CSKH", "QL", "Admin"].includes(user.vai_tro ?? "") && !isClosed && !chuaTiepNhan;
  // NV Sale/Tong dai vien xem duoc ca nguoi khac (quyen "Xem tat ca ca") nhung CHI XEM.
  const laCaNguoiKhacChiXem = isKtvLikeRole(user.vai_tro) && kn.nguoi_tao !== user.email;
  const canPhuTrach =
    ["CSKH", "NV Sale", "Tổng đài viên", "TN CSKH", "QL", "Admin"].includes(user.vai_tro ?? "") && !isClosed && !chuaTiepNhan && !laCaNguoiKhacChiXem;
  const canTiepNhan = ["CSKH", "TN CSKH", "QL", "Admin"].includes(user.vai_tro ?? "") && chuaTiepNhan;
  const canDinhKem = (kn.nguoi_tao === user.email || ["CSKH", "TN CSKH", "QL", "Admin"].includes(user.vai_tro ?? "")) && !isHuy && !isClosed;

  const copyId = () => {
    navigator.clipboard?.writeText(kn.id).then(
      () => showToast(t("detail.header.copiedToast", { id: kn.id }), "success"),
      () => showToast(t("detail.header.copyFailedToast"), "error"),
    );
  };

  const checklist = dongCaChecklist(t, kn);
  const dongCaBlocked =
    (user.vai_tro === "TN CSKH" || user.vai_tro === "Admin") && kn.trang_thai === "Dang xu ly" && !checklist.every((c) => c.ok);
  const giaiTrinhDvbhCount = giaiTrinhDvbhEvents(t, kn).length;
  const tabCounts: Record<RightTabKey, number> = {
    "tien-trinh": tienTrinh.length + lichSu.length,
    crm: [kn.ngay_tiep_nhan_crm, kn.ket_qua_crm, kn.thong_tin_xu_ly_crm, kn.ngay_ktv_hoan_thanh].filter(Boolean).length + giaiTrinhDvbhCount,
    "doi-may": [
      kn.bo_phan_ban_giao, kn.ma_duyet_doi_linh_kien, kn.id_lada_phat_sinh,
      kn.ngay_ghi_nhan_doi_may, kn.ket_qua_doi_may,
      kn.cam_co && kn.cam_co !== "Khong co" ? kn.cam_co : null,
    ].filter(Boolean).length,
    "ket-luan": soDaDanhGia(kn) + (kn.danh_gia_ql ? 1 : 0),
  };
  const rightTabs: { key: RightTabKey; label: string }[] = [
    { key: "tien-trinh", label: t("detail.zone.tienTrinhLichSu") },
    { key: "crm", label: t("detail.zone.dongBoCrm") },
    { key: "doi-may", label: t("detail.zone.thongTinKhac") },
    { key: "ket-luan", label: t("detail.zone.ketLuanDanhGia") },
  ];

  const ketLuanDone = kn.ket_luan_khieu_nai && kn.ket_luan_khieu_nai !== CHUA_DG;
  const ketQua = isHuy
    ? kn.ly_do_huy ? t("detail.header.ketQuaHuyWithReason", { reason: kn.ly_do_huy }) : t("detail.header.ketQuaHuyNoReason")
    : kn.ket_qua_crm
      ? kn.ket_qua_crm
      : ketLuanDone
        ? t("detail.header.ketQuaKetLuan", { value: translateDanhGia(kn.ket_luan_khieu_nai) })
        : t("detail.header.ketQuaChuaCo");
  const tocDo = fmtVN.gioXuLy(kn.ngay_tiep_nhan, isClosed ? kn.ngay_ket_thuc : null);
  const suKien = dungSuKien(t, nameOf, tienTrinh, lichSu);

  // ---------- bang canh bao (.bn) - thay icon ⚠ thu gon cu: hien thang nhu demo ----------
  const bns: ReactNode[] = [];
  if (kn.cam_co === "Co do" || kn.cam_co === "Co vang")
    bns.push(<div key="co" className={`bn${kn.cam_co === "Co do" ? " red" : ""}`}><b>⚑ {kn.cam_co === "Co do" ? t("detail.flag.coDo") : t("detail.flag.coVang")}</b><span>{t("gd.ct.coMoTa")}</span></div>);
  if (chuaTiepNhan)
    bns.push(
      <div key="tn" className="bn">
        <span><b>{t("detail.warnings.choTiepNhanBold")}</b>{t("detail.warnings.choTiepNhanPost")}{!canTiepNhan && <i>{t("detail.warnings.dangChoTiepNhan")}</i>}</span>
      </div>,
    );
  if (overdue && !isClosed)
    bns.push(
      <div key="qh" className="bn red">
        <span>
          <b>{t("detail.warnings.quaHanBold")}</b>
          {giaiTrinhDeadline && <span>{t("detail.warnings.quaHanMoc", { date: fmtVN.dateTime(giaiTrinhDeadline) })}</span>}{t("detail.warnings.quaHanPre")}
          <b>{t("detail.warnings.quaHanGhiChuBold")}</b>{t("detail.warnings.quaHanMid1")}
          <b>{t("detail.warnings.quaHanNoiDungBold")}</b>{t("detail.warnings.quaHanMid2")}<b>{t("detail.warnings.quaHanLyDoBold")}</b>{t("detail.warnings.quaHanPost")}
        </span>
      </div>,
    );
  if (dongCaBlocked)
    bns.push(
      <div key="dk" className="bn">
        <span>
          <b>{t("detail.warnings.chuaDuDieuKienBold")}</b>{" "}
          {checklist.map((c) => (
            <span key={c.label} style={{ marginRight: 10, display: "inline-block", fontWeight: c.ok ? 400 : 600, color: c.ok ? "var(--teal-600)" : undefined }}>
              {c.ok ? "✓" : "✗"} {c.label}
            </span>
          ))}
        </span>
      </div>,
    );
  if (kn.ma_phieu && kn.ma_phieu_tra_cuu !== "OK" && !isHuy && !isClosed)
    bns.push(<MaPhieuBanner key="mp" kn={kn} canSync={!laCaNguoiKhacChiXem} onSaved={invalidate} />);
  if (choPhanLoai(kn) && !isHuy && !isClosed)
    bns.push(
      <div key="pl" className="bn tim">
        <span><b>⚠ {t("taoNhanh.bannerChoDanhGia")}</b></span><span className="sp" />
        {canEditThongTin && <button type="button" onClick={() => setEditing("khach")}>{t("taoNhanh.phanLoaiNgay")}</button>}
      </div>,
    );
  if (isClosed) bns.push(<div key="kt" className="bn xam">{t("detail.warnings.daKetThuc")}</div>);
  if (isHuy) bns.push(<div key="huy" className="bn xam"><span><b>{t("gd.ct.daHuy")}:</b> {kn.ly_do_huy ?? "—"}</span></div>);
  if (laCaNguoiKhacChiXem && !isClosed && !isHuy) bns.push(<div key="cx" className="bn xam">{t("gd.ct.chiXemCa")}</div>);

  // ---------- thanh viec ghim day: buoc hien tai + 1 nut chinh + thao tac phu ----------
  type Viec = ViecPhu & { k: string };
  const phu: Viec[] = [];
  if (canThemTienTrinh) phu.push({ k: "log", label: t("gd.ct.ghiChu"), onClick: () => setEditing("log") });
  if (canDanhGia4Loi) phu.push({ k: "loi", label: t("detail.actions.danhGiaLoi"), onClick: () => setEditing("loi") });
  if (isQl) phu.push({ k: "ql", label: t("detail.actions.danhGiaQl"), onClick: () => setEditing("ql") });
  if (hd.canXong) phu.push({ k: "xong", label: t("tuDongHoa.xuLyXong"), onClick: hd.moXong });
  if (hd.canDongCa) phu.push({ k: "dong", label: t("detail.action.dongCa"), onClick: hd.dongCa, title: !hd.dongCaReady ? t("detail.action.dongCaTitle") : undefined });
  if (hd.canChot) phu.push({ k: "chot", label: t("detail.action.chot"), onClick: hd.moChot, title: !hd.chotReady ? t("detail.action.chotTitle") : undefined });
  if (canXuLyDoiMay) phu.push({ k: "co", label: t("gd.ct.camCo"), onClick: () => setTam("co") });
  if (canEditThongTin) phu.push({ k: "khach", label: t("gd.ct.suaThongTin"), onClick: () => setEditing("khach") });
  if (canXuLyDoiMay) phu.push({ k: "doimay", label: t("detail.zone.thongTinKhac"), onClick: () => setEditing("doimay") });
  if (isCskh) phu.push({ k: "crm", label: t("detail.actions.suaIdCrm"), onClick: () => setEditing("crm") });
  if (hd.canHuy) phu.push({ k: "huy", label: t("detail.action.huyPhanAnh"), onClick: hd.moHuy, nguyHiem: true });
  if (coSang) phu.push({ k: "truoc", label: t("gd.ct.caTruoc"), onClick: () => sang(-1) }, { k: "sau", label: t("gd.ct.caSau"), onClick: () => sang(1) });

  const xemTab = (k: RightTabKey) => () => setRightTab(k);
  const gioCho = Math.max(0, Math.round((Date.now() - parseVnNaive(kn.ngay_tiep_nhan)) / 3_600_000));
  const vai = user.vai_tro ?? "";
  let buoc: { b: string; vai: string; msg: string; k: string; label: string; onClick: () => void };
  if (chuaTiepNhan)
    buoc = canTiepNhan
      ? { b: t("gd.ct.buoc.tiepNhan"), vai: "CSKH / TN CSKH / QL", msg: t("gd.ct.msg.tiepNhan", { h: gioCho }), k: "tn", label: t("gd.ct.nut.tiepNhan"), onClick: () => tiepNhan.mutate() }
      : { b: t("gd.ct.buoc.tiepNhan"), vai: "CSKH", msg: t("detail.warnings.dangChoTiepNhan"), k: "xem", label: t("gd.ct.nut.xemTienTrinh"), onClick: xemTab("tien-trinh") };
  else if (kn.trang_thai === "Dang xu ly") {
    if (overdue && canThemTienTrinh) buoc = { b: t("gd.ct.buoc.giaiTrinh"), vai: t("gd.ct.phuTrach"), msg: t("gd.ct.msg.giaiTrinh"), k: "log", label: t("gd.ct.nut.ghiChuGiaiTrinh"), onClick: () => setEditing("log") };
    else if (choPhanLoai(kn) && canEditThongTin) buoc = { b: t("gd.ct.buoc.phanLoai"), vai: "CSKH", msg: t("gd.ct.msg.phanLoai"), k: "khach", label: t("taoNhanh.phanLoaiNgay"), onClick: () => setEditing("khach") };
    else if (hd.canXong && vai !== "QL") buoc = { b: t("tuDongHoa.xuLyXong"), vai: "CSKH", msg: t("tuDongHoa.msgXong"), k: "xong", label: t("tuDongHoa.xuLyXong"), onClick: hd.moXong };
    else if (!duDanhGia(kn) && canDanhGia4Loi) buoc = { b: t("gd.ct.buoc.danhGia"), vai: "CSKH", msg: t("gd.ct.msg.danhGia", { n: soDaDanhGia(kn) }), k: "loi", label: t("detail.actions.danhGiaLoi"), onClick: () => setEditing("loi") };
    else if (duDanhGia(kn) && hd.canChot && vai !== "Admin") buoc = { b: t("gd.ct.buoc.chotThang"), vai: "QL", msg: t("gd.ct.msg.chotThang"), k: "chot", label: t("detail.action.chot"), onClick: hd.moChot };
    else if (duDanhGia(kn) && hd.canDongCa) buoc = { b: t("gd.ct.buoc.dongCa"), vai: "TN CSKH", msg: t("gd.ct.msg.dongCa"), k: "dong", label: t("detail.action.dongCa"), onClick: hd.dongCa };
    else if (duDanhGia(kn)) buoc = { b: t("gd.ct.buoc.choDongCa"), vai: "TN CSKH", msg: t("gd.ct.msg.choDongCa"), k: canThemTienTrinh ? "log" : "xem", label: canThemTienTrinh ? t("gd.ct.ghiChu") : t("gd.ct.nut.xemTienTrinh"), onClick: canThemTienTrinh ? () => setEditing("log") : xemTab("tien-trinh") };
    else buoc = { b: t("gd.ct.buoc.danhGia"), vai: "CSKH", msg: t("gd.ct.msg.danhGia", { n: soDaDanhGia(kn) }), k: "xem", label: t("gd.ct.nut.xemKetLuan"), onClick: xemTab("ket-luan") };
  } else if (kn.trang_thai === "Cho chot ket thuc")
    buoc = hd.canChot
      ? kn.danh_gia_ql
        ? { b: t("gd.ct.buoc.chot"), vai: "QL", msg: t("gd.ct.msg.sanSangChot", { v: kn.danh_gia_ql }), k: "chot", label: t("gd.ct.nut.chotKetThuc"), onClick: hd.moChot }
        : { b: t("gd.ct.buoc.chot"), vai: "QL", msg: kn.cho_may_chot ? t("tuDongHoa.mayChot", { d: gioNgan(kn.cho_may_chot) }) : t("gd.ct.msg.canDgQl"), k: "ql", label: t("detail.actions.danhGiaQl"), onClick: () => setEditing("ql") }
      : { b: t("gd.ct.buoc.choQl"), vai: "QL", msg: kn.cho_may_chot ? t("tuDongHoa.mayChot", { d: gioNgan(kn.cho_may_chot) }) : t("gd.ct.msg.choQl"), k: "xem", label: t("gd.ct.nut.xemKetLuan"), onClick: xemTab("ket-luan") };
  else if (isClosed)
    buoc = vai === "Admin" || detail.data.qlMoLai
      ? { b: t("gd.ct.buoc.daKetThuc"), vai: vai === "Admin" ? "Admin" : "QL", msg: detail.data.qlMoLai ? t("tuDongHoa.qlMoLai") : t("gd.ct.msg.daChot", { d: fmtVN.dateTime(kn.ngay_ket_thuc), ai: nameOf(kn.nguoi_ket_thuc) }), k: "molai", label: t("detail.moLai.button"), onClick: () => setTam("molai") }
      : { b: t("gd.ct.buoc.daKetThuc"), vai: t("gd.ct.xong"), msg: t("gd.ct.msg.daChot", { d: fmtVN.dateTime(kn.ngay_ket_thuc), ai: nameOf(kn.nguoi_ket_thuc) }), k: "xem", label: t("gd.ct.nut.xemKetLuan"), onClick: xemTab("ket-luan") };
  else buoc = { b: t("gd.ct.buoc.daHuy"), vai: t("gd.ct.xong"), msg: kn.ly_do_huy ?? "", k: "xem", label: t("gd.ct.nut.xemLichSu"), onClick: xemTab("tien-trinh") };

  const fhead = (tieuDe: string, nut?: ReactNode) => (
    <div className="fhead" style={{ marginBottom: 10 }}><b style={{ flex: 1, fontSize: 14.5 }}>{tieuDe}</b>{nut}</div>
  );

  return (
    <div className="gd-p trang">
      {bns.length > 0 && <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>{bns}</div>}

      {/* ===== THE DAU: ma · trang thai · muc do · phu trach · dai luong C1..C6 ===== */}
      <div className="card" style={{ padding: "16px 18px 12px" }}>
        <div className="fhead">
          <h3 style={{ margin: 0 }}><span className="mono">{kn.id}</span></h3>
          <button type="button" className="lnk" style={{ padding: "4px 6px" }} onClick={copyId} title={t("detail.header.copyIdTitle")}>⧉</button>
          <StatusBadge trangThai={kn.trang_thai} />
          <MucDoBadge v={kn.muc_do} />
          {(kn.cam_co === "Co do" || kn.cam_co === "Co vang") && <span className={`co ${kn.cam_co === "Co do" ? "do" : "vang"}`}>⚑</span>}
          <LoiIcons r={kn} size="md" />
          <div className="sp" />
          <span className="muted dt-only" style={{ fontSize: 12.5 }}>
            {t("detail.header.ketQuaLabel")}<b style={{ color: "var(--ink)" }}>{ketQua}</b> · {t("detail.header.tocDoLabel")}<b style={{ color: "var(--ink)" }}>{tocDo}</b>
          </span>
          <NguoiPhuTrachInline kn={kn} user={user} canEdit={canPhuTrach} onSaved={invalidate} nameOf={nameOf} />
          <button type="button" className="lnk" onClick={() => setXemCt((v) => !v)}>{xemCt ? t("gd.ct.thuGon") : t("gd.ct.xemChiTiet")}</button>
        </div>
        <LuongXuLy
          kn={kn} lichSu={lichSu} soGhiChu={tienTrinh.length} han={giaiTrinhDeadline} quaHan={overdue} nameOf={nameOf}
          loc={locMoc} onLoc={(i) => { setLocMoc(locMoc === i ? null : i); setRightTab("tien-trinh"); }}
        />
        <div className={`vdetail${xemCt ? " open" : ""}`}>
          <ul className="vlist">
            {[...suKien].reverse().map((e) => (
              <li key={e.key}><b>{e.badge}</b><span className="tnum">{e.time}</span><span style={{ gridColumn: "span 3", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{[e.actor, e.summary.replace(/\n/g, " · ")].filter(Boolean).join(" — ")}</span></li>
            ))}
          </ul>
        </div>
      </div>

      {/* ===== 2 COT: trai thong tin dau vao · phai 4 tab ===== */}
      <div className="dtl">
        <div className="card">
          <h3>{t("detail.zone.thongTinDauVao")}<span className="sp" />{canEditThongTin && <button type="button" className="btn sm" onClick={() => setEditing("khach")}>{t("detail.actions.sua")}</button>}</h3>
          <CustomerInfoSection kn={kn} editable={false} onSaved={invalidate} />
          <label className="fl" style={{ marginTop: 4 }}>{t("detail.zone.anhVideoCount", { n: dinhKem.length })}</label>
          <DinhKemSection khieuNaiId={id} items={dinhKem} canEdit={canDinhKem} onSaved={invalidate} />
          {related.length > 0 && <RelatedList items={related} onNavigate={onNavigate} />}
        </div>

        <div className="card">
          <div className="seg" style={{ display: "flex", overflowX: "auto", marginBottom: 14 }}>
            {rightTabs.map((tb) => (
              <button key={tb.key} type="button" className={rightTab === tb.key ? "on" : ""} style={{ flex: 1 }} onClick={() => setRightTab(tb.key)}>
                {tb.label} <span className="muted">{tabCounts[tb.key]}</span>
              </button>
            ))}
          </div>

          {rightTab === "tien-trinh" && (
            <>
              {fhead(t("detail.zone.tienTrinhLichSu"), <>
                {locMoc !== null && <button type="button" className="chip-x" onClick={() => setLocMoc(null)}>{t("gd.ct.locMoc", { m: `C${locMoc}` })} ×</button>}
                {canThemTienTrinh && <button type="button" className="btn sm pri" onClick={() => setEditing("log")}>{t("gd.ct.ghiChu")}</button>}
              </>)}
              <TienTrinhSection id={id} items={tienTrinh} lichSu={lichSu} canThem={false} onSaved={invalidate} loc={locMoc} />
            </>
          )}
          {rightTab === "crm" && (
            <>
              {fhead(t("detail.zone.dongBoCrm"), isCskh && <button type="button" className="btn sm" onClick={() => setEditing("crm")}>{t("detail.actions.suaIdCrm")}</button>)}
              <div className="dsd"><CrmSection kn={kn} user={user} onSaved={invalidate} forceEditable={false} /></div>
            </>
          )}
          {rightTab === "doi-may" && (
            <>
              {fhead(t("detail.zone.thongTinKhac"), canXuLyDoiMay && <button type="button" className="btn sm" onClick={() => setEditing("doimay")}>{t("detail.actions.sua")}</button>)}
              <div className="dsd"><DoiMaySection kn={kn} editable={false} onSaved={invalidate} /></div>
            </>
          )}
          {rightTab === "ket-luan" && (
            <>
              {fhead(t("detail.zone.nguyenNhanLoi"), canDanhGia4Loi && <button type="button" className="btn sm pri" onClick={() => setEditing("loi")}>{t("detail.actions.danhGiaLoi")}</button>)}
              <div className="dsd" style={{ marginBottom: 16 }}><TnCskhSection kn={kn} editable={false} onSaved={invalidate} /></div>
              {fhead(t("detail.zone.danhGiaQlDieuKien"), isQl && <button type="button" className="btn sm" onClick={() => setEditing("ql")}>{t("detail.actions.danhGiaQl")}</button>)}
              <div className="dsd"><QlSection kn={kn} editable={false} onSaved={invalidate} /></div>
            </>
          )}
        </div>
      </div>

      <ThanhViec
        buoc={buoc.b}
        vaiTro={buoc.vai}
        moTa={buoc.msg}
        chinh={{ label: <>{buoc.label} ›</>, onClick: buoc.onClick, tat: buoc.k === "tn" && tiepNhan.isPending }}
        phu={phu.filter((x) => x.k !== buoc.k)}
      />

      {/* ===== TAM TRUOT NHAP LIEU RIENG TUNG MUC ===== */}
      {editing === "khach" && (
        <EditDialog title={t("detail.editDialog.suaThongTinDauVao")} onClose={() => setEditing(null)}>
          <CustomerInfoSection kn={kn} editable onSaved={savedAndClose} />
        </EditDialog>
      )}
      {editing === "log" && (
        <EditDialog title={t("detail.editDialog.themGhiChuTienTrinh")} onClose={() => setEditing(null)}>
          <TienTrinhSection id={id} items={tienTrinh} lichSu={lichSu} canThem addOnly overdue={overdue} onSaved={savedAndClose} />
        </EditDialog>
      )}
      {editing === "crm" && (
        <EditDialog title={t("detail.editDialog.suaIdCrmKarofi")} onClose={() => setEditing(null)}>
          <CrmSection kn={kn} user={user} onSaved={savedAndClose} forceEditable />
        </EditDialog>
      )}
      {editing === "doimay" && (
        <EditDialog title={t("detail.editDialog.thongTinKhac")} onClose={() => setEditing(null)}>
          <DoiMaySection kn={kn} editable onSaved={savedAndClose} />
        </EditDialog>
      )}
      {editing === "loi" && (
        <EditDialog title={t("detail.editDialog.danhGiaNguyenNhanLoi")} onClose={() => setEditing(null)}>
          <TnCskhSection kn={kn} editable onSaved={savedAndClose} />
        </EditDialog>
      )}
      {editing === "ql" && (
        <EditDialog title={t("detail.editDialog.danhGiaQl")} onClose={() => setEditing(null)}>
          <QlSection kn={kn} editable onSaved={savedAndClose} />
        </EditDialog>
      )}
      {tam === "co" && <CamCoTam kn={kn} onClose={() => setTam(null)} onSaved={invalidate} />}
      {tam === "molai" && <MoLaiTam id={id} onClose={() => setTam(null)} onDone={() => { setTam(null); invalidate(); }} onError={baoLoi} />}
      {hd.dialogs}
    </div>
  );
}

/** Nhan muc do (.md cua demo: Nghiem trong tim · Gap do · Trung binh xanh la · Xoa diu xanh duong) */
function MucDoBadge({ v }: { v: string | null | undefined }) {
  if (!v) return null;
  return <span className={`md ${mucDoTone(v)}`}>{v}</span>;
}

/** Tam truot cam co (thay 3 nut vien cu tren tieu de) */
function CamCoTam({ kn, onClose, onSaved }: { kn: KhieuNai; onClose: () => void; onSaved: () => void }) {
  const { t } = useTranslation();
  const { showToast } = useToast();
  const m = useMutation({
    mutationFn: (v: string) => api.patch(`/khieu-nai/${kn.id}`, { cam_co: v }),
    onSuccess: (_d, v) => {
      showToast(v === "Khong co" ? t("detail.camCo.toastBoCo") : t("detail.camCo.toastCamCo"), "success");
      onSaved();
      onClose();
    },
    onError: (e) => showToast(e instanceof ApiError ? t("detail.camCo.toastErrorCode", { code: e.code }) : t("detail.camCo.toastErrorDefault"), "error"),
  });
  const cur = kn.cam_co ?? "Khong co";
  const muc: { v: string; l: string }[] = [
    { v: "Co do", l: `⚑ ${t("detail.flag.coDo")}` },
    { v: "Co vang", l: `⚑ ${t("detail.flag.coVang")}` },
    { v: "Khong co", l: t("detail.camCo.bo") },
  ];
  return (
    <TamTruot tieuDe={t("gd.ct.camCo")} onClose={onClose}>
      <div className="alist">
        {muc.map((x) => (
          <button key={x.v} type="button" className={`btn${cur === x.v ? " pri" : ""}`} disabled={m.isPending || (x.v === "Khong co" && cur === "Khong co")} onClick={() => m.mutate(x.v)}>
            {x.l}
          </button>
        ))}
      </div>
    </TamTruot>
  );
}

/** Mo lai ca da ket thuc (Admin) - tam truot nhap ly do, thay window.prompt cu */
function MoLaiTam({ id, onClose, onDone, onError }: { id: string; onClose: () => void; onDone: () => void; onError: (m: string) => void }) {
  const { t } = useTranslation();
  const [lyDo, setLyDo] = useState("");
  const m = useMutation({
    mutationFn: (ly_do: string) => api.post(`/khieu-nai/${id}/mo-lai`, { ly_do }),
    onSuccess: onDone,
    onError: (e) => onError(e instanceof ApiError ? t("detail.moLai.failedCode", { code: e.code }) : t("detail.moLai.failedDefault")),
  });
  return (
    <TamTruot
      tieuDe={t("detail.moLai.button")}
      onClose={onClose}
      ft={<>
        <button type="button" className="btn" onClick={onClose}>{t("detail.action.confirmBoxNo")}</button>
        <span style={{ flex: 1 }} />
        <button type="button" className="btn pri" disabled={!lyDo.trim() || m.isPending} onClick={() => m.mutate(lyDo.trim())}>{t("detail.moLai.button")}</button>
      </>}
    >
      <label className="fl">{t("detail.moLai.promptLyDo")}</label>
      <textarea className="inp" rows={3} value={lyDo} autoFocus onChange={(e) => setLyDo(e.target.value)} />
    </TamTruot>
  );
}

// ---------- Ảnh / video đính kèm (Google Drive) ----------

function DinhKemSection({
  khieuNaiId, items, canEdit, onSaved,
}: {
  khieuNaiId: string;
  items: KhieuNaiDinhKem[];
  canEdit: boolean;
  onSaved: () => void;
}) {
  const { t } = useTranslation();
  const { showToast } = useToast();
  const [busy, setBusy] = useState(false);
  const anhItems = items.filter((i) => i.loai === "anh");
  const videoItems = items.filter((i) => i.loai === "video");

  const uploadMutation = useMutation({
    mutationFn: ({ file, loai }: { file: File; loai: "anh" | "video" }) => {
      const form = new FormData();
      form.set("file", file);
      form.set("loai", loai);
      return api.postForm<{ dinhKem: KhieuNaiDinhKem }>(`/khieu-nai/${khieuNaiId}/dinh-kem`, form);
    },
    onSuccess: () => onSaved(),
    onError: (err) => {
      const code = err instanceof ApiError ? err.code : "UPLOAD_FAILED";
      showToast(DINH_KEM_ERROR_MESSAGES[code] ?? t("detail.dinhKem.toastUploadFailedDefault"), "error");
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (dinhKemId: string) => api.delete(`/khieu-nai/${khieuNaiId}/dinh-kem/${dinhKemId}`),
    onSuccess: () => {
      showToast(t("detail.dinhKem.toastDaXoa"), "success");
      onSaved();
    },
    onError: () => showToast(t("detail.dinhKem.toastXoaThatBai"), "error"),
  });

  const handleAnhChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    e.target.value = "";
    if (files.length === 0) return;
    const remain = DINH_KEM_MAX_ANH - anhItems.length;
    if (remain <= 0) {
      showToast(t("detail.dinhKem.toastMaxAnh", { max: DINH_KEM_MAX_ANH }), "error");
      return;
    }
    setBusy(true);
    try {
      for (const file of files.slice(0, remain)) {
        const compressed = await compressImage(file);
        await uploadMutation.mutateAsync({ file: compressed, loai: "anh" });
      }
    } finally {
      setBusy(false);
    }
  };

  const handleVideoChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    e.target.value = "";
    if (files.length === 0) return;
    const remain = DINH_KEM_MAX_VIDEO - videoItems.length;
    if (remain <= 0) {
      showToast(t("detail.dinhKem.toastMaxVideo", { max: DINH_KEM_MAX_VIDEO }), "error");
      return;
    }
    setBusy(true);
    try {
      for (const file of files.slice(0, remain)) {
        if (file.size > VIDEO_MAX_BYTES) {
          showToast(t("detail.dinhKem.toastVideoQuaLon", { name: file.name, mb: Math.round(VIDEO_MAX_BYTES / 1024 / 1024) }), "error");
          continue;
        }
        try {
          const duration = await readVideoDuration(file);
          if (duration > VIDEO_MAX_DURATION_S) {
            showToast(t("detail.dinhKem.toastVideoQuaDai", { name: file.name, s: VIDEO_MAX_DURATION_S }), "error");
            continue;
          }
        } catch {
          // Khong doc duoc thoi luong (trinh duyet la/dinh dang khong ho tro) - van cho upload,
          // server van chan theo dung luong.
        }
        await uploadMutation.mutateAsync({ file, loai: "video" });
      }
    } finally {
      setBusy(false);
    }
  };

  if (!canEdit && items.length === 0) {
    return <p className="text-[13px] text-ink-faint">{t("detail.dinhKem.khongCo")}</p>;
  }

  return (
    <div className="space-y-3">
      <div>
        <div className="mb-1.5 flex items-center justify-between">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-ink-faint">
            {t("detail.dinhKem.anhCount", { n: anhItems.length, max: DINH_KEM_MAX_ANH })}
          </p>
          {canEdit && anhItems.length < DINH_KEM_MAX_ANH && (
            <label className="btn sm" style={{ cursor: "pointer" }}>
              {t("detail.dinhKem.themAnh")}
              <input type="file" accept="image/*" multiple className="hidden" disabled={busy} onChange={handleAnhChange} />
            </label>
          )}
        </div>
        {anhItems.length > 0 ? (
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
            {anhItems.map((item) => (
              <div key={item.id} className="group relative aspect-square overflow-hidden rounded-[14px] bg-[var(--s100)]">
                <a href={item.url} target="_blank" rel="noreferrer">
                  <img src={item.url} alt={item.ten_file ?? ""} className="h-full w-full object-cover" />
                </a>
                {canEdit && (
                  <button
                    type="button"
                    onClick={() => deleteMutation.mutate(item.id)}
                    disabled={deleteMutation.isPending}
                    className="absolute right-1 top-1 flex h-5 w-5 items-center justify-center rounded-full bg-black/60 text-xs text-white opacity-0 group-hover:opacity-100"
                  >
                    ✕
                  </button>
                )}
              </div>
            ))}
          </div>
        ) : (
          <p className="text-[12px] text-ink-faint">{t("detail.dinhKem.chuaCoAnh")}</p>
        )}
      </div>

      <div>
        <div className="mb-1.5 flex items-center justify-between">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-ink-faint">
            {t("detail.dinhKem.videoCount", { n: videoItems.length, max: DINH_KEM_MAX_VIDEO })}
          </p>
          {canEdit && videoItems.length < DINH_KEM_MAX_VIDEO && (
            <label className="btn sm" style={{ cursor: "pointer" }}>
              {t("detail.dinhKem.themVideo")}
              <input type="file" accept="video/*" multiple className="hidden" disabled={busy} onChange={handleVideoChange} />
            </label>
          )}
        </div>
        {videoItems.length > 0 ? (
          <div className="space-y-1.5">
            {videoItems.map((item) => (
              <div key={item.id} className="flex items-center gap-2 rounded-xl bg-[var(--s100)] px-3 py-2">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[var(--brand-soft)] text-[var(--brand-dk)]"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="5" width="13" height="14" rx="2" /><path d="m16 10 5-3v10l-5-3z" /></svg></span>
                <a
                  href={driveViewUrl(item.drive_file_id)}
                  target="_blank"
                  rel="noreferrer"
                  className="flex-1 truncate text-[13px] text-accent hover:underline"
                >
                  {item.ten_file ?? t("detail.dinhKem.videoFallbackName")}
                </a>
                {canEdit && (
                  <button
                    type="button"
                    onClick={() => deleteMutation.mutate(item.id)}
                    disabled={deleteMutation.isPending}
                    className="rounded px-1.5 py-0.5 text-xs text-red-600 hover:bg-red-50"
                  >
                    {t("detail.dinhKem.xoa")}
                  </button>
                )}
              </div>
            ))}
          </div>
        ) : (
          <p className="text-[12px] text-ink-faint">{t("detail.dinhKem.chuaCoVideo")}</p>
        )}
      </div>
      {busy && <p className="text-[12px] text-accent">{t("detail.dinhKem.dangTaiLen")}</p>}
    </div>
  );
}

// Cac don khac cung ID CRM Karofi hoac cung "hanh trinh" ID Lada (id_lada/id_lada_phat_sinh
// giao nhau) - giup nguoi xu ly phat hien nhanh cac ca lien quan (vd may da doi van bi khieu nai
// lai, hoac cung 1 case CRM tach nhieu phan anh).
function RelatedList({ items, onNavigate }: { items: RelatedItem[]; onNavigate?: (id: string) => void }) {
  const { t } = useTranslation();
  return (
    <>
      <label className="fl" style={{ marginTop: 14 }}>{t("detail.related.title", { n: items.length })}</label>
      {items.map((it) => (
        <button key={it.id} type="button" className="tra lq" disabled={!onNavigate} onClick={() => onNavigate?.(it.id)}>
          <b className="mono">{it.id}</b>
          <span className="muted">{fmtVN.date(it.ngay_tiep_nhan)}</span>
          <StatusBadge trangThai={it.trang_thai} />
          <span style={{ flex: 1 }} />
          <span className="lq-vd">{it.ten_khach ?? "—"} · {it.van_de_dau_vao ?? it.nhom_van_de ?? "—"}</span>
        </button>
      ))}
    </>
  );
}

function EditDialog({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  return <TamTruot tieuDe={title} onClose={onClose} rong={780} ft={null}>{children}</TamTruot>;
}

function NguoiPhuTrachInline({
  kn, user, canEdit, onSaved, nameOf,
}: {
  kn: KhieuNai;
  user: AppUser;
  canEdit: boolean;
  onSaved: () => void;
  nameOf: (e: string | null | undefined) => string;
}) {
  const { t } = useTranslation();
  const { showToast } = useToast();
  const m = useMutation({
    mutationFn: (email: string | null) => api.post(`/khieu-nai/${kn.id}/phu-trach`, { email }),
    onSuccess: () => { showToast(t("detail.phuTrach.toastSuccess"), "success"); onSaved(); },
    onError: (e) => showToast(e instanceof ApiError ? t("detail.phuTrach.toastErrorCode", { code: e.code }) : t("detail.phuTrach.toastErrorDefault"), "error"),
  });
  const mine = kn.nguoi_phu_trach === user.email;
  return (
    <>
      <span className="muted" style={{ fontSize: 12.5 }}>
        {t("gd.ct.phuTrach")}: <b style={{ color: "var(--ink)" }}>{kn.nguoi_phu_trach ? nameOf(kn.nguoi_phu_trach) : t("detail.phuTrach.chuaCo")}</b>
      </span>
      {canEdit && !mine && (
        <button type="button" className="lnk" disabled={m.isPending} onClick={() => m.mutate(user.email)}>{t("detail.phuTrach.nhan")}</button>
      )}
      {canEdit && kn.nguoi_phu_trach && (
        <button type="button" className="lnk" disabled={m.isPending} onClick={() => m.mutate(null)}>{t("detail.phuTrach.go")}</button>
      )}
    </>
  );
}

// ---------- Thông tin khách hàng ----------

function CustomerInfoSection({ kn, editable, onSaved }: { kn: KhieuNai; editable: boolean; onSaved: () => void }) {
  const { t } = useTranslation();
  const { showToast } = useToast();
  const mucDoOpts = useSettingsOptions("muc_do");
  const nhomYeuCauOpts = useSettingsOptions("nhom_yeu_cau");
  const phanLoaiKhOpts = useSettingsOptions("phan_loai_kh");
  const nhomVanDeOpts = useSettingsOptions("nhom_van_de");
  const vanDeDauVaoOpts = useSettingsOptions("van_de_dau_vao");
  const saleKhuVucOpts = useSettingsOptions("sale_khu_vuc");
  const modelOpts = useSettingsOptions("model");
  const hangOpts = useSettingsOptions("hang");
  const tinhOpts = useSettingsOptions("tinh");
  const tinhMoiOpts = useSettingsOptions("tinh_moi");
  const createSaleKhuVuc = useCreateSettingsOption("sale_khu_vuc");
  const createHang = useCreateSettingsOption("hang");
  const createTinh = useCreateSettingsOption("tinh");
  const createQuanHuyen = useCreateSettingsOption("quan_huyen");
  const createPhuongXa = useCreateSettingsOption("phuong_xa");
  const createTinhMoi = useCreateSettingsOption("tinh_moi");
  const createPhuongXaMoi = useCreateSettingsOption("phuong_xa_moi");

  const [form, setForm] = useState({
    ten_khach: kn.ten_khach ?? "",
    sdt_khach: kn.sdt_khach ?? "",
    id_lada: kn.id_lada ?? "",
    id_truy_van: kn.id_truy_van ?? "",
    nguon: kn.nguon ?? "",
    sale_khu_vuc: kn.sale_khu_vuc ?? "",
    tinh: kn.tinh ?? "",
    quan_huyen: kn.quan_huyen ?? "",
    phuong_xa: kn.phuong_xa ?? "",
    tinh_moi: kn.tinh_moi ?? "",
    phuong_xa_moi: kn.phuong_xa_moi ?? "",
    model: kn.model ?? "",
    hang: kn.hang ?? "",
    thong_tin_ban_dau: kn.thong_tin_ban_dau ?? "",
    nguoi_bao: kn.nguoi_bao ?? "",
    muc_do: kn.muc_do ?? "",
    nhom_yeu_cau: kn.nhom_yeu_cau ?? "",
    nhom_van_de: kn.nhom_van_de ?? "",
    van_de_dau_vao: kn.van_de_dau_vao ?? "",
    phan_loai_kh: kn.phan_loai_kh ?? "",
    ghi_chu_nguoi_tao: kn.ghi_chu_nguoi_tao ?? "",
  });

  const setField = <K extends keyof typeof form>(k: K, v: (typeof form)[K]) => setForm((p) => ({ ...p, [k]: v }));

  // Địa lý cascading: huyện theo tỉnh, xã theo huyện (địa chính cũ); tỉnh mới → xã mới.
  const quanHuyenOpts = useSettingsOptions("quan_huyen", form.tinh);
  const phuongXaOpts = useSettingsOptions("phuong_xa", form.quan_huyen);
  const phuongXaMoiOpts = useSettingsOptions("phuong_xa_moi", form.tinh_moi);

  const serverForm = {
    ten_khach: kn.ten_khach ?? "", sdt_khach: kn.sdt_khach ?? "", id_lada: kn.id_lada ?? "",
    id_truy_van: kn.id_truy_van ?? "",
    nguon: kn.nguon ?? "",
    sale_khu_vuc: kn.sale_khu_vuc ?? "", tinh: kn.tinh ?? "", quan_huyen: kn.quan_huyen ?? "",
    phuong_xa: kn.phuong_xa ?? "", tinh_moi: kn.tinh_moi ?? "", phuong_xa_moi: kn.phuong_xa_moi ?? "",
    model: kn.model ?? "", hang: kn.hang ?? "",
    thong_tin_ban_dau: kn.thong_tin_ban_dau ?? "", nguoi_bao: kn.nguoi_bao ?? "",
    muc_do: kn.muc_do ?? "", nhom_yeu_cau: kn.nhom_yeu_cau ?? "", nhom_van_de: kn.nhom_van_de ?? "",
    van_de_dau_vao: kn.van_de_dau_vao ?? "", phan_loai_kh: kn.phan_loai_kh ?? "",
    ghi_chu_nguoi_tao: kn.ghi_chu_nguoi_tao ?? "",
  };
  const isDirty = editable && JSON.stringify(form) !== JSON.stringify(serverForm);

  const mutation = useMutation({
    mutationFn: () => {
      const body: Record<string, string | null> = {};
      for (const [k, v] of Object.entries(form)) body[k] = v.trim() === "" ? null : v.trim();
      return api.patch<{ khieuNai: KhieuNai }>(`/khieu-nai/${kn.id}`, body);
    },
    onSuccess: () => {
      showToast(t("detail.customerInfo.toastSuccess"), "success");
      onSaved();
    },
    onError: (err) => showToast(err instanceof ApiError ? t("detail.customerInfo.toastErrorCode", { code: err.code }) : t("detail.customerInfo.toastErrorDefault"), "error"),
  });

  const filteredVanDeDauVao = (vanDeDauVaoOpts.data ?? []).filter(
    (o) => !form.nhom_van_de || o.parent === form.nhom_van_de,
  );

  const submit = (e: FormEvent) => {
    e.preventDefault();
    mutation.mutate();
  };


  if (!editable) {
    // v1.091: moi nhom = 1 .box (tieu de nen xam + hang nhan trai / gia tri phai) nhu demo
    const hop = (tieuDe: string, rows: [string, string | null | undefined][]) => (
      <div className="box" style={{ marginBottom: 12 }}>
        <h4>{tieuDe}</h4>
        <div className="bx">{rows.map(([l, v]) => <ReadField key={l} label={l} value={v} />)}</div>
      </div>
    );
    return (
      <>
        {hop(t("detail.customerInfo.heading"), [
          [t("detail.customerInfo.tenKhach"), kn.ten_khach],
          [t("detail.customerInfo.sdt"), kn.sdt_khach],
          [t("detail.customerInfo.phanLoaiKh"), kn.phan_loai_kh],
          [t("detail.customerInfo.idLada"), kn.id_lada],
          [t("detail.customerInfo.idTruyXuat"), kn.id_truy_van],
        ])}
        {hop(t("detail.customerInfo.headingDiaChi"), [
          [t("detail.customerInfo.tinhCu"), kn.tinh],
          [t("detail.customerInfo.quanHuyenCu"), kn.quan_huyen],
          [t("detail.customerInfo.phuongXaCu"), kn.phuong_xa],
          [t("detail.customerInfo.tinhMoi"), kn.tinh_moi],
          [t("detail.customerInfo.phuongXaMoi"), kn.phuong_xa_moi],
        ])}
        {hop(t("detail.customerInfo.headingNguon"), [
          [t("detail.customerInfo.nguon"), kn.nguon ? (NGUON_LABEL[kn.nguon] ?? kn.nguon) : null],
          [t("detail.customerInfo.nguoiBao"), kn.nguoi_bao],
          [t("detail.customerInfo.saleKhuVuc"), kn.sale_khu_vuc],
        ])}
        {hop(t("detail.customerInfo.headingSanPham"), [
          [t("detail.customerInfo.hang"), kn.hang],
          [t("detail.customerInfo.model"), kn.model],
        ])}
        {hop(t("detail.customerInfo.headingPhanAnh"), [
          [t("detail.customerInfo.nhomYeuCau"), kn.nhom_yeu_cau],
          [t("detail.customerInfo.nhomVanDe"), kn.nhom_van_de],
          [t("detail.customerInfo.vanDeDauVao"), kn.van_de_dau_vao],
          [t("detail.customerInfo.mucDo"), kn.muc_do],
        ])}
        <label className="fl">{t("detail.customerInfo.thongTinBanDau")}</label>
        <div className="tra" style={{ margin: "0 0 12px", fontSize: 14, whiteSpace: "pre-wrap" }}>{kn.thong_tin_ban_dau || "—"}</div>
        {kn.ghi_chu_nguoi_tao && (
          <>
            <label className="fl">{t("detail.customerInfo.ghiChuNguoiTao")}</label>
            <div className="note" style={{ marginBottom: 12, whiteSpace: "pre-wrap" }}>{kn.ghi_chu_nguoi_tao}</div>
          </>
        )}
      </>
    );
  }

  const legendCls = "";
  const fieldsetCls = "nhom";
  const fieldGridCls = "grid grid-cols-1 gap-x-3 gap-y-2 lg:grid-cols-3";

  return (
    <>
      <form onSubmit={submit} className="flex flex-col gap-3">
        <fieldset className={fieldsetCls}>
          <legend className={legendCls}>{t("detail.customerInfo.heading")}</legend>
          <div className={fieldGridCls}>
            <Field label={t("detail.customerInfo.phanLoaiKh")}>
              <Combobox
                options={(phanLoaiKhOpts.data ?? []).map((o) => ({ value: o.gia_tri, label: o.gia_tri }))}
                value={form.phan_loai_kh}
                onChange={(v) => setField("phan_loai_kh", v)}
              />
            </Field>
            <Field label={t("detail.customerInfo.tenKhach")}>
              <Input value={form.ten_khach} onChange={(e) => setField("ten_khach", e.target.value)} />
            </Field>
            <Field label={t("detail.customerInfo.sdt")}>
              <Input value={form.sdt_khach} onChange={(e) => setField("sdt_khach", e.target.value)} inputMode="tel" />
            </Field>
            <Field label={t("detail.customerInfo.idLada")}>
              <Input value={form.id_lada} onChange={(e) => setField("id_lada", e.target.value)} />
            </Field>
            <Field label={t("detail.customerInfo.idTruyXuat")}>
              <Input value={form.id_truy_van} onChange={(e) => setField("id_truy_van", e.target.value)} />
            </Field>
          </div>
        </fieldset>

        <fieldset className={fieldsetCls}>
          <legend className={legendCls}>{t("detail.customerInfo.headingDiaChi")}</legend>
          <div className={fieldGridCls}>
            <Field label={t("detail.customerInfo.tinhCu")}>
              <Combobox
                options={(tinhOpts.data ?? []).map((o) => ({ value: o.gia_tri, label: o.gia_tri }))}
                value={form.tinh}
                onChange={(v) => setForm((p) => ({ ...p, tinh: v, quan_huyen: "", phuong_xa: "" }))}
                creatable
                onCreate={createTinh}
              />
            </Field>
            <Field label={t("detail.customerInfo.quanHuyenCu")}>
              <Combobox
                options={(quanHuyenOpts.data ?? []).map((o) => ({ value: o.gia_tri, label: o.gia_tri }))}
                value={form.quan_huyen}
                onChange={(v) => setForm((p) => ({ ...p, quan_huyen: v, phuong_xa: "" }))}
                disabled={!form.tinh}
                creatable
                onCreate={(v) => createQuanHuyen(v, form.tinh)}
              />
            </Field>
            <Field label={t("detail.customerInfo.phuongXaCu")}>
              <Combobox
                options={(phuongXaOpts.data ?? []).map((o) => ({ value: o.gia_tri, label: o.gia_tri }))}
                value={form.phuong_xa}
                onChange={(v) => setField("phuong_xa", v)}
                disabled={!form.quan_huyen}
                creatable
                onCreate={(v) => createPhuongXa(v, form.quan_huyen)}
              />
            </Field>
            <Field label={t("detail.customerInfo.tinhMoi")}>
              <Combobox
                options={(tinhMoiOpts.data ?? []).map((o) => ({ value: o.gia_tri, label: o.gia_tri }))}
                value={form.tinh_moi}
                onChange={(v) => setForm((p) => ({ ...p, tinh_moi: v, phuong_xa_moi: "" }))}
                creatable
                onCreate={createTinhMoi}
              />
            </Field>
            <Field label={t("detail.customerInfo.phuongXaMoi")}>
              <Combobox
                options={(phuongXaMoiOpts.data ?? []).map((o) => ({ value: o.gia_tri, label: o.gia_tri }))}
                value={form.phuong_xa_moi}
                onChange={(v) => setField("phuong_xa_moi", v)}
                disabled={!form.tinh_moi}
                creatable
                onCreate={(v) => createPhuongXaMoi(v, form.tinh_moi)}
              />
            </Field>
          </div>
        </fieldset>

        <fieldset className={fieldsetCls}>
          <legend className={legendCls}>{t("detail.customerInfo.headingNguon")}</legend>
          <div className={fieldGridCls}>
            <Field label={t("detail.customerInfo.nguoiBao")}>
              <Input value={form.nguoi_bao} onChange={(e) => setField("nguoi_bao", e.target.value)} />
            </Field>
            <Field label={t("detail.customerInfo.nguon")}>
              <Select
                options={NGUON_OPTIONS}
                placeholder={t("detail.customerInfo.choosePlaceholder")}
                value={form.nguon}
                onChange={(e) => setField("nguon", e.target.value)}
              />
            </Field>
            <Field label={t("detail.customerInfo.saleKhuVuc")}>
              <Combobox
                options={(saleKhuVucOpts.data ?? []).map((o) => ({ value: o.gia_tri, label: o.gia_tri }))}
                value={form.sale_khu_vuc}
                onChange={(v) => setField("sale_khu_vuc", v)}
                creatable
                onCreate={createSaleKhuVuc}
              />
            </Field>
          </div>
        </fieldset>

        <fieldset className={fieldsetCls}>
          <legend className={legendCls}>{t("detail.customerInfo.headingSanPham")}</legend>
          <div className={fieldGridCls}>
            <Field label={t("detail.customerInfo.model")}>
              <Combobox
                options={(modelOpts.data ?? []).map((o) => ({ value: o.gia_tri, label: o.gia_tri }))}
                value={form.model}
                onChange={(v) => setField("model", v)}
              />
            </Field>
            <Field label={t("detail.customerInfo.hang")}>
              <Combobox
                options={(hangOpts.data ?? []).map((o) => ({ value: o.gia_tri, label: o.gia_tri }))}
                value={form.hang}
                onChange={(v) => setField("hang", v)}
                creatable
                onCreate={createHang}
              />
            </Field>
          </div>
        </fieldset>

        <fieldset className={fieldsetCls}>
          <legend className={legendCls}>{t("detail.customerInfo.headingPhanAnh")}</legend>
          <div className={fieldGridCls}>
            <Field label={t("detail.customerInfo.nhomVanDe")}>
              <Combobox
                options={(nhomVanDeOpts.data ?? []).map((o) => ({ value: o.gia_tri, label: o.gia_tri }))}
                value={form.nhom_van_de}
                onChange={(v) => {
                  setField("nhom_van_de", v);
                  setField("van_de_dau_vao", "");
                }}
              />
            </Field>
            <Field label={t("detail.customerInfo.nhomYeuCau")}>
              <Combobox
                options={(nhomYeuCauOpts.data ?? []).map((o) => ({ value: o.gia_tri, label: o.gia_tri }))}
                value={form.nhom_yeu_cau}
                onChange={(v) => setField("nhom_yeu_cau", v)}
              />
            </Field>
            <Field label={t("detail.customerInfo.mucDo")}>
              <Combobox
                options={sortMucDoOptions(mucDoOpts.data ?? []).map((o) => ({ value: o.gia_tri, label: o.gia_tri }))}
                value={form.muc_do}
                onChange={(v) => setField("muc_do", v)}
              />
            </Field>
            <Field label={t("detail.customerInfo.vanDeDauVao")}>
              <Combobox
                options={filteredVanDeDauVao.map((o) => ({ value: o.gia_tri, label: o.gia_tri }))}
                value={form.van_de_dau_vao}
                onChange={(v) => setField("van_de_dau_vao", v)}
                disabled={!form.nhom_van_de}
              />
            </Field>
            <div className="sm:col-span-3">
              <Field label={t("detail.customerInfo.thongTinBanDau")}>
                <Textarea rows={2} value={form.thong_tin_ban_dau} onChange={(e) => setField("thong_tin_ban_dau", e.target.value)} />
              </Field>
            </div>
            <div className="sm:col-span-3">
              <Field label={t("detail.customerInfo.ghiChuNguoiTao")}>
                <Textarea rows={2} value={form.ghi_chu_nguoi_tao} onChange={(e) => setField("ghi_chu_nguoi_tao", e.target.value)} />
              </Field>
            </div>
          </div>
        </fieldset>

        <div className="flex justify-end">
          <Btn type="submit" variant="primary" disabled={mutation.isPending}>
            {mutation.isPending ? t("detail.customerInfo.dangLuu") : t("detail.customerInfo.luuButton")}
          </Btn>
        </div>
      </form>
    </>
  );
}

// ---------- CRM Karofi ----------

function CrmSection({
  kn, user, onSaved, forceEditable,
}: { kn: KhieuNai; user: AppUser; onSaved: () => void; forceEditable?: boolean }) {
  const { t } = useTranslation();
  const { showToast } = useToast();
  const editable = forceEditable ?? (user.vai_tro === "CSKH" || user.vai_tro === "Admin");
  const canResync =
    forceEditable !== true && !!user.vai_tro && user.vai_tro !== "Viewer" &&
    // Ca da ket thuc van cho dong bo lai neu dang bi co "ID CRM sai" (CRM import case cham hon luc dong ca).
    (kn.trang_thai !== "Da ket thuc" || kn.crm_tra_cuu === "SAI_ID") &&
    !(isKtvLikeRole(user.vai_tro) && kn.nguoi_tao !== user.email);
  const [crmId, setCrmId] = useState(kn.id_crm_karofi ?? "");
  const [showCaseDetail, setShowCaseDetail] = useState(false);

  useEffect(() => setCrmId(kn.id_crm_karofi ?? ""), [kn.id_crm_karofi]);

  const saveId = useMutation({
    mutationFn: () => api.patch<{ khieuNai: KhieuNai; crm_sync_warning?: string }>(`/khieu-nai/${kn.id}`, { id_crm_karofi: crmId === "" ? null : crmId }),
    onSuccess: (data) => {
      if (data.crm_sync_warning) {
        showToast(getCrmWarningMessages(t)[data.crm_sync_warning] ?? data.crm_sync_warning, "error");
      } else {
        showToast(t("detail.crm.toastSavedId"), "success");
      }
      onSaved();
    },
    onError: (err) => showToast(err instanceof ApiError ? t("detail.crm.toastErrorCode", { code: err.code }) : t("detail.crm.toastSaveFailed"), "error"),
  });

  const resync = useMutation({
    mutationFn: () => api.post<{ ok: true }>(`/khieu-nai/${kn.id}/dong-bo-crm`),
    onSuccess: () => {
      showToast(t("detail.crm.toastResyncSuccess"), "success");
      onSaved();
    },
    onError: (err) => {
      const code = err instanceof ApiError ? err.code : "ERROR";
      showToast(getCrmWarningMessages(t)[code] ?? t("detail.crm.toastResyncFailed", { code }), "error");
      if (code === "DVBH_NOT_FOUND") onSaved(); // server da danh dau "ID CRM sai" -> tai lai de hien canh bao
    },
  });

  return (
    <>
      <div className="mb-2.5 flex flex-wrap items-end gap-2">
        <div className="w-full lg:w-36">
          <Field label={t("detail.crm.idCrmLabel")}>
            {editable ? (
              <div className="flex flex-col gap-0.5">
                <Input value={crmId} onChange={(e) => setCrmId(chuanHoaIdCrm(e.target.value))} placeholder={t("detail.crm.placeholder")} autoCapitalize="characters" />
                {kn.id_crm_karofi && (
                  <button
                    type="button"
                    onClick={() => setShowCaseDetail(true)}
                    className="self-start text-[11px] font-semibold text-link underline hover:text-sky-800"
                  >
                    {t("detail.crm.xemChiTiet")}
                  </button>
                )}
              </div>
            ) : kn.id_crm_karofi ? (
              <button
                type="button"
                onClick={() => setShowCaseDetail(true)}
                className="text-sm font-semibold text-link underline hover:text-sky-800"
              >
                {kn.id_crm_karofi}
              </button>
            ) : (
              <p className="text-sm text-ink">—</p>
            )}
            {kn.id_crm_karofi && laIdCrmSai(kn) && (
              <p className="mt-0.5 text-xs font-semibold text-red-600">{t("detail.crm.idSai")}</p>
            )}
            {kn.id_crm_karofi && laChoCrmMoi(kn) && (
              <p className="mt-0.5 text-xs text-amber-700">
                {t("detail.crm.choDongBo", { gio: CRM_SAI_SAU_GIO })}
              </p>
            )}
          </Field>
        </div>
        {showCaseDetail && kn.id_crm_karofi && (
          <CrmCaseDetailModal idCrm={kn.id_crm_karofi} onClose={() => setShowCaseDetail(false)} />
        )}
        {editable && (
          <Btn variant="secondary" size="sm" disabled={saveId.isPending || crmId === (kn.id_crm_karofi ?? "")} onClick={() => saveId.mutate()}>
            {saveId.isPending ? t("detail.crm.dangLuu") : t("detail.crm.luuId")}
          </Btn>
        )}
        {canResync && (
          <Btn
            variant="secondary"
            size="sm"
            disabled={!kn.id_crm_karofi || resync.isPending}
            title={kn.trang_thai === "Da ket thuc" ? t("detail.crm.daKetThucTitle") : undefined}
            onClick={() => resync.mutate()}
          >
            {resync.isPending ? t("detail.crm.dangDongBo") : t("detail.crm.dongBoLai")}
          </Btn>
        )}
        <span
          className={`ml-auto inline-block rounded-full px-2.5 py-1 text-xs font-medium ${
            kn.ngay_ktv_hoan_thanh ? "bg-green-50 text-green-700 ring-green-300" : "bg-amber-50 text-amber-700 ring-amber-300"
          }`}
        >
          {kn.ngay_ktv_hoan_thanh ? t("detail.crm.daHoanThanh", { date: kn.ngay_ktv_hoan_thanh }) : t("detail.crm.chuaHoanThanh")}
        </span>
      </div>

      <div className="grid grid-cols-1 gap-x-3 gap-y-2 lg:grid-cols-3 lg:gap-y-1.5">
        <ReadField label={t("detail.crm.ngayTiepNhanCrm")} value={kn.ngay_tiep_nhan_crm} />
        <ReadField label={t("detail.crm.ketQuaCrm")} value={kn.ket_qua_crm} />
        <ReadField label={t("detail.crm.thongTinXuLyCrm")} value={kn.thong_tin_xu_ly_crm} />
      </div>
      <div className="mt-2">
        <p className="mb-1 text-xs font-medium text-ink-soft">{t("detail.crm.giaiTrinhDvbh")}</p>
        <Timeline events={giaiTrinhDvbhEvents(t, kn)} />
      </div>
    </>
  );
}

// Xem nhanh dữ liệu case bên ĐVBH (tương tự app "vi phạm") - bấm ID CRM mở modal, tra cứu SỐNG
// (khong cache local) qua chinh /tra-cuu?id_crm= da co san (backend goi API "case-lookup" cua DVBH,
// endpoint nay THIET KE cho tra cuu real-time tung ban ghi - khong ap rate-limit export hang loat,
// xem partnerApi.ts ben he dvbh) - khong can them bang cache/rate-limit rieng nhu vi-pham-app.
interface CrmCaseDetailPreview {
  khach_hang: string | null; ky_thuat_vien: string | null; seri_san_pham: string | null;
  khu_vuc: string | null; tinh: string | null; quan_huyen: string | null; hang: string | null;
  san_pham_bao_hanh: string | null; tien_do_hoan_thanh: string | null; mo_ta_loi: string | null;
  nhom_san_pham: string | null; nhom_yeu_cau: string | null; loai_yeu_cau: string | null;
  hinh_thuc_bao_hanh: string | null; ngay_mua: string | null;
  thoi_gian_cskh_tiep_nhan: string | null; thoi_gian_hen_xu_ly: string | null; thoi_gian_hoan_thanh: string | null;
  doi_tac: string | null; link_crm: string | null; noi_dung_xu_ly: string | null;
  luu_y_loi_linh_kien: string | null; cach_thuc_xu_ly: string | null;
  nganh: string | null; loai_nganh: string | null; nhom_kh: string | null;
  dt_san_pham: number | null; dt_linh_kien: number | null; dt_dich_vu: number | null;
  ly_do_qua_han: string | null; ngay_import: string | null; ngay_cap_nhat_gan_nhat: string | null;
  dung_han: string | null; xu_ly_24h_bucket: string | null; ly_do_huy: string | null;
  link_hinh_anh: string[] | null;
}
function tienVN(v: number | null | undefined): string | null {
  return v == null ? null : `${v.toLocaleString("vi-VN")} đ`;
}
// An ca nhom neu MOI truong con deu rong - tranh danh sach nhom toan gach ngang "—" gay roi mat.
function hasAny(...vals: (string | number | null | undefined)[]): boolean {
  return vals.some((v) => v != null && v !== "");
}
function CrmDetailSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="mb-3 border-t border-line pt-2 first:mt-0 first:border-t-0 first:pt-0">
      <p className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-ink-soft">{title}</p>
      <div className="grid grid-cols-1 gap-x-4 gap-y-2 lg:grid-cols-2">{children}</div>
    </div>
  );
}
interface CrmCaseDetailResponse {
  found: boolean;
  preview?: CrmCaseDetailPreview;
  giaiTrinh?: DvbhGiaiTrinhRow[];
  warning?: string;
}

function CrmCaseDetailModal({ idCrm, onClose }: { idCrm: string; onClose: () => void }) {
  const { t } = useTranslation();
  const query = useQuery({
    queryKey: ["crm-case-detail", idCrm],
    queryFn: () => api.get<CrmCaseDetailResponse>(`/khieu-nai/tra-cuu?id_crm=${encodeURIComponent(idCrm)}`),
  });
  const p = query.data?.preview;
  const giaiTrinhEvents: TimelineEvent[] = (query.data?.giaiTrinh ?? []).map((g, i) => ({
    key: `case-gt-${i}`,
    tone: "teal",
    badge: t("detail.crmModal.gtTonBadge"),
    time: fmtVN.dateTime(g.ngay_giai_trinh),
    sortMs: parseVnNaive(g.ngay_giai_trinh),
    actor: g.nguoi_giai_trinh ?? null,
    summary: g.noi_dung ? `${g.ly_do_cham}: ${g.noi_dung}` : g.ly_do_cham,
  }));

  return (
    <Modal open onClose={onClose} title={t("detail.crmModal.title", { id: idCrm })} width="full">
      {query.isLoading ? (
        <p className="py-6 text-center text-sm text-ink-soft">{t("detail.crmModal.loading")}</p>
      ) : query.isError ? (
        <p className="py-6 text-center text-sm text-red-600">{t("detail.crmModal.error")}</p>
      ) : !query.data?.found ? (
        <p className="py-6 text-center text-sm text-ink-soft">
          {getCrmWarningMessages(t)[query.data?.warning ?? ""] ?? t("detail.crmModal.notFoundDefault")}
        </p>
      ) : (
        <div className="text-sm">
          {hasAny(p?.khach_hang, p?.ky_thuat_vien, p?.seri_san_pham, p?.khu_vuc, p?.tinh, p?.quan_huyen) && (
            <CrmDetailSection title={t("detail.crmModal.sectionKhachHang")}>
              <ReadField label={t("detail.crmModal.khachHang")} value={p?.khach_hang} />
              <ReadField label={t("detail.crmModal.ktv")} value={p?.ky_thuat_vien} />
              <ReadField label={t("detail.crmModal.seri")} value={p?.seri_san_pham} />
              <ReadField label={t("detail.crmModal.khuVuc")} value={p?.khu_vuc} />
              <ReadField label={t("detail.crmModal.tinh")} value={p?.tinh} />
              <ReadField label={t("detail.crmModal.quanHuyen")} value={p?.quan_huyen} />
            </CrmDetailSection>
          )}
          {hasAny(p?.hang, p?.san_pham_bao_hanh, p?.nhom_san_pham, p?.nhom_yeu_cau, p?.loai_yeu_cau, p?.hinh_thuc_bao_hanh, p?.ngay_mua) && (
            <CrmDetailSection title={t("detail.crmModal.sectionSanPham")}>
              <ReadField label={t("detail.crmModal.hang")} value={p?.hang} />
              <ReadField label={t("detail.crmModal.sanPhamBaoHanh")} value={p?.san_pham_bao_hanh} />
              <ReadField label={t("detail.crmModal.nhomSanPham")} value={p?.nhom_san_pham} />
              <ReadField label={t("detail.crmModal.nhomYeuCau")} value={p?.nhom_yeu_cau} />
              <ReadField label={t("detail.crmModal.loaiYeuCau")} value={p?.loai_yeu_cau} />
              <ReadField label={t("detail.crmModal.hinhThucBaoHanh")} value={p?.hinh_thuc_bao_hanh} />
              <ReadField label={t("detail.crmModal.ngayMua")} value={p?.ngay_mua ? fmtVN.date(p.ngay_mua) : null} />
            </CrmDetailSection>
          )}
          {hasAny(p?.tien_do_hoan_thanh, p?.thoi_gian_cskh_tiep_nhan, p?.thoi_gian_hen_xu_ly, p?.thoi_gian_hoan_thanh, p?.dung_han, p?.xu_ly_24h_bucket, p?.ly_do_qua_han, p?.ly_do_huy, p?.ngay_import, p?.ngay_cap_nhat_gan_nhat) && (
            <CrmDetailSection title={t("detail.crmModal.sectionTienDo")}>
              <ReadField label={t("detail.crmModal.tienDoHoanThanh")} value={p?.tien_do_hoan_thanh} />
              <ReadField label={t("detail.crmModal.cskhTiepNhan")} value={p?.thoi_gian_cskh_tiep_nhan ? fmtVN.dateTime(p.thoi_gian_cskh_tiep_nhan) : null} />
              <ReadField label={t("detail.crmModal.henXuLy")} value={p?.thoi_gian_hen_xu_ly ? fmtVN.dateTime(p.thoi_gian_hen_xu_ly) : null} />
              <ReadField label={t("detail.crmModal.hoanThanh")} value={p?.thoi_gian_hoan_thanh ? fmtVN.dateTime(p.thoi_gian_hoan_thanh) : null} />
              <ReadField label={t("detail.crmModal.dungTreHan")} value={p?.dung_han} />
              <ReadField label={t("detail.crmModal.nhomXuLy24h")} value={p?.xu_ly_24h_bucket} />
              <ReadField label={t("detail.crmModal.lyDoQuaHan")} value={p?.ly_do_qua_han} />
              <ReadField label={t("detail.crmModal.lyDoHuy")} value={p?.ly_do_huy} />
              <ReadField label={t("detail.crmModal.ngayImport")} value={p?.ngay_import ? fmtVN.dateTime(p.ngay_import) : null} />
              <ReadField label={t("detail.crmModal.capNhatGanNhat")} value={p?.ngay_cap_nhat_gan_nhat ? fmtVN.dateTime(p.ngay_cap_nhat_gan_nhat) : null} />
            </CrmDetailSection>
          )}
          {hasAny(p?.doi_tac, p?.nganh, p?.loai_nganh, p?.nhom_kh, p?.cach_thuc_xu_ly) && (
            <CrmDetailSection title={t("detail.crmModal.sectionNghiepVu")}>
              <ReadField label={t("detail.crmModal.doiTac")} value={p?.doi_tac} />
              <ReadField label={t("detail.crmModal.nganhHang")} value={p?.nganh} />
              <ReadField label={t("detail.crmModal.loaiNganhHang")} value={p?.loai_nganh} />
              <ReadField label={t("detail.crmModal.nhomKh")} value={p?.nhom_kh} />
              <ReadField label={t("detail.crmModal.cachThucXuLy")} value={p?.cach_thuc_xu_ly} />
            </CrmDetailSection>
          )}
          {hasAny(p?.dt_san_pham, p?.dt_linh_kien, p?.dt_dich_vu) && (
            <CrmDetailSection title={t("detail.crmModal.sectionDinhGia")}>
              <ReadField label={t("detail.crmModal.dinhGiaSanPham")} value={tienVN(p?.dt_san_pham)} />
              <ReadField label={t("detail.crmModal.dinhGiaLinhKien")} value={tienVN(p?.dt_linh_kien)} />
              <ReadField label={t("detail.crmModal.dinhGiaDichVu")} value={tienVN(p?.dt_dich_vu)} />
            </CrmDetailSection>
          )}
          {p?.mo_ta_loi && (
            <p className="mt-3 whitespace-pre-wrap border-t border-line pt-2"><b>{t("detail.crmModal.moTaLoiBold")}</b>{p.mo_ta_loi}</p>
          )}
          {p?.noi_dung_xu_ly && (
            <p className="mt-2 whitespace-pre-wrap border-t border-line pt-2"><b>{t("detail.crmModal.noiDungXuLyBold")}</b>{p.noi_dung_xu_ly}</p>
          )}
          {p?.luu_y_loi_linh_kien && (
            <p className="mt-2 whitespace-pre-wrap border-t border-line pt-2"><b>{t("detail.crmModal.luuYLoiLinhKienBold")}</b>{p.luu_y_loi_linh_kien}</p>
          )}
          {p?.link_hinh_anh && p.link_hinh_anh.length > 0 && (
            <div className="mt-2 border-t border-line pt-2">
              <p className="mb-1 text-xs font-semibold text-ink-soft">{t("detail.crmModal.hinhAnhCount", { n: p.link_hinh_anh.length })}</p>
              <div className="flex flex-wrap gap-2">
                {p.link_hinh_anh.map((url, i) => (
                  <a key={i} href={url} target="_blank" rel="noreferrer">
                    <img src={url} alt={t("detail.crmModal.hinhAnhAlt", { n: i + 1 })} className="h-20 w-20 rounded-xl object-cover" />
                  </a>
                ))}
              </div>
            </div>
          )}
          {p?.link_crm && (
            <p className="mt-2 border-t border-line pt-2">
              <a href={p.link_crm} target="_blank" rel="noreferrer" className="font-semibold text-link underline">
                {t("detail.crmModal.xemTrenCrm")}
              </a>
            </p>
          )}
          {giaiTrinhEvents.length > 0 && (
            <div className="mt-3 border-t border-line pt-2">
              <p className="mb-1 text-xs font-semibold text-ink-soft">{t("detail.crmModal.logGiaiTrinhCount", { n: giaiTrinhEvents.length })}</p>
              <Timeline events={giaiTrinhEvents} />
            </div>
          )}
        </div>
      )}
    </Modal>
  );
}

// ---------- Đánh giá lỗi (TN CSKH) ----------

function TnCskhSection({ kn, editable, onSaved }: { kn: KhieuNai; editable: boolean; onSaved: () => void }) {
  const { t } = useTranslation();
  const { showToast } = useToast();
  const [form, setForm] = useState<{
    loi_nha_san_xuat: DanhGia3;
    loi_lap_dat: DanhGia3;
    loi_thai_do_ktv: DanhGia3;
    loi_quy_trinh_nskx: DanhGia3;
    ket_luan_khieu_nai: DanhGia3;
  }>({
    loi_nha_san_xuat: kn.loi_nha_san_xuat,
    loi_lap_dat: kn.loi_lap_dat,
    loi_thai_do_ktv: kn.loi_thai_do_ktv,
    loi_quy_trinh_nskx: kn.loi_quy_trinh_nskx,
    ket_luan_khieu_nai: kn.ket_luan_khieu_nai ?? "Chua danh gia",
  });

  const setField = <K extends keyof typeof form>(k: K, v: (typeof form)[K]) => setForm((p) => ({ ...p, [k]: v }));

  const serverForm = {
    loi_nha_san_xuat: kn.loi_nha_san_xuat, loi_lap_dat: kn.loi_lap_dat,
    loi_thai_do_ktv: kn.loi_thai_do_ktv, loi_quy_trinh_nskx: kn.loi_quy_trinh_nskx,
    ket_luan_khieu_nai: kn.ket_luan_khieu_nai ?? "Chua danh gia",
  };
  const isDirty = editable && JSON.stringify(form) !== JSON.stringify(serverForm);

  const mutation = useMutation({
    mutationFn: (payload: typeof form) => api.patch<{ khieuNai: KhieuNai }>(`/khieu-nai/${kn.id}`, payload),
    onSuccess: () => {
      showToast(t("detail.tnCskh.toastSuccess"), "success");
      onSaved();
    },
    onError: (err) => showToast(err instanceof ApiError ? t("detail.tnCskh.toastErrorCode", { code: err.code }) : t("detail.tnCskh.toastErrorDefault"), "error"),
  });

  const submit = (e: FormEvent) => {
    e.preventDefault();
    mutation.mutate(form);
  };

  // "Xac nhan khong loi" 1 cham: dat ca 5 muc = Khong va luu luon. Hoi lai neu dang co muc "Co" (se bi ghi de).
  const [hoiGhiDe, setHoiGhiDe] = useState(false);
  const ghiKhongLoi = () => {
    const tatCaKhong: typeof form = {
      loi_nha_san_xuat: "Khong", loi_lap_dat: "Khong", loi_thai_do_ktv: "Khong",
      loi_quy_trinh_nskx: "Khong", ket_luan_khieu_nai: "Khong",
    };
    setHoiGhiDe(false);
    setForm(tatCaKhong);
    mutation.mutate(tatCaKhong);
  };
  const xacNhanKhongLoi = () => {
    if (Object.values(form).includes("Co")) { setHoiGhiDe(true); return; }
    ghiKhongLoi();
  };

  if (!editable) {
    return (
      <>
        <div className="grid grid-cols-1 gap-x-3 gap-y-2 lg:grid-cols-3 lg:gap-y-1.5">
          <ReadField label={t("detail.tnCskh.loiNsx")} value={translateDanhGia(kn.loi_nha_san_xuat)} />
          <ReadField label={t("detail.tnCskh.loiLapDat")} value={translateDanhGia(kn.loi_lap_dat)} />
          <ReadField label={t("detail.tnCskh.loiThaiDoKtv")} value={translateDanhGia(kn.loi_thai_do_ktv)} />
          <ReadField label={t("detail.tnCskh.loiQuyTrinhNskx")} value={translateDanhGia(kn.loi_quy_trinh_nskx)} />
          <ReadField label={t("detail.tnCskh.ketLuanPhanAnh")} value={translateDanhGia(kn.ket_luan_khieu_nai)} />
        </div>
      </>
    );
  }

  return (
    <>
      <form onSubmit={submit} className="flex flex-col gap-1.5">
        <DanhGiaRow label={t("detail.tnCskh.loiNsx")} value={form.loi_nha_san_xuat} onChange={(v) => setField("loi_nha_san_xuat", v)} />
        <DanhGiaRow label={t("detail.tnCskh.loiLapDat")} value={form.loi_lap_dat} onChange={(v) => setField("loi_lap_dat", v)} />
        <DanhGiaRow label={t("detail.tnCskh.loiThaiDoKtv")} value={form.loi_thai_do_ktv} onChange={(v) => setField("loi_thai_do_ktv", v)} />
        <DanhGiaRow label={t("detail.tnCskh.loiQuyTrinhNskx")} value={form.loi_quy_trinh_nskx} onChange={(v) => setField("loi_quy_trinh_nskx", v)} />
        <DanhGiaRow label={t("detail.tnCskh.ketLuanPhanAnh")} value={form.ket_luan_khieu_nai} onChange={(v) => setField("ket_luan_khieu_nai", v)} />
        <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
          <Btn
            type="button"
            disabled={mutation.isPending}
            onClick={xacNhanKhongLoi}
            title={t("detail.tnCskh.khongLoiTitle")}
          >
            ✓ {t("detail.tnCskh.khongLoiButton")}
          </Btn>
          {hoiGhiDe && (
            <ConfirmBox
              title={t("detail.tnCskh.khongLoiButton")}
              body={<p style={{ margin: 0 }}>{t("detail.tnCskh.khongLoiConfirm")}</p>}
              confirmLabel={t("detail.tnCskh.khongLoiButton")}
              onConfirm={ghiKhongLoi}
              onCancel={() => setHoiGhiDe(false)}
            />
          )}
          <Btn type="submit" variant="primary" disabled={mutation.isPending}>
            {mutation.isPending ? t("detail.tnCskh.dangLuu") : t("detail.tnCskh.luuButton")}
          </Btn>
        </div>
      </form>
    </>
  );
}

// Chi 3 lua chon co dinh -> nut bam thay vi dropdown, xep tung dong tu tren xuong de bam nhanh.
function DanhGiaRow({ label, value, onChange }: { label: string; value: DanhGia3; onChange: (v: DanhGia3) => void }) {
  const { t } = useTranslation();
  const options = getDanhGiaOptions(t);
  return (
    <div className="flex flex-wrap items-center gap-2 rounded-xl bg-[var(--s100)] px-3 py-2">
      <span className="min-w-[150px] flex-1 text-sm font-medium text-ink">{label}</span>
      <div className="flex gap-1">
        {options.map((o) => {
          const active = value === o.value;
          const cls =
            o.value === "Co"
              ? active ? "bg-red-600 text-white ring-red-600" : "bg-white text-red-700 ring-red-300 hover:bg-red-50"
              : o.value === "Khong"
                ? active ? "bg-green-600 text-white ring-green-600" : "bg-white text-green-700 ring-green-300 hover:bg-green-50"
                : active ? "bg-gray-500 text-white ring-gray-500" : "bg-white text-ink-soft ring-line hover:bg-surface-2";
          return (
            <button
              key={o.value}
              type="button"
              onClick={() => onChange(o.value as DanhGia3)}
              className={`rounded-full px-3 py-1 text-xs font-semibold transition-colors ${cls}`}
            >
              {o.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}


// ---------- Đánh giá QL ----------

function QlSection({ kn, editable, onSaved }: { kn: KhieuNai; editable: boolean; onSaved: () => void }) {
  const { t } = useTranslation();
  const { showToast } = useToast();
  const danhGiaQlOpts = useSettingsOptions("danh_gia_cskh");

  const [form, setForm] = useState({
    danh_gia_ql: kn.danh_gia_ql ?? "",
    ql_chon_ngay_hen: kn.ql_chon_ngay_hen ?? "",
    ql_chon_ly_do: kn.ql_chon_ly_do ?? "",
  });

  // D4: giờ xử lý do hệ thống tính (tiếp nhận -> kết thúc | hiện tại), không nhập tay.
  const gioXuLy = fmtVN.gioXuLy(kn.ngay_tiep_nhan, kn.trang_thai === "Da ket thuc" ? kn.ngay_ket_thuc : null);

  const setField = <K extends keyof typeof form>(k: K, v: (typeof form)[K]) => setForm((p) => ({ ...p, [k]: v }));

  const serverForm = {
    danh_gia_ql: kn.danh_gia_ql ?? "",
    ql_chon_ngay_hen: kn.ql_chon_ngay_hen ?? "",
    ql_chon_ly_do: kn.ql_chon_ly_do ?? "",
  };
  const isDirty = editable && JSON.stringify(form) !== JSON.stringify(serverForm);

  const mutation = useMutation({
    mutationFn: () =>
      api.patch<{ khieuNai: KhieuNai }>(`/khieu-nai/${kn.id}`, {
        danh_gia_ql: form.danh_gia_ql.trim() === "" ? null : form.danh_gia_ql.trim(),
        ql_chon_ngay_hen: form.ql_chon_ngay_hen.trim() === "" ? null : form.ql_chon_ngay_hen.trim(),
        ql_chon_ly_do: form.ql_chon_ly_do.trim() === "" ? null : form.ql_chon_ly_do.trim(),
      }),
    onSuccess: () => {
      showToast(t("detail.ql.toastSuccess"), "success");
      onSaved();
    },
    onError: (err) => showToast(err instanceof ApiError ? t("detail.ql.toastErrorCode", { code: err.code }) : t("detail.ql.toastErrorDefault"), "error"),
  });

  const submit = (e: FormEvent) => {
    e.preventDefault();
    mutation.mutate();
  };

  if (!editable) {
    return (
      <>
        <div className="grid grid-cols-1 gap-x-3 gap-y-2 lg:grid-cols-3 lg:gap-y-1.5">
          <ReadField label={t("detail.ql.danhGiaQl")} value={kn.danh_gia_ql} />
          <ReadField label={t("detail.ql.gioXuLyHeThong")} value={kn.ql_gio_xu_ly_he_thong ?? gioXuLy} />
          <ReadField label={t("detail.ql.ngayHen")} value={kn.ql_chon_ngay_hen} />
          <ReadField label={t("detail.ql.lyDo")} value={kn.ql_chon_ly_do} />
          <ReadField label={t("detail.ql.nguoiDanhGia")} value={kn.ql_nguoi_danh_gia} />
          <ReadField label={t("detail.ql.ngayDanhGia")} value={fmtVN.dateTime(kn.ngay_ql_danh_gia)} />
        </div>
      </>
    );
  }

  return (
    <>
      <form onSubmit={submit} className="grid grid-cols-1 gap-x-3 gap-y-2 lg:grid-cols-3 lg:gap-y-1.5">
        <Field label={t("detail.ql.danhGiaQl")}>
          <Select
            options={(danhGiaQlOpts.data ?? []).map((o) => ({ value: o.gia_tri, label: o.gia_tri }))}
            placeholder={t("detail.ql.choosePlaceholder")}
            value={form.danh_gia_ql}
            onChange={(e) => setField("danh_gia_ql", e.target.value)}
          />
        </Field>
        <div>
          <p className="mb-1 text-xs font-medium text-ink-soft">{t("detail.ql.gioXuLyHeThong")}</p>
          <p className="rounded-xl bg-[var(--s100)] px-3 py-2 text-sm text-ink">{gioXuLy}</p>
          <p className="mt-1 text-xs text-ink-soft">{t("detail.ql.gioXuLyHint")}</p>
        </div>
        <Field label={t("detail.ql.ngayHen")}>
          <Input type="date" value={form.ql_chon_ngay_hen} onChange={(e) => setField("ql_chon_ngay_hen", e.target.value)} />
        </Field>
        <Field label={t("detail.ql.lyDo")} hint={t("detail.ql.lyDoHint")}>
          <Input value={form.ql_chon_ly_do} onChange={(e) => setField("ql_chon_ly_do", e.target.value)} />
        </Field>
        <ReadField label={t("detail.ql.nguoiDanhGia")} value={kn.ql_nguoi_danh_gia} />
        <ReadField label={t("detail.ql.ngayDanhGia")} value={kn.ngay_ql_danh_gia} />
        <div className="col-span-2 flex items-end justify-end sm:col-span-3">
          <Btn type="submit" variant="primary" disabled={mutation.isPending}>
            {mutation.isPending ? t("detail.ql.dangLuu") : t("detail.ql.luuButton")}
          </Btn>
        </div>
      </form>
    </>
  );
}

// ---------- Nhánh đổi máy ----------

function DoiMaySection({ kn, editable, onSaved }: { kn: KhieuNai; editable: boolean; onSaved: () => void }) {
  const { t } = useTranslation();
  const { showToast } = useToast();
  const lyDoChamOpts = useSettingsOptions("ly_do_cham");
  const boPhanBanGiaoOpts = useSettingsOptions("bo_phan_ban_giao");
  const [form, setForm] = useState({
    bo_phan_ban_giao: kn.bo_phan_ban_giao ?? "",
    ma_duyet_doi_linh_kien: kn.ma_duyet_doi_linh_kien ?? "",
    id_lada_phat_sinh: kn.id_lada_phat_sinh ?? "",
    ngay_ghi_nhan_doi_may: kn.ngay_ghi_nhan_doi_may ?? "",
    ngay_dong_doi_may: kn.ngay_dong_doi_may ?? "",
    giai_trinh_cham_doi_may: kn.giai_trinh_cham_doi_may ?? "",
    ket_qua_doi_may: kn.ket_qua_doi_may ?? "",
    nguoi_xac_nhan_doi_may: kn.nguoi_xac_nhan_doi_may ?? "",
  });

  const setField = <K extends keyof typeof form>(k: K, v: (typeof form)[K]) => setForm((p) => ({ ...p, [k]: v }));

  const serverForm = {
    bo_phan_ban_giao: kn.bo_phan_ban_giao ?? "", ma_duyet_doi_linh_kien: kn.ma_duyet_doi_linh_kien ?? "",
    id_lada_phat_sinh: kn.id_lada_phat_sinh ?? "", ngay_ghi_nhan_doi_may: kn.ngay_ghi_nhan_doi_may ?? "",
    ngay_dong_doi_may: kn.ngay_dong_doi_may ?? "", giai_trinh_cham_doi_may: kn.giai_trinh_cham_doi_may ?? "",
    ket_qua_doi_may: kn.ket_qua_doi_may ?? "", nguoi_xac_nhan_doi_may: kn.nguoi_xac_nhan_doi_may ?? "",
  };
  const isDirty = editable && JSON.stringify(form) !== JSON.stringify(serverForm);

  const mutation = useMutation({
    mutationFn: () => {
      const body: Record<string, string | null> = {};
      for (const [k, v] of Object.entries(form)) body[k] = v.trim() === "" ? null : v.trim();
      return api.patch<{ khieuNai: KhieuNai }>(`/khieu-nai/${kn.id}`, body);
    },
    onSuccess: () => {
      showToast(t("detail.doiMay.toastSuccess"), "success");
      onSaved();
    },
    onError: (err) => showToast(err instanceof ApiError ? t("detail.doiMay.toastErrorCode", { code: err.code }) : t("detail.doiMay.toastErrorDefault"), "error"),
  });

  const submit = (e: FormEvent) => {
    e.preventDefault();
    mutation.mutate();
  };

  if (!editable) {
    return (
      <>
        <p className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-ink-faint lg:text-[11px]">{t("detail.doiMay.headingDoiMay")}</p>
        <div className="grid grid-cols-1 gap-x-3 gap-y-2 lg:grid-cols-3 lg:gap-y-1.5">
          <ReadField label={t("detail.doiMay.idLadaPhatSinh")} value={kn.id_lada_phat_sinh} />
          {kn.id_lada_phat_sinh && (
            <ReadField
              label={t("detail.doiMay.ladaPsChot")}
              value={kn.lada_ps_ngay_chot
                ? `${fmtVN.dateTime(kn.lada_ps_ngay_chot)}${kn.lada_ps_trang_thai ? ` · ${kn.lada_ps_trang_thai}` : ""}`
                : t("detail.doiMay.ladaPsChuaChot")}
            />
          )}
          <ReadField label={t("detail.doiMay.maDuyetDoiLinhKien")} value={kn.ma_duyet_doi_linh_kien} />
          <ReadField label={t("detail.doiMay.ngayGhiNhanDoiMay")} value={kn.ngay_ghi_nhan_doi_may} />
          <ReadField label={t("detail.doiMay.ngayDongDoiMay")} value={kn.ngay_dong_doi_may} />
          <ReadField label={t("detail.doiMay.ketQuaDoiMay")} value={ketQuaDoiMayLabel(t, kn.ket_qua_doi_may)} />
          <ReadField label={t("detail.doiMay.nguoiXacNhanDoiMay")} value={kn.nguoi_xac_nhan_doi_may} />
        </div>
        <div className="mt-2">
          <ReadField label={t("detail.doiMay.giaiTrinhChamDoiMay")} value={kn.giai_trinh_cham_doi_may} />
        </div>

        <p className="mb-1.5 mt-3 border-t border-line pt-3 text-xs font-semibold uppercase tracking-wide text-ink-faint lg:text-[11px]">{t("detail.doiMay.headingKhac")}</p>
        <div className="grid grid-cols-2 gap-x-3 gap-y-1.5">
          <ReadField label={t("detail.doiMay.boPhanBanGiao")} value={kn.bo_phan_ban_giao} />
          <ReadField label={t("detail.doiMay.camCoReadLabel")} value={camCoLabel(t, kn.cam_co)} />
        </div>
      </>
    );
  }

  return (
    <>
      <form onSubmit={submit} className="flex flex-col gap-3">
        <fieldset className="nhom">
          <legend className="px-1 text-xs font-semibold uppercase tracking-wide text-ink-faint lg:text-[11px]">{t("detail.doiMay.headingDoiMay")}</legend>
          <div className="grid grid-cols-1 gap-x-3 gap-y-2 lg:grid-cols-3">
            <Field label={t("detail.doiMay.idLadaPhatSinh")}>
              <Input value={form.id_lada_phat_sinh} onChange={(e) => setField("id_lada_phat_sinh", e.target.value)} />
            </Field>
            <Field label={t("detail.doiMay.maDuyetDoiLinhKien")}>
              <Input value={form.ma_duyet_doi_linh_kien} onChange={(e) => setField("ma_duyet_doi_linh_kien", e.target.value)} />
            </Field>
            <Field label={t("detail.doiMay.ketQuaDoiMay")}>
              <Select
                options={getKetQuaDoiMayOptions(t)}
                placeholder={t("detail.doiMay.choosePlaceholder")}
                value={form.ket_qua_doi_may}
                onChange={(e) => setField("ket_qua_doi_may", e.target.value)}
              />
            </Field>
            <Field label={t("detail.doiMay.ngayGhiNhanDoiMay")}>
              <Input type="date" value={form.ngay_ghi_nhan_doi_may} onChange={(e) => setField("ngay_ghi_nhan_doi_may", e.target.value)} />
            </Field>
            <Field label={t("detail.doiMay.ngayDongDoiMay")}>
              <Input type="date" value={form.ngay_dong_doi_may} onChange={(e) => setField("ngay_dong_doi_may", e.target.value)} />
            </Field>
            <Field label={t("detail.doiMay.nguoiXacNhanDoiMay")}>
              <Input value={form.nguoi_xac_nhan_doi_may} onChange={(e) => setField("nguoi_xac_nhan_doi_may", e.target.value)} />
            </Field>
            <div className="lg:col-span-3">
              <Field label={t("detail.doiMay.giaiTrinhChamDoiMay")} hint={t("detail.doiMay.giaiTrinhChamHint")}>
                <Combobox
                  options={(lyDoChamOpts.data ?? []).map((o) => ({ value: o.gia_tri, label: o.gia_tri }))}
                  value={form.giai_trinh_cham_doi_may}
                  onChange={(v) => setField("giai_trinh_cham_doi_may", v)}
                />
              </Field>
            </div>
          </div>
        </fieldset>

        <fieldset className="nhom">
          <legend className="px-1 text-xs font-semibold uppercase tracking-wide text-ink-faint lg:text-[11px]">{t("detail.doiMay.headingKhac")}</legend>
          <div className="grid grid-cols-1 gap-x-3 gap-y-2 sm:grid-cols-2">
            <Field label={t("detail.doiMay.boPhanBanGiao")}>
              <Combobox
                options={(boPhanBanGiaoOpts.data ?? []).map((o) => ({ value: o.gia_tri, label: o.gia_tri }))}
                value={form.bo_phan_ban_giao}
                onChange={(v) => setField("bo_phan_ban_giao", v)}
              />
            </Field>
            <div className="text-xs text-ink-soft">
              <span className="mb-1 block font-medium">{t("detail.doiMay.camCoEditLabel")}</span>
              <span>{t("detail.doiMay.camCoEditNote")}</span>
            </div>
          </div>
        </fieldset>

        <div className="flex justify-end">
          <Btn type="submit" variant="primary" disabled={mutation.isPending}>
            {mutation.isPending ? t("detail.doiMay.dangLuu") : t("detail.doiMay.luuButton")}
          </Btn>
        </div>
      </form>
    </>
  );
}

// ---------- Tiến trình & lịch sử ----------

function useNameMap() {
  const q = useQuery({
    queryKey: ["nguoi-directory"],
    queryFn: () => api.get<{ items: { email: string; ten: string | null }[] }>("/auth/nguoi-directory"),
    staleTime: 5 * 60_000,
  });
  return useMemo(() => {
    const m = new Map<string, string>();
    (q.data?.items ?? []).forEach((r) => { if (r.ten) m.set(r.email, r.ten); });
    return (email: string | null | undefined) => (email ? m.get(email) ?? email : "—");
  }, [q.data]);
}

function getLsLabel(t: TFn): Record<string, string> {
  return {
    tao_moi: t("detail.tienTrinh.lsLabel.taoMoi"),
    cap_nhat: t("detail.tienTrinh.lsLabel.capNhat"),
    chuyen_trang_thai: t("detail.tienTrinh.lsLabel.chuyenTrangThai"),
    danh_gia_loi: t("detail.tienTrinh.lsLabel.danhGiaLoi"),
    danh_gia_ql: t("detail.tienTrinh.lsLabel.danhGiaQl"),
    huy: t("detail.tienTrinh.lsLabel.huy"),
    mo_lai: t("detail.tienTrinh.lsLabel.moLai"),
    phu_trach: t("detail.tienTrinh.lsLabel.phuTrach"),
    tiep_nhan: t("detail.tienTrinh.lsLabel.tiepNhan"),
  };
}

// Nhãn field ngắn gọn cho log "cập nhật 1 trường" (item: badge cụ thể thay vì chung chung).
function getLichSuFieldLabel(t: TFn): Record<string, string> {
  return {
    id_crm_karofi: t("detail.tienTrinh.fieldLabel.idCrmKarofi"),
    id_lada: t("detail.tienTrinh.fieldLabel.idLada"),
    id_truy_van: t("detail.tienTrinh.fieldLabel.idTruyXuat"),
    nguon: t("detail.tienTrinh.fieldLabel.nguon"),
    ten_khach: t("detail.tienTrinh.fieldLabel.tenKhach"),
    sdt_khach: t("detail.tienTrinh.fieldLabel.sdtKhach"),
    muc_do: t("detail.tienTrinh.fieldLabel.mucDo"),
    nhom_van_de: t("detail.tienTrinh.fieldLabel.nhomVanDe"),
    van_de_dau_vao: t("detail.tienTrinh.fieldLabel.vanDeDauVao"),
    cam_co: t("detail.tienTrinh.fieldLabel.camCo"),
    trang_thai: t("detail.tienTrinh.fieldLabel.trangThai"),
    nguoi_phu_trach: t("detail.tienTrinh.fieldLabel.nguoiPhuTrach"),
    loi_nha_san_xuat: t("detail.tienTrinh.fieldLabel.loiNhaSanXuat"),
    loi_lap_dat: t("detail.tienTrinh.fieldLabel.loiLapDat"),
    loi_thai_do_ktv: t("detail.tienTrinh.fieldLabel.loiThaiDoKtv"),
    loi_quy_trinh_nskx: t("detail.tienTrinh.fieldLabel.loiQuyTrinhNskx"),
  };
}

type LsTone = "blue" | "violet" | "teal" | "amber" | "green" | "red" | "gray";

// Học theo phong cách timeline "GT tồn" — mỗi hành động hệ thống có 1 badge riêng, cụ thể
// (vd "Cập nhật ID CRM" thay vì chung chung "Cập nhật thông tin") thay vì show mỗi
// LS_LABEL[hanh_dong] như trước.
function lichSuBadge(t: TFn, l: LichSu): { badge: string; tone: LsTone } {
  switch (l.hanh_dong) {
    case "tao_moi":
      return { badge: t("detail.tienTrinh.badge.taoPhanAnh"), tone: "green" };
    case "cap_nhat": {
      const fields = (l.truong ?? "").split(",").filter(Boolean);
      if (fields.length === 1) {
        const label = getLichSuFieldLabel(t)[fields[0]] ?? fields[0];
        return { badge: t("detail.tienTrinh.badge.capNhatField", { label }), tone: fields[0] === "id_crm_karofi" ? "teal" : fields[0] === "id_lada" ? "violet" : "blue" };
      }
      return { badge: t("detail.tienTrinh.badge.capNhatThongTin"), tone: "blue" };
    }
    case "danh_gia_loi":
      return { badge: t("detail.tienTrinh.badge.chotLoi"), tone: "amber" };
    case "danh_gia_ql":
      return { badge: t("detail.tienTrinh.badge.danhGiaQl"), tone: "amber" };
    case "chuyen_trang_thai":
      return l.gia_tri_moi === "Da ket thuc"
        ? { badge: t("detail.tienTrinh.badge.chotKetThuc"), tone: "green" }
        : { badge: t("detail.tienTrinh.badge.dongCa"), tone: "blue" };
    case "mo_lai":
      return { badge: t("detail.tienTrinh.badge.moLaiCa"), tone: "amber" };
    case "huy":
      return { badge: t("detail.tienTrinh.badge.huyPhanAnh"), tone: "red" };
    case "phu_trach":
      return { badge: t("detail.tienTrinh.badge.doiNguoiPhuTrach"), tone: "gray" };
    case "tiep_nhan":
      return { badge: t("detail.tienTrinh.badge.tiepNhan"), tone: "green" };
    default:
      return { badge: getLsLabel(t)[l.hanh_dong] ?? l.hanh_dong, tone: "gray" };
  }
}

function lichSuSummary(t: TFn, l: LichSu): string {
  if (l.hanh_dong === "danh_gia_loi") {
    const label = getLichSuFieldLabel(t)[l.truong ?? ""] ?? l.truong ?? "";
    return `${label}: ${translateDanhGia((l.gia_tri_moi ?? null) as DanhGia3 | null)}`;
  }
  return l.gia_tri_moi ?? "";
}

/** gom ghi chu tien trinh + lich su thanh 1 dong su kien (moi nhat truoc), kem moc C1..C6 de loc */
function dungSuKien(t: TFn, nameOf: (e: string | null | undefined) => string, items: TienTrinh[], lichSu: LichSu[]): (TimelineEvent & { moc: number })[] {
  return [
    ...items.map((item) => ({
      key: `t-${item.id}`,
      tone: "violet" as LsTone,
      badge: t("detail.tienTrinh.ghiChuTienTrinhBadge"),
      time: fmtVN.dateTime(item.ngay_tao),
      sortMs: parseVnNaive(item.ngay_tao),
      actor: nameOf(item.nguoi_tao),
      summary: [item.noi_dung_ghi_chep, item.ly_do_xu_ly_cham ? t("detail.tienTrinh.lyDoChamSummary", { reason: item.ly_do_xu_ly_cham }) : null].filter(Boolean).join("\n"),
      moc: 3,
    })),
    ...lichSu.map((l) => {
      const { badge, tone } = lichSuBadge(t, l);
      return {
        key: `l-${l.id}`,
        tone,
        badge,
        time: fmtVN.dateTime(l.thoi_diem),
        sortMs: parseVnNaive(l.thoi_diem),
        actor: nameOf(l.nguoi),
        summary: lichSuSummary(t, l),
        moc: mocCuaLichSu(l),
      };
    }),
  ].sort((a, b) => b.sortMs - a.sortMs);
}

function TienTrinhSection({
  id,
  items,
  lichSu,
  canThem,
  onSaved,
  addOnly,
  overdue,
  loc,
}: {
  id: string;
  items: TienTrinh[];
  lichSu: LichSu[];
  canThem: boolean;
  onSaved: () => void;
  addOnly?: boolean;
  overdue?: boolean;
  /** chi hien su kien thuoc moc C{loc} (bam moc tren dai luong) */
  loc?: number | null;
}) {
  const { t } = useTranslation();
  const { showToast } = useToast();
  const nameOf = useNameMap();
  const lyDoChamOpts = useSettingsOptions("ly_do_cham");
  const [noiDung, setNoiDung] = useState("");
  const [lyDo, setLyDo] = useState("");

  const mutation = useMutation({
    mutationFn: () =>
      api.post<{ tienTrinh: TienTrinh }>(`/khieu-nai/${id}/tien-trinh`, {
        noi_dung_ghi_chep: noiDung.trim() === "" ? undefined : noiDung.trim(),
        ly_do_xu_ly_cham: lyDo.trim() === "" ? undefined : lyDo.trim(),
      }),
    onSuccess: () => {
      setNoiDung("");
      setLyDo("");
      showToast(t("detail.tienTrinh.toastSuccess"), "success");
      onSaved();
    },
    onError: (err) => showToast(err instanceof ApiError ? t("detail.tienTrinh.toastErrorCode", { code: err.code }) : t("detail.tienTrinh.toastErrorDefault"), "error"),
  });

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (overdue) {
      if (!noiDung.trim() || !lyDo.trim()) {
        showToast(t("detail.tienTrinh.validationQuaHan"), "error");
        return;
      }
    } else if (!noiDung.trim() && !lyDo.trim()) {
      return;
    }
    mutation.mutate();
  };

  const events = dungSuKien(t, nameOf, items, lichSu).filter((e) => loc == null || e.moc === loc);

  const addForm = (
    <form onSubmit={submit} className="mb-4 flex flex-col gap-2">
      <Field label={t("detail.tienTrinh.noiDungGhiChep")}>
        <Textarea rows={addOnly ? 4 : 2} value={noiDung} onChange={(e) => setNoiDung(e.target.value)} placeholder={t("detail.tienTrinh.placeholderGhiChu")} autoFocus={addOnly} />
      </Field>
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
        <div className="flex-1">
          <Field label={t("detail.tienTrinh.lyDoCham")}>
            <Combobox
              options={(lyDoChamOpts.data ?? []).map((o) => ({ value: o.gia_tri, label: o.gia_tri }))}
              value={lyDo}
              onChange={setLyDo}
            />
          </Field>
        </div>
        <Btn type="submit" variant="primary" disabled={mutation.isPending}>
          {mutation.isPending ? t("detail.tienTrinh.dangLuu") : t("detail.tienTrinh.themGhiChu")}
        </Btn>
      </div>
    </form>
  );

  if (addOnly) return addForm;

  return (
    <>
      {canThem && addForm}

      <Timeline events={events} />
    </>
  );
}

// ---------- Hanh dong dong ca / chot / huy (v1.091: nut nam tren THANH VIEC ghim day) ----------

function useHanhDong(kn: KhieuNai | undefined, user: AppUser, onDone: () => void, onError: (msg: string) => void) {
  const { t } = useTranslation();
  const lyDoHuyOptions = getLyDoHuyOptions(t);
  const [confirmChot, setConfirmChot] = useState(false);
  const [huyOpen, setHuyOpen] = useState(false);
  const [lyDoHuy, setLyDoHuy] = useState(lyDoHuyOptions[0]);
  const [ghiChuHuy, setGhiChuHuy] = useState("");
  const id = kn?.id ?? "";

  const dongCaM = useMutation({
    mutationFn: () => api.post<{ ok: true }>(`/khieu-nai/${id}/dong-ca`),
    onSuccess: onDone,
    onError: (err) => onError(err instanceof ApiError ? mapDongCaError(t, err.code) : t("detail.action.dongCaFailedDefault")),
  });
  const chot = useMutation({
    mutationFn: () => api.post<{ ok: true }>(`/khieu-nai/${id}/chot`),
    onSuccess: () => { setConfirmChot(false); onDone(); },
    onError: (err) => {
      setConfirmChot(false);
      onError(
        err instanceof ApiError
          ? err.code === "CAN_DANH_GIA_QL"
            ? t("detail.action.errorCanDanhGiaQl")
            : err.code === "CAN_DANH_GIA_DAY_DU"
              ? t("detail.action.errorCanDanhGiaDayDu")
              : err.code === "CAN_PHAN_LOAI_VAN_DE"
              ? t("taoNhanh.errCanPhanLoai")
              : err.code === "QUA_HAN_GIAI_TRINH"
                ? t("detail.action.errorQuaHanGiaiTrinhChot")
                : t("detail.action.chotFailedCode", { code: err.code })
          : t("detail.action.chotFailedDefault"),
      );
    },
  });
  // TDH-048: "Xu ly xong" chi hien khi quy tac ket_thuc dang BAT.
  const [confirmXong, setConfirmXong] = useState(false);
  const cheDo = useQuery({ queryKey: ["tdh-che-do"], queryFn: () => api.get<{ ket_thuc: string }>("/tu-dong-hoa/che-do"), staleTime: 60_000 });
  const xong = useMutation({
    mutationFn: () => api.post<{ ok: true; ket_thuc: boolean; ly_do: string | null }>(`/khieu-nai/${id}/xu-ly-xong`),
    onSuccess: () => { setConfirmXong(false); onDone(); },
    onError: (err) => { setConfirmXong(false); onError(err instanceof ApiError ? mapDongCaError(t, err.code) : t("detail.action.dongCaFailedDefault")); },
  });
  const huy = useMutation({
    mutationFn: () => api.post<{ ok: true }>(`/khieu-nai/${id}/huy`, { ly_do_huy: lyDoHuy, ghi_chu: ghiChuHuy.trim() || undefined }),
    onSuccess: () => { setHuyOpen(false); onDone(); },
    onError: (err) => onError(err instanceof ApiError ? t("detail.action.huyFailedCode", { code: err.code }) : t("detail.action.huyFailedDefault")),
  });

  if (!kn) {
    const khong = () => {};
    return { canXong: false, moXong: khong, canDongCa: false, dongCaReady: false, dongCa: khong, canChot: false, chotReady: false, moChot: khong, canHuy: false, moHuy: khong, dialogs: null as ReactNode };
  }
  const canXong = cheDo.data?.ket_thuc === "bat" && kn.trang_thai === "Dang xu ly" && ["CSKH", "TN CSKH", "QL", "Admin"].includes(user.vai_tro ?? "");
  const canDongCa = (user.vai_tro === "TN CSKH" || user.vai_tro === "Admin") && kn.trang_thai === "Dang xu ly";
  const dongCaReady = dongCaChecklist(t, kn).every((c) => c.ok);
  // QL/Admin duoc chot thang tu "Dang xu ly" - bo qua buoc "Dong ca" cua TN CSKH (yeu cau ra soat
  // 2026-09) - nhung van phai du 4 loi + ket luan (dieu kien von do "Dong ca" dam nhan).
  const chotTrucTiep = kn.trang_thai === "Dang xu ly";
  const canChot = (user.vai_tro === "QL" || user.vai_tro === "Admin") && (kn.trang_thai === "Cho chot ket thuc" || chotTrucTiep);
  const chotReady = !chotTrucTiep || dongCaChecklist(t, kn).every((c) => c.ok);
  const canHuy =
    (user.vai_tro === "CSKH" || user.vai_tro === "TN CSKH" || user.vai_tro === "QL" || user.vai_tro === "Admin") &&
    kn.trang_thai !== "Da ket thuc" && kn.trang_thai !== "Huy";

  const dongCa = () => {
    if (!dongCaReady) { onError(t("detail.action.dongCaTitle")); return; }
    if (!dongCaM.isPending) dongCaM.mutate();
  };
  const moChot = () => {
    if (!chotReady) { onError(t("detail.action.chotTitle")); return; }
    setConfirmChot(true);
  };

  const dialogs = (
    <>
      {confirmChot && (
        <ConfirmBox
          title={t("detail.action.xacNhanChotTitle")}
          body={
            <div className="box" style={{ padding: "4px 18px" }}>
              <div className="rf"><span className="rf-l">{t("detail.action.maDon")}</span><span className="rf-v mono">{kn.id}</span></div>
              <div className="rf"><span className="rf-l">{t("detail.action.ketLuanPhanAnhLabel")}</span><span className="rf-v">{translateDanhGia(kn.ket_luan_khieu_nai)}</span></div>
              <div className="rf"><span className="rf-l">{t("detail.action.danhGiaQlLabel")}</span><span className="rf-v">{kn.danh_gia_ql || t("detail.action.danhGiaQlChuaNhap")}</span></div>
            </div>
          }
          note={<>{chotTrucTiep && <div className="note" style={{ marginTop: 12 }}>{t("detail.action.chotThangNote")}</div>}<p className="muted" style={{ fontSize: 13, margin: "10px 0 0" }}>{t("detail.action.sauKhiChotNote")}</p></>}
          confirmLabel={chot.isPending ? t("detail.action.dangChot") : t("detail.action.chot")}
          confirmDisabled={chot.isPending || !kn.danh_gia_ql || !chotReady}
          onConfirm={() => chot.mutate()}
          onCancel={() => setConfirmChot(false)}
        />
      )}
      {confirmXong && (
        <ConfirmBox
          title={t("tuDongHoa.xuLyXong")}
          body={
            <div className="box" style={{ padding: "4px 18px" }}>
              <div className="rf"><span className="rf-l">{t("detail.action.maDon")}</span><span className="rf-v mono">{kn.id}</span></div>
              {([["detail.checklist.loiNsx", kn.loi_nha_san_xuat], ["detail.checklist.loiLapDat", kn.loi_lap_dat], ["detail.checklist.loiThaiDoKtv", kn.loi_thai_do_ktv], ["detail.checklist.loiQuyTrinhNskx", kn.loi_quy_trinh_nskx], ["detail.checklist.ketLuan", kn.ket_luan_khieu_nai]] as const).map(([k, v]) => (
                <div key={k} className="rf"><span className="rf-l">{t(k)}</span><span className="rf-v">{!v || v === "Chua danh gia" ? `${translateDanhGia("Khong")} (${t("tuDongHoa.macDinh")})` : translateDanhGia(v)}</span></div>
              ))}
            </div>
          }
          note={<p className="muted" style={{ fontSize: 13, margin: "10px 0 0" }}>{t("tuDongHoa.ghiChuXong")}</p>}
          confirmLabel={t("tuDongHoa.xuLyXong")}
          confirmDisabled={xong.isPending}
          onConfirm={() => xong.mutate()}
          onCancel={() => setConfirmXong(false)}
        />
      )}
      {huyOpen && (
        <ConfirmBox
          title={t("detail.action.huyTitle")}
          body={
            <>
              <p style={{ margin: "0 0 10px" }}>{t("detail.action.maDon")}<b className="mono">{kn.id}</b></p>
              <label className="fl">{t("detail.action.lyDoHuyLabel")}</label>
              <select className="inp" value={lyDoHuy} onChange={(e) => setLyDoHuy(e.target.value)}>
                {lyDoHuyOptions.map((v) => <option key={v} value={v}>{v}</option>)}
              </select>
              <label className="fl" style={{ marginTop: 10 }}>{t("detail.action.ghiChuThemLabel")}</label>
              <textarea className="inp" rows={3} value={ghiChuHuy} onChange={(e) => setGhiChuHuy(e.target.value)} />
            </>
          }
          confirmLabel={huy.isPending ? t("detail.action.dangHuy") : t("detail.action.xacNhanHuy")}
          confirmDisabled={huy.isPending || !lyDoHuy}
          danger
          onConfirm={() => huy.mutate()}
          onCancel={() => setHuyOpen(false)}
        />
      )}
    </>
  );
  return { canXong, moXong: () => setConfirmXong(true), canDongCa, dongCaReady, dongCa, canChot, chotReady, moChot, canHuy, moHuy: () => setHuyOpen(true), dialogs };
}

// v1.091: hop xac nhan = tam truot cua khung (nut chinh tim / do khi nguy hiem), thay hop tu ve cu
function ConfirmBox({
  title, body, note, confirmLabel, confirmDisabled, danger, onConfirm, onCancel,
}: {
  title: string;
  body: ReactNode;
  note?: ReactNode;
  confirmLabel: string;
  confirmDisabled?: boolean;
  danger?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const { t } = useTranslation();
  return (
    <TamTruot
      tieuDe={title}
      onClose={onCancel}
      ft={<>
        <button type="button" className="btn" onClick={onCancel}>{t("detail.action.confirmBoxNo")}</button>
        <span style={{ flex: 1 }} />
        <button type="button" className={`btn ${danger ? "warn" : "pri"}`} disabled={confirmDisabled} onClick={onConfirm}>{confirmLabel}</button>
      </>}
    >
      {body}
      {note}
    </TamTruot>
  );
}

function mapDongCaError(t: TFn, code: string): string {
  if (code === "CAN_PHAN_LOAI_VAN_DE") return t("taoNhanh.errCanPhanLoai");
  if (code === "CAN_DANH_GIA_DAY_DU") return t("detail.action.dongCaError.canDanhGiaDayDu");
  if (code === "INVALID_STATE") return t("detail.action.dongCaError.invalidState");
  if (code === "QUA_HAN_GIAI_TRINH") return t("detail.action.dongCaError.quaHanGiaiTrinh");
  return t("detail.action.dongCaError.default", { code });
}

// v1.091: dai LUONG XU LY 6 moc (giong demo): moi moc co ngay + nhan (nguoi / Han GT / so loi...), moc xong xanh, dang lam cam,
// ca huy = moc chua toi mo + vien dut. Bam 1 moc = loc "Tien trinh & lich su" theo moc do (bam lai = bo loc).
function LuongXuLy({ kn, lichSu, soGhiChu, han, quaHan, nameOf, loc, onLoc }: {
  kn: KhieuNai; lichSu: LichSu[]; soGhiChu: number; han?: string | null; quaHan: boolean;
  nameOf: (e: string | null | undefined) => string; loc: number | null; onLoc: (i: number) => void;
}) {
  const { t } = useTranslation();
  const tt = kn.trang_thai;
  const huy = tt === "Huy";
  const moiNhat = (f: (l: LichSu) => boolean) => lichSu.filter(f).sort((a, b) => parseVnNaive(b.thoi_diem) - parseVnNaive(a.thoi_diem))[0];
  const lsNhan = moiNhat((l) => l.hanh_dong === "tiep_nhan");
  const lsDg = moiNhat((l) => l.hanh_dong === "danh_gia_loi");
  const lsDong = moiNhat((l) => l.hanh_dong === "chuyen_trang_thai" && l.gia_tri_moi === "Cho chot ket thuc");
  const du = duDanhGia(kn);
  const nLoi = [kn.loi_nha_san_xuat, kn.loi_lap_dat, kn.loi_thai_do_ktv, kn.loi_quy_trinh_nskx].filter((v) => v === "Co").length;
  const daNhan = tt !== "Cho tiep nhan" && !(huy && !lsNhan && !kn.nguoi_phu_trach);
  const daDong = tt === "Cho chot ket thuc" || tt === "Da ket thuc";
  type Tg = [string, string] | null;
  const moc: { l: string; d: string; s: "done" | "cur" | "" | "skip"; tg: Tg }[] = [
    { l: t("gd.ct.moc.c1"), d: ngayGon(kn.ngay_tiep_nhan), s: "done", tg: kn.nguoi_tao ? ["ok", tenNgan(nameOf(kn.nguoi_tao))] : null },
    {
      l: t("gd.ct.moc.c2"), d: daNhan ? ngayGon(lsNhan?.thoi_diem) : "", s: daNhan ? "done" : tt === "Cho tiep nhan" ? "cur" : "",
      tg: daNhan ? (kn.nguoi_phu_trach ? ["ok", tenNgan(nameOf(kn.nguoi_phu_trach))] : null)
        : tt === "Cho tiep nhan" ? ["wait", t("gd.ct.tg.cho", { h: Math.max(0, Math.round((Date.now() - parseVnNaive(kn.ngay_tiep_nhan)) / 3_600_000)) })] : null,
    },
    {
      l: t("gd.ct.moc.c3"), d: "", s: daDong ? "done" : tt === "Dang xu ly" ? "cur" : "",
      tg: tt === "Dang xu ly" ? (quaHan ? ["late", t("gd.ct.tg.quaHanGt")] : han ? ["wait", t("gd.ct.tg.hanGt", { d: ngayGon(han) })] : null)
        : daDong ? ["ok", t("gd.ct.tg.ghiChu", { n: soGhiChu })] : null,
    },
    {
      l: t("gd.ct.moc.c4"), d: du ? ngayGon(lsDg?.thoi_diem) : "", s: du && tt !== "Cho tiep nhan" ? "done" : tt === "Dang xu ly" ? "cur" : "",
      tg: du && tt !== "Cho tiep nhan" ? (nLoi ? ["late", t("gd.ct.tg.nLoi", { n: nLoi })] : ["ok", t("gd.ct.tg.khongLoi")])
        : tt === "Dang xu ly" ? ["wait", `${soDaDanhGia(kn)}/5`] : null,
    },
    { l: t("gd.ct.moc.c5"), d: daDong ? ngayGon(lsDong?.thoi_diem) : "", s: daDong ? "done" : "", tg: daDong ? ["ok", t("gd.ct.tg.daDong")] : null },
    {
      l: t("gd.ct.moc.c6"), d: tt === "Da ket thuc" ? ngayGon(kn.ngay_ket_thuc) : "", s: tt === "Da ket thuc" ? "done" : tt === "Cho chot ket thuc" ? "cur" : "",
      tg: tt === "Da ket thuc" ? (kn.danh_gia_ql ? ["ok", kn.danh_gia_ql] : null)
        : tt === "Cho chot ket thuc" ? ["wait", kn.danh_gia_ql ? t("gd.ct.tg.sanSangChot") : t("gd.ct.tg.choDgQl")] : null,
    },
  ];
  if (huy) moc.forEach((m, i) => { if (i > 0 && m.s !== "done") { m.s = "skip"; m.tg = null; } });
  return (
    <div className="flow" style={{ marginTop: 4 }}>
      {moc.map((m, i) => (
        <div
          key={i}
          className={`st bam ${m.s === "done" ? "done" : m.s === "cur" ? "cur" : ""}${loc === i + 1 ? " loc" : ""}`}
          style={m.s === "skip" ? { opacity: 0.5 } : undefined}
          title={`C${i + 1} · ${m.l}`}
          onClick={() => onLoc(i + 1)}
        >
          <div className="dot" style={m.s === "skip" ? { borderStyle: "dashed" } : undefined}>{m.s === "done" ? "✓" : i + 1}</div>
          <div className="k">C{i + 1}</div>
          <div className="nm">C{i + 1} · {m.l}</div>
          <div className="dl tnum">{m.d}</div>
          {m.tg && <span className={`tg ${m.tg[0]}`}>{m.tg[1]}</span>}
        </div>
      ))}
    </div>
  );
}
