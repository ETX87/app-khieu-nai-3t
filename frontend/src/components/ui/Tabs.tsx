export interface TabItem {
  key: string;
  label: string;
  count?: number;
}

// v1.090 giao dien Apple: tab chu gach duoi (giong tab tren thanh tren cua khung), so dem = vien do nho.
// Chỉ hiện số khi count > 0 (tab rỗng không cần "(0)").
export function Tabs({ tabs, active, onChange }: { tabs: TabItem[]; active: string; onChange: (key: string) => void }) {
  return (
    <div className="ctabs" role="tablist">
      {tabs.map((t) => {
        const isActive = active === t.key;
        return (
          <button key={t.key} type="button" role="tab" aria-selected={isActive} onClick={() => onChange(t.key)}
            className={`${isActive ? "on" : ""}${!t.count && !isActive ? " rong" : ""}`}>
            {t.label}
            {!!t.count && <span className="c">{t.count > 99 ? "99+" : t.count}</span>}
          </button>
        );
      })}
    </div>
  );
}
