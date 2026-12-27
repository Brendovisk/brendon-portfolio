import createMDX from "@next/mdx";
import type { NextConfig } from "next";
import { codeTheme } from "./src/lib/code-theme";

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

const withMDX = createMDX({
  options: {
    remarkPlugins: ["remark-gfm"],
    rehypePlugins: [["rehype-pretty-code", { theme: codeTheme, keepBackground: false }]],
  },
});

export default withMDX(nextConfig);
