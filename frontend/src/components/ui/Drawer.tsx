import { useEffect, type ReactNode } from "react";

// Truot tu canh phai (giong pattern da kiem thu ben linh-kien-app) thay vi popover neo theo nut bam -
// tranh bug bi cat/che khi container cha co overflow-hidden hoac khong du cho ngang (item: chuong
// thong bao tren mobile bi hien thi sai do dung popover absolute truoc day).
export function Drawer({
  open,
  onClose,
  title,
  children,
  width = "max-w-[24rem]",
  footer,
  headerExtra,
}: {
  open: boolean;
  onClose: () => void;
  title: ReactNode;
  children: ReactNode;
  width?: string;
  footer?: ReactNode;
  headerExtra?: ReactNode;
}) {
  useEffect(() => {
    if (!open) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open) return null;
  return (
    <>
      <div className="mdl-scrim fixed inset-0 z-50" onClick={onClose} />
      {/* v1.090 giao dien Apple: tam truot phai bo 22px, cach mep 12px (kieu .rsheet cua demo); dien thoai = tam day */}
      <div className={`drw gd-p drawer-in fixed z-50 flex w-full ${width} flex-col`}>
        <div className="drw-hd flex shrink-0 items-center justify-between gap-3">
          <h3 className="truncate">{title}</h3>
          <div className="flex shrink-0 items-center gap-2">
            {headerExtra}
            <button type="button" onClick={onClose} className="xb" aria-label="Đóng">
              ✕
            </button>
          </div>
        </div>
        <div className="flex-1 overflow-y-auto">{children}</div>
        {footer && <div className="drw-ft shrink-0">{footer}</div>}
      </div>
    </>
  );
}
