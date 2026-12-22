import "@/test/lab-components-mock";
import "@/test/transition-link-mock";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { getEffect } from "@/lab/registry";
import { EffectCard } from "./effect-card";

const effect = getEffect("magnetic-button")!;

describe("EffectCard", () => {
  it("is an article named by the effect title", () => {
    render(<EffectCard effect={effect} source="src" prompt="md" />);
    expect(screen.getByRole("article", { name: "Magnetic button" })).toBeInTheDocument();
    expect(screen.getByText(effect.summary)).toBeInTheDocument();
  });

  it("opens the effect from its title and from Expand", () => {
    render(<EffectCard effect={effect} source="src" prompt="md" />);
    expect(screen.getByRole("link", { name: "Magnetic button" })).toHaveAttribute("href", "/lab/magnetic-button");
    expect(screen.getByRole("link", { name: "Expand Magnetic button" })).toHaveAttribute(
      "href",
      "/lab/magnetic-button",
    );
  });

  it("offers the source and the prompt to copy", () => {
    render(<EffectCard effect={effect} source="src" prompt="md" />);
    expect(screen.getByRole("button", { name: "Copy .tsx for Magnetic button" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Copy prompt for Magnetic button" })).toBeInTheDocument();
  });
});
