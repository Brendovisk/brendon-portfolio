import { describe, expect, it } from "vitest";
import { getEffectSource, highlightSource } from "./source";

describe("highlightSource", () => {
  it("colours keywords with the site's code theme", async () => {
    const [line] = await highlightSource("const ok = a < b;");
    expect(line[0]).toMatchObject({ content: "const", color: expect.stringMatching(/^#e8412e$/i) });
    expect(line.map((t) => t.content).join("")).toBe("const ok = a < b;");
  });

  it("keeps every line of a real effect, word for word", async () => {
    const source = getEffectSource("ink-cursor");
    const lines = await highlightSource(source);
    expect(lines.map((line) => line.map((t) => t.content).join("")).join("\n")).toBe(source);
  });
});
