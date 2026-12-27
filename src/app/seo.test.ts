import { describe, expect, it } from "vitest";
import { POSTS } from "@/blog/posts";
import { site } from "@/content/site";
import { EFFECTS } from "@/lab/registry";
import robots from "./robots";
import sitemap from "./sitemap";

describe("sitemap", () => {
  it("lists the home page, the Lab, every effect, the blog and every post on the site's domain", () => {
    const urls = sitemap().map((entry) => entry.url);
    expect(urls).toEqual([
      site.url,
      `${site.url}/lab`,
      ...EFFECTS.map(({ slug }) => `${site.url}/lab/${slug}`),
      `${site.url}/blog`,
      ...POSTS.flatMap(({ slug, translations = [] }) => [
        `${site.url}/blog/${slug}`,
        ...translations.map(({ lang }) => `${site.url}/blog/${slug}/${lang.toLowerCase()}`),
      ]),
    ]);
  });

  it("names each language of a translated post on both of its entries", () => {
    const post = POSTS.find(({ translations }) => translations?.length)!;
    const languages = {
      en: `${site.url}/blog/${post.slug}`,
      "pt-BR": `${site.url}/blog/${post.slug}/pt-br`,
      "x-default": `${site.url}/blog/${post.slug}`,
    };
    const entries = sitemap().filter(({ url }) => url.startsWith(`${site.url}/blog/${post.slug}`));
    expect(entries).toHaveLength(2);
    for (const entry of entries) expect(entry.alternates).toEqual({ languages });
  });
});

describe("robots", () => {
  it("allows everything and points to the sitemap", () => {
    expect(robots()).toEqual({ rules: { userAgent: "*", allow: "/" }, sitemap: `${site.url}/sitemap.xml` });
  });
});
