import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { VitePWA } from "vite-plugin-pwa";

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
    }),
  ],
  server: {
    host: "127.0.0.1",
    port: 8080,
    strictPort: true,
    proxy: {
      "/api": {
        target: "http://127.0.0.1:3010",
        changeOrigin: false,
      },
    },
  },
});
