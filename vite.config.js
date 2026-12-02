import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { resolve } from "node:path";
import fs from "node:fs";

// Modo de demonstração (sem Supabase): VITE_MOCK=1 e LEGACY_DIR a apontar para o antigo repositório.
function legacyImages() {
  const dir = process.env.LEGACY_DIR;
  return {
    name: "legacy-images",
    configureServer(server) {
      if (!dir) return;
      server.middlewares.use("/legacy", (req, res, next) => {
        const file = resolve(dir, decodeURIComponent(req.url.split("?")[0]).replace(/^\/+/, ""));
        if (!file.startsWith(resolve(dir)) || !fs.existsSync(file)) return next();
        res.setHeader("Content-Type", "image/jpeg");
        fs.createReadStream(file).pipe(res);
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), legacyImages()],
  build: {
    rollupOptions: {
      input: {
        main: resolve(import.meta.dirname, "index.html"),
        admin: resolve(import.meta.dirname, "admin/index.html"),
      },
    },
  },
});
