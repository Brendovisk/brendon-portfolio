import { vi } from "vitest";

// Effects load through next/dynamic and need browser APIs jsdom lacks; a stub per slug is enough for the frame around them.
vi.mock("@/lab/components", async () => {
  const { EFFECTS } = await import("@/lab/registry");
  return {
    EFFECT_COMPONENTS: Object.fromEntries(
      EFFECTS.map(({ slug }) => [slug, () => <div data-testid="effect">{slug}</div>]),
    ),
  };
});
