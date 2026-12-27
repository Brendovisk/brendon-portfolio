import "@/test/transition-link-mock";
import { describe, expect, it } from "vitest";
import { POSTS } from "@/blog/posts";
import { generateMetadata, generateStaticParams } from "./page";

const metadataFor = (slug: string) =>
  generateMetadata({ params: Promise.resolve({ slug }) } as PageProps<"/blog/[slug]">);

describe("blog post route", () => {
  it("prerenders every post", () => {
    expect(generateStaticParams()).toEqual(POSTS.map(({ slug }) => ({ slug })));
  });

  it("describes the original as an article, with its canonical URL, its languages, the feed and the share image", async () => {
    const [post] = POSTS;
    const metadata = await metadataFor(post.slug);
    expect(metadata.title).toBe(`${post.title} — Blog — Brendon Franco`);
    expect(metadata.description).toBe(post.summary);
    expect(metadata.alternates).toEqual({
      canonical: `/blog/${post.slug}`,
      languages: { en: `/blog/${post.slug}`, "pt-BR": `/blog/${post.slug}/pt-br`, "x-default": `/blog/${post.slug}` },
      types: { "application/rss+xml": "/blog/rss.xml" },
    });
    expect(metadata.openGraph).toMatchObject({
      type: "article",
      title: post.title,
      publishedTime: post.date,
      locale: "en_US",
      alternateLocale: ["pt_BR"],
    });
    expect(metadata.openGraph?.images).toEqual([expect.objectContaining({ url: "/opengraph-image.png" })]);
  });

  it("has no metadata for a slug that isn't a post", async () => {
    expect(await metadataFor("no-such-post")).toEqual({});
  });
});
