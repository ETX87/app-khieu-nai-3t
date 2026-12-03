import { useEffect, useRef, useState, type ChangeEvent } from "react";
import { useMutation } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { api, ApiError } from "../api/client";
import type { KhieuNai } from "../api/types";
import { Modal } from "../components/ui/Modal";
import { Btn } from "../components/ui/Btn";
import { Field, Input, Textarea } from "../components/ui/Input";
import { useToast } from "../components/ui/Toast";
import {
  DINH_KEM_ERROR_MESSAGES, DINH_KEM_MAX_ANH, DINH_KEM_MAX_VIDEO, VIDEO_MAX_BYTES, VIDEO_MAX_DURATION_S,
  compressImage, readVideoDuration,
} from "../lib/dinhKem";

// Tao phan anh (2026-12-03): bam "Tao phan anh" -> chon "Tao nhanh bang ma P" (form ben duoi) hoac "Tao day du"
// (KhieuNaiForm nhu cu). Tao nhanh chi can ma phieu + mo ta + anh/video; backend POST /khieu-nai/tao-nhanh tu
// dien phan con lai (Nguon NSKX, Direct sale, "Cho danh gia"...) va keo thong tin khach theo ma phieu.

export function chuanHoaMaPhieu(v: string): string {
  return v.replace(/\s+/g, "").toUpperCase();
}

interface XemTruoc {
  idLada?: string;
  tenKhach?: string;
  model?: string;
  diaChi?: string;
  canhBao?: string;
}

export function ChonCachTaoModal({
  open, onClose, onNhanh, onDayDu,
}: { open: boolean; onClose: () => void; onNhanh: () => void; onDayDu: () => void }) {
  const { t } = useTranslation();
  const btn =
    "flex w-full flex-col items-start gap-1 rounded-xl border-2 px-4 py-4 text-left transition hover:-translate-y-0.5 hover:shadow-card";
  return (
    <Modal open={open} onClose={onClose} title={t("taoNhanh.chonTitle")} width="md">
      <div className="flex flex-col gap-3">
        <button type="button" onClick={onNhanh} className={`${btn} border-accent bg-accent-soft`}>
          <span className="text-base font-bold text-accent-ink">⚡ {t("taoNhanh.chonNhanh")}</span>
          <span className="text-sm text-ink-soft">{t("taoNhanh.chonNhanhMoTa")}</span>
        </button>
        <button type="button" onClick={onDayDu} className={`${btn} border-line bg-white`}>
          <span className="text-base font-bold text-ink">📋 {t("taoNhanh.chonDayDu")}</span>
          <span className="text-sm text-ink-soft">{t("taoNhanh.chonDayDuMoTa")}</span>
        </button>
      </div>
    </Modal>
  );
}

export function TaoNhanhModal({
  open, onClose, onCreated,
}: { open: boolean; onClose: () => void; onCreated: (id: string) => void }) {
  const { t } = useTranslation();
  const { showToast } = useToast();
  const [maPhieu, setMaPhieu] = useState("");
  const [moTa, setMoTa] = useState("");
  const [anh, setAnh] = useState<{ file: File; previewUrl: string }[]>([]);
  const [video, setVideo] = useState<File[]>([]);
  const [xemTruoc, setXemTruoc] = useState<XemTruoc | null>(null);
  const [dangTra, setDangTra] = useState(false);
  const traSeq = useRef(0);

  // Mo lai popup -> form trong.
  useEffect(() => {
    if (!open) return;
    setMaPhieu(""); setMoTa(""); setVideo([]); setXemTruoc(null);
    setAnh((prev) => { prev.forEach((p) => URL.revokeObjectURL(p.previewUrl)); return []; });
  }, [open]);

  const traMaPhieu = async () => {
    const ma = chuanHoaMaPhieu(maPhieu);
    if (!ma) return;
    const seq = ++traSeq.current;
    if (!/^P\d+$/.test(ma)) {
      setXemTruoc({ canhBao: t("taoNhanh.canhBao.MA_PHIEU_KHONG_CO") });
      return;
    }
    setDangTra(true);
    try {
      const res = await api.get<{
        found: boolean; warning?: string; fill?: Record<string, string>;
        maPhieu?: { idLada: string };
      }>(`/khieu-nai/tra-cuu?id_lada=${encodeURIComponent(ma)}`);
      if (seq !== traSeq.current) return;
      if (res.warning?.startsWith("MA_PHIEU_")) {
        setXemTruoc({ canhBao: t(`taoNhanh.canhBao.${res.warning}`) });
      } else {
        const f = res.fill ?? {};
        setXemTruoc({
          idLada: res.maPhieu?.idLada,
          tenKhach: f.ten_khach,
          model: [f.hang, f.model].filter(Boolean).join(" · ") || undefined,
          diaChi: [f.phuong_xa ?? f.phuong_xa_moi, f.quan_huyen, f.tinh ?? f.tinh_moi].filter(Boolean).join(", ") || undefined,
          canhBao: res.found ? undefined : t("taoNhanh.canhBao.KHONG_CO_THONG_TIN"),
        });
      }
    } catch {
      if (seq === traSeq.current) setXemTruoc({ canhBao: t("taoNhanh.canhBao.MA_PHIEU_LOI") });
    } finally {
      if (seq === traSeq.current) setDangTra(false);
    }
  };

  const chonAnh = async (e: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    e.target.value = "";
    const conLai = DINH_KEM_MAX_ANH - anh.length;
    if (files.length > conLai) showToast(t("form.toast.maxPhotos", { n: DINH_KEM_MAX_ANH }), "error");
    for (const file of files.slice(0, Math.max(0, conLai))) {
      const nen = await compressImage(file);
      setAnh((prev) => (prev.length >= DINH_KEM_MAX_ANH ? prev : [...prev, { file: nen, previewUrl: URL.createObjectURL(nen) }]));
    }
  };

  const chonVideo = async (e: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    e.target.value = "";
    const conLai = DINH_KEM_MAX_VIDEO - video.length;
    if (files.length > conLai) showToast(t("form.toast.maxVideos", { n: DINH_KEM_MAX_VIDEO }), "error");
    for (const file of files.slice(0, Math.max(0, conLai))) {
      if (file.size > VIDEO_MAX_BYTES) {
        showToast(t("form.toast.videoTooBig", { name: file.name, mb: Math.round(VIDEO_MAX_BYTES / 1024 / 1024) }), "error");
        continue;
      }
      try {
        if ((await readVideoDuration(file)) > VIDEO_MAX_DURATION_S) {
          showToast(t("form.toast.videoTooLong", { name: file.name, s: VIDEO_MAX_DURATION_S }), "error");
          continue;
        }
      } catch {
        /* khong doc duoc thoi luong - server van chan theo dung luong */
      }
      setVideo((prev) => (prev.length >= DINH_KEM_MAX_VIDEO ? prev : [...prev, file]));
    }
  };

  const taiLen = async (id: string) => {
    const items: { file: File; loai: "anh" | "video" }[] = [
      ...anh.map((a) => ({ file: a.file, loai: "anh" as const })),
      ...video.map((v) => ({ file: v, loai: "video" as const })),
    ];
    for (const { file, loai } of items) {
      try {
        const fd = new FormData();
        fd.set("file", file);
        fd.set("loai", loai);
        await api.postForm(`/khieu-nai/${id}/dinh-kem`, fd);
      } catch (err) {
        const code = err instanceof ApiError ? err.code : "UPLOAD_FAILED";
        const reason = DINH_KEM_ERROR_MESSAGES[code] ?? t("form.toast.uploadFailedDefault");
        showToast(t(loai === "anh" ? "form.toast.photoUploadFail" : "form.toast.videoUploadFail", { name: file.name, reason }), "error");
      }
    }
  };

  const tao = useMutation({
    mutationFn: () =>
      api.post<{ khieuNai: KhieuNai; ma_phieu_warning?: string }>("/khieu-nai/tao-nhanh", {
        ma_phieu: chuanHoaMaPhieu(maPhieu),
        thong_tin_ban_dau: moTa.trim(),
      }),
    onSuccess: async (data) => {
      if (data.ma_phieu_warning) showToast(t("taoNhanh.daTaoCanhBao", { msg: t(`taoNhanh.canhBao.${data.ma_phieu_warning}`) }), "error");
      else showToast(t("form.toast.createSuccess"), "success");
      if (anh.length > 0 || video.length > 0) await taiLen(data.khieuNai.id);
      onCreated(data.khieuNai.id);
    },
    onError: (err) => {
      const code = err instanceof ApiError ? err.code : "";
      showToast(t("form.toast.createFailed", { msg: code || t("form.toast.createFailedDefault") }), "error");
    },
  });

  const thieu = !chuanHoaMaPhieu(maPhieu) || !moTa.trim();
  const dong = () => {
    if ((maPhieu || moTa || anh.length || video.length) && !tao.isPending && !window.confirm(t("form.confirmDiscard"))) return;
    onClose();
  };
  const fileBtn =
    "inline-flex cursor-pointer items-center rounded-lg border border-line bg-white px-3 py-2 text-sm font-semibold shadow-card hover:bg-surface-2 lg:px-2 lg:py-1 lg:text-xs";

  return (
    <Modal
      open={open}
      onClose={() => !tao.isPending && dong()}
      title={t("taoNhanh.title")}
      width="lg"
      actions={
        <div className="flex items-center gap-2">
          <Btn type="button" variant="secondary" size="sm" disabled={tao.isPending} onClick={dong}>{t("common.cancel")}</Btn>
          <Btn type="button" variant="primary" size="sm" disabled={thieu || tao.isPending} onClick={() => tao.mutate()}>
            {tao.isPending ? t("home.creating") : t("home.createBtn")}
          </Btn>
        </div>
      }
    >
      <div className="flex flex-col gap-4">
        <Field label={t("taoNhanh.maPhieu")} hint={t("taoNhanh.maPhieuHint")}>
          <div className="flex gap-1.5">
            <Input
              value={maPhieu}
              placeholder="P10383"
              autoCapitalize="characters"
              onChange={(e) => { setMaPhieu(chuanHoaMaPhieu(e.target.value)); setXemTruoc(null); }}
              onBlur={() => void traMaPhieu()}
              onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); void traMaPhieu(); } }}
            />
            <Btn type="button" variant="secondary" disabled={!maPhieu || dangTra} onClick={() => void traMaPhieu()}>
              {dangTra ? "…" : t("form.search")}
            </Btn>
          </div>
        </Field>

        {xemTruoc && (
          xemTruoc.canhBao ? (
            <div className="rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-sm text-amber-800">
              ⚠ {xemTruoc.canhBao} <span className="block text-xs">{t("taoNhanh.vanChoLuu")}</span>
            </div>
          ) : (
            <div className="rounded-lg border border-green-300 bg-green-50 px-3 py-2 text-sm text-green-900">
              <div className="font-semibold">✓ {xemTruoc.tenKhach ?? "—"}{xemTruoc.idLada && <span className="font-normal"> · ID Lada {xemTruoc.idLada}</span>}</div>
              {xemTruoc.model && <div>{t("taoNhanh.sanPham")}: {xemTruoc.model}</div>}
              {xemTruoc.diaChi && <div>{t("taoNhanh.diaChi")}: {xemTruoc.diaChi}</div>}
            </div>
          )
        )}

        <Field label={t("taoNhanh.moTa")}>
          <Textarea rows={5} value={moTa} onChange={(e) => setMoTa(e.target.value)} placeholder={t("taoNhanh.moTaPlaceholder")} />
        </Field>

        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <span className="text-sm font-semibold text-ink-body">{t("form.photosCount", { n: anh.length, max: DINH_KEM_MAX_ANH })}</span>
            {anh.length < DINH_KEM_MAX_ANH && (
              <label className={fileBtn}>
                {t("form.addPhoto")}
                <input type="file" accept="image/*" multiple className="hidden" onChange={chonAnh} />
              </label>
            )}
          </div>
          {anh.length > 0 && (
            <div className="grid grid-cols-4 gap-2 sm:grid-cols-5">
              {anh.map((p, idx) => (
                <div key={p.previewUrl} className="relative aspect-square overflow-hidden rounded-lg border border-line bg-surface-2">
                  <img src={p.previewUrl} alt={p.file.name} className="h-full w-full object-cover" />
                  <button
                    type="button"
                    aria-label={t("form.removePhoto")}
                    onClick={() => setAnh((prev) => { URL.revokeObjectURL(prev[idx].previewUrl); return prev.filter((_, i) => i !== idx); })}
                    className="absolute right-1 top-1 flex h-7 w-7 items-center justify-center rounded-full bg-black/60 text-xs text-white"
                  >
                    ✕
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <span className="text-sm font-semibold text-ink-body">{t("form.videosCount", { n: video.length, max: DINH_KEM_MAX_VIDEO })}</span>
            {video.length < DINH_KEM_MAX_VIDEO && (
              <label className={fileBtn}>
                {t("form.addVideo")}
                <input type="file" accept="video/*" multiple className="hidden" onChange={chonVideo} />
              </label>
            )}
          </div>
          {video.map((file, idx) => (
            <div key={`${file.name}-${idx}`} className="mb-1.5 flex items-center gap-2 rounded-lg border border-line bg-surface-2 px-3 py-2">
              <span className="flex-1 truncate text-sm">{file.name}</span>
              <button type="button" onClick={() => setVideo((prev) => prev.filter((_, i) => i !== idx))} className="text-sm font-semibold text-red-600">
                {t("form.remove")}
              </button>
            </div>
          ))}
          <p className="text-xs text-ink-faint">{t("taoNhanh.mediaNote")}</p>
        </div>

        <p className="rounded-lg bg-surface-2 px-3 py-2 text-xs text-ink-soft">{t("taoNhanh.tuDien")}</p>
      </div>
    </Modal>
  );
}
