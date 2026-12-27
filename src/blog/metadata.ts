import type { Metadata } from "next";
import { site } from "@/content/site";
import { DEFAULT_LANG, type Edition, editionsOf, getEdition, getPost } from "./posts";

const ogLocale = (lang: string) => (lang === DEFAULT_LANG ? "en_US" : lang.replace("-", "_"));

export function postMetadata(slug: string, lang?: string): Metadata {
  const post = getPost(slug);
  const edition = getEdition(slug, lang);
  if (!post || !edition) return {};
  const editions = editionsOf(post);
  const others = editions.filter((other) => other.path !== edition.path);
  return {
    title: `${edition.title} — Blog — ${site.name}`,
    description: edition.summary,
    alternates: {
      canonical: edition.path,
      ...(others.length && { languages: languages(editions) }),
      types: { "application/rss+xml": "/blog/rss.xml" },
    },
    openGraph: {
      type: "article",
      title: edition.title,
      description: edition.summary,
      publishedTime: edition.date,
      authors: [site.name],
      siteName: site.name,
      locale: ogLocale(edition.lang),
      ...(others.length && { alternateLocale: others.map((other) => ogLocale(other.lang)) }),
      // Setting openGraph here replaces the root's, so its share image has to be named again.
      images: [{ url: "/opengraph-image.png", width: 1200, height: 630, alt: `${site.name}, ${site.role}` }],
    },
  };
}

export function languages(editions: readonly Edition[]): Record<string, string> {
  return {
    ...Object.fromEntries(editions.map(({ lang, path }) => [lang, path])),
    "x-default": editions[0].path,
  };
}
