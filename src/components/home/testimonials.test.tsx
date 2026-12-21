import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { site } from "@/content/site";
import { Testimonials } from "./testimonials";

describe("Testimonials", () => {
  it("quotes each colleague with name and title", () => {
    render(<Testimonials />);
    expect(screen.getByRole("region", { name: "Selected words" })).toBeInTheDocument();

    const ignore = "[data-lens] *, script, style";
    site.testimonials.forEach((t) => {
      expect(screen.getByText(`“${t.quote}”`, { ignore }).tagName).toBe("BLOCKQUOTE");
      expect(screen.getByText(t.name, { ignore })).toBeInTheDocument();
      expect(screen.getByText(t.title, { ignore })).toBeInTheDocument();
    });
  });

  it("shows its negative through a lens hidden from assistive tech, without repeating the heading id", () => {
    const { container } = render(<Testimonials />);
    const lens = container.querySelector("[data-lens]")!;
    expect(lens).toHaveAttribute("aria-hidden", "true");
    expect(lens.firstElementChild).toHaveClass("bg-ink", "text-stock");
    expect(lens).toHaveTextContent(site.testimonials[0].name);
    expect(container.querySelectorAll("#words-title")).toHaveLength(1);
    expect(screen.getAllByRole("heading", { level: 2 })).toHaveLength(1);
    container.querySelectorAll("figure").forEach((figure) => expect(figure).toHaveClass("border-current"));
  });
});
