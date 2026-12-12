import { defineConfig } from "vite";
export default defineConfig({
  base: "./",
  build: {
    target: "es2022",
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes("@dimforge")) return "rapier-wasm";
          if (id.includes("/three/")) return "three";
        },
      },
    },
  },
});
