import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useIsFetching, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { api } from "../api/client";
import { useAuth } from "../auth/AuthContext";
import type { AppUser } from "../api/types";
import { KhungCtx, TamTruot, type CauHinhTren } from "../gd/ThanhTren";
import { useToast } from "../components/ui/Toast";
import { MODULE_I18N_KEY, type ModuleKey } from "./navConfig";
import { NAV_ICONS } from "./navIcons";
import { NotificationBell } from "./NotificationBell";
import { APP_VERSION } from "../version";
import { NGUON_OPTIONS } from "../modules/KhieuNaiForm";

/**
 * v1.090 KHUNG GIAO DIEN APPLE 3 COT (skill khung-giao-dien-3t, markup demo da duyet):
 *  div.gd#gd-goc > div.app > .mbar (dien thoai) / nav.nav (cot 1 tim: module + Thong bao + tai khoan)
 *  / aside.side (cot 2: menu phu cua module dang mo - module tu dang ky qua useMenuPhu)
 *  / main.main > header.top (tieu de, tab chu, ↻, o tim, ≡ BO LOC - module dang ky qua useThanhTren) + div.scroll.
 * Dieu huong van theo state module (khong router) - giu nguyen moi chuc nang cua Sidebar/BottomNav cu:
 * doi cong ty, doi ngon ngu, dang xuat, chuong thong bao (+ bat thong bao day), phien ban.
 */

interface MenuPhuCtxT { datMenu: (n: ReactNode | null) => void }
const MenuPhuCtx = createContext<MenuPhuCtxT>({ datMenu: () => {} });

/** Module dang ky noi dung cot 2 (menu phu). deps = gia tri lam doi menu (muc dang chon, so dem...). */
export function useMenuPhu(render: () => ReactNode, deps: unknown[]) {
  const { datMenu } = useContext(MenuPhuCtx);
  const ref = useRef(render);
  ref.current = render;
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { datMenu(ref.current()); }, deps);
  useEffect(() => () => datMenu(null), [datMenu]);
}

/** Muc menu phu dung chung (.it cua demo) */
export function MucMenu({ on, onClick, icon, label, n, mau, title }: {
  on?: boolean; onClick: () => void; icon?: ReactNode; label: ReactNode; n?: number | null; mau?: "do" | "cam" | "tim" | ""; title?: string;
}) {
  return (
    <button type="button" className={`it${on ? " on" : ""}`} onClick={onClick} title={title}>
      {icon}<span className="l">{label}</span>{n != null && <span className={`n ${n > 0 && mau ? mau : ""}`}>{n}</span>}
    </button>
  );
}
export const NhomMenu = ({ children }: { children: ReactNode }) => <div className="grp">{children}</div>;

/**
 * v1.097 nhom menu phu GAP DUOC (menu phu Phan anh qua dai): tieu de bam de mo / thu gon (nho trong localStorage),
 * mac dinh dong (`macDinhMo` de mo); `tomTat` hien canh tieu de khi dang dong (vd gia tri dang chon / tong so);
 * `epMo` = dang co muc chon trong nhom -> luon mo. Dien thoai: tieu de thanh 1 vien "Ten ▸" trong hang cuon ngang.
 */
export function NhomGon({ id, ten, tomTat, epMo, macDinhMo, children }: {
  id: string; ten: ReactNode; tomTat?: ReactNode; epMo?: boolean; macDinhMo?: boolean; children: ReactNode;
}) {
  const key = `khieunai_menu_${id}`;
  const [mo, setMo] = useState<boolean>(() => {
    const v = typeof localStorage !== "undefined" ? localStorage.getItem(key) : null;
    return v == null ? !!macDinhMo : v === "1";
  });
  const dangMo = mo || !!epMo;
  const doi = () => { const v = !dangMo; setMo(v); try { localStorage.setItem(key, v ? "1" : "0"); } catch { /* bo qua */ } };
  return (
    <>
      <button type="button" className={`grpg${dangMo ? " mo" : ""}`} onClick={doi} aria-expanded={dangMo} disabled={!!epMo}>
        <span className="l">{ten}</span>
        {!dangMo && tomTat != null && <span className="tt">{tomTat}</span>}
        <span className="cv" aria-hidden>›</span>
      </button>
      {dangMo && children}
    </>
  );
}

/** Dong "+N muc khong co ca" de hien / an cac muc dem = 0 trong 1 nhom. */
export function MucThem({ n, mo, onClick, nhanMo, nhanDong }: { n: number; mo: boolean; onClick: () => void; nhanMo: string; nhanDong: string }) {
  if (n <= 0) return null;
  return <button type="button" className="it them" onClick={onClick}><span className="l">{mo ? nhanDong : nhanMo}</span></button>;
}

const ROLE_LABEL: Record<string, string> = {
  Admin: "Admin", Viewer: "Viewer", CSKH: "CSKH", "NV Sale": "NV Sale", "Tổng đài viên": "Tổng đài viên", "TN CSKH": "TN CSKH", QL: "Quản lý",
};
const chuDau = (n: string) => n.split(/\s+/).filter(Boolean).slice(-2).map((x) => x[0]).join("").toUpperCase() || "?";
const so = (v: number) => (v > 99 ? "99+" : String(v));
const C2_KEY = "khieunai_c2_an";

const BellIcon = () => (
  <svg viewBox="0 0 24 24"><path d="M6 8a6 6 0 1 1 12 0c0 7 3 8 3 8H3s3-1 3-8" /><path d="M10.3 20a2 2 0 0 0 3.4 0" /></svg>
);

export function AppShell({
  user, modules, active, onSelect, onOpenDetail, onTim, children,
}: {
  user: AppUser;
  modules: ModuleKey[];
  active: ModuleKey;
  onSelect: (m: ModuleKey) => void;
  onOpenDetail: (id: string) => void;
  /** go o tim + Enter khi module khong tu xu ly (mac dinh: mo danh sach Phan anh loc theo chuoi tim) */
  onTim: (q: string) => void;
  children: ReactNode;
}) {
  const { t, i18n } = useTranslation();
  const auth = useAuth();
  const { showToast } = useToast();
  const [tren, setTren] = useState<CauHinhTren | null>(null);
  const [menu, setMenu] = useState<ReactNode | null>(null);
  const [q, setQ] = useState("");
  const [soDock, setSoDock] = useState(0);
  const datDock = useCallback((d: number) => setSoDock((x) => x + d), []);
  const toast = useCallback((s: string) => showToast(s, "info"), [showToast]);
  const [tam, setTam] = useState<null | "taikhoan" | "luoi">(null);
  const [timMo, setTimMo] = useState(false);
  const [c2An, setC2An] = useState<boolean>(() => localStorage.getItem(C2_KEY) === "1");
  const [moTay, setMoTay] = useState(false);
  const [rong, setRong] = useState(() => window.innerWidth);
  useEffect(() => { const h = () => setRong(window.innerWidth); window.addEventListener("resize", h); return () => window.removeEventListener("resize", h); }, []);
  useEffect(() => { setTam(null); setQ(""); setTimMo(false); setMoTay(false); }, [active]);
  const tuThu = !!tren?.thuC2 && rong < 1600 && !moTay;
  const c2Tat = c2An || tuThu;
  const doiC2 = () => {
    if (tuThu) { setMoTay(true); return; }
    setC2An((v) => { localStorage.setItem(C2_KEY, v ? "0" : "1"); return !v; });
  };

  const ten = user.ten ?? user.email;
  const nhanModule = (m: ModuleKey) => t(MODULE_I18N_KEY[m]);
  const tieuDe = tren?.tieuDe ?? nhanModule(active);

  const ctx = useMemo(() => ({ datTren: setTren, q, datQ: setQ, datDock, toast }), [q, datDock, toast]);
  const menuCtx = useMemo(() => ({ datMenu: setMenu }), []);

  const enterTim = () => {
    const s = q.trim();
    if (!s) return;
    if (tren?.timEnter) tren.timEnter(s);
    else onTim(s);
  };

  const logout = async () => {
    try { await api.post("/auth/logout"); } finally { window.location.href = "/"; }
  };
  const changeCongTy = async (v: string) => { await api.patch("/auth/me", { cong_ty: v }); auth.refetch(); };
  const changeNgonNgu = async (v: string) => { await api.patch("/auth/me", { ngon_ngu: v }); void i18n.changeLanguage(v); auth.refetch(); };

  const muc = (m: ModuleKey) => (
    <a key={m} role="button" className={m === active ? "on" : ""} title={nhanModule(m)} onClick={() => onSelect(m)}>
      {NAV_ICONS[m]}{nhanModule(m)}
    </a>
  );

  return (
    <KhungCtx.Provider value={ctx}>
      <MenuPhuCtx.Provider value={menuCtx}>
        <div className="gd" id="gd-goc">
          <div className={`app${c2Tat ? " c2off" : ""}${tren?.tabs && menu ? " tabdup" : ""}`}>
            {/* ---------- dien thoai: thanh ung dung tim ---------- */}
            <div className="mbar">
              <img className="logo" src="/icon-192.png" alt="3T" onClick={() => onSelect(modules[0] ?? "trang-chu")} style={{ cursor: "pointer" }} />
              <b>{nhanModule(active)}</b>
              <NotificationBell onOpenDetail={onOpenDetail} trigger={(mo, n) => (
                <button className="ib" aria-label="Thông báo" onClick={mo}><BellIcon />{n > 0 && <span className="bd">{so(n)}</span>}</button>
              )} />
              <button className="ib" aria-label="Chuyển mục" onClick={() => setTam("luoi")}>
                <svg viewBox="0 0 24 24"><rect x="4" y="4" width="6" height="6" rx="1.5" /><rect x="14" y="4" width="6" height="6" rx="1.5" /><rect x="4" y="14" width="6" height="6" rx="1.5" /><rect x="14" y="14" width="6" height="6" rx="1.5" /></svg>
              </button>
              <span className="av" role="button" onClick={() => setTam("taikhoan")}>{chuDau(ten)}</span>
            </div>

            {/* ---------- cot 1: thanh icon tim ---------- */}
            <nav className="nav" aria-label="Menu chính">
              <img className="logo" src="/icon-192.png" alt="3T" title={t("sidebar.appTitle")} onClick={() => onSelect(modules[0] ?? "trang-chu")} style={{ cursor: "pointer" }} />
              {modules.map(muc)}
              <div className="sp" />
              <NotificationBell onOpenDetail={onOpenDetail} trigger={(mo, n) => (
                <a role="button" title="Thông báo" onClick={mo}><BellIcon />Thông báo{n > 0 && <span className="bd">{so(n)}</span>}</a>
              )} />
              <a role="button" title={ten} onClick={() => setTam("taikhoan")}><span className="av">{chuDau(ten)}</span>{ten.split(/\s+/).slice(-1)[0].split("@")[0]}</a>
            </nav>

            {/* ---------- cot 2: menu phu cua module ---------- */}
            <aside className="side gd-p" aria-label={`Menu ${nhanModule(active)}`}>
              <div className="shd"><b>{nhanModule(active)}</b><button className="icb c2t" onClick={doiC2} title="Thu gọn cột (rộng chỗ cho bảng)">«</button></div>
              {menu}
            </aside>

            {/* ---------- cot 3 ---------- */}
            <main className={`main${soDock > 0 ? "" : " nodock"}`}>
              <header className={`top gd-p${timMo ? " searching" : ""}`}>
                {c2Tat && <button className="icb c2t" onClick={doiC2} title="Mở cột menu">»</button>}
                {tren?.back && (
                  <button className="icb" onClick={tren.back} aria-label="Quay lại">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round"><path d="M15 5l-7 7 7 7" /></svg>
                  </button>
                )}
                <div className="ttl" title={`${tieuDe}${tren?.phu ? " · " + tren.phu : ""}`}>{tieuDe}{tren?.phu && <small>{tren.phu}</small>}</div>
                {tren?.truoc}
                {tren?.tabs && (
                  <div className="tabs">
                    {tren.tabs.map((x) => (
                      <button key={x.k} className={tren.tab === x.k ? "on" : ""} onClick={() => tren.onTab?.(x.k)}>
                        {x.l}{x.c !== "" && x.c != null && <span className={`c${x.red ? " red" : ""}`}>{x.c}</span>}
                      </button>
                    ))}
                  </div>
                )}
                <div className="sp" />
                {tren?.sau}
                <NutTaiLai />
                <label className="srch">
                  <svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7" /><path d="M20 20l-4-4" /></svg>
                  <input placeholder={t("list.searchPlaceholder")} value={q} onChange={(e) => setQ(e.target.value)}
                    onKeyDown={(e) => { if (e.key === "Enter") { enterTim(); (e.target as HTMLInputElement).blur(); } else if (e.key === "Escape") setQ(""); }} />
                </label>
                <button className="sbtn" aria-label="Tìm" onClick={() => setTimMo((v) => !v)}><svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7" /><path d="M20 20l-4-4" /></svg></button>
                {tren?.boLoc && <button className="fbtn" aria-label="Bộ lọc" onClick={tren.boLoc}>≡<span>BỘ LỌC</span></button>}
              </header>
              <div className="scroll">{children}</div>
            </main>
          </div>

          {/* ---------- tam: chuyen muc (dien thoai), tai khoan ---------- */}
          {tam === "luoi" && <>
            <div className="scrim open" onClick={() => setTam(null)} />
            <div className="sheet open" role="dialog" aria-label="Chuyển mục"><div className="grab" /><h5>Chuyển mục</h5>
              <div className="mgrid">
                {modules.map((m) => (
                  <a key={m} role="button" className={m === active ? "on" : ""} onClick={() => { setTam(null); onSelect(m); }}>
                    <span className="ic">{NAV_ICONS[m]}</span>{nhanModule(m)}
                  </a>
                ))}
              </div>
            </div>
          </>}
          {tam === "taikhoan" && (
            <TamTruot tieuDe="Tài khoản" onClose={() => setTam(null)} nutOk={t("sidebar.logout")} okCls="warn" onOk={() => void logout()}>
              <div className="tam-tk">
                <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
                  <span className="av" style={{ width: 46, height: 46, fontSize: 16, background: "linear-gradient(160deg,var(--tim-1),var(--tim-2))", color: "#fff" }}>{chuDau(ten)}</span>
                  <div style={{ minWidth: 0 }}>
                    <b style={{ fontSize: 16 }}>{ten}</b>
                    <div className="muted">{ROLE_LABEL[user.vai_tro ?? ""] ?? t("sidebar.noRole")}</div>
                    <div className="muted" style={{ fontSize: 12.5, overflowWrap: "anywhere" }}>{user.email}</div>
                  </div>
                </div>
                <label className="row">
                  <span className="fl">{t("sidebar.congTy")}</span>
                  <select className="inp" value={user.cong_ty ?? ""} onChange={(e) => void changeCongTy(e.target.value)}>
                    {NGUON_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                  </select>
                </label>
                <label className="row">
                  <span className="fl">{t("sidebar.ngonNgu")}</span>
                  <select className="inp" value={user.ngon_ngu} onChange={(e) => void changeNgonNgu(e.target.value)}>
                    <option value="vi">{t("ngonNguPicker.vi")}</option>
                    <option value="en">{t("ngonNguPicker.en")}</option>
                    <option value="id">{t("ngonNguPicker.id")}</option>
                  </select>
                </label>
                <div className="muted" style={{ marginTop: 16, fontSize: 12.5 }}>{t("sidebar.version")} {APP_VERSION} — {t("sidebar.appTitle")}</div>
              </div>
            </TamTruot>
          )}
        </div>
      </MenuPhuCtx.Provider>
    </KhungCtx.Provider>
  );
}

/** Nut "↻ gio" (demo .rl): tai lai ngay moi du lieu dang hien; chu = gio cap nhat moi nhat. */
function NutTaiLai() {
  const qc = useQueryClient();
  const [dang, setDang] = useState(false);
  const dangTaiNen = useIsFetching();
  const moiNhat = Math.max(0, ...qc.getQueryCache().getAll().filter((x) => x.getObserversCount() > 0).map((x) => x.state.dataUpdatedAt));
  const taiLai = async () => {
    setDang(true);
    try { await qc.refetchQueries({ type: "active" }); } finally { setDang(false); }
  };
  const gio = moiNhat ? new Date(moiNhat).toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" }) : "";
  return (
    <button className="rl" onClick={() => void taiLai()} disabled={dang} title="Tải lại dữ liệu">
      ↻ {dang ? "Đang tải…" : dangTaiNen ? "Đang cập nhật…" : gio || "Tải lại"}
    </button>
  );
}
