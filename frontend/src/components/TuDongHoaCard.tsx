// TDH-048: Cai dat > Tu dong hoa - cong tac Tat / Chay thu / Bat tung quy tac + nhat ky 7 ngay (backend routes/tuDongHoa.ts).
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { api, ApiError } from "../api/client";
import { BangDemo } from "../gd/Bang";
import { Card } from "./ui/Card";
import { Btn } from "./ui/Btn";
import { Input } from "./ui/Input";
import { useToast } from "./ui/Toast";
import { fmtVN } from "../lib/formatVN";

type CheDo = "tat" | "thu" | "bat";
interface QuyTac { quy_tac: "chia_ca" | "ket_thuc"; che_do: CheDo; cau_hinh: { nghi?: string[] }; ly_do: string | null; nguoi: string | null; luc: string | null; dem: { che_do: CheDo; ket_qua: string; n: number }[] }
interface DongLog { id: number; quy_tac: string; doi_tuong: string; che_do: CheDo; ket_qua: string; noi_dung: string; mau: number; luc: string; nguoi_sua: number }

export function TuDongHoaCard({ suaDuoc }: { suaDuoc: boolean }) {
  const { t } = useTranslation();
  const { showToast } = useToast();
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ["tu-dong-hoa"], queryFn: () => api.get<{ quy_tac: QuyTac[]; log: DongLog[]; cskh: { email: string; ten: string | null }[] }>("/tu-dong-hoa") });
  const [doi, setDoi] = useState<{ q: QuyTac; che_do: CheDo } | null>(null);
  const [lyDo, setLyDo] = useState("");
  const [nghi, setNghi] = useState<string[]>([]);
  const luu = useMutation({
    mutationFn: () => api.patch(`/tu-dong-hoa/${doi!.q.quy_tac}`, { che_do: doi!.che_do, ly_do: lyDo, nghi: doi!.q.quy_tac === "chia_ca" ? nghi : undefined }),
    onSuccess: () => { showToast(t("tuDongHoa.daDoi"), "success"); setDoi(null); setLyDo(""); void qc.invalidateQueries({ queryKey: ["tu-dong-hoa"] }); void qc.invalidateQueries({ queryKey: ["tdh-che-do"] }); },
    onError: (e) => showToast(t("tuDongHoa.loi", { code: e instanceof ApiError ? e.code : "?" }), "error"),
  });
  const mo = (r: QuyTac, c: CheDo) => { setDoi({ q: r, che_do: c }); setNghi(r.cau_hinh.nghi ?? []); setLyDo(""); };
  const dem = (r: QuyTac, k: string) => r.dem.filter((d) => d.ket_qua === k && d.che_do === r.che_do).reduce((s, d) => s + d.n, 0);
  return (
    <Card title={t("tuDongHoa.title")}>
      <p className="mb-2 text-xs text-ink-soft">{t("tuDongHoa.desc")}</p>
      {q.isLoading && <p className="text-sm text-ink-soft">{t("common.loading")}</p>}
      {q.data?.quy_tac.map((r) => (
        <div key={r.quy_tac} className="border-t border-line py-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="font-medium">{t(`tuDongHoa.${r.quy_tac}.ten`)}</p>
              <p className="text-xs text-ink-soft">{t(`tuDongHoa.${r.quy_tac}.moTa`)}</p>
              <p className="text-xs text-ink-soft">{t("tuDongHoa.dem", { lam: dem(r, "lam"), nguoi: dem(r, "de_nguoi") })}{r.luc ? ` · ${r.nguoi ?? ""} · ${fmtVN.dateTime(r.luc)} · ${r.ly_do ?? ""}` : ""}</p>
            </div>
            <div className="flex gap-1">
              {(["tat", "thu", "bat"] as CheDo[]).map((c) => (
                <Btn key={c} size="sm" variant={r.che_do === c ? "primary" : "secondary"} disabled={!suaDuoc} onClick={() => { if (r.che_do !== c || r.quy_tac === "chia_ca") mo(r, c); }}>{t(`tuDongHoa.cheDo.${c}`)}</Btn>
              ))}
            </div>
          </div>
          {doi?.q.quy_tac === r.quy_tac && (
            <div className="mt-2 space-y-2">
              <p className="text-sm">{t(`tuDongHoa.giai.${doi.che_do}`)}</p>
              {r.quy_tac === "chia_ca" && (
                <div className="text-sm">
                  <p className="text-xs text-ink-soft">{t("tuDongHoa.nhanCa")}</p>
                  {q.data.cskh.map((n) => (
                    <label key={n.email} className="mr-4 inline-flex items-center gap-1">
                      <input type="checkbox" checked={!nghi.includes(n.email)} onChange={(e) => setNghi((v) => (e.target.checked ? v.filter((x) => x !== n.email) : [...v, n.email]))} />
                      {n.ten ?? n.email}
                    </label>
                  ))}
                </div>
              )}
              <div className="flex flex-wrap gap-2">
                <Input value={lyDo} onChange={(e) => setLyDo(e.target.value)} placeholder={t("tuDongHoa.lyDo")} />
                <Btn size="sm" variant="primary" disabled={!lyDo.trim() || luu.isPending} onClick={() => luu.mutate()}>{t("tuDongHoa.xacNhan", { v: t(`tuDongHoa.cheDo.${doi.che_do}`) })}</Btn>
                <Btn size="sm" variant="secondary" onClick={() => setDoi(null)}>{t("tuDongHoa.huy")}</Btn>
              </div>
            </div>
          )}
        </div>
      ))}
      {!!q.data?.log.length && (
        <BangDemo<DongLog>
          id="tdh-log" lenTren={false} tieuDe={t("tuDongHoa.nhatKy")} dong={q.data.log} khoa={(r) => r.id} soDongTrang={[20, 50, 100]}
          cot={[
            { k: "doi_tuong", l: t("tuDongHoa.cot.ca"), t: "text", v: (r) => r.doi_tuong, m: "title" },
            { k: "quy_tac", l: t("tuDongHoa.cot.quyTac"), t: "set", v: (r) => t(`tuDongHoa.${r.quy_tac}.ten`), m: "sub" },
            { k: "ket_qua", l: t("tuDongHoa.cot.ketQua"), t: "set", v: (r) => t(`tuDongHoa.kq.${r.ket_qua}`), m: "badge" },
            { k: "che_do", l: t("tuDongHoa.cot.cheDo"), t: "set", v: (r) => t(`tuDongHoa.cheDo.${r.che_do}`) },
            { k: "noi_dung", l: t("tuDongHoa.cot.canCu"), t: "text", v: (r) => r.noi_dung, m: "meta" },
            { k: "mau", l: t("tuDongHoa.cot.mau"), t: "set", v: (r) => (r.mau ? t("tuDongHoa.mau") : "") },
            { k: "nguoi_sua", l: t("tuDongHoa.cot.nguoiSua"), t: "set", v: (r) => (r.nguoi_sua ? t("tuDongHoa.coSua") : "") },
            { k: "luc", l: t("tuDongHoa.cot.luc"), t: "date", v: (r) => r.luc },
          ]}
        />
      )}
    </Card>
  );
}
