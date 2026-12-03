import type { ModuleKey } from "../layout/navConfig";
import { BangDemo } from "../gd/Bang";
import { taoCotPhanAnh } from "./KhieuNaiModule";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { api } from "../api/client";
import type { KhieuNai, KhieuNaiStats } from "../api/types";
import { Card } from "../components/ui/Card";
import { Btn } from "../components/ui/Btn";
import { Table, type TableColumn } from "../components/ui/Table";
import { StatusBadge } from "../components/ui/Badge";
import { Modal } from "../components/ui/Modal";
import { useToast } from "../components/ui/Toast";
import { ThangFilter } from "../components/ui/ThangFilter";
import { FilterSelect } from "../components/ui/FilterSelect";
import { fmtVN } from "../lib/formatVN";
import { KhieuNaiDetail } from "./KhieuNaiDetail";
import { KhieuNaiForm, type KhieuNaiFormHandle, type KhieuNaiFormHeaderState, NGUON_OPTIONS } from "./KhieuNaiForm";
import { ChonCachTaoModal, TaoNhanhModal } from "./TaoNhanh";
import { KhieuNaiCard } from "./KhieuNaiCard";
import { KpiCard as StatCard } from "../components/ui/KpiCard";
import { useRef, useState } from "react";
import { useThanhTren } from "../gd/ThanhTren";
import { ThanhViec } from "../components/ThanhViec";
import { useMenuPhu, MucMenu, NhomMenu } from "../layout/AppShell";
import type { AppUser } from "../api/types";

interface ListResponse {
  items: KhieuNai[];
  total: number;
}

interface HomeProps {
  user: AppUser;
  onOpenList: (filter: { trang_thai?: string; chua_dong_bo?: string; cho_tn_cskh?: boolean; qua_han_giai_trinh?: boolean; q?: string }) => void;
  onOpenModule: (m: ModuleKey) => void;
}

export function HomeModule({ user, onOpenList, onOpenModule }: HomeProps) {
  const { t } = useTranslation();
  const [detailId, setDetailId] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  // "Tao phan anh" -> chon tao nhanh (ma P) / tao day du (2026-12-03).
  const [chonCachTao, setChonCachTao] = useState(false);
  const [taoNhanhOpen, setTaoNhanhOpen] = useState(false);
  const createFormRef = useRef<KhieuNaiFormHandle>(null);
  const [createHeader, setCreateHeader] = useState<KhieuNaiFormHeaderState>({
    missing: [], pendingCount: 0, submitting: false, panelClassName: "bg-surface",
  });
  const { showToast } = useToast();
  const closeDetail = () => setDetailId(null);
  const canCreate = ["CSKH", "NV Sale", "Tổng đài viên", "TN CSKH", "QL", "Admin"].includes(user.vai_tro ?? "");

  const [thang, setThang] = useState("");
  const [nguon, setNguon] = useState(user.cong_ty ?? "");
  const statsQuery = useQuery({
    queryKey: ["khieu-nai-stats", thang, nguon],
    queryFn: () => {
      const q = new URLSearchParams();
      if (thang) q.set("thang", thang);
      if (nguon) q.set("nguon", nguon);
      const qs = q.toString();
      return api.get<KhieuNaiStats>(`/khieu-nai/stats${qs ? `?${qs}` : ""}`);
    },
  });

  const activeQuery = useQuery({
    queryKey: ["khieu-nai", { trang_thai: "Dang xu ly", page: 1, home: true, nguon }],
    queryFn: () => api.get<ListResponse>(`/khieu-nai?trang_thai=Dang+xu+ly&page=1&pageSize=200${nguon ? `&nguon=${encodeURIComponent(nguon)}` : ""}`),
  });

  const pendingUsersQuery = useQuery({
    queryKey: ["users", "pending-count"],
    enabled: user.vai_tro === "Admin",
    queryFn: () => api.get<{ count: number }>("/users/pending-count"),
    select: (d) => d.count,
  });

  // "Việc của tôi" theo vai trò.
  const role = user.vai_tro;
  const myQuery = useQuery({
    queryKey: ["khieu-nai", "viec-cua-toi", role, user.email],
    queryFn: () => {
      if (role === "QL") return api.get<ListResponse>("/khieu-nai?trang_thai=Cho+chot+ket+thuc&pageSize=200");
      if (role === "TN CSKH") return api.get<ListResponse>("/khieu-nai?trang_thai=Dang+xu+ly&pageSize=200");
      if (role === "CSKH" || role === "Admin")
        return api.get<ListResponse>("/khieu-nai?trang_thai=Cho+tiep+nhan&pageSize=200");
      return api.get<ListResponse>(
        `/khieu-nai?nguoi_phu_trach=${encodeURIComponent(user.email)}&chua_dong=1&pageSize=200`,
      );
    },
  });
  const myTitle =
    role === "QL"
      ? t("home.myTitle.ql")
      : role === "TN CSKH"
        ? t("home.myTitle.tncskh")
        : role === "CSKH" || role === "Admin"
          ? t("home.myTitle.cskhAdmin")
          : t("home.myTitle.default");
  const myItems = (myQuery.data?.items ?? []).filter((r) =>
    role === "TN CSKH"
      ? r.loi_nha_san_xuat !== "Chua danh gia" &&
        r.loi_lap_dat !== "Chua danh gia" &&
        r.loi_thai_do_ktv !== "Chua danh gia" &&
        r.loi_quy_trinh_nskx !== "Chua danh gia" &&
        (r.ket_luan_khieu_nai ?? "Chua danh gia") !== "Chua danh gia"
      : true,
  );

  // Dong bo hang loat ca ton CRM, tu chia nhieu luot (moi luot backend xu ly toi da 40 ca) den khi
  // het ca can dong bo. Ca vua dong bo trong 1 phut gan nhat duoc backend bo qua.
  const [dongBo, setDongBo] = useState<{ luot: number; xong: number; tong: number } | null>(null);
  const coTheDongBoTon = ["CSKH", "TN CSKH", "QL", "Admin"].includes(user.vai_tro ?? "");
  const chayDongBoTon = async () => {
    type Resp = { results: { id: string; ok: boolean; error?: string }[]; bat_dau: string; con_lai: number; bo_qua_gan_day: number };
    let batDau: string | undefined;
    let luot = 0, xong = 0, tong = 0, okN = 0, saiN = 0, loiN = 0, boQua = 0;
    setDongBo({ luot: 1, xong: 0, tong: 0 });
    try {
      for (;;) {
        luot++;
        const d: Resp = await api.post<Resp>("/khieu-nai/dong-bo-cac-ca-ton", batDau ? { bat_dau: batDau } : {});
        if (luot === 1) {
          boQua = d.bo_qua_gan_day;
          tong = d.results.length + d.con_lai;
        }
        batDau = d.bat_dau;
        xong += d.results.length;
        for (const r of d.results) {
          if (r.ok) okN++;
          else if (r.error === "DVBH_NOT_FOUND") saiN++;
          else loiN++;
        }
        setDongBo({ luot: luot + 1, xong, tong: Math.max(tong, xong) });
        // Chan vong lap vo han phong khi du lieu doi lien tuc (toi da 50 luot = 2000 ca).
        if (d.con_lai <= 0 || d.results.length === 0 || luot >= 50) break;
      }
      if (xong === 0) {
        showToast(boQua > 0 ? t("home.toast.noSyncNeededWithSkip", { boQua }) : t("home.toast.noSyncNeeded"), "info");
      } else {
        showToast(
          t("home.toast.syncedSummary", { xong, luot, okN }) +
            (saiN ? t("home.toast.syncedNotFound", { saiN }) : "") +
            (loiN ? t("home.toast.syncedConnError", { loiN }) : "") +
            (boQua ? t("home.toast.syncedSkipped", { boQua }) : ""),
          saiN || loiN ? "info" : "success",
        );
      }
    } catch {
      showToast(xong > 0 ? t("home.toast.syncInterrupted", { xong }) : t("home.toast.syncFailed"), "error");
    } finally {
      setDongBo(null);
      statsQuery.refetch();
      myQuery.refetch();
    }
  };

  const columns: TableColumn<KhieuNai>[] = [
    { key: "id", header: t("home.col.id"), render: (r) => <span className="font-mono text-xs font-semibold text-link">{r.id}</span> },
    { key: "ten_khach", header: t("home.col.customer"), render: (r) => r.ten_khach ?? "—" },
    { key: "van_de_dau_vao", header: t("home.col.issue"), render: (r) => r.van_de_dau_vao ?? "—" },
    { key: "ngay_tiep_nhan", header: t("home.col.received"), render: (r) => r.ngay_tiep_nhan },
    { key: "trang_thai", header: t("home.col.status"), render: (r) => <StatusBadge trangThai={r.trang_thai} /> },
  ];

  const s = statsQuery.data;
  const maxNhom = Math.max(1, ...(s?.theoNhomVanDe.map((x) => x.so_luong) ?? [1]));

  // v1.090 giao dien Apple: thanh tren (tieu de) + menu phu cot 2 (loi tat sang danh sach da loc) + thanh viec ghim day (Tao phan anh).
  // v1.094 theo demo: cot 2 = Trang chu / Viec cua toi (so ca); "Viec cua toi" = trang rieng chi co bang viec theo vai tro.
  const [xem, setXem] = useState<"tc" | "viec">("tc");
  const { cot: cotPA, anMacDinh } = taoCotPhanAnh(t);
  const cotViec = cotPA.filter((c) => ["id", "khach", "muc_do", "trang_thai", "gio_xu_ly", "chi_bao"].includes(c.k));
  useThanhTren(
    xem === "viec"
      ? { tieuDe: t("gd.home.viecCuaToi"), phu: myTitle }
      : { tieuDe: t("nav.trangChu"), phu: t("gd.home.xinChao", { ten: user.ten || user.email, vai: user.vai_tro ?? "" }) },
    [t, xem, myTitle], !detailId,
  );
  useMenuPhu(() => (
    <>
      {canCreate && <button className="btn pri sm new" style={{ margin: "4px 6px 8px", width: "calc(100% - 12px)" }} onClick={() => setChonCachTao(true)}>{t("home.createNew")}</button>}
      <MucMenu label={t("nav.trangChu")} on={xem === "tc"} onClick={() => setXem("tc")} />
      <MucMenu label={t("gd.home.viecCuaToi")} n={myQuery.data ? myItems.length : null} mau={myItems.length ? "do" : ""} on={xem === "viec"} onClick={() => setXem("viec")} />
    </>
  ), [xem, myItems.length, !!myQuery.data, canCreate, t]);

  const bangViec = (
    <BangDemo
      id="viec-cua-toi"
      tieuDe={t("home.myWork", { title: myTitle })}
      cot={xem === "viec" ? cotPA : cotViec}
      anMacDinh={xem === "viec" ? anMacDinh : []}
      dong={myItems}
      khoa={(r) => r.id}
      bam={(r) => setDetailId(r.id)}
      max={xem === "viec" ? 500 : 8}
      tenFile="viec-cua-toi"
      trong={myQuery.isLoading ? t("common.loading") : t("home.noMyWork")}
      congCu={coTheDongBoTon ? (
        <button type="button" className="btn sm xls" disabled={!!dongBo || (s?.ton_dong_crm ?? 0) === 0} onClick={() => void chayDongBoTon()} title={t("home.syncTooltip")}>
          {dongBo
            ? dongBo.tong ? t("home.syncingDetail", { luot: dongBo.luot, xong: dongBo.xong, tong: dongBo.tong }) : t("home.syncingShort", { luot: dongBo.luot })
            : t("home.syncPending", { n: s?.ton_dong_crm ?? 0 })}
        </button>
      ) : undefined}
    />
  );
  const k0 = myItems[0];
  const thangTxt = t("gd.home.sub.thang", { m: thang ? `${thang.slice(5)}` : s ? s.thang.slice(5) : "" });

  return (
    <>
      {detailId && <KhieuNaiDetail id={detailId} user={user} onClose={closeDetail} onNavigate={setDetailId} onChanged={() => { statsQuery.refetch(); activeQuery.refetch(); }} />}
      <div className="gd-p trang" style={detailId ? { display: "none" } : undefined}>
      {/* thanh viec: viec cua toi theo vai tro (demo) */}
      {user.vai_tro === "Viewer" ? (
        <ThanhViec buoc={t("gd.home.chiXem")} vaiTro="Viewer" moTa={t("gd.home.chiXemMoTa")} chinh={{ label: <>{t("nav.baoCao")} ›</>, onClick: () => onOpenModule("bao-cao") }} />
      ) : (
        <ThanhViec
          buoc={k0 ? t("gd.home.viecToi", { n: myItems.length }) : t("gd.home.khongCoViec")}
          vaiTro={user.vai_tro ?? undefined}
          moTa={k0 ? t("gd.home.viecMoTa", { t: myTitle, id: k0.id }) : t("home.noMyWork")}
          chinh={k0 ? { label: <>{t("gd.home.moCaDau")} ›</>, onClick: () => setDetailId(k0.id) } : canCreate ? { label: <>{t("home.createNew")} ›</>, onClick: () => setChonCachTao(true) } : null}
          phu={[
            ...(canCreate && k0 ? [{ label: t("home.createNew"), onClick: () => setChonCachTao(true) }] : []),
            ...(xem === "tc" ? [{ label: t("gd.home.moViec"), onClick: () => setXem("viec") }] : [{ label: t("nav.trangChu"), onClick: () => setXem("tc") }]),
            { label: t("nav.phanAnh"), onClick: () => onOpenList({}) },
          ]}
        />
      )}

      {xem === "viec" ? (
        <div className="card" style={{ padding: "14px 16px" }}>{bangViec}</div>
      ) : (
      <>
      <div className="hero">
        <div><h2>{t("home.heroTitle")}</h2><p>{t("home.heroSubtitle")}</p></div>
        <span className="sp" />
        {canCreate && <button type="button" className="btn" onClick={() => setChonCachTao(true)}>{t("home.createNew")}</button>}
      </div>

      <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
        <div className="seg">
          {[{ value: "", label: t("home.allSources") }, ...NGUON_OPTIONS].map((o) => (
            <button key={o.value || "all"} type="button" className={nguon === o.value ? "on" : ""} onClick={() => setNguon(o.value)}>{o.label}</button>
          ))}
        </div>
        <ThangFilter value={thang} onChange={setThang} />
        <span className="muted" style={{ fontSize: 12.5 }}>
          {t("home.statsLabel")}{" "}
          <b>{thang ? t("home.monthRange", { m: thang.slice(5), y: thang.slice(0, 4) }) : t("home.currentMonthRange", { m: s ? s.thang.slice(5) : "...", y: s ? s.thang.slice(0, 4) : "" })}</b>
        </span>
      </div>

      {user.vai_tro === "Admin" && (pendingUsersQuery.data ?? 0) > 0 && (
        <div className="bn tim">
          <b>{t("home.pendingUsers", { count: pendingUsersQuery.data })}</b>
          <span className="sp" />
          <button type="button" onClick={() => onOpenModule("users")}>{t("home.openUsers")}</button>
        </div>
      )}

      <div className="kpis">
        <StatCard label={t("home.stat.total")} value={s?.tong ?? 0} tone="slate" icon="tong" onClick={() => onOpenList({})} />
        <StatCard label={t("home.stat.pending")} value={s?.cho_tiep_nhan ?? 0} tone="amber" icon="inbox" onClick={() => onOpenList({ trang_thai: "Cho tiep nhan" })} />
        <StatCard label={t("home.stat.processing")} value={s?.dang_xu_ly ?? 0} tone="blue" icon="dangXuLy" onClick={() => onOpenList({ trang_thai: "Dang xu ly" })} />
        <StatCard label={t("home.stat.pendingClose")} value={s?.cho_chot_ket_thuc ?? 0} tone="brand" icon="choChot" onClick={() => onOpenList({ trang_thai: "Cho chot ket thuc" })} />
        <StatCard label={t("home.stat.done")} value={s?.da_ket_thuc ?? 0} tone="green" sub={thangTxt} icon="xong" onClick={() => onOpenList({ trang_thai: "Da ket thuc" })} />
        <StatCard label={t("home.stat.cancelled")} value={s?.huy ?? 0} tone="slate" sub={thangTxt} icon="huy" onClick={() => onOpenList({ trang_thai: "Huy" })} />
        <StatCard label={t("home.stat.pendingSyncCrm")} value={s?.ton_cho_dong_bo ?? 0} tone="cyan" sub={t("gd.home.sub.crm")} icon="dongBo" onClick={() => onOpenList({ chua_dong_bo: "cho" })} />
        <StatCard label={t("home.stat.crmIdWrong")} value={s?.ton_crm_sai ?? 0} tone="red" sub={t("gd.home.sub.crmSai")} icon="canhBao" onClick={() => onOpenList({ chua_dong_bo: "sai" })} />
        <StatCard label={t("home.stat.pendingTnCskh")} value={s?.cho_tn_cskh ?? 0} tone="slate" sub={t("gd.home.sub.tnCskh")} icon="nguoi" onClick={() => onOpenList({ cho_tn_cskh: true })} />
        <StatCard label={t("home.stat.overdueExplain")} value={s?.qua_han_giai_trinh ?? 0} tone="red" sub={t("gd.home.sub.quaHan")} icon="quaHan" onClick={() => onOpenList({ qua_han_giai_trinh: true })} />
      </div>

      <div className="card" style={{ padding: "14px 16px" }}>{bangViec}</div>

      <div className="card">
        <h3>{t("home.byGroupTitle")}<span className="sp" /></h3>
        {(s?.theoNhomVanDe.length ?? 0) === 0 ? <div className="empty">{t("common.noData")}</div> : (
          <div className="bars">
            {s?.theoNhomVanDe.map((row) => (
              <button key={row.nhom_van_de} type="button" className="bar" style={{ border: 0, background: "none", padding: 0, cursor: "pointer", textAlign: "left" }} onClick={() => onOpenList({})}>
                <span title={row.nhom_van_de} style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{row.nhom_van_de}</span>
                <div className="tr"><i style={{ width: `${(row.so_luong / maxNhom) * 100}%`, background: row.nhom_van_de === "Chờ đánh giá" ? "#af52de" : "var(--brand)" }} /></div>
                <span className="v">{row.so_luong}</span>
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="card" style={{ padding: "14px 16px" }}>
        <BangDemo
          id="dang-xu-ly"
          tieuDe={t("home.processingTitle")}
          cot={cotPA}
          anMacDinh={anMacDinh}
          dong={activeQuery.data?.items ?? []}
          khoa={(r) => r.id}
          bam={(r) => setDetailId(r.id)}
          max={10}
          tenFile="dang-xu-ly"
          trong={activeQuery.isLoading ? t("common.loading") : t("home.noProcessing")}
        />
      </div>
      </>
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
        onCreated={(id) => {
          setTaoNhanhOpen(false);
          statsQuery.refetch();
          activeQuery.refetch();
          myQuery.refetch();
          setDetailId(id);
        }}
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
          onCreated={(id) => {
            setCreateOpen(false);
            statsQuery.refetch();
            activeQuery.refetch();
            myQuery.refetch();
            setDetailId(id);
          }}
          onCancel={() => setCreateOpen(false)}
        />
      </Modal>

      
    </div>
    </>
  );
}
