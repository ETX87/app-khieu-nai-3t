import type { InputHTMLAttributes, ReactNode, TextareaHTMLAttributes } from "react";

// v1.090 giao dien Apple: o nhap khong vien, nen xam lom rgba(118,118,128,.12), bo 10px; focus nen trang + vong tim
// (class .inp cua demo). Dien thoai chu 16px (chong iOS phong to) - xem app.css.
export function Input({ className = "", ...rest }: InputHTMLAttributes<HTMLInputElement>) {
  return <input className={`inp ${className}`} {...rest} />;
}

export function Textarea({ className = "", ...rest }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea className={`inp ${className}`} {...rest} />;
}

export function Field({
  label, children, hint, className = "block",
}: { label: string; children: ReactNode; hint?: string; className?: string }) {
  return (
    <label className={className}>
      <span className="fl">{label}</span>
      {children}
      {hint && <span className="fhint">{hint}</span>}
    </label>
  );
}
