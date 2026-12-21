import { vi } from "vitest";

export const media = {
  reducedMotion: false,
  finePointer: true,
};

function evaluate(query: string): boolean {
  if (query.includes("prefers-reduced-motion: reduce")) return media.reducedMotion;
  if (query.includes("prefers-reduced-motion: no-preference")) return !media.reducedMotion;
  if (query.includes("pointer: fine")) return media.finePointer;
  return false;
}

export function installMatchMedia() {
  window.matchMedia = vi.fn((query: string) => ({
    get matches() {
      return evaluate(query);
    },
    media: query,
    onchange: null,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    addListener: vi.fn(),
    removeListener: vi.fn(),
    dispatchEvent: vi.fn(),
  })) as unknown as typeof window.matchMedia;
}

export function resetMedia() {
  media.reducedMotion = false;
  media.finePointer = true;
}
