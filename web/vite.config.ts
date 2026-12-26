import { readFileSync } from "node:fs";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { VitePWA } from "vite-plugin-pwa";

function e2eHttps() {
  if (process.env.E2E_HTTPS !== "1") return undefined;
  const keyPath = process.env.E2E_TLS_KEY;
  const certPath = process.env.E2E_TLS_CERT;
  if (!keyPath || !certPath) {
    throw new Error("E2E HTTPS certificates are missing");
  }
  return {
    key: readFileSync(keyPath),
    cert: readFileSync(certPath),
  };
}

function denyEnvFiles() {
  return {
    name: "deny-env-files",
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const url = req.url?.split("?")[0] ?? "";
        if (/(^|\/)\.env(\.|$)/i.test(url)) {
          res.statusCode = 404;
          res.end("Introuvable");
          return;
        }
        next();
      });
    },
  };
}

export default defineConfig({
  plugins: [
    denyEnvFiles(),
    react(),
    tailwindcss(),
    VitePWA({
      registerType: "autoUpdate",
      includeAssets: ["achieve-icon.svg", "icon-180.png", "icon-192.png", "icon-512.png"],
      manifest: {
        name: "Achieve",
        short_name: "Achieve",
        description: "Suivi d'habitudes",
        lang: "fr",
        theme_color: "#1F3A5F",
        background_color: "#F4F7FB",
        display: "standalone",
        start_url: "/",
        icons: [
          { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
          { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
          { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
        ],
      },
      devOptions: {
        enabled: process.env.E2E_HTTPS === "1",
      },
    }),
  ],
  server: {
    host: "127.0.0.1",
    port: Number(process.env.WEB_PORT ?? 8080),
    strictPort: true,
    https: e2eHttps(),
    proxy: {
      "/api": {
        target: process.env.API_PROXY_TARGET ?? "http://127.0.0.1:3010",
        changeOrigin: false,
      },
    },
  },
});
