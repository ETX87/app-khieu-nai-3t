import type { ButtonHTMLAttributes } from "react";

type Variant = "primary" | "secondary" | "danger" | "ghost";

interface BtnProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: "sm" | "md" | "touch";
}

// v1.090 giao dien Apple (kit khung-giao-dien-3t): nut vien thuoc = class .btn cua demo da duyet.
//  primary = .pri (tim thuong hieu, chu trang) · secondary = .btn xam nhat · danger = .warn-o (nen do nhat) · ghost = .lnk.
//  "touch" giu y nghia cu: dien thoai cao 44px (CSS app.css .btn.touch), may tinh = co md.
const VARIANT_CLASSES: Record<Variant, string> = {
  primary: "btn pri",
  secondary: "btn",
  danger: "btn warn-o",
  ghost: "btn ghost",
};

const SIZE_CLASSES: Record<NonNullable<BtnProps["size"]>, string> = {
  sm: "sm",
  md: "",
  touch: "touch",
};

export function Btn({ variant = "secondary", size = "md", className = "", ...rest }: BtnProps) {
  return <button className={`${VARIANT_CLASSES[variant]} ${SIZE_CLASSES[size]} ${className}`} {...rest} />;
}
