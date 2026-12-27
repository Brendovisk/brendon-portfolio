import "@/test/transition-link-mock";
import { describe, expect, it } from "vitest";
import { POSTS } from "@/blog/posts";
import PostPage from "../page";
import Page, { generateMetadata, generateStaticParams } from "./page";

const metadataFor = (slug: string, lang: string) =>
  generateMetadata({ params: Promise.resolve({ slug, lang }) } as PageProps<"/blog/[slug]/[lang]">);

const post = POSTS.find(({ translations }) => translations?.length)!;
const [portuguese] = post.translations!;

describe("translated post route", () => {
  it("prerenders every translation and renders it as the original's page does", () => {
    expect(generateStaticParams()).toContainEqual({ slug: post.slug, lang: "pt-br" });
    expect(Page).toBe(PostPage);
  });

  it("describes the translation in its language, canonical to itself and naming the original", async () => {
    const metadata = await metadataFor(post.slug, "pt-br");
    expect(metadata.title).toBe(`${portuguese.title} — Blog — Brendon Franco`);
    expect(metadata.description).toBe(portuguese.summary);
    expect(metadata.alternates?.canonical).toBe(`/blog/${post.slug}/pt-br`);
    expect(metadata.alternates?.languages).toMatchObject({
      en: `/blog/${post.slug}`,
      "x-default": `/blog/${post.slug}`,
    });
    expect(metadata.openGraph).toMatchObject({ title: portuguese.title, locale: "pt_BR", alternateLocale: ["en_US"] });
  });

  it("has no metadata for a language the post isn't in", async () => {
    expect(await metadataFor(post.slug, "fr")).toEqual({});
  });
});
