import path from "node:path";
import { compile } from "@mdx-js/mdx";
import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import remarkGfm from "remark-gfm";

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

const mdx = {
  name: "mdx",
  enforce: "pre" as const,
  async transform(source: string, id: string) {
    if (!id.endsWith(".mdx")) return;
    const file = await compile(source, {
      remarkPlugins: [remarkGfm],
      // By path: the @/ alias doesn't resolve from inside an .mdx file.
      providerImportSource: path.resolve("src/mdx-components.tsx"),
    });
    return { code: String(file), map: null };
  },
};

export default defineConfig({
  plugins: [react(), staticAssets, mdx],
  resolve: { tsconfigPaths: true },
  test: {
    environment: "jsdom",
    setupFiles: ["./src/test/setup.ts"],
    include: ["src/**/*.test.{ts,tsx}"],
  },
});
