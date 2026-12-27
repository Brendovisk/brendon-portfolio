import { readFileSync } from "node:fs";
import path from "node:path";
import { createHighlighterCore, type HighlighterCore } from "shiki/core";
import { createJavaScriptRegexEngine } from "shiki/engine/javascript";
import type { CodeToken } from "@/components/lab/highlighted-code";
import { codeTheme } from "@/lib/code-theme";

// Read at build time while the pages prerender, so the copied code is always the file that runs in the demo.
const EFFECTS_DIR = path.join(process.cwd(), "src/lab/effects");

export function getEffectSource(slug: string): string {
  return readFileSync(path.join(EFFECTS_DIR, `${slug}.tsx`), "utf8");
}

export function getEffectPrompt(slug: string): string {
  return readFileSync(path.join(EFFECTS_DIR, `${slug}.md`), "utf8");
}

let highlighter: Promise<HighlighterCore> | undefined;

// The JavaScript regex engine needs no wasm, which jsdom can't load. Shiki reads the clock, which only a
// cached function may do while prerendering.
export async function highlightSource(code: string): Promise<CodeToken[][]> {
  "use cache";
  highlighter ??= createHighlighterCore({
    themes: [codeTheme],
    langs: [import("shiki/langs/tsx.mjs")],
    engine: createJavaScriptRegexEngine(),
  });
  const { tokens } = (await highlighter).codeToTokens(code, { lang: "tsx", theme: "composing-room" });
  return tokens.map((line) => line.map(({ content, color, fontStyle }) => ({ content, color, fontStyle })));
}
