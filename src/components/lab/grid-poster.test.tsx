import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { GridPoster } from "./grid-poster";

vi.mock("next/dynamic", () => ({
  default: () =>
    function GridDistortion({ label }: { label: string }) {
      return <canvas role="img" aria-label={`Poster reading ${label}`} />;
    },
}));

describe("GridPoster", () => {
  it("frames the lab effect with the given label", () => {
    const { container } = render(<GridPoster label="404" className="aspect-[4/3]" />);
    expect(screen.getByRole("img", { name: "Poster reading 404" })).toBeInTheDocument();
    expect(container.firstElementChild).toHaveClass("aspect-[4/3]", "bg-ink");
  });
});
