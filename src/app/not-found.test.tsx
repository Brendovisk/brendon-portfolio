import "@/test/transition-link-mock";
import { render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import NotFound from "./not-found";

vi.mock("@/components/lab/grid-poster", () => ({
  GridPoster: ({ label }: { label: string }) => <div role="img" aria-label={`Poster reading ${label}`} />,
}));

describe("NotFound", () => {
  it("says the page is missing and shows the 404 poster", () => {
    render(<NotFound />);
    expect(
      screen.getByRole("heading", { level: 1, name: "This page doesn’t exist, or it moved." }),
    ).toBeInTheDocument();
    expect(screen.getByRole("img", { name: "Poster reading 404" })).toBeInTheDocument();
  });

  it("offers ways back home and to the Lab", () => {
    render(<NotFound />);
    const nav = within(screen.getByRole("navigation", { name: "Ways back" }));
    expect(nav.getByRole("link", { name: "Back home" })).toHaveAttribute("href", "/");
    expect(nav.getByRole("link", { name: "Browse the Lab" })).toHaveAttribute("href", "/lab");
  });
});
