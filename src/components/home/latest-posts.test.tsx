import "@/test/transition-link-mock";
import { render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import type { Post } from "@/blog/posts";

const posts = vi.hoisted(() => ({ list: [] as Post[] }));

vi.mock("@/blog/posts", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/blog/posts")>();
  return { ...actual, postsByDate: () => actual.postsByDate(posts.list), getPostSource: () => "word " };
});

const { LatestPosts } = await import("./latest-posts");

const post = (n: number): Post => ({
  slug: `post-${n}`,
  title: `Post ${n}`,
  summary: `Summary ${n}.`,
  date: `2026-0${n}-01`,
});

describe("LatestPosts", () => {
  it("shows the three newest posts under a Blog heading, with a link to all of them", () => {
    posts.list = [1, 2, 3, 4].map(post);
    render(<LatestPosts />);
    const section = within(screen.getByRole("region", { name: "Blog" }));

    expect(section.getAllByRole("heading", { level: 3 }).map((h) => h.textContent)).toEqual([
      "Post 4",
      "Post 3",
      "Post 2",
    ]);
    expect(section.getByRole("link", { name: "All posts" })).toHaveAttribute("href", "/blog");
    expect(section.getByRole("link", { name: "Post 4" })).toHaveAttribute("href", "/blog/post-4");
  });

  it("opens with a rule the climb can pass up through and stand on", () => {
    posts.list = [post(1)];
    render(<LatestPosts />);
    expect(screen.getByRole("region", { name: "Blog" })).toHaveAttribute("data-climb-ledge");
  });

  it("is left out until there is a post", () => {
    posts.list = [];
    const { container } = render(<LatestPosts />);
    expect(container).toBeEmptyDOMElement();
  });
});
