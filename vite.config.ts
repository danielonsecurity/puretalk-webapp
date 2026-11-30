import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig(({ mode }) => {
  // Empty prefix: also reads API_PROXY_TARGET from the shell environment.
  const env = loadEnv(mode, ".", "");
  return {
  plugins: [react()],
  server: {
    port: 3000,
    proxy: {
      "/api": {
        // Point at a local backend with: API_PROXY_TARGET=http://127.0.0.1:8787 npm run dev
        target: env.API_PROXY_TARGET || "http://127.0.0.1:8787", // your local server (npm run start:node in puretalk)
        changeOrigin: true,
        secure: true,
        ws: true,
        // Logs proxy request flows directly to your terminal [1]
        configure: (proxy, _options) => {
          proxy.on("error", (err, _req, _res) => {
            console.log("❌ Proxy Error:", err.message);
          });
          proxy.on("proxyReq", (proxyReq, req, _res) => {
            console.log("🛰️ Proxying:", req.method, req.url, "-> target");
          });
          proxy.on("proxyRes", (proxyRes, req, _res) => {
            console.log("✅ Response:", proxyRes.statusCode, req.url);
          });
        },
      },
    },
  },
};
});
