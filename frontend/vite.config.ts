import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      "/api": {
        target: `http://localhost:${(globalThis as unknown as { process?: { env: Record<string, string | undefined> } }).process?.env.API_PORT ?? 8787}`, // API_PORT: chay song song khi 8787 dang ban
        changeOrigin: true,
      },
    },
  },
});
