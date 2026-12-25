import type { CSSProperties, ReactNode } from "react";
import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { boDau } from "../gd/Bang";
import { gocGd } from "../gd/ThanhTren";

/**
 * v1.098 O CHON NHIEU dung chung cho moi bo loc (kit khung-giao-dien-3t; nguyen tac chu he thong 2026-11-18: bo loc mac dinh
 * cho tick NHIEU lua chon). Thay <select> 1 gia tri trong tam "≡ Bo loc". Gia tri = string[] ([] = khong loc). Co o tim khong dau,
 * Chon tat ca / Bo chon, vien mau + nut × khi dang loc. Doi ngay khi tick.
 * Gui len server: noi bang NOI ("|") - backend tach bang `dsThamSo` (routes/khieuNai.ts), van nhan 1 gia tri cu.
 */
export const NOI = "|";
export const noiDs = (v: string[]) => v.join(NOI);
export const tachDs = (s: string | null | undefined): string[] => (s ? s.split(NOI).map((x) => x.trim()).filter(Boolean) : []);

export type LuaChon = string | { v: string; l?: string; n?: number };

const bocNoi = (noi: boolean, el: ReactNode) => (noi ? createPortal(el, gocGd()) : el);

export function ChonNhieu({ value, onChange, options, placeholder, title, style, nhan, align = "left", noi }: {
  value: string[]; onChange: (v: string[]) => void; options: LuaChon[];
  /** nhan khi chua chon gi, vd "Mọi nguồn" */
  placeholder: string; title?: string; style?: CSSProperties;
  nhan?: (v: string) => string; align?: "left" | "right";
  /** khung xo ve ngoai (portal) - dung khi o nam trong vung cuon ngang nhu thanh tren */ noi?: boolean;
}) {
  const [mo, setMo] = useState(false);
  const [tim, setTim] = useState("");
  const ref = useRef<HTMLDivElement>(null);
  const xoRef = useRef<HTMLDivElement>(null);
  const [cho, setCho] = useState({ top: 0, left: 0 });
  useEffect(() => {
    if (!mo) return;
    const h = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node) && !xoRef.current?.contains(e.target as Node)) setMo(false); };
    const k = (e: KeyboardEvent) => { if (e.key === "Escape") { e.stopPropagation(); setMo(false); } };
    window.addEventListener("mousedown", h); window.addEventListener("keydown", k, true);
    return () => { window.removeEventListener("mousedown", h); window.removeEventListener("keydown", k, true); };
  }, [mo]);

  const ds = useMemo(() => options.map((o) => (typeof o === "string" ? { v: o } : o)), [options]);
  const ten = (o: { v: string; l?: string }) => o.l ?? (nhan ? nhan(o.v) : o.v);
  const loc = useMemo(() => { const t = boDau(tim.trim()); return t ? ds.filter((o) => boDau(ten(o)).includes(t)) : ds; }, [ds, tim]); // eslint-disable-line react-hooks/exhaustive-deps
  const chon = new Set(value);
  const dang = value.length > 0;
  const tenV = (v: string) => ten(ds.find((o) => o.v === v) ?? { v });
  const tomTat = !dang ? placeholder : value.length === 1 ? tenV(value[0]) : `${tenV(value[0])} +${value.length - 1}`;
  const doi = (v: string) => { const n = new Set(chon); if (n.has(v)) n.delete(v); else n.add(v); onChange(ds.map((o) => o.v).filter((x) => n.has(x)).concat([...n].filter((x) => !ds.some((o) => o.v === x)))); };

  return (
    <div ref={ref} style={{ position: "relative", width: "100%", ...style }}>
      <button type="button" className="inp" title={dang ? `${title ? title + ": " : ""}${value.map(tenV).join(", ")}` : title}
        onClick={() => {
          const r = ref.current?.getBoundingClientRect();
          if (noi && r) setCho({ top: r.bottom + 6, left: Math.max(8, Math.min(r.left, window.innerWidth - 298)) });
          setMo((x) => !x);
        }}
        style={{ width: "100%", display: "flex", alignItems: "center", gap: 6, textAlign: "left", cursor: "pointer",
          background: dang ? "#fff" : undefined, boxShadow: dang ? "0 0 0 2px var(--brand)" : undefined, fontWeight: dang ? 600 : undefined }}>
        <span style={{ flex: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", color: dang ? undefined : "var(--ink5)" }}>{tomTat}</span>
        {dang && <span role="button" aria-label="Bỏ lọc" title="Bỏ lọc" style={{ width: 18, height: 18, borderRadius: "50%", background: "var(--brand)", color: "#fff", fontSize: 12, lineHeight: "18px", textAlign: "center", flexShrink: 0 }}
          onClick={(e) => { e.stopPropagation(); onChange([]); }}>×</span>}
        <span style={{ fontSize: 10, color: "var(--ink5)" }}>▾</span>
      </button>
      {mo && bocNoi(!!noi, (
        <div ref={xoRef} className={noi ? "gd-p" : undefined} style={{ ...(noi ? { position: "fixed", ...cho } : { position: "absolute", top: "calc(100% + 6px)", [align]: 0, minWidth: "100%" }), width: 290, maxWidth: "86vw", background: "rgba(255,255,255,.97)",
          WebkitBackdropFilter: "saturate(180%) blur(20px)", backdropFilter: "saturate(180%) blur(20px)", borderRadius: 14,
          boxShadow: "0 0 0 .5px rgba(0,0,0,.12), 0 18px 44px rgba(0,0,0,.18)", zIndex: 220, padding: 12 }}>
          {ds.length > 6 && <input autoFocus className="inp" placeholder="Tìm…" value={tim} onChange={(e) => setTim(e.target.value)} style={{ width: "100%" }} />}
          <div style={{ display: "flex", gap: 6, margin: "6px 0" }}>
            <button type="button" className="btn ghost sm" onClick={() => onChange([...new Set([...value, ...loc.map((o) => o.v)])])}>Chọn tất cả{tim ? " (đang tìm)" : ""}</button>
            <button type="button" className="btn ghost sm" onClick={() => onChange(tim ? value.filter((v) => !loc.some((o) => o.v === v)) : [])}>Bỏ chọn</button>
          </div>
          <div style={{ maxHeight: 260, overflow: "auto", background: "var(--surface-100, #f5f5f7)", borderRadius: 10, padding: 4 }}>
            {loc.length === 0 && <div className="muted" style={{ fontSize: 12, padding: 6 }}>Không có giá trị.</div>}
            {loc.map((o) => (
              <label key={o.v} style={{ display: "flex", gap: 8, alignItems: "center", fontSize: 13.5, padding: "7px 8px", borderRadius: 10, cursor: "pointer" }}
                onMouseEnter={(e) => (e.currentTarget.style.background = "#fff")} onMouseLeave={(e) => (e.currentTarget.style.background = "")}>
                <input type="checkbox" checked={chon.has(o.v)} onChange={() => doi(o.v)} style={{ accentColor: "var(--brand)", width: 16, height: 16, margin: 0 }} />
                <span style={{ flex: 1 }}>{ten(o)}</span>
                {o.n != null && <span className="muted" style={{ fontSize: 11 }}>{o.n}</span>}
              </label>
            ))}
          </div>
          <div className="muted" style={{ fontSize: 11, marginTop: 4 }}>Tick nhiều giá trị · không tick = không lọc.</div>
        </div>
      ))}
    </div>
  );
}
