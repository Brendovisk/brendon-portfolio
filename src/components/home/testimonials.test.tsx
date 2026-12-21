import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { site } from "@/content/site";
import { Testimonials } from "./testimonials";

describe("Testimonials", () => {
  it("quotes each colleague with name and title", () => {
    render(<Testimonials />);
    expect(screen.getByRole("region", { name: "Selected words" })).toBeInTheDocument();

    site.testimonials.forEach((t) => {
      expect(screen.getByText(`“${t.quote}”`).tagName).toBe("BLOCKQUOTE");
      expect(screen.getByText(t.name)).toBeInTheDocument();
      expect(screen.getByText(t.title)).toBeInTheDocument();
    });
  });
});
