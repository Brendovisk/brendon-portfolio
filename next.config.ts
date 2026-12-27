import createMDX from "@next/mdx";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
      "*.glb": { type: "asset" },
    },
  },
};

// Turbopack takes MDX plugins by name with serialisable options only, so the theme is a plain object.
const ink = {
  name: "composing-room",
  type: "dark",
  colors: { "editor.foreground": "#ecebe7" },
  tokenColors: [
    { scope: ["comment", "punctuation.definition.comment"], settings: { foreground: "#8b877f", fontStyle: "italic" } },
    { scope: ["keyword", "storage", "constant.language", "constant.numeric"], settings: { foreground: "#e8412e" } },
    { scope: ["punctuation", "meta.brace", "keyword.operator"], settings: { foreground: "#8b877f" } },
    { scope: ["entity.name.function", "support.function"], settings: { fontStyle: "bold" } },
  ],
};

const withMDX = createMDX({
  options: {
    remarkPlugins: ["remark-gfm"],
    rehypePlugins: [["rehype-pretty-code", { theme: ink, keepBackground: false }]],
  },
});

export default withMDX(nextConfig);
