import type { ReactNode } from "react";

type Tone = "gray" | "blue" | "amber" | "green" | "red" | "teal" | "violet";

// v1.090 giao dien Apple: vien thuoc nen nhat + chu dam cung tong (class .badge cua demo).
// Nghia mau giu nguyen: xanh la = xong · cam = dang cho / dang xu ly · do = loi · tim = dac biet.
const TONE_CLASSES: Record<Tone, string> = {
  gray: "",
  blue: "b-info",
  amber: "b-warn",
  green: "b-ok",
  red: "b-err",
  teal: "b-ok",
  violet: "b-vio",
};

// dot: chấm tròn phía trước cho trạng thái "đang chờ người xử lý" (DESIGN_SYSTEM.md 6.2).
export function Badge({ tone = "gray", dot, children }: { tone?: Tone; dot?: boolean; children: ReactNode }) {
  return <span className={`badge ${TONE_CLASSES[tone]}${dot ? " dot" : ""}`}>{children}</span>;
}

const STATUS_TONE: Record<string, Tone> = {
  "Cho tiep nhan": "red",
  "Dang xu ly": "blue",
  "Cho chot ket thuc": "amber",
  "Da ket thuc": "green",
  Huy: "gray",
};

export const STATUS_LABEL: Record<string, string> = {
  "Cho tiep nhan": "Chờ tiếp nhận",
  "Dang xu ly": "Đang xử lý",
  "Cho chot ket thuc": "Chờ chốt kết thúc",
  "Da ket thuc": "Đã kết thúc",
  Huy: "Hủy",
};

export function StatusBadge({ trangThai }: { trangThai: string }) {
  return <Badge tone={STATUS_TONE[trangThai] ?? "gray"} dot={trangThai === "Cho tiep nhan" || trangThai === "Cho chot ket thuc"}>{STATUS_LABEL[trangThai] ?? trangThai}</Badge>;
}
