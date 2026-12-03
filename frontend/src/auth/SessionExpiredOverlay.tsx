import { useEffect, useState } from "react";
import { TamTruot } from "../gd/ThanhTren";

// Hien khi phien het han giua chung (su kien tu api/client). Khong xoa state form —
// nguoi dung dang nhap lai o tab hien tai roi quay lai lam tiep.
// v1.095: hop thoai tu che -> tam truot (giao dien Apple), lop tren cung.
export function SessionExpiredOverlay() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onExpired = () => setOpen(true);
    window.addEventListener("khieunai:session-expired", onExpired);
    return () => window.removeEventListener("khieunai:session-expired", onExpired);
  }, []);

  if (!open) return null;

  return (
    <TamTruot
      tieuDe="Phiên đăng nhập đã hết hạn"
      onClose={() => setOpen(false)}
      z={200}
      ft={<>
        <button type="button" className="btn" onClick={() => setOpen(false)}>Để sau</button>
        <span style={{ flex: 1 }} />
        <a className="btn pri" href="/api/auth/login">Đăng nhập lại</a>
      </>}
    >
      <p style={{ margin: 0, fontSize: 14, lineHeight: 1.55 }}>
        Dữ liệu bạn đang nhập vẫn được giữ. Đăng nhập lại rồi quay lại tiếp tục.
      </p>
    </TamTruot>
  );
}
