import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { site } from "@/content/site";
import { Statement } from "./statement";

describe("Statement", () => {
  it("renders every about paragraph in order", () => {
    render(<Statement />);
    const section = screen.getByRole("region", { name: "About" });
    const paragraphs = Array.from(section.querySelectorAll("p")).map((p) => p.textContent);
    expect(paragraphs).toEqual(site.about);
  });
});
