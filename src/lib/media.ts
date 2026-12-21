export const MOTION_OK = "(prefers-reduced-motion: no-preference)";
export const REDUCED_MOTION = "(prefers-reduced-motion: reduce)";
export const FINE_POINTER = "(pointer: fine)";

export function matches(query: string): boolean {
  return typeof window !== "undefined" && window.matchMedia(query).matches;
}
