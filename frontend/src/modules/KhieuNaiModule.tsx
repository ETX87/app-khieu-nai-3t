import { useEffect, useRef, useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { api, ApiError } from "../api/client";
import type { AppUser, KhieuNai, KhieuNaiStats } from "../api/types";
import { useSettingsOptions } from "../api/useSettingsOptions";
import { fmtVN } from "../lib/formatVN";
import { mucDoTone, MUC_DO_CARD_BG, MUC_DO_CARD_HOVER_BG, vipGlowClass, sortMucDoOptions } from "../lib/severity";
import { Btn } from "../components/ui/Btn";
import { Select } from "../components/ui/Select";
import { Input } from "../components/ui/Input";
import { Clip, Table, type TableColumn } from "../components/ui/Table";
import { Badge, StatusBadge } from "../components/ui/Badge";
import { Modal } from "../components/ui/Modal";
import { useToast } from "../components/ui/Toast";
import { KhieuNaiForm, type KhieuNaiFormHandle, type KhieuNaiFormHeaderState, NGUON_LABEL } from "./KhieuNaiForm";
import { ChonCachTaoModal, TaoNhanhModal } from "./TaoNhanh";
import { KhieuNaiDetail } from "./KhieuNaiDetail";
import { KhieuNaiCard } from "./KhieuNaiCard";
import { FilterSelect } from "../components/ui/FilterSelect";
import { daDongBo, laIdCrmSai } from "../lib/crm";
import { MocTonBadge, MocTonChips } from "../lib/mocTon";
import { LoiIconLegend, LoiIcons } from "../lib/loiIcons";
import { useThanhTren, TamTruot } from "../gd/ThanhTren";
import { ThanhViec } from "../components/ThanhViec";
import { useMenuPhu, MucMenu, NhomMenu } from "../layout/AppShell";

function getStatusOptions(t: (k: string) => string) {
  return [
    { value: "Cho tiep nhan", label: t("list.statusOption.choTiepNhan") },
    { value: "Dang xu ly", label: t("list.statusOption.dangXuLy") },
    { value: "Cho chot ket thuc", label: t("list.statusOption.choChotKetThuc") },
    { value: "Da ket thuc", label: t("list.statusOption.daKetThuc") },
    { value: "Huy", label: t("list.statusOption.huy") },
  ];
}

function getSortOptions(t: (k: string) => string) {
  return [
    { value: "ngay_tiep_nhan|desc", label: t("list.sortOption.newest") },
    { value: "ngay_tiep_nhan|asc", label: t("list.sortOption.oldest") },
    { value: "ngay_thay_doi|desc", label: t("list.sortOption.updatedRecent") },
    { value: "muc_do|asc", label: t("list.sortOption.severityAsc") },
  ];
}

function getPageSizeOptions(t: (k: string, o?: Record<string, unknown>) => string) {
  return [
    { value: "20", label: t("list.pageSizeOption", { n: 20 }) },
    { value: "50", label: t("list.pageSizeOption", { n: 50 }) },
    { value: "100", label: t("list.pageSizeOption", { n: 100 }) },
  ];
}

const FILTER_KEY = "khieunai_list_filter";

interface ListResponse {
  items: KhieuNai[];
  total: number;
  totalIsApprox?: boolean;
  page: number;
  pageSize: number;
}

const NGUOI_TAO_VAI_TRO_OPTIONS = [
  { value: "NV Sale", label: "NV Sale" },
  { value: "Tổng đài viên", label: "Tổng đài viên" },
];

function getTonToiThieuOptions(t: (k: string, o?: Record<string, unknown>) => string) {
  return [
    { value: "3", label: t("list.tonToiThieuDays", { n: 3 }) },
    { value: "7", label: t("list.tonToiThieuDays", { n: 7 }) },
    { value: "14", label: t("list.tonToiThieuDays", { n: 14 }) },
    { value: "30", label: t("list.tonToiThieuDays", { n: 30 }) },
  ];
}

interface Filters {
  trangThai: string;
  nguon: string; // "" | "Lada" (NSKX) | "CRM" (3T) | "PLP" - cac nut loc nhanh tren toolbar
  loaiKh: string; // "" | "thuong" | "vip" | "vip6h" (VIP xu ly qua 6 gio, ke ca ca da dong)
  mucDo: string;
  nhomVanDe: string;
  nhomYeuCau: string;
  tuNgay: string;
  denNgay: string;
  chuaDongBo: string; // "" | "1" (tat ca ton CRM) | "cho" (cho dong bo) | "sai" (ID CRM sai)
  choTnCskh: boolean;
  quaHanGiaiTrinh: boolean;
  caCuaToi: boolean;
  nguoiTaoVaiTro: string;
  tonToiThieu: string;
  thangDong: string; // "YYYY-MM" - loc theo thang cua ngay_ket_thuc
  mocTon: string[]; // cac khoa MOC_TON dang chon (chon nhieu)
  tinh: string; // khop ca tinh cu lan tinh moi
  quanHuyen: string; // quan/huyen cu hoac phuong/xa moi thuoc tinh dang chon
  loi: string; // loai loi da chot - xem getLoiOptions
  q: string;
  sort: string; // "field|dir"
  pageSize: string;
}

function getCrmTrangThaiOptions(t: (k: string) => string) {
  return [
    { value: "1", label: t("list.crmOption.all") },
    { value: "cho", label: t("list.crmOption.cho") },
    { value: "da", label: t("list.crmOption.da") },
    { value: "sai", label: t("list.crmOption.sai") },
  ];
}

// Loai loi da chot (ket luan khieu nai da danh gia) - khop tham so "loi" cua GET /khieu-nai.
function getLoiOptions(t: (k: string) => string) {
  return [
    { value: "da_chot", label: t("list.errOption.daChot") },
    { value: "co_loi", label: t("list.errOption.coLoi") },
    { value: "khong_loi", label: t("list.errOption.khongLoi") },
    { value: "nsx", label: t("list.errOption.nsx") },
    { value: "lap_dat", label: t("list.errOption.lapDat") },
    { value: "thai_do_ktv", label: t("list.errOption.thaiDoKtv") },
    { value: "quy_trinh_nskx", label: t("list.errOption.quyTrinhNskx") },
  ];
}

function getNguonQuickOptions(t: (k: string) => string) {
  return [
    { value: "", label: t("list.all") },
    { value: "Lada", label: t("congTyPicker.nskx") },
    { value: "CRM", label: t("congTyPicker.t3") },
    { value: "PLP", label: t("congTyPicker.plp") },
  ];
}

function getLoaiKhQuickOptions(t: (k: string) => string) {
  return [
    { value: "", label: t("list.all"), title: undefined },
    { value: "thuong", label: t("list.loaiKh.thuong"), title: undefined },
    { value: "vip", label: t("list.loaiKh.vip"), title: undefined },
    { value: "vip6h", label: t("list.loaiKh.vip6h"), title: t("list.loaiKh.vip6hTitle") },
  ];
}

// Gia tri gia (khong trung voi trang_thai that nao) danh cho nut "Tat ca ton" - map sang query
// param rieng "chua_dong" o backend (trang_thai NOT IN Da ket thuc/Huy) thay vi trang_thai = ?.
const TRANG_THAI_TON = "__ton__";
// Nut chua chon hien ten rut gon (short) cho thanh loc nam gon 1 dong; nut dang chon hien ten day du.
const TRANG_THAI_SHORT_KEY: Record<string, string> = {
  "": "all", [TRANG_THAI_TON]: "ton", "Cho tiep nhan": "choTiepNhan", "Dang xu ly": "dangXuLy",
  "Cho chot ket thuc": "choChot", "Da ket thuc": "daKetThuc", Huy: "huy",
};
function getTrangThaiQuickOptions(t: (k: string) => string) {
  return [
    { value: "", label: t("list.all") },
    { value: TRANG_THAI_TON, label: t("list.allTon") },
    ...getStatusOptions(t),
  ].map((o) => ({ ...o, short: t(`list.statusShort.${TRANG_THAI_SHORT_KEY[o.value]}`) }));
}

const EMPTY_FILTERS: Filters = {
  trangThai: "", nguon: "", loaiKh: "", mucDo: "", nhomVanDe: "", nhomYeuCau: "", tuNgay: "", denNgay: "",
  chuaDongBo: "", choTnCskh: false, quaHanGiaiTrinh: false, caCuaToi: false, nguoiTaoVaiTro: "", tonToiThieu: "", thangDong: "", mocTon: [],
  tinh: "", quanHuyen: "", loi: "", q: "", sort: "ngay_tiep_nhan|desc", pageSize: "20",
};

// defaultNguon: cong ty nguoi dung da chon (user.cong_ty) - chi ap dung khi CHUA tung co bo loc
// luu trong may (lan dau mo man nay), khong ghi de bo loc nguoi dung da tu chon truoc do.
function loadFilters(defaultNguon: string): Filters {
  try {
    const raw = localStorage.getItem(FILTER_KEY);
    if (raw) {
      const saved = { ...EMPTY_FILTERS, ...JSON.parse(raw) };
      // Ban cu luu chuaDongBo dang boolean.
      if (typeof saved.chuaDongBo !== "string") saved.chuaDongBo = saved.chuaDongBo ? "1" : "";
      if (!Array.isArray(saved.mocTon)) saved.mocTon = [];
      return saved;
    }
  } catch { /* ignore */ }
  return { ...EMPTY_FILTERS, nguon: defaultNguon };
}

// Ca tao nhanh co ma phieu chua doi duoc sang ID Lada -> canh bao tren danh sach toi khi dong bo lai OK.
const maPhieuLoi = (r: KhieuNai) => !!r.ma_phieu && r.ma_phieu_tra_cuu !== "OK" && r.trang_thai !== "Huy" && r.trang_thai !== "Da ket thuc";

function sanSangDongCa(r: KhieuNai): boolean {
  return (
    r.trang_thai === "Dang xu ly" &&
    r.loi_nha_san_xuat !== "Chua danh gia" &&
    r.loi_lap_dat !== "Chua danh gia" &&
    r.loi_thai_do_ktv !== "Chua danh gia" &&
    r.loi_quy_trinh_nskx !== "Chua danh gia" &&
    (r.ket_luan_khieu_nai ?? "Chua danh gia") !== "Chua danh gia" &&
    r.nhom_van_de !== "Chờ đánh giá" && r.van_de_dau_vao !== "Chờ đánh giá"
  );
}

// Duoc chon de "Dong ca" hang loat - khop dieu kien backend POST /khieu-nai/dong-ca-hang-loat.
function duocDongCaHangLoat(r: KhieuNai): boolean {
  return sanSangDongCa(r) || (r.trang_thai === "Cho chot ket thuc" && !!r.danh_gia_ql?.trim());
}

function getDongCaErr(t: (k: string) => string): Record<string, string> {
  return {
    QUA_HAN_GIAI_TRINH: t("list.dongCaErr.QUA_HAN_GIAI_TRINH"),
    CAN_DANH_GIA_DAY_DU: t("list.dongCaErr.CAN_DANH_GIA_DAY_DU"),
    CAN_PHAN_LOAI_VAN_DE: t("taoNhanh.errCanPhanLoai"),
    CAN_DANH_GIA_QL: t("list.dongCaErr.CAN_DANH_GIA_QL"),
    INVALID_STATE: t("list.dongCaErr.INVALID_STATE"),
    NOT_FOUND: t("list.dongCaErr.NOT_FOUND"),
  };
}

function chiBao(r: KhieuNai, t: (k: string) => string): { text: string; tone: "amber" | "green" | "red" | "gray" } | null {
  if (r.trang_thai === "Cho chot ket thuc") return { text: t("list.indicator.readyToClose"), tone: "green" };
  if (r.trang_thai === "Dang xu ly") {
    if (sanSangDongCa(r)) return { text: t("list.indicator.readyToCloseCase"), tone: "green" };
    // Trang thai CRM (cho dong bo / ID sai / KTV dang xu ly) chi hien o cot "KTV hoan thanh" - khong lap lai o day.
    return { text: t("list.indicator.awaitingReview"), tone: "amber" };
  }
  return null;
}

export function KhieuNaiModule({
  user, initialFilter, openDetailRequest,
}: {
  user: AppUser;
  initialFilter?: { trang_thai?: string; chua_dong_bo?: string; cho_tn_cskh?: boolean; qua_han_giai_trinh?: boolean; q?: string } | null;
  // Mo thang 1 don tu chuong thong bao (App.tsx) - object moi moi lan bam nen luon kich hoat lai
  // duoc ke ca bam trung 1 thong bao 2 lan lien tiep.
  openDetailRequest?: { id: string } | null;
}) {
  const { t } = useTranslation();
  const STATUS_OPTIONS = getStatusOptions(t);
  const SORT_OPTIONS = getSortOptions(t);
  const PAGE_SIZE_OPTIONS = getPageSizeOptions(t);
  const TON_TOI_THIEU_OPTIONS = getTonToiThieuOptions(t);
  const CRM_TRANG_THAI_OPTIONS = getCrmTrangThaiOptions(t);
  const NGUON_QUICK_OPTIONS = getNguonQuickOptions(t);
  const LOAI_KH_QUICK_OPTIONS = getLoaiKhQuickOptions(t);
  const TRANG_THAI_QUICK_OPTIONS = getTrangThaiQuickOptions(t);
  const DONG_CA_ERR = getDongCaErr(t);
  const [f, setF] = useState<Filters>(() => loadFilters(user.cong_ty ?? ""));
  const [qInput, setQInput] = useState(f.q);
  const [page, setPage] = useState(1);
  // Mac dinh thu gon bo loc (item): chi hien so luong dang loc + nut xoa loc, bam "Bo loc" moi mo
  // rong xem/sua tung dieu kien - danh sach filter da qua nhieu (9 dieu kien) chiem nhieu cho.
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  // "Tao phan anh" -> chon tao nhanh (ma P) / tao day du (2026-12-03).
  const [chonCachTao, setChonCachTao] = useState(false);
  const [taoNhanhOpen, setTaoNhanhOpen] = useState(false);
  const [detailId, setDetailId] = useState<string | null>(null);
  const closeDetail = () => setDetailId(null);

  useEffect(() => {
    if (openDetailRequest?.id) setDetailId(openDetailRequest.id);
  }, [openDetailRequest]);

  const createFormRef = useRef<KhieuNaiFormHandle>(null);
  const [createHeader, setCreateHeader] = useState<KhieuNaiFormHeaderState>({
    missing: [], pendingCount: 0, submitting: false, panelClassName: "bg-surface",
  });

  const mucDoOpts = useSettingsOptions("muc_do");
  const nhomVanDeOpts = useSettingsOptions("nhom_van_de");
  const nhomYeuCauOpts = useSettingsOptions("nhom_yeu_cau");
  // Ca luu tinh cu (63 tinh) hoac tinh moi (34 tinh sau sap nhap) -> gop 2 danh muc thanh 1 o loc.
  const tinhOpts = useSettingsOptions("tinh");
  const tinhMoiOpts = useSettingsOptions("tinh_moi");
  const quanHuyenOpts = useSettingsOptions("quan_huyen", f.tinh);
  const phuongXaMoiOpts = useSettingsOptions("phuong_xa_moi", f.tinh);
  const gopTen = (...lists: ({ gia_tri: string }[] | undefined)[]) =>
    [...new Set(lists.flatMap((l) => (l ?? []).map((o) => o.gia_tri)))]
      .sort((a, b) => a.localeCompare(b, "vi"))
      .map((v) => ({ value: v, label: v }));
  const TINH_OPTIONS = gopTen(tinhMoiOpts.data, tinhOpts.data);
  const QUAN_HUYEN_OPTIONS = gopTen(quanHuyenOpts.data, phuongXaMoiOpts.data);
  const LOI_OPTIONS = getLoiOptions(t);

  // So ca hien tren cac nut loc nhanh trang thai - dung lai dung /khieu-nai/stats (da toi uu, gioi
  // han theo thang hien tai) ma Trang chu dang dung, khong tao thanh 1 truy van rieng ton kem D1.
  const statsQuery = useQuery({
    queryKey: ["khieu-nai-stats"],
    queryFn: () => api.get<KhieuNaiStats>("/khieu-nai/stats"),
  });
  const stats = statsQuery.data;
  const TRANG_THAI_QUICK_COUNT: Record<string, number | undefined> = stats
    ? {
        "": stats.tong,
        [TRANG_THAI_TON]: stats.tong - stats.da_ket_thuc - stats.huy,
        "Cho tiep nhan": stats.cho_tiep_nhan,
        "Dang xu ly": stats.dang_xu_ly,
        "Cho chot ket thuc": stats.cho_chot_ket_thuc,
        "Da ket thuc": stats.da_ket_thuc,
        Huy: stats.huy,
      }
    : {};

  const canCreate = !!user.vai_tro && user.vai_tro !== "Viewer";
  // Dong ca hang loat (2026-09-23): QL/Admin tich chon ca "San sang dong ca" (hoac "Cho chot" da co
  // Danh gia QL) -> "Dong ca": Danh gia QL = "Da hoan thanh" + chuyen "Da ket thuc" (xem backend).
  const canBulkChot = user.vai_tro === "QL" || user.vai_tro === "Admin";
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [confirmDongCa, setConfirmDongCa] = useState(false);
  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  };
  const { showToast } = useToast();
  const queryClient = useQueryClient();
  const bulkDongCa = useMutation({
    mutationFn: (ids: string[]) =>
      api.post<{ results: { id: string; ok: boolean; error?: string }[] }>("/khieu-nai/dong-ca-hang-loat", { ids }),
    onSuccess: (data) => {
      const okCount = data.results.filter((r) => r.ok).length;
      const fails = data.results.filter((r) => !r.ok);
      const byErr = new Map<string, number>();
      fails.forEach((r) => byErr.set(r.error ?? "", (byErr.get(r.error ?? "") ?? 0) + 1));
      const detail = [...byErr].map(([code, n]) => t("list.caseCountReason", { n, reason: DONG_CA_ERR[code] ?? code })).join(", ");
      showToast(
        fails.length === 0 ? t("list.toast.closedCount", { count: okCount }) : t("list.toast.closedPartial", { okCount, detail }),
        fails.length === 0 ? "success" : "error",
      );
      setSelectedIds(new Set());
      setConfirmDongCa(false);
      queryClient.invalidateQueries({ queryKey: ["khieu-nai"] });
      queryClient.invalidateQueries({ queryKey: ["khieu-nai-stats"] });
    },
    onError: (e) => {
      setConfirmDongCa(false);
      showToast(e instanceof ApiError ? t("list.toast.bulkCloseFailedCode", { code: e.code }) : t("list.toast.bulkCloseFailed"), "error");
    },
  });

  const set = <K extends keyof Filters>(k: K, v: Filters[K]) => {
    setF((p) => ({ ...p, [k]: v }));
    setPage(1);
  };

  // KPI ở Trang chủ bấm sang -> áp trạng thái/bộ lọc riêng (hoặc bỏ hết lọc cũ nếu bấm "Tổng phản
  // ánh" - initialFilter khi đó là {} chứ không phải undefined, vẫn phải reset bộ lọc cũ).
  useEffect(() => {
    if (initialFilter) {
      setF((p) => ({
        ...EMPTY_FILTERS,
        sort: p.sort,
        pageSize: p.pageSize,
        trangThai: initialFilter.trang_thai ?? "",
        chuaDongBo: initialFilter.chua_dong_bo ?? "",
        choTnCskh: initialFilter.cho_tn_cskh ?? false,
        quaHanGiaiTrinh: initialFilter.qua_han_giai_trinh ?? false,
        // v1.090: o tim tren thanh tren (moi man) + Enter -> mo danh sach loc theo chuoi tim
        q: initialFilter.q ?? "",
      }));
      setQInput(initialFilter.q ?? "");
      setPage(1);
    }
  }, [initialFilter]);

  useEffect(() => {
    try { localStorage.setItem(FILTER_KEY, JSON.stringify(f)); } catch { /* ignore */ }
  }, [f]);

  // Doi bo loc/trang -> danh sach hien thi doi hoan toan, bo chon cu khong con nhin thay duoc nua.
  useEffect(() => {
    setSelectedIds(new Set());
  }, [f, page]);

  const [sortField, sortDir] = f.sort.split("|");

  const query = useQuery({
    queryKey: ["khieu-nai", { ...f, page }],
    queryFn: () => {
      const p = new URLSearchParams();
      if (f.trangThai === TRANG_THAI_TON) p.set("chua_dong", "1");
      else if (f.trangThai) p.set("trang_thai", f.trangThai);
      if (f.nguon) p.set("nguon", f.nguon);
      if (f.loaiKh) p.set("loai_kh", f.loaiKh);
      if (f.mucDo) p.set("muc_do", f.mucDo);
      if (f.nhomVanDe) p.set("nhom_van_de", f.nhomVanDe);
      if (f.nhomYeuCau) p.set("nhom_yeu_cau", f.nhomYeuCau);
      if (f.tuNgay) p.set("tu_ngay", f.tuNgay);
      if (f.denNgay) p.set("den_ngay", f.denNgay);
      if (f.chuaDongBo) p.set("chua_dong_bo", f.chuaDongBo);
      if (f.choTnCskh) p.set("cho_tn_cskh", "1");
      if (f.quaHanGiaiTrinh) p.set("qua_han_giai_trinh", "1");
      if (f.caCuaToi) p.set("nguoi_phu_trach", user.email);
      if (f.nguoiTaoVaiTro) p.set("nguoi_tao_vai_tro", f.nguoiTaoVaiTro);
      if (f.tonToiThieu) p.set("ton_toi_thieu_ngay", f.tonToiThieu);
      if (f.thangDong) p.set("thang_dong", f.thangDong);
      if (f.tinh) p.set("tinh", f.tinh);
      if (f.tinh && f.quanHuyen) p.set("quan_huyen", f.quanHuyen);
      if (f.loi) p.set("loi", f.loi);
      if (f.mocTon.length) p.set("moc_ton", f.mocTon.join(","));
      if (f.q) p.set("q", f.q);
      p.set("sort", sortField);
      p.set("dir", sortDir);
      p.set("page", String(page));
      p.set("pageSize", f.pageSize);
      return api.get<ListResponse>(`/khieu-nai?${p.toString()}`);
    },
    placeholderData: (prev) => prev,
  });

  const eligibleOnPage = canBulkChot ? (query.data?.items ?? []).filter(duocDongCaHangLoat) : [];
  const selectedOnPage = eligibleOnPage.filter((r) => selectedIds.has(r.id)).length;
  const allPageSelected = eligibleOnPage.length > 0 && selectedOnPage === eligibleOnPage.length;
  const toggleSelectPage = () =>
    setSelectedIds((prev) => {
      const next = new Set(prev);
      eligibleOnPage.forEach((r) => (allPageSelected ? next.delete(r.id) : next.add(r.id)));
      return next;
    });
  const pageCheckbox = (
    <input
      type="checkbox"
      className="h-5 w-5 accent-accent lg:h-4 lg:w-4"
      checked={allPageSelected}
      ref={(el) => { if (el) el.indeterminate = selectedOnPage > 0 && !allPageSelected; }}
      disabled={eligibleOnPage.length === 0}
      onChange={toggleSelectPage}
      title={t("list.selectAllTitle")}
      aria-label={t("list.selectAllTitle")}
    />
  );

  const submitSearch = (e: FormEvent) => {
    e.preventDefault();
    set("q", qInput.trim());
  };

  const resetFilters = () => {
    setF(EMPTY_FILTERS);
    setQInput("");
    setPage(1);
  };

  const columns: TableColumn<KhieuNai>[] = [
    ...(canBulkChot
      ? [
          {
            key: "chon",
            noResize: true,
            header: pageCheckbox,
            className: "w-8",
            render: (r: KhieuNai) => {
              if (!duocDongCaHangLoat(r)) return null;
              return (
                <input
                  type="checkbox"
                  className="h-4 w-4 accent-accent"
                  checked={selectedIds.has(r.id)}
                  onClick={(e) => e.stopPropagation()}
                  onChange={() => toggleSelect(r.id)}
                  title={t("list.selectOneTitle")}
                  aria-label={t("list.selectOneAria", { id: r.id })}
                />
              );
            },
          } satisfies TableColumn<KhieuNai>,
        ]
      : []),
    {
      key: "id",
      header: t("list.col.idModelLada"),
      sortKey: "id",
      render: (r) => {
        const phu = [r.model, r.id_lada].filter(Boolean).join(" · ");
        return (
          <Clip max="max-w-[230px]" title={[r.id, phu].filter(Boolean).join(" · ")} className="text-xs">
            <span className="font-mono font-semibold text-link">{r.id}</span>
            {phu && <span className="text-ink-soft"> · {phu}</span>}
          </Clip>
        );
      },
    },
    {
      key: "khach",
      header: t("list.col.customerProvince"),
      sortKey: "ten_khach",
      render: (r) => {
        const tinh = r.tinh_moi || r.tinh;
        return (
          <Clip max="max-w-[200px]" title={[r.ten_khach, tinh].filter(Boolean).join(" · ")}>
            {maPhieuLoi(r) && <span className="mr-1 rounded bg-red-100 px-1 text-[10px] font-bold text-red-700" title={t("taoNhanh.listMaPSai")}>{r.ma_phieu}⚠</span>}
            {r.ten_khach ?? "—"}
            {tinh && <span className="text-xs text-ink-soft"> · {tinh}</span>}
          </Clip>
        );
      },
    },
    {
      key: "nguon",
      header: t("list.col.source"),
      render: (r) => (r.nguon ? (NGUON_LABEL[r.nguon] ?? r.nguon) : <span className="text-ink-faint">—</span>),
    },
    {
      key: "muc_do",
      header: t("list.col.severity"),
      sortKey: "muc_do",
      render: (r) => (r.muc_do ? <Badge tone={mucDoTone(r.muc_do)}>{r.muc_do}</Badge> : <span className="text-ink-faint">—</span>),
    },
    {
      key: "nhom_van_de", header: t("list.col.issueGroup"), sortKey: "nhom_van_de",
      render: (r) => <Clip max="max-w-[140px]" title={r.nhom_van_de ?? undefined}>{r.nhom_van_de ?? "—"}</Clip>,
    },
    { key: "trang_thai", header: t("list.col.status"), sortKey: "trang_thai", render: (r) => <StatusBadge trangThai={r.trang_thai} /> },
    { key: "loi", header: t("list.col.loi"), render: (r) => <LoiIcons r={r} dash /> },
    {
      key: "gio_xu_ly",
      header: t("list.col.processingHours"),
      render: (r) => (
        <span className="text-xs text-ink">
          {fmtVN.gioXuLy(r.ngay_tiep_nhan, r.trang_thai === "Da ket thuc" ? r.ngay_ket_thuc : null)}
        </span>
      ),
    },
    {
      key: "moc_ton",
      header: t("list.col.mocTon"),
      render: (r) => <MocTonBadge r={r} />,
    },
    {
      key: "chi_bao",
      header: t("list.col.indicator"),
      render: (r) => {
        const cb = chiBao(r, t);
        return cb ? <Badge tone={cb.tone}>{cb.text}</Badge> : <span className="text-ink-faint">—</span>;
      },
    },
    {
      key: "cap_nhat",
      header: t("list.col.updated"),
      sortKey: "ngay_thay_doi",
      render: (r) => <span className="text-xs text-ink-soft" title={r.ngay_thay_doi}>{fmtVN.relative(r.ngay_thay_doi)}</span>,
    },
    {
      key: "ktv",
      header: t("list.col.ktvDone"),
      sortKey: "ngay_ktv_hoan_thanh",
      render: (r) => (
        <Clip max="max-w-[150px]" className="text-xs">{
        !r.id_crm_karofi ? (
          <span className="text-ink-faint">{t("list.notApplicable")}</span>
        ) : r.ngay_ktv_hoan_thanh ? (
          <span className="text-green-700">{t("list.done")} · {fmtVN.date(r.ngay_ktv_hoan_thanh)}</span>
        ) : laIdCrmSai(r) ? (
          <span className="font-semibold text-red-600">{t("list.crmIdWrong")}</span>
        ) : daDongBo(r) ? (
          <span className="text-blue-700">{t("list.ktvInProgress")}</span>
        ) : (
          <span className="text-amber-600">{t("list.pendingSync")}</span>
        )}</Clip>
      ),
    },
  ];

  const total = query.data?.total ?? 0;
  const totalIsApprox = query.data?.totalIsApprox ?? false;
  const pageSizeN = parseInt(f.pageSize, 10) || 20;
  const totalPages = Math.max(1, Math.ceil(total / pageSizeN));

  const activeFilterCount =
    [f.trangThai, f.nguon, f.loaiKh, f.mucDo, f.nhomVanDe, f.nhomYeuCau, f.tuNgay, f.denNgay, f.chuaDongBo, f.nguoiTaoVaiTro, f.tonToiThieu, f.thangDong, f.tinh, f.quanHuyen, f.loi, f.q].filter(Boolean).length +
    (f.choTnCskh ? 1 : 0) + (f.quaHanGiaiTrinh ? 1 : 0) + (f.caCuaToi ? 1 : 0) + (f.mocTon.length ? 1 : 0);

  const handleSort = (field: string) => {
    setF((p) => {
      const [curField, curDir] = p.sort.split("|");
      const nextDir = curField === field && curDir === "asc" ? "desc" : "asc";
      return { ...p, sort: `${field}|${nextDir}` };
    });
    setPage(1);
  };

  // v1.090 giao dien Apple: o loc trong tam truot "Bo loc" dung kieu o nhap .inp cua khung.
  const selCls = "inp";
  const nStat = (v: number | undefined) => (stats ? v ?? 0 : null);

  // ---------- thanh tren: tieu de + o tim (Enter = tim) + ≡ BO LOC ----------
  useThanhTren({
    tieuDe: t("list.title"),
    phu: query.data ? t("gd.soCa", { n: total, approx: totalIsApprox ? "+" : "" }) : undefined,
    boLoc: () => setFiltersOpen(true),
    timEnter: (s) => { setQInput(s); set("q", s); },
  }, [total, totalIsApprox, !!query.data, t], !detailId);

  // ---------- cot 2: menu phu = loc nhanh (trang thai / can chu y / nguon / loai khach) ----------
  const datTrangThai = (v: string) => { setF((p) => ({ ...p, trangThai: v, chuaDongBo: "", choTnCskh: false, quaHanGiaiTrinh: false, caCuaToi: false })); };
  useMenuPhu(() => (
    <>
      {canCreate && <button className="btn pri sm new" style={{ margin: "4px 6px 8px", width: "calc(100% - 12px)" }} onClick={() => setChonCachTao(true)}>{t("home.createNew")}</button>}
      <NhomMenu>{t("gd.nhomTrangThai")}</NhomMenu>
      {TRANG_THAI_QUICK_OPTIONS.map((o) => (
        <MucMenu key={o.value || "all"} label={o.label} n={TRANG_THAI_QUICK_COUNT[o.value] ?? null}
          mau={o.value === "Cho tiep nhan" ? "do" : o.value === "Cho chot ket thuc" ? "cam" : ""}
          on={f.trangThai === o.value && !f.chuaDongBo && !f.choTnCskh && !f.quaHanGiaiTrinh && !f.caCuaToi}
          onClick={() => { datTrangThai(o.value); setPage(1); }} />
      ))}
      <NhomMenu>{t("gd.nhomChuY")}</NhomMenu>
      <MucMenu label={t("list.myCases")} on={f.caCuaToi} onClick={() => set("caCuaToi", !f.caCuaToi)} />
      <MucMenu label={t("home.stat.pendingSyncCrm")} n={nStat(stats?.ton_cho_dong_bo)} mau="cam" on={f.chuaDongBo === "cho"} onClick={() => set("chuaDongBo", f.chuaDongBo === "cho" ? "" : "cho")} />
      <MucMenu label={t("home.stat.crmIdWrong")} n={nStat(stats?.ton_crm_sai)} mau="do" on={f.chuaDongBo === "sai"} onClick={() => set("chuaDongBo", f.chuaDongBo === "sai" ? "" : "sai")} />
      <MucMenu label={t("home.stat.pendingTnCskh")} n={nStat(stats?.cho_tn_cskh)} mau="tim" on={f.choTnCskh} onClick={() => set("choTnCskh", !f.choTnCskh)} />
      <MucMenu label={t("home.stat.overdueExplain")} n={nStat(stats?.qua_han_giai_trinh)} mau="do" on={f.quaHanGiaiTrinh} onClick={() => set("quaHanGiaiTrinh", !f.quaHanGiaiTrinh)} />
      <NhomMenu>{t("gd.nhomNguon")}</NhomMenu>
      {NGUON_QUICK_OPTIONS.map((o) => <MucMenu key={o.value || "all"} label={o.label} on={f.nguon === o.value} onClick={() => set("nguon", o.value)} />)}
      <NhomMenu>{t("gd.nhomLoaiKh")}</NhomMenu>
      {LOAI_KH_QUICK_OPTIONS.map((o) => <MucMenu key={o.value || "all"} label={o.label} title={o.title} on={f.loaiKh === o.value} onClick={() => set("loaiKh", o.value)} />)}
    </>
  ), [f, stats, canCreate, t]);

  // chip "dang loc" (bam × de bo tung dieu kien)
  const chips: { k: string; l: string; bo: () => void }[] = [];
  const nhanTT = (v: string) => TRANG_THAI_QUICK_OPTIONS.find((o) => o.value === v)?.label ?? v;
  if (f.q) chips.push({ k: "q", l: `“${f.q}”`, bo: () => { setQInput(""); set("q", ""); } });
  if (f.trangThai) chips.push({ k: "tt", l: nhanTT(f.trangThai), bo: () => set("trangThai", "") });
  if (f.nguon) chips.push({ k: "ng", l: NGUON_QUICK_OPTIONS.find((o) => o.value === f.nguon)?.label ?? f.nguon, bo: () => set("nguon", "") });
  if (f.loaiKh) chips.push({ k: "lk", l: LOAI_KH_QUICK_OPTIONS.find((o) => o.value === f.loaiKh)?.label ?? f.loaiKh, bo: () => set("loaiKh", "") });
  if (f.caCuaToi) chips.push({ k: "ct", l: t("list.myCases"), bo: () => set("caCuaToi", false) });
  if (f.chuaDongBo) chips.push({ k: "crm", l: CRM_TRANG_THAI_OPTIONS.find((o) => o.value === f.chuaDongBo)?.label ?? f.chuaDongBo, bo: () => set("chuaDongBo", "") });
  if (f.choTnCskh) chips.push({ k: "tn", l: t("list.waitingTnCskhClose"), bo: () => set("choTnCskh", false) });
  if (f.quaHanGiaiTrinh) chips.push({ k: "qh", l: t("list.overdueExplain"), bo: () => set("quaHanGiaiTrinh", false) });
  if (f.mucDo) chips.push({ k: "md", l: f.mucDo, bo: () => set("mucDo", "") });
  if (f.nhomVanDe) chips.push({ k: "nvd", l: f.nhomVanDe, bo: () => set("nhomVanDe", "") });
  if (f.nhomYeuCau) chips.push({ k: "nyc", l: f.nhomYeuCau, bo: () => set("nhomYeuCau", "") });
  if (f.tuNgay || f.denNgay) chips.push({ k: "ngay", l: `${f.tuNgay ? fmtVN.date(f.tuNgay) : "…"} → ${f.denNgay ? fmtVN.date(f.denNgay) : "…"}`, bo: () => { setF((p) => ({ ...p, tuNgay: "", denNgay: "" })); setPage(1); } });
  if (f.tinh) chips.push({ k: "tinh", l: [f.tinh, f.quanHuyen].filter(Boolean).join(" · "), bo: () => { setF((p) => ({ ...p, tinh: "", quanHuyen: "" })); setPage(1); } });
  if (f.loi) chips.push({ k: "loi", l: LOI_OPTIONS.find((o) => o.value === f.loi)?.label ?? f.loi, bo: () => set("loi", "") });
  if (f.nguoiTaoVaiTro) chips.push({ k: "nt", l: f.nguoiTaoVaiTro, bo: () => set("nguoiTaoVaiTro", "") });
  if (f.tonToiThieu) chips.push({ k: "ton", l: TON_TOI_THIEU_OPTIONS.find((o) => o.value === f.tonToiThieu)?.label ?? f.tonToiThieu, bo: () => set("tonToiThieu", "") });
  if (f.thangDong) chips.push({ k: "thd", l: `${t("list.closeMonth")} ${f.thangDong}`, bo: () => set("thangDong", "") });
  if (f.mocTon.length) chips.push({ k: "mt", l: `${t("list.col.mocTon")} (${f.mocTon.length})`, bo: () => set("mocTon", []) });

  return (
    <>
      {detailId && <KhieuNaiDetail id={detailId} user={user} onClose={closeDetail} onNavigate={setDetailId} onChanged={() => query.refetch()} dsId={query.data?.items.map((r) => r.id)} />}
      <div className="gd-p trang" style={detailId ? { display: "none" } : undefined}>
      <div className="hang">
        <div className="chips">
          {chips.length === 0 && <span className="muted" style={{ fontSize: 13 }}>{t("gd.khongLoc")}</span>}
          {chips.map((c) => <span key={c.k} className="chip-x">{c.l}<button type="button" aria-label="Bỏ lọc" onClick={c.bo}>×</button></span>)}
          {activeFilterCount > 0 && <button type="button" className="btn ghost sm" onClick={resetFilters}>{t("list.clearFilters", { count: activeFilterCount })}</button>}
        </div>
        <div className="sp" />
        <button type="button" className="btn sm" onClick={() => setFiltersOpen(true)}>≡ {t("list.filters")}{activeFilterCount > 0 ? ` · ${activeFilterCount}` : ""}</button>
        <FilterSelect className="inp inp-sm" value={f.sort} onChange={(v) => set("sort", v)} options={SORT_OPTIONS} />
        <FilterSelect className="inp inp-sm" value={f.pageSize} onChange={(v) => set("pageSize", v)} options={PAGE_SIZE_OPTIONS} />
      </div>

      {query.isLoading && <div className="card empty">{t("common.loading")}</div>}
      {query.isError && <div className="bn red">{t("list.loadError")}</div>}
      {query.data && (
        <>
          <div className="flex flex-col gap-2 md:hidden">
            {eligibleOnPage.length > 0 && (
              <label className="card flex items-center gap-3" style={{ padding: "10px 14px" }}>
                {pageCheckbox}
                <span className="text-sm font-medium">{t("list.selectAllEligible", { count: eligibleOnPage.length })}</span>
              </label>
            )}
            {query.data.items.length === 0 && <div className="card empty">{t("common.noData")}</div>}
            {query.data.items.map((r) =>
              canBulkChot && duocDongCaHangLoat(r) ? (
                <div key={r.id} className="flex items-stretch gap-2">
                  <label className="card flex shrink-0 items-center" style={{ padding: "0 12px" }} aria-label={t("list.selectOneAria", { id: r.id })}>
                    <input type="checkbox" className="h-5 w-5" checked={selectedIds.has(r.id)} onChange={() => toggleSelect(r.id)} />
                  </label>
                  <div className="min-w-0 flex-1">
                    <KhieuNaiCard kn={r} onClick={() => setDetailId(r.id)} />
                  </div>
                </div>
              ) : (
                <KhieuNaiCard key={r.id} kn={r} onClick={() => setDetailId(r.id)} />
              ),
            )}
          </div>
          <div className="hidden md:block">
            <Table
              columns={columns}
              rows={query.data.items}
              rowKey={(r) => r.id}
              onRowClick={(r) => setDetailId(r.id)}
              sort={{ field: sortField, dir: sortDir === "asc" ? "asc" : "desc" }}
              onSort={handleSort}
              nowrap
              resizeKey="phan-anh"
              emptyText={t("common.noData")}
              rowClassName={(r) =>
                `${MUC_DO_CARD_BG[mucDoTone(r.muc_do)]} ${MUC_DO_CARD_HOVER_BG[mucDoTone(r.muc_do)]} ${vipGlowClass(r.phan_loai_kh)} ${r.trang_thai === "Huy" ? "line-through opacity-60" : ""} ${selectedIds.has(r.id) ? "sel" : ""}`
              }
            />
          </div>
          <div className="pager">
            <span>{t("list.totalFooter", { total, approx: totalIsApprox ? "+" : "", page, totalPages })}</span>
            <LoiIconLegend />
            <div className="flex gap-2">
              <Btn size="sm" disabled={page <= 1} onClick={() => setPage((p) => Math.max(1, p - 1))}>‹ {t("list.prev")}</Btn>
              <Btn size="sm" disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)}>{t("list.next")} ›</Btn>
            </div>
          </div>
        </>
      )}

      {/* ---------- thanh viec ghim day: chon nhieu -> Dong ca hang loat; khong chon -> Tao phan anh ---------- */}
      {canBulkChot && selectedIds.size > 0 ? (
        <ThanhViec buocXanh buoc={t("list.selected", { count: selectedIds.size })} vaiTro={user.vai_tro ?? undefined}
          moTa={t("gd.dockDongCaMoTa")}
          chinh={{ label: bulkDongCa.isPending ? t("list.closing") : t("list.closeCases", { count: selectedIds.size }), onClick: () => setConfirmDongCa(true), tat: bulkDongCa.isPending }}
          phu={[{ label: t("list.deselect"), onClick: () => setSelectedIds(new Set()) }]} />
      ) : canCreate ? (
        <ThanhViec buoc={t("list.title")} vaiTro={user.vai_tro ?? undefined} moTa={t("gd.dockDsMoTa")}
          chinh={{ label: t("home.createNew"), onClick: () => setChonCachTao(true) }}
          phu={activeFilterCount > 0 ? [{ label: t("list.clearFilters", { count: activeFilterCount }), onClick: resetFilters }] : []} />
      ) : null}

      {/* ---------- tam truot: bo loc nang cao (toan bo dieu kien loc cu) ---------- */}
      {filtersOpen && (
        <TamTruot tieuDe={t("list.filters")} onClose={() => setFiltersOpen(false)}
          chan={activeFilterCount > 0 ? <button className="btn ghost" onClick={resetFilters}>{t("list.clearFilters", { count: activeFilterCount })}</button> : undefined}>
          <div className="locgrid">
            <label className="w2"><span className="fl">{t("list.search")}</span>
              <form onSubmit={submitSearch} className="flex gap-2">
                <Input value={qInput} onChange={(e) => setQInput(e.target.value)} placeholder={t("list.searchPlaceholder")} />
                <Btn type="submit" variant="primary">{t("list.search")}</Btn>
              </form>
            </label>
            <label><span className="fl">{t("list.col.status")}</span>
              <FilterSelect className={selCls} value={f.trangThai} onChange={(v) => set("trangThai", v)} allLabel={t("list.allStatus")} options={STATUS_OPTIONS} /></label>
            <label><span className="fl">{t("list.col.severity")}</span>
              <FilterSelect className={selCls} value={f.mucDo} onChange={(v) => set("mucDo", v)} allLabel={t("list.allSeverity")}
                options={(sortMucDoOptions(mucDoOpts.data ?? [])).map((o) => ({ value: o.gia_tri, label: o.gia_tri }))} /></label>
            <label><span className="fl">{t("list.col.issueGroup")}</span>
              <FilterSelect className={selCls} value={f.nhomVanDe} onChange={(v) => set("nhomVanDe", v)} allLabel={t("list.allIssueGroup")}
                options={(nhomVanDeOpts.data ?? []).map((o) => ({ value: o.gia_tri, label: o.gia_tri }))} /></label>
            <label><span className="fl">{t("list.allRequestGroup")}</span>
              <FilterSelect className={selCls} value={f.nhomYeuCau} onChange={(v) => set("nhomYeuCau", v)} allLabel={t("list.allRequestGroup")}
                options={(nhomYeuCauOpts.data ?? []).map((o) => ({ value: o.gia_tri, label: o.gia_tri }))} /></label>
            <label><span className="fl">{t("list.from")}</span><input type="date" className={selCls} value={f.tuNgay} onChange={(e) => set("tuNgay", e.target.value)} /></label>
            <label><span className="fl">{t("list.to")}</span><input type="date" className={selCls} value={f.denNgay} onChange={(e) => set("denNgay", e.target.value)} /></label>
            <label><span className="fl">{t("list.allProvince")}</span>
              <FilterSelect className={selCls} value={f.tinh} onChange={(v) => { setF((p) => ({ ...p, tinh: v, quanHuyen: "" })); setPage(1); }}
                allLabel={t("list.allProvince")} options={TINH_OPTIONS} /></label>
            {f.tinh ? (
              <label><span className="fl">{t("list.allDistrict")}</span>
                <FilterSelect className={selCls} value={f.quanHuyen} onChange={(v) => set("quanHuyen", v)} allLabel={t("list.allDistrict")} options={QUAN_HUYEN_OPTIONS} /></label>
            ) : <span />}
            <label><span className="fl">{t("list.allErrorType")}</span>
              <FilterSelect className={selCls} value={f.loi} onChange={(v) => set("loi", v)} allLabel={t("list.allErrorType")} options={LOI_OPTIONS} /></label>
            <label><span className="fl">{t("list.allCrmStatus")}</span>
              <FilterSelect className={selCls} value={f.chuaDongBo} onChange={(v) => set("chuaDongBo", v)} allLabel={t("list.allCrmStatus")} options={CRM_TRANG_THAI_OPTIONS} /></label>
            <label><span className="fl">{t("list.allCreator")}</span>
              <FilterSelect className={selCls} value={f.nguoiTaoVaiTro} onChange={(v) => set("nguoiTaoVaiTro", v)} allLabel={t("list.allCreator")} options={NGUOI_TAO_VAI_TRO_OPTIONS} /></label>
            <label><span className="fl">{t("list.allDuration")}</span>
              <FilterSelect className={selCls} value={f.tonToiThieu} onChange={(v) => set("tonToiThieu", v)} allLabel={t("list.allDuration")} options={TON_TOI_THIEU_OPTIONS} /></label>
            <label><span className="fl">{t("list.closeMonth")}</span><input type="month" className={selCls} value={f.thangDong} onChange={(e) => set("thangDong", e.target.value)} /></label>
            <span />
            <div className="w2 flex flex-wrap gap-x-5 gap-y-2 text-sm">
              <label className="flex items-center gap-2"><input type="checkbox" checked={f.caCuaToi} onChange={(e) => set("caCuaToi", e.target.checked)} /> {t("list.myCases")}</label>
              <label className="flex items-center gap-2"><input type="checkbox" checked={f.choTnCskh} onChange={(e) => set("choTnCskh", e.target.checked)} /> {t("list.waitingTnCskhClose")}</label>
              <label className="flex items-center gap-2"><input type="checkbox" checked={f.quaHanGiaiTrinh} onChange={(e) => set("quaHanGiaiTrinh", e.target.checked)} /> {t("list.overdueExplain")}</label>
            </div>
            <div className="w2"><span className="fl">{t("list.col.mocTon")}</span><MocTonChips value={f.mocTon} onChange={(v) => set("mocTon", v)} /></div>
            <label><span className="fl">{t("gd.sapXep")}</span><FilterSelect className={selCls} value={f.sort} onChange={(v) => set("sort", v)} options={SORT_OPTIONS} /></label>
            <label><span className="fl">{t("gd.hienThi")}</span><FilterSelect className={selCls} value={f.pageSize} onChange={(v) => set("pageSize", v)} options={PAGE_SIZE_OPTIONS} /></label>
          </div>
        </TamTruot>
      )}

      <ChonCachTaoModal
        open={chonCachTao}
        onClose={() => setChonCachTao(false)}
        onNhanh={() => { setChonCachTao(false); setTaoNhanhOpen(true); }}
        onDayDu={() => { setChonCachTao(false); setCreateOpen(true); }}
      />
      <TaoNhanhModal
        open={taoNhanhOpen}
        onClose={() => setTaoNhanhOpen(false)}
        onCreated={(id) => { setTaoNhanhOpen(false); query.refetch(); setDetailId(id); }}
      />

      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title={t("home.createModalTitle")}
        width="full"
        panelClassName={createHeader.panelClassName}
        actions={
          <div className="hidden items-center gap-3 lg:flex">
            {createHeader.pendingCount > 0 && (
              <span className="hidden text-[11px] text-ink-soft sm:inline">
                {t("home.pendingChoices", { count: createHeader.pendingCount })}
              </span>
            )}
            {createHeader.missing.length > 0 && createHeader.pendingCount === 0 && (
              <span className="hidden text-xs text-amber-700 sm:inline">{t("home.missing", { list: createHeader.missing.join(", ") })}</span>
            )}
            <Btn type="button" variant="secondary" size="sm" onClick={() => createFormRef.current?.cancel()}>{t("common.cancel")}</Btn>
            <Btn
              type="button"
              variant="primary"
              size="sm"
              disabled={createHeader.submitting || createHeader.missing.length > 0}
              onClick={() => createFormRef.current?.submit()}
            >
              {createHeader.submitting ? t("home.creating") : t("home.createBtn")}
            </Btn>
          </div>
        }
      >
        <KhieuNaiForm
          ref={createFormRef}
          userCongTy={user.cong_ty}
          onStateChange={setCreateHeader}
          onCreated={(id) => { setCreateOpen(false); query.refetch(); setDetailId(id); }}
          onCancel={() => setCreateOpen(false)}
        />
      </Modal>

      <Modal
        open={confirmDongCa}
        onClose={() => !bulkDongCa.isPending && setConfirmDongCa(false)}
        title={t("list.confirmCloseTitle", { count: selectedIds.size })}
        width="md"
      >
        <div className="space-y-2 text-base text-ink lg:text-sm">
          <p>
            {t("list.confirmCloseBody1Pre")} <b>{t("list.confirmCloseBody1Bold")}</b>{t("list.confirmCloseBody1Post")}
          </p>
          <p>{t("list.confirmCloseBody2Pre")} <b>{t("list.confirmCloseBody2Bold")}</b>{t("list.confirmCloseBody2Post")}</p>
          <p className="text-sm text-ink-soft lg:text-xs">{t("list.confirmCloseNote")}</p>
        </div>
        <div className="mt-5 flex justify-end gap-2">
          <Btn size="touch" variant="secondary" disabled={bulkDongCa.isPending} onClick={() => setConfirmDongCa(false)}>{t("list.no")}</Btn>
          <Btn size="touch" variant="primary" disabled={bulkDongCa.isPending} onClick={() => bulkDongCa.mutate([...selectedIds])}>
            {bulkDongCa.isPending ? t("list.closing") : t("list.closeCases", { count: selectedIds.size })}
          </Btn>
        </div>
      </Modal>

      
    </div>
    </>
  );
}
