import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";

// Next imports an image as its URL and size; Vite would give a bare URL.
const staticImages = {
  name: "static-images",
  enforce: "pre" as const,
  load(id: string) {
    const file = id.match(/[^/]+\.(png|jpe?g|webp)$/)?.[0];
    if (file) return `export default { src: "/${file}", width: 800, height: 1200 };`;
  },
};

export default defineConfig({
  plugins: [react(), staticImages],
  resolve: { tsconfigPaths: true },
  test: {
    environment: "jsdom",
    setupFiles: ["./src/test/setup.ts"],
    include: ["src/**/*.test.{ts,tsx}"],
  },
});
