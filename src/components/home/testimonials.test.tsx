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

  it("prints the band on grained stock, like the proof sheets", () => {
    render(<Testimonials />);
    const band = screen.getByRole("region", { name: "Selected words" });
    expect(band).toHaveClass("on-stock", "relative", "isolate");
    expect(band.querySelector(":scope > [data-grain]")).toHaveAttribute("aria-hidden", "true");
  });

  it("leads with the recommendation, quoted in full and in order", () => {
    const { container } = render(<Testimonials />);
    const { quote, closing, name, title } = site.recommendation;
    const lead = container.querySelector("section > div > figure")!;
    expect(lead.querySelector("blockquote")!.textContent).toBe(`“${[...quote, closing].join("")}”`);
    expect(lead.querySelector("figcaption")).toHaveTextContent(`${name}${title}`);
    expect(lead.compareDocumentPosition(screen.getByText(site.testimonials[0].name, { ignore: "[data-lens] *" }))).toBe(
      Node.DOCUMENT_POSITION_FOLLOWING,
    );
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
