import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    // The frontend calls /api and Vite forwards it to the Express backend,
    // so development needs no CORS setup and no hard-coded API origin.
    proxy: {
      "/api": "http://localhost:4000",
    },
  },
});
