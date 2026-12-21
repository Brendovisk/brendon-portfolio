import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { media } from "@/test/media";
import { StickHint } from "./stick-hint";

describe("StickHint", () => {
  it("tells mouse users to grab a letter or shake the window", () => {
    render(<StickHint />);
    expect(screen.getByText("Grab a letter, or shake the window")).toBeInTheDocument();
  });

  it("tells touch users to tilt their phone", () => {
    media.finePointer = false;
    render(<StickHint />);
    expect(screen.getByText("Tap, then tilt your phone")).toBeInTheDocument();
  });

  it("keeps its icon decorative", () => {
    const { container } = render(<StickHint />);
    expect(container.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
  });

  it("hides with reduced motion, where the type does not move", () => {
    media.reducedMotion = true;
    const { container } = render(<StickHint />);
    expect(container).toBeEmptyDOMElement();
  });

  it("stops its wiggle on unmount", () => {
    const { container, unmount } = render(<StickHint />);
    const icon = container.querySelector<SVGElement>("[data-hint-icon]")!;
    unmount();
    expect(icon.style.transform).toBe("");
  });
});
