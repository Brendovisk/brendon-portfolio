import { describe, expect, it } from "vitest";
import { POSTS, postsByDate } from "@/blog/posts";
import { site } from "@/content/site";
import { GET } from "./route";

describe("blog RSS feed", () => {
  it("serves every post, newest first, as RSS that parses", async () => {
    const response = GET();
    expect(response.headers.get("Content-Type")).toBe("application/rss+xml; charset=utf-8");
    const feed = new DOMParser().parseFromString(await response.text(), "application/xml");
    expect(feed.querySelector("parsererror")).toBeNull();
    expect(feed.querySelector("channel > link")?.textContent).toBe(`${site.url}/blog`);
    const links = [...feed.querySelectorAll("item > link")].map((link) => link.textContent);
    expect(links).toEqual(postsByDate().map(({ slug }) => `${site.url}/blog/${slug}`));
    expect(links).toHaveLength(POSTS.length);
  });
});
