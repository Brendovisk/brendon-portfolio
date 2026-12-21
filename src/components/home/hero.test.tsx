import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { EMAIL, mailto, site } from "@/content/site";
import { Hero } from "./hero";

describe("Hero", () => {
  it("headlines the role and still names Brendon in the page's only h1", () => {
    render(<Hero />);
    const h1 = screen.getByRole("heading", { level: 1 });
    expect(h1).toHaveAccessibleName("Brendon Franco, Frontend Engineer");
    expect(h1.querySelector(".sr-only")).toHaveTextContent("Brendon Franco");
  });

  it("states the pitch and role", () => {
    render(<Hero />);
    const ignore = "[data-lens] *, script, style";
    expect(screen.getByText(site.pitch, { ignore })).toBeInTheDocument();
    expect(screen.getByText(site.experienceLine, { ignore })).toBeInTheDocument();
  });

  it("makes email the primary action and spells out the address for screen readers", () => {
    render(<Hero />);
    const link = screen.getByRole("link", {
      name: new RegExp(`Email Brendon.*${EMAIL}`),
    });
    expect(link).toHaveAttribute("href", mailto);
  });

  it("hides the decorative physics letters from assistive tech", () => {
    const { container } = render(<Hero />);
    const letters = container.querySelectorAll("[data-body]");
    expect(letters).toHaveLength(7);
    expect(letters[0].closest("[aria-hidden='true']")).not.toBeNull();
  });
});

describe("Hero sorts", () => {
  it("sets the name as grabbable letters, with no loose sort", () => {
    const { container } = render(<Hero />);
    const letters = [...container.querySelectorAll("[data-body]")];
    expect(letters.map((letter) => letter.textContent).join("")).toBe("BRENDON");
    letters.forEach((letter) => expect(letter).toHaveClass("cursor-grab", "text-paper"));
    expect(container.querySelector("[data-loose]")).toBeNull();
  });

  it("shows the proof's negative through a lens hidden from assistive tech, without a second h1, id or link", () => {
    const { container } = render(<Hero />);
    const lens = container.querySelector("[data-lens]")!;
    expect(lens).toHaveAttribute("aria-hidden", "true");
    expect(lens.firstElementChild).toHaveClass("bg-ink", "text-stock");
    expect(lens).toHaveTextContent(/Frontend\s*Engineer/);
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(container.querySelectorAll("#hero-name")).toHaveLength(1);
    expect(lens.querySelector("a[href]")).toBeNull();
    expect(screen.getAllByRole("link", { name: /Email Brendon/ })).toHaveLength(1);
  });

  it("sets the E upside down, through CSS when motion is reduced", () => {
    const { container } = render(<Hero />);
    const flipped = container.querySelectorAll("[data-flipped]");
    expect(flipped).toHaveLength(1);
    expect(flipped[0]).toHaveTextContent("E");
    expect(flipped[0]).toHaveClass("motion-reduce:data-flipped:rotate-180");
  });

  it("sets the name on a proof sheet with crop marks", () => {
    const { container } = render(<Hero />);
    expect(screen.getByRole("heading", { level: 1 }).closest(".on-stock")).not.toBeNull();
    expect(container.querySelectorAll("[data-crop-mark]")).toHaveLength(8);
  });
});
