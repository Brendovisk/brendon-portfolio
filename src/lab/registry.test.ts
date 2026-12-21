import { describe, expect, it } from "vitest";
import { CATEGORIES, EFFECTS, effectsByCategory, getEffect } from "./registry";
import { getEffectPrompt, getEffectSource } from "./source";

const importsOf = (source: string) => [...source.matchAll(/^import[^"]*"([^"]+)";?$/gm)].map((m) => m[1]);

describe("lab registry", () => {
  it("has unique slugs", () => {
    const slugs = EFFECTS.map((effect) => effect.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
  });

  it("finds an effect by slug, and nothing for an unknown one", () => {
    expect(getEffect("ink-cursor")?.title).toBe("Ink cursor");
    expect(getEffect("nope")).toBeUndefined();
  });

  it("groups every effect under exactly one known category, in category order", () => {
    const groups = effectsByCategory();
    expect(groups.map((group) => group.category)).toEqual(
      CATEGORIES.filter((c) => groups.some((g) => g.category === c)),
    );
    expect(groups.flatMap((group) => group.effects)).toHaveLength(EFFECTS.length);
  });

  describe.each(EFFECTS.map((effect) => [effect.slug, effect] as const))("%s", (slug, effect) => {
    it("ships a standalone client component that imports only react and its listed deps", () => {
      const source = getEffectSource(slug);
      expect(source.startsWith('"use client";')).toBe(true);
      expect(source).toMatch(/^export default function /m);
      const allowed = ["react", ...effect.deps];
      importsOf(source).forEach((specifier) => {
        expect(allowed.some((dep) => specifier === dep || specifier.startsWith(`${dep}/`))).toBe(true);
      });
    });

    it("lists every package the source imports", () => {
      const used = new Set(
        importsOf(getEffectSource(slug))
          .filter((specifier) => specifier !== "react")
          .map((specifier) => (specifier.startsWith("@") ? specifier : specifier.split("/")[0])),
      );
      expect([...used].sort()).toEqual([...effect.deps].sort());
    });

    it("has a markdown prompt with a title and acceptance checks", () => {
      const prompt = getEffectPrompt(slug);
      expect(prompt).toMatch(/^# \S/);
      expect(prompt).toContain("## Accessibility");
      expect(prompt).toContain("## Acceptance checks");
    });
  });
});
