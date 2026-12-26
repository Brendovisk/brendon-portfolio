import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { site } from "@/content/site";
import { WhatIDo } from "./what-i-do";

describe("WhatIDo", () => {
  it("lists every item under its heading", () => {
    render(<WhatIDo />);
    const section = screen.getByRole("region", { name: "What I do" });
    const items = within(section)
      .getAllByRole("listitem")
      .map((li) => li.textContent);
    expect(items).toEqual(site.whatIDo);
  });

  it("marks the box's corners and each row's divider with decorative crop marks", () => {
    const { container } = render(<WhatIDo />);
    const marks = container.querySelectorAll("[data-crop-mark]");
    expect(marks).toHaveLength(8 + (site.whatIDo.length - 1) * 2);
    marks.forEach((mark) => expect(mark).toHaveAttribute("aria-hidden", "true"));
  });
});
