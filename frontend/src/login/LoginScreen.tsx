import { useTranslation } from "react-i18next";

type Variant = "anonymous" | "pending" | "rejected" | "disabled";

export function LoginScreen({ variant }: { variant: Variant }) {
  const { t } = useTranslation();
  return (
    <div className="gd-p flex min-h-screen items-center justify-center px-4" style={{ background: "linear-gradient(140deg,#efe7ff 0%,#f5f5f7 45%,#ece6ff 100%)" }}>
      <div className="w-full max-w-sm text-center" style={{ background: "rgba(255,255,255,.92)", borderRadius: 26, padding: 32, boxShadow: "0 20px 50px rgba(91,33,219,.14), 0 0 0 .5px rgba(0,0,0,.06)", backdropFilter: "blur(20px)" }}>
        <img src="/icon-192.png" alt="3T" className="mx-auto mb-4 h-16 w-16 rounded-2xl shadow-brand" />
        <h1 className="mb-1 text-xl font-bold text-ink">{t("auth.appTitle")}</h1>
        <p className="mb-6 text-sm text-ink-soft">{t("auth.appSubtitle")}</p>

        {variant === "anonymous" ? (
          <div className="flex flex-col gap-2">
            <a
              href="/api/auth/login"
              className="btn pri touch" style={{ justifyContent: "center" }}
            >
              {t("auth.loginGoogle")}
            </a>
            {import.meta.env.DEV && (
              <a
                href="/api/auth/dev-login"
                className="btn touch" style={{ justifyContent: "center" }}
              >
                {t("auth.loginDev")}
              </a>
            )}
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            <p className="bn" style={{ justifyContent: "center" }}>
              {t(`auth.${variant}`)}
            </p>
            <p className="text-xs text-ink-soft">
              {t("auth.supportLine")}{" "}
              <a href="mailto:smarttrade.vp@gmail.com" className="font-medium text-accent">smarttrade.vp@gmail.com</a>
            </p>
            <div className="flex justify-center gap-2">
              <button
                onClick={() => window.location.reload()}
                className="btn"
              >
                {t("auth.retry")}
              </button>
              <a
                href="/api/auth/login"
                className="btn"
              >
                {t("auth.loginOtherAccount")}
              </a>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
