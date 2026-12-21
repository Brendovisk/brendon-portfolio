import { readFileSync } from "node:fs";
import path from "node:path";

// Read at build time while the pages prerender, so the copied code is always the file that runs in the demo.
const EFFECTS_DIR = path.join(process.cwd(), "src/lab/effects");

export function getEffectSource(slug: string): string {
  return readFileSync(path.join(EFFECTS_DIR, `${slug}.tsx`), "utf8");
}

export function getEffectPrompt(slug: string): string {
  return readFileSync(path.join(EFFECTS_DIR, `${slug}.md`), "utf8");
}
