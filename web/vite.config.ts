import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import path from "node:path";

const BACKEND_TARGET = "http://localhost:5000";

export default defineConfig({
  plugins: [react()],
  root: __dirname,
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  server: {
    host: "0.0.0.0",
    port: 3000,
    strictPort: true,
    // Allow Replit preview hosts (any *.replit.dev)
    allowedHosts: true,
    proxy: {
      "/api": {
        target: BACKEND_TARGET,
        changeOrigin: false,
      },
    },
    hmr: {
      clientPort: 443,
    },
  },
  build: {
    outDir: "dist",
    emptyOutDir: true,
  },
});
