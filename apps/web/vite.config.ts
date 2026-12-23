// Development proxies API requests locally. Production assets use the repository subpath expected by GitHub Pages.

import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig(({ command, isPreview, mode }) => ({
  plugins: [react()],

  base: command === "serve" && !isPreview ? "/" : "/Chops/",

  server: {
    proxy: {
      "/api": {
        target: loadEnv(mode, process.cwd(), "CHOPS_DEV_").CHOPS_DEV_PROXY_TARGET || "http://localhost:8080",
        changeOrigin: true,
      },
    },
  },
}));
