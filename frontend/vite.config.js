import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// En desarrollo, /api se redirige al backend (evita problemas de CORS).
export default defineConfig({
  plugins: [react()],
  server: { proxy: { "/api": process.env.VITE_API_TARGET || "http://localhost:3000" } },
});
