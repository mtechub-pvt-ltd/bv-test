import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    port: 3002,
    host: true, // Allow access from network
  },
  build: {
    target: "esnext",
    chunkSizeWarningLimit: 2000,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes("node_modules")) {
            if (id.includes("country-state-city")) {
              return "location-data";
            }
            if (id.includes("agora-rtc-sdk-ng")) {
              return "agora-sdk";
            }
          }
        },
      },
    },
  },
});
