import "@/test/transition-link-mock";
import { render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import type { Post } from "@/blog/posts";

vi.mock("@/blog/posts", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/blog/posts")>()),
  getPostSource: (slug: string) => "word ".repeat(slug === "second" ? 460 : 2300),
}));

const { GEARS, gearPath, PostList } = await import("./post-list");

const posts: Post[] = [
  { slug: "second", title: "Second post", summary: "The newer one.", date: "2026-03-01" },
  { slug: "first", title: "First post", summary: "The older one.", date: "2026-01-15" },
];

describe("gearPath", () => {
  const points = (d: string) =>
    d
      .split("Z")[0]
      .slice(1)
      .split("L")
      .map((p) => p.split(" ").map(Number));

  it("draws four corners per tooth, between the root and tip circles, with a hub hole", () => {
    const d = gearPath(10, 6);
    const outline = points(d);
    expect(outline).toHaveLength(40);
    for (const [x, y] of outline) {
      const r = Math.hypot(x, y);
      expect(r).toBeGreaterThanOrEqual(23.99);
      expect(r).toBeLessThanOrEqual(34.81);
    }
    expect(d).toMatch(/Z M10\.5 0A10\.5 10\.5 0 1 0 -10\.5 0/);
  });

  it("centres the first tooth on the phase angle", () => {
    const [, tipA, tipB] = points(gearPath(10, 6, Math.PI / 2));
    expect((tipA[0] + tipB[0]) / 2).toBeCloseTo(0, 1);
    expect(tipA[1]).toBeGreaterThan(30);
  });

  it("sets the gears a pitch radius apart each, so the teeth mesh", () => {
    expect(GEARS.distance).toBe((6 * GEARS.big) / 2 + (6 * GEARS.small) / 2);
  });
});

describe("PostList", () => {
  it("makes each post, in order, one framed card linked as a whole, named by its title and described by its summary", () => {
    render(<PostList posts={posts} />);
    const items = screen.getAllByRole("listitem");
    expect(items).toHaveLength(2);

    const link = within(items[0]).getByRole("link", { name: "Second post" });
    expect(link).toHaveAttribute("href", "/blog/second");
    expect(link).toHaveAttribute("data-transition-label", "Blog");
    expect(link).toHaveAccessibleDescription("The newer one.");
    expect(link.querySelectorAll("[data-crop-mark]")).toHaveLength(8);
    expect(within(items[1]).getByRole("link", { name: "First post" })).toHaveAttribute("href", "/blog/first");
  });

  it("sets the titles as headings at the level it's given", () => {
    const { unmount } = render(<PostList posts={posts} />);
    expect(screen.getAllByRole("heading", { level: 2 }).map((h) => h.textContent)).toEqual([
      "Second post",
      "First post",
    ]);
    unmount();
    render(<PostList posts={posts} titleAs="h3" />);
    expect(screen.getAllByRole("heading", { level: 3 })).toHaveLength(2);
  });

  it("marks the language of a post's title and summary when it isn't English", () => {
    render(<PostList posts={[{ ...posts[0], lang: "pt-BR" }, posts[1]]} />);
    expect(screen.getByRole("heading", { name: "Second post" })).toHaveAttribute("lang", "pt-BR");
    expect(screen.getByText("The newer one.")).toHaveAttribute("lang", "pt-BR");
    expect(screen.getByRole("heading", { name: "First post" })).not.toHaveAttribute("lang");
  });

  it("prints the title on the sheet in ink, under two decorative gears cut by the top edge", () => {
    render(<PostList posts={posts} />);
    const title = screen.getByRole("heading", { name: "Second post" });
    expect(title.textContent).toBe("Second post");
    expect(title).toHaveClass("text-ink");
    const sheet = title.parentElement!;
    expect(sheet.closest(".on-stock")).not.toBeNull();
    expect(sheet).toHaveClass("overflow-hidden");
    const gears = sheet.querySelector("[data-gears]")!;
    expect(gears).toHaveAttribute("aria-hidden", "true");
    expect(gears).toHaveClass("top-0", "-translate-y-1/2");
    expect(gears.querySelectorAll("[data-gear]")).toHaveLength(2);
  });

  it("shows the date and reading time under the sheet", () => {
    render(<PostList posts={posts} />);
    const [second, first] = screen.getAllByRole("link");
    expect(within(second).getByText("March 1, 2026")).toHaveAttribute("dateTime", "2026-03-01");
    expect(second).toHaveTextContent("March 1, 2026 · 2 min read");
    expect(first).toHaveTextContent("January 15, 2026 · 10 min read");
  });

  it("staggers every second card in two columns, and sets three side by side", () => {
    const { container, unmount } = render(<PostList posts={posts} />);
    const [first, second] = container.querySelectorAll("li");
    expect(first).toHaveClass("md:col-span-6");
    expect(second).toHaveClass("md:col-start-8", "md:mt-32");
    unmount();
    const three = render(<PostList posts={posts} columns={3} />).container;
    expect(three.querySelector("ul")).toHaveClass("md:grid-cols-3");
    expect(three.querySelector("li")).not.toHaveClass("md:col-span-6");
  });

  it("turns the small gear back by the teeth ratio on hover, only when motion is allowed", () => {
    render(<PostList posts={posts} />);
    const card = screen.getAllByRole("link")[0];
    const big = card.querySelector('[data-gear="big"]')!;
    const small = card.querySelector('[data-gear="small"]')!;
    expect(big).toHaveClass("group-hover:rotate-40", "motion-safe:transition-transform");
    expect(small).toHaveClass("group-hover:-rotate-[65.45deg]", "motion-safe:transition-transform");
    expect(65.45).toBeCloseTo((40 * GEARS.big) / GEARS.small, 2);
    expect(big).not.toHaveClass("transition-transform");
  });

  it("says so when there are no posts yet", () => {
    render(<PostList posts={[]} />);
    expect(screen.queryByRole("list")).not.toBeInTheDocument();
    expect(screen.getByText("Nothing here yet.")).toBeInTheDocument();
  });
});
