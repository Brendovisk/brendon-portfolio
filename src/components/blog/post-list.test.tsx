import "@/test/transition-link-mock";
import { render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import type { Post } from "@/blog/posts";

vi.mock("@/blog/posts", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/blog/posts")>()),
  getPostSource: (slug: string) => "word ".repeat(slug === "second" ? 460 : 2300),
}));

const { PostList } = await import("./post-list");

const posts: Post[] = [
  { slug: "second", title: "Second post", summary: "The newer one.", date: "2026-03-01" },
  { slug: "first", title: "First post", summary: "The older one.", date: "2026-01-15" },
];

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

  it("prints the title on the sheet once, its ghost ink drawn as generated content with empty alt text", () => {
    render(<PostList posts={posts} />);
    const title = screen.getByRole("heading", { name: "Second post" });
    expect(title.textContent).toBe("Second post");
    expect(title).toHaveAttribute("data-title", "Second post");
    expect(title).toHaveClass("before:content-[attr(data-title)_/_'']");
    expect(title.closest(".on-stock")).toContainElement(title);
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

  it("only slides the inks into register when motion is allowed", () => {
    render(<PostList posts={posts} />);
    const title = screen.getByRole("heading", { name: "Second post" });
    const ink = title.querySelector("span")!;
    expect(title).toHaveClass("group-hover:before:translate-0", "motion-safe:before:transition-transform");
    expect(ink).toHaveClass("group-hover:translate-0", "motion-safe:transition-transform");
    expect(ink).not.toHaveClass("transition-transform");
  });

  it("says so when there are no posts yet", () => {
    render(<PostList posts={[]} />);
    expect(screen.queryByRole("list")).not.toBeInTheDocument();
    expect(screen.getByText("Nothing here yet.")).toBeInTheDocument();
  });
});
