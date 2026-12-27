import "@/test/transition-link-mock";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { mdxComponents } from "./mdx-components";

const { a: Anchor, code: Code, pre: Pre, Figure } = mdxComponents as Record<string, React.ComponentType<object>>;

describe("MDX components", () => {
  it("keeps links within the site and email links in the same tab, and opens other sites in a new one", () => {
    render(
      <>
        <Anchor {...{ href: "/lab" }}>Lab</Anchor>
        <Anchor {...{ href: "#notes" }}>Notes</Anchor>
        <Anchor {...{ href: "mailto:contact@brends.me" }}>Email</Anchor>
        <Anchor {...{ href: "https://example.com" }}>Elsewhere</Anchor>
      </>,
    );
    expect(screen.getByRole("link", { name: "Lab" })).toHaveAttribute("href", "/lab");
    expect(screen.getByRole("link", { name: "Lab" })).not.toHaveAttribute("target");
    expect(screen.getByRole("link", { name: "Notes" })).not.toHaveAttribute("target");
    expect(screen.getByRole("link", { name: "Email" })).not.toHaveAttribute("target");
    const external = screen.getByRole("link", { name: "Elsewhere" });
    expect(external).toHaveAttribute("target", "_blank");
    expect(external).toHaveAttribute("rel", "noopener");
  });

  it("sets an image with its alt text and its caption beneath", () => {
    const { container } = render(
      <Figure {...{ src: { src: "/shot.webp", width: 1440, height: 900 }, alt: "The home page", caption: "Home" }} />,
    );
    const figure = container.querySelector("figure")!;
    expect(screen.getByRole("img", { name: "The home page" })).toHaveAttribute("width", "1440");
    expect(figure.querySelector("figcaption")).toHaveTextContent("Home");
  });

  it("runs a wide image from the text column to the page's right edge on desktop", () => {
    const { container } = render(
      <>
        <Figure {...{ src: { src: "/a.webp", width: 1600, height: 330 }, alt: "Wide", wide: true }} />
        <Figure {...{ src: { src: "/b.webp", width: 1440, height: 900 }, alt: "Narrow" }} />
      </>,
    );
    const [wide, narrow] = container.querySelectorAll("figure");
    expect(wide).toHaveClass("lg:w-[calc(100cqw*2/3)]");
    expect(wide.className).not.toMatch(/ml-/);
    expect(narrow.className).not.toMatch(/lg:/);
  });

  it("leaves the caption out when there is none", () => {
    const { container } = render(<Figure {...{ src: { src: "/shot.webp", width: 1440, height: 900 }, alt: "Shot" }} />);
    expect(container.querySelector("figcaption")).toBeNull();
  });

  it("keeps the highlighter's own attributes on code", () => {
    render(
      <Pre>
        <Code {...{ "data-language": "ts", className: "own" }}>const x = 1;</Code>
      </Pre>,
    );
    const code = screen.getByText("const x = 1;");
    expect(code).toHaveAttribute("data-language", "ts");
    expect(code).toHaveClass("own", "font-mono");
  });
});
