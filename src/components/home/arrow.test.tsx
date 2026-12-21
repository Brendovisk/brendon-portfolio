import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Arrow } from "./arrow";

describe("Arrow", () => {
  it("is decorative and sized to the surrounding text", () => {
    const { container } = render(<Arrow className="text-stock" />);
    const svg = container.querySelector("svg")!;
    expect(svg).toHaveAttribute("aria-hidden", "true");
    expect(svg).toHaveClass("h-[0.8em]", "text-stock");
  });
});
