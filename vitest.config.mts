import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";

// As Next does: an image imports as its URL and size, a model as its URL.
const staticAssets = {
  name: "static-assets",
  enforce: "pre" as const,
  load(id: string) {
    const file = id.match(/[^/]+\.(png|jpe?g|webp)$/)?.[0];
    if (file) return `export default { src: "/${file}", width: 800, height: 1200 };`;
    const model = id.match(/[^/]+\.glb$/)?.[0];
    if (model) return `export default "/${model}";`;
  },
};

export default defineConfig({
  plugins: [react(), staticAssets],
  resolve: { tsconfigPaths: true },
  test: {
    environment: "jsdom",
    setupFiles: ["./src/test/setup.ts"],
    include: ["src/**/*.test.{ts,tsx}"],
  },
});
