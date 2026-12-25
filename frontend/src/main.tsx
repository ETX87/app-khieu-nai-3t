import React from "react";
import ReactDOM from "react-dom/client";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { AuthProvider } from "./auth/AuthContext";
import { ToastProvider } from "./components/ui/Toast";
import App from "./App";
import "./index.css";
// v1.090 khung giao dien Apple 3 cot (kit khung-giao-dien-3t): demo.css (doi mau tim) -> bo-sung.css -> app.css (rieng app, phai thang)
import "./gd/demo.css";
import "./gd/bo-sung.css";
import "./gd/app.css";
import "./i18n";
import { CuaSoThongTin } from "./components/CuaSoThongTin";
import { docLinkBaoCao, docLinkCa } from "./lib/linkCa";

docLinkCa();
docLinkBaoCao();

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: false,
      refetchOnWindowFocus: false,
    },
  },
});

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <QueryClientProvider client={queryClient}>
      <ToastProvider>
        <AuthProvider>
          <App />
          <CuaSoThongTin />
        </AuthProvider>
      </ToastProvider>
    </QueryClientProvider>
  </React.StrictMode>,
);
