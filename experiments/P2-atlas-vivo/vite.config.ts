import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

// Somente local: os dados derivados têm licença pendente.
export default defineConfig({
  plugins: [react()],
  server: { host: "127.0.0.1", port: 5190, strictPort: true },
});
