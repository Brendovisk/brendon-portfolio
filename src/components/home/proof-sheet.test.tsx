import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ProofSheet } from "./proof-sheet";

describe("ProofSheet", () => {
  it("renders its content on red stock", () => {
    render(<ProofSheet className="p-4">Proof body</ProofSheet>);
    const sheet = screen.getByText("Proof body");
    expect(sheet).toHaveClass("on-stock", "relative", "p-4");
  });

  it("draws eight decorative crop marks hidden from assistive tech", () => {
    const { container } = render(<ProofSheet>x</ProofSheet>);
    const marks = container.querySelectorAll("[data-crop-mark]");
    expect(marks).toHaveLength(8);
    marks.forEach((mark) => expect(mark).toHaveAttribute("aria-hidden", "true"));
  });
});

describe("ProofSheet frame", () => {
  it("leaves the centre clear so the WebGL canvas behind shows through", () => {
    render(<ProofSheet variant="frame">Framed</ProofSheet>);
    const frame = screen.getByText("Framed");
    expect(frame).not.toHaveClass("on-stock");
    expect(frame).toHaveClass("shadow-[inset_0_0_0_8px_var(--stock)]");
  });
});
