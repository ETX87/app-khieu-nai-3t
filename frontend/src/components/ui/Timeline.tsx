export type TimelineTone = "blue" | "violet" | "teal" | "amber" | "green" | "red" | "gray";

export interface TimelineEvent {
  key: string;
  tone: TimelineTone;
  badge: string;
  time: string; // chuỗi hiển thị đã format sẵn
  sortMs: number; // để tính khoảng cách với mốc kế tiếp — truyền events theo thứ tự mới nhất trước
  actor?: string | null;
  summary: string;
}

// v1.091 giao dien Apple: moi moc = cham mau + tieu de dam + gio/nguoi xam + noi dung (.ev cua demo)
const DOT: Record<TimelineTone, string> = {
  blue: "#0071e3", violet: "#6d32e8", teal: "#2fb350", amber: "#ff9500", green: "#1d8a3c", red: "#d70015", gray: "#aeaeb2",
};

// Học theo giao diện timeline "GT tồn" bên hệ dvbh (CaseDetail.tsx): kèm dòng "cách mốc trước X ngày" so với mốc kế tiếp
// (giúp thấy ngay khoảng trống xử lý giữa 2 lần chăm sóc).
export function Timeline({ events }: { events: TimelineEvent[] }) {
  if (events.length === 0) return <div className="empty" style={{ padding: 20 }}>—</div>;
  return (
    <div>
      {events.map((e, i) => {
        const next = events[i + 1];
        const gapDays = next ? (e.sortMs - next.sortMs) / 86_400_000 : null;
        return (
          <div key={e.key} className="ev">
            <i style={{ background: DOT[e.tone] }} />
            <div style={{ minWidth: 0 }}>
              <b>{e.badge}</b> <span className="w tnum">{e.time}{e.actor ? ` · ${e.actor}` : ""}</span>
              <div style={{ color: "var(--ink6)", whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>{e.summary}</div>
              {gapDays !== null && gapDays > 0.05 && (
                <div className="w" style={{ marginTop: 3 }}>↳ cách mốc trước <b>{gapDays.toFixed(1)} ngày</b></div>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
