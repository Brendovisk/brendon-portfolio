import { describe, expect, it } from "vitest";
import { cn } from "./cn";

describe("cn", () => {
  it("joins class names", () => {
    expect(cn("flex", "gap-2")).toBe("flex gap-2");
  });

  it("drops falsy values", () => {
    const active = false;
    expect(cn("flex", active && "text-accent", null, undefined, "", 0)).toBe("flex");
  });

  it("accepts objects and arrays", () => {
    expect(cn({ "text-accent": true, hidden: false }, ["px-6", ["py-2"]])).toBe("text-accent px-6 py-2");
  });

  it("lets later classes override conflicting ones", () => {
    expect(cn("px-6 py-2", "px-4")).toBe("py-2 px-4");
    expect(cn("text-[18vw]", "text-2xl")).toBe("text-2xl");
  });

  it("keeps responsive and state variants separate from the base class", () => {
    expect(cn("px-6 md:px-10 hover:text-accent", "px-4")).toBe("md:px-10 hover:text-accent px-4");
  });

  it("resolves conflicts between the project's theme tokens", () => {
    expect(cn("text-muted", "text-accent")).toBe("text-accent");
    expect(cn("font-sans", "font-display")).toBe("font-display");
    expect(cn("bg-background", "bg-foreground/15")).toBe("bg-foreground/15");
  });

  it("keeps theme tokens that belong to different properties", () => {
    expect(cn("text-lg text-muted")).toBe("text-lg text-muted");
    expect(cn("font-display font-extrabold")).toBe("font-display font-extrabold");
  });
});
